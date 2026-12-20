# Multiplayer Blitz: plan

Status: **phase 1 (10-minute arenas) and private rooms are built.** The live race (synchronous start and opponent bars) is not built yet. The decisions and the notes on what was built are at the end.

## The idea in one line

Everyone in a match gets **the same 60-second Blitz deck**. Most correct answers wins. **Ties go to whoever reached their score first**, so the fastest player with the most correct answers takes it.

## Why "timed windows" first, not live head-to-head

Live racing (everyone starts at the same second) feels exciting, but it needs enough players online at once. Otherwise people sit in an empty lobby, and patchy mobile connections make it unfair. A **timed window** avoids both problems:

- A match is open for a set time (for example 10 minutes).
- Each player plays their 60 seconds **whenever they like inside the window**, on the same deck.
- A live leaderboard fills in as people finish; results are final when the window closes.

This works with 2 players or 2,000, survives bad connections, and reuses today's Blitz almost unchanged. Live rooms come in phase 2 on top of the same pieces.

## How a match works

1. **Join:** the player taps **Arena** on Home. If an arena is open with at least 90 seconds left, they join it; otherwise a new one opens.
2. **Lobby:** they see how many players have joined, the time left in the window, the current leader, and the rules ("60 seconds · −3 s per wrong answer · ties go to the faster player").
3. **Play:** tapping **Start** asks the server for the deck and starts the clock *on the server*. The round plays exactly like Blitz. Each answer records its time since the start.
4. **Submit:** at 0 seconds the app sends the answers. The server checks them and scores the run.
5. **Results:** the player sees their rank and the live standings. When the window closes, the final podium is set, and the app can share it: "Polymath Arena #214 · 2nd of 17 · 19 correct".

### Scoring and tie-break

- **Score** = correct answers within the player's 60 seconds, with the existing −3 s penalty for each wrong answer.
- **Tie-break** = the time of the player's last correct answer (earlier wins), then fewer wrong answers.
- The **server** works out the score from the answer log; the app's own number is never trusted.

## Fairness and cheating (honest limits)

The server enforces:

- **One attempt per player per match**, started by the server, so nobody can retry for a better deck.
- **The clock:** a submission must arrive within 60 s (+5 s grace) of the server's start time. Answers timed after the player's clock ran out (including penalties) don't count.
- **The deck order:** answers must follow the match's deck in order.
- **Plausible speed:** answers less than 0.35 s apart are rejected, which stops scripted tapping.
- **Answer checking:** a private answer-key table on the server, never readable by players.

The limit: the fact bank ships inside the app, so a determined cheater could look answers up. Fixing that means fetching cards from the server during play, which costs offline play and some speed. I'd only do it if cheating actually shows up. Reporting and removing obvious cheats (for example 40/40 in 15 seconds) is a cheaper first step.

## Players and names

- Multiplayer needs the optional account (already built). Tapping **Arena** while signed out opens the sign-up sheet.
- Leaderboards show a **display name**, never an email. First time in the arena, the player picks a name, with a basic word filter and uniqueness check.

## Built on Supabase (same project)

### New tables

| Table | Holds | Who can read it |
|---|---|---|
| `profiles` | display name per account | everyone signed in (names only) |
| `answer_key` | fact id → fact or fiction | nobody: used only by server functions |
| `matches` | kind (arena or room), room code, deck (ordered fact ids), opens/closes times | players in that match |
| `entries` | one row per player per match: start time, answers, score, tie-break time | players in that match |

### Server functions (Postgres functions, like `delete_my_account`)

- `join_arena()`: find or open the current arena.
- `start_entry(match)`: record the server start time and return the deck (once only).
- `submit_entry(match, answers)`: validate, score and store the run.
- `set_display_name(name)`: filter and save a name.
- Phase 2: `create_room(discipline, minutes)` and `join_room(code)`.

All of this runs in the database, so no separate server is needed. The answer key is generated from `src/data/facts.json` by a small script, and is re-run whenever cards change.

### Live updates

- **Leaderboard:** players subscribe to their match's `entries` through Supabase Realtime, so new scores appear instantly.
- **Phase 2 live race:** while playing, each player's running score is broadcast to the room (no database writes), so opponents appear as bars ticking up at the top of the card.
- **Dependency:** Realtime needs Supabase's JavaScript client (about 45 KB gzipped). At that point I'd move the account code onto it too, which is a simplification.

### Cost

The free plan covers early use: 200 simultaneous live connections, 2 million realtime messages and 500 MB of database a month. One finished match is roughly 1–2 KB per player.

## Screens

- **Home:** an **Arena** card under the modes, showing live social proof, for example "14 players in this round · closes in 6 min · Join".
- **Name picker:** one field, shown once.
- **Lobby:**
  - players joined;
  - time left in the window;
  - the current leader;
  - the rules;
  - one big **Start** button;
  - a phase 2 "Invite friends" code and link.
- **Play:** today's Blitz screen, plus (phase 2) a thin strip of opponents' live scores.
- **Results:**
  - your rank and score;
  - the standings list;
  - "Final at 14:30" while the window is open, then a podium;
  - **Share** and **Play again (next arena)** buttons.

All of it follows DESIGN.md: gallery surfaces, brass for rank and podium, line icons, and tabular numbers for every score and timer.

## Phases

1. **Arena (timed windows):**
   - tables, server functions and the answer-key script;
   - display names, the Arena card, lobby, play and results;
   - live leaderboard.

   *About 3–4 days of work, then a test with real players.*
2. **Rooms with friends:**
   - create a room and share a 6-letter code or link;
   - optional synchronous start ("everyone in the lobby starts in 10…");
   - live opponent bars during play.

   *About 2–3 days.*
3. **Extras:**
   - **Ghost runs:** a recorded run to race when you're the only player.
   - **Leagues:** weekly tables and an end-of-week podium.
   - **Notifications:** "Your arena result is in."
   - **Achievements:** a few for multiplayer.
   - **Reporting:** a way to report suspicious scores.

## Decisions (19 December 2026)

1. **Arena window: 10 minutes.** A new arena opens as soon as the current one has under 90 seconds left, so there is always one to join.
2. **Player-chosen display names.** The rules:
   - 3–20 characters: letters, numbers, spaces, `-` and `_`;
   - unique regardless of case;
   - checked against a word filter on the server;
   - changeable once a week.

   Moderation:
   - a **Report name** option on every leaderboard row;
   - a reported name is hidden as "Player 1234" until reviewed.
3. **Podium rewards: free bonus XP.** +50, +30 and +20 XP for 1st to 3rd, the same for free and Pro. Arenas with fewer than 3 players award only the places filled, and a solo arena awards nothing. XP is granted by the server when the window closes, and added to the player's progress on their next sync.
4. **Rotating themes.** Arenas alternate:
   - **Mixed**, then **a featured discipline**, then Mixed again, and so on.
   - The featured discipline moves through all ten in order, so each comes round every 200 minutes.

   The Arena card and lobby show the theme with its discipline icon and colour, for example "History arena".

## Phase 1 as built

### Turning it on

The arena card only appears when cloud save is configured (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`). In the Supabase dashboard, open **SQL Editor** and run, in order:

1. `supabase/multiplayer.sql`, once. It creates the tables and the functions, and needs the `progress` setup from `docs/cloud-save.md` to have been run first.
2. `supabase/answer-key.sql`. It loads which cards are facts. Run `npm run answer-key` to regenerate it, then run it again, whenever `src/data/facts.json` changes.

Until both have been run, the Arena card still shows, and the lobby says "The arena isn't set up yet." (or shows a server error).

### What differs from the plan

- **Polling instead of Realtime.** The lobby and results screens refresh the standings every 5 seconds, and the Home card every 30 seconds, while the app is visible. This avoids adding Supabase's JavaScript client (about 45 KB) for phase 1. Realtime can replace the polling in phase 2, when the live race needs it.
- **Function names.** The functions are `arena_lobby`, `arena_join`, `arena_start`, `arena_submit`, `arena_standings`, `arena_claim_rewards`, `my_profile`, `set_display_name` and `report_name`.
- **Late runs.** A run must arrive within 75 seconds of the arena closing. Standings are marked final after that, and only then are podium XP rewards handed out.
- **Podium XP.** The app asks for unclaimed rewards when it opens (signed in) and when a results screen turns final. Each reward is handed out once, and the XP is then added to progress, which syncs as usual.
- **One run per arena.** A run can be resumed for 65 seconds after it starts (for example after a reload); after that the arena counts it as played.

### How a run is checked

The app never knows the answers ahead of the server. It sends the list of answers with the time of each, in milliseconds from the start. The server then:

- checks the order;
- checks the answers are at least 0.35 s apart;
- replays the clock (60 s, minus 3 s per wrong answer);
- ignores anything after the clock ran out;
- scores the run against `answer_key`.

The finish time used for tie-breaks is the time of the last correct answer.

## Private rooms (phase 2, part 1)

### Turning it on

Run `supabase/rooms.sql` once in the SQL Editor, after `supabase/multiplayer.sql`. Until it has been run, the "Private rooms" section in the arena lobby stays hidden and public arenas work as before.

### How it works

- **Create:** in the arena lobby, "Create a room". The host picks a subject (Mixed or one discipline) and how long the room stays open: 10 minutes, 1 hour or 1 day.
- **Share:** the room gets a 6-letter code, without look-alike characters (no 0, O, 1, I or L). "Invite friends" shares a message with the code and a link, `…/?room=CODE`.
- **Join:** opening the link goes straight to the room. A player who isn't signed in is asked to sign in first. The code can also be typed in the lobby, in any case.
- **Play:** the same rules and server checks as public arenas: one run each, the same cards for everyone.
- **Results:** the room's own standings, refreshed every 5 seconds. A room can be reopened after it closes to see the final standings. "Your rooms" lists the rooms you hosted or played in the last 7 days.
- **No podium XP in rooms.** Anyone can make a room and fill it with friends' accounts, so XP stays with public arenas.
- **Limits:** 10 new rooms a day per host.
- **Public themes:** rooms share the arena id sequence, so `rooms.sql` changes the public theme rotation to count public arenas instead of using the id.

### Not built yet

- A synchronous start ("everyone in the room starts in 10…") and live opponent bars during play. Both need Supabase Realtime.
- On the Android and iOS apps, an invite link opens the website, not the app. Opening the app from a link needs app links (Android) and universal links (iOS) to be set up with the domain.
