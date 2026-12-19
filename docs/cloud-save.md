# Optional cloud save (sign-up)

Players can create a free account to keep their progress across devices. The feature is **hidden until it is configured**, in the same way as the Pro purchase is hidden without RevenueCat keys.

The app talks to [Supabase](https://supabase.com) through its REST endpoints (`src/platform/account.ts`), so there is no SDK dependency.

## How it works

- **Sign up / sign in:** email and password (Supabase Auth). The session is stored on the device (Capacitor Preferences on iOS/Android, localStorage on the web) and refreshed automatically.
- **Sync:** when a player signs in, the app downloads their saved progress, merges it with this device's progress (`mergeProgress` in `src/game/progress.ts`: highest XP and records, every discovered card and daily, the streak from the most recent daily), and uploads the result. After that, every change is uploaded about 1.5 seconds later.
- **Offline:** play continues normally. The next change uploads once the device is back online.
- **Sign out:** progress stays on the device; nothing is deleted.

## Setup

1. Create a Supabase project.
2. In **Authentication → Providers → Email**, choose whether new accounts must confirm their email. Both work: with confirmation on, the app tells the player to check their inbox and then sign in.
3. In the **SQL editor**, run:

   ```sql
   create table public.progress (
     user_id uuid primary key references auth.users (id) on delete cascade,
     data jsonb not null,
     updated_at timestamptz not null default now()
   );

   alter table public.progress enable row level security;

   create policy "Players read their own progress" on public.progress
     for select using (auth.uid() = user_id);
   create policy "Players insert their own progress" on public.progress
     for insert with check (auth.uid() = user_id);
   create policy "Players update their own progress" on public.progress
     for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

   -- In-app "Delete account": removes the auth user; the progress row goes with it (on delete cascade).
   create function public.delete_my_account() returns void
     language sql security definer set search_path = ''
     as $$ delete from auth.users where id = auth.uid(); $$;
   revoke execute on function public.delete_my_account() from public, anon;
   grant execute on function public.delete_my_account() to authenticated;
   ```

4. Copy the project URL and the **anon public** key (Project Settings → API) into `.env`:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```

   For the GitHub Pages build, add the same two values as repository secrets or variables and pass them to `npm run build` in `.github/workflows/pages.yml`.

5. Rebuild. "Keep your progress safe" appears on Home and "Save your progress" in Settings.

## Account deletion

Players can delete their account in **Settings → Account → Delete account** (with a confirmation step). That calls `delete_my_account()`, which removes the user and their saved progress at once; progress already on the device is kept. The privacy policy (`public/privacy.html#delete-account`) also gives an email route for players who can no longer open the app. Use that page's URL for Google Play's "account deletion" link.

## Before you turn it on

- The privacy policy already covers optional accounts and deletion.
- **Data safety forms:** declare "email address" and "game progress" as collected, linked to the user, not shared, and deletable on request.
