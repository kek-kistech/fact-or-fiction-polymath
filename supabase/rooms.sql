-- Multiplayer Blitz, phase 2: private rooms.
-- Run once in the Supabase SQL editor, after supabase/multiplayer.sql. Safe to run before or after answer-key.sql.
--
-- A room is an arena with a 6-letter code. Its host picks the subject and how long it stays open
-- (10 minutes, 1 hour or 1 day) and shares the code or link. Anyone with the code can play once.
-- Rooms never appear in the public lobby, and they don't award podium XP (so XP can't be farmed
-- with friends' accounts).

-- ───────────────────────── Tables ─────────────────────────

alter table public.arenas
  add column room_code text unique,
  add column host uuid references auth.users (id) on delete cascade;
create index arenas_host_idx on public.arenas (host);

-- ───────────────────────── Helpers ─────────────────────────

-- A fresh 90-card deck for a theme ('Mixed' or a discipline).
create function public.arena_new_deck(p_theme text) returns text[]
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_deck text[] := '{}';
begin
  if not exists (select 1 from public.answer_key k where p_theme = 'Mixed' or k.discipline = p_theme) then
    raise exception 'answer_key_empty';
  end if;
  while coalesce(array_length(v_deck, 1), 0) < 90 loop
    v_deck := v_deck || array(
      select k.fact_id from public.answer_key k
      where p_theme = 'Mixed' or k.discipline = p_theme
      order by random()
    );
  end loop;
  return v_deck[1:90];
end;
$$;

-- Room details for the app. `played` is whether the caller has already submitted a run.
create function public.room_info(p_arena public.arenas) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'now', now(),
    'id', p_arena.id, 'theme', p_arena.theme, 'opens_at', p_arena.opens_at, 'closes_at', p_arena.closes_at,
    'code', p_arena.room_code,
    'host', public.arena_name(p_arena.host),
    'is_host', p_arena.host = auth.uid(),
    'players', (select count(*) from public.arena_entries e where e.arena_id = p_arena.id and e.submitted_at is not null),
    'played', exists (select 1 from public.arena_entries e where e.arena_id = p_arena.id and e.user_id = auth.uid() and e.submitted_at is not null)
  );
$$;

-- ───────────────────────── Public arenas: leave rooms out ─────────────────────────

create or replace function public.arena_lobby() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'now', now(),
    'arena', (
      select jsonb_build_object(
        'id', a.id, 'theme', a.theme, 'opens_at', a.opens_at, 'closes_at', a.closes_at,
        'players', (select count(*) from public.arena_entries e where e.arena_id = a.id),
        'leader', (select jsonb_build_object('name', public.arena_name(r.user_id), 'correct', r.correct)
                   from public.arena_ranked(a.id) r where r.rank = 1)
      )
      from public.arenas a
      where a.room_code is null and a.closes_at > now() + interval '90 seconds'
      order by a.id desc limit 1
    )
  );
$$;

-- Rooms share the id sequence, so the public theme rotation counts public arenas instead of using the id.
create or replace function public.arena_join() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_arena public.arenas;
  v_theme text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  perform pg_advisory_xact_lock(hashtext('polymath_arena_join'));

  select * into v_arena from public.arenas
  where room_code is null and closes_at > now() + interval '90 seconds' order by id desc limit 1;

  if not found then
    v_theme := public.arena_theme((select count(*) from public.arenas where room_code is null) + 1);
    insert into public.arenas (theme, deck, opens_at, closes_at)
    values (v_theme, public.arena_new_deck(v_theme), now(), now() + interval '10 minutes')
    returning * into v_arena;
  end if;

  return jsonb_build_object(
    'now', now(),
    'id', v_arena.id, 'theme', v_arena.theme, 'opens_at', v_arena.opens_at, 'closes_at', v_arena.closes_at,
    'played', exists (select 1 from public.arena_entries e where e.arena_id = v_arena.id and e.user_id = auth.uid() and e.submitted_at is not null)
  );
end;
$$;

create or replace function public.arena_claim_rewards() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_out jsonb := '[]'::jsonb;
  v_row record;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  for v_row in
    select e.arena_id, a.theme, a.room_code, r.rank,
           (select count(*) from public.arena_ranked(e.arena_id)) as players
    from public.arena_entries e
    join public.arenas a on a.id = e.arena_id
    join lateral public.arena_ranked(e.arena_id) r on r.user_id = e.user_id
    where e.user_id = auth.uid() and not e.reward_claimed and e.submitted_at is not null
      and now() > a.closes_at + interval '75 seconds'
    for update of e
  loop
    update public.arena_entries set reward_claimed = true where arena_id = v_row.arena_id and user_id = auth.uid();
    if v_row.room_code is null and v_row.players >= 2 and v_row.rank <= 3 then
      v_out := v_out || jsonb_build_object('arena', v_row.arena_id, 'theme', v_row.theme, 'rank', v_row.rank,
                                           'xp', (array[50, 30, 20])[v_row.rank]);
    end if;
  end loop;
  return v_out;
end;
$$;

-- ───────────────────────── Rooms ─────────────────────────

-- Create a room. p_minutes: 10, 60 or 1440. Up to 10 rooms a day per host.
create function public.room_create(p_theme text, p_minutes int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_arena public.arenas;
  v_code text;
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no 0/O, 1/I/L
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'name_required'; end if;
  if p_minutes is null or p_minutes not in (10, 60, 1440) then raise exception 'room_invalid'; end if;
  if p_theme is null or (p_theme <> 'Mixed' and p_theme <> all (array['Science','History','Mathematics','Geography','Literature','Technology','Philosophy','Economics','Art History','Psychology'])) then
    raise exception 'room_invalid';
  end if;
  if (select count(*) from public.arenas where host = auth.uid() and opens_at > now() - interval '1 day') >= 10 then
    raise exception 'room_limit';
  end if;

  loop
    select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1), '') into v_code
    from generate_series(1, 6);
    exit when not exists (select 1 from public.arenas where room_code = v_code);
  end loop;

  insert into public.arenas (theme, deck, opens_at, closes_at, room_code, host)
  values (p_theme, public.arena_new_deck(p_theme), now(), now() + make_interval(mins => p_minutes), v_code, auth.uid())
  returning * into v_arena;
  return public.room_info(v_arena);
end;
$$;

-- Look up a room by its code (case and spaces ignored). Works after it has closed, to show the results.
create function public.room_join(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_arena public.arenas;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into v_arena from public.arenas where room_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if not found then raise exception 'room_not_found'; end if;
  return public.room_info(v_arena);
end;
$$;

-- Rooms the caller hosted or played in the last 7 days, newest first.
create function public.my_rooms() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.room_info(a) order by a.id desc), '[]'::jsonb)
  from (
    select a.* from public.arenas a
    where a.room_code is not null and a.opens_at > now() - interval '7 days'
      and (a.host = auth.uid() or exists (select 1 from public.arena_entries e where e.arena_id = a.id and e.user_id = auth.uid()))
    order by a.id desc limit 20
  ) a;
$$;

-- ───────────────────────── Access ─────────────────────────

revoke execute on function public.arena_new_deck(text), public.room_info(public.arenas) from public, anon, authenticated;
revoke execute on function public.room_create(text, int), public.room_join(text), public.my_rooms() from public;
grant execute on function public.room_create(text, int), public.room_join(text), public.my_rooms() to authenticated;
