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
   ```

4. Copy the project URL and the **anon public** key (Project Settings → API) into `.env`:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```

   For the GitHub Pages build, add the same two values as repository secrets or variables and pass them to `npm run build` in `.github/workflows/pages.yml`.

5. Rebuild. "Keep your progress safe" appears on Home and "Save your progress" in Settings.

## Before you turn it on

- **Update the privacy policy** (`public/privacy.html`). It currently says there are no accounts and that progress never leaves the device. Suggested wording to adapt:

  > **Optional account.** If you choose to create an account, we store your email address and your game progress (XP, streaks, statistics and discovered cards) with our hosting provider, Supabase, so you can restore it on another device. You can sign out at any time; to delete your account and its data, email us at the support address below.

- **Store listings:** Apple and Google both require apps that offer account creation to let players delete their account. The simplest first step is the support-email route above; an in-app "Delete account" (a Supabase Edge Function that deletes the `auth.users` row) can follow.
- **Data safety forms:** declare "email address" and "game progress" as collected, linked to the user, not shared.
