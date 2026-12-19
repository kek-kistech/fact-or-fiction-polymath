![Fact or Fiction: Polymath](assets/banner.jpg)

# Fact or Fiction: Polymath

**A swipe-to-answer trivia game across 10 disciplines, built for Android, iOS and the web from one TypeScript codebase.**

Swipe right for **Fact** and left for **Fiction**. Every card explains the real answer, so each round teaches something. Players build a daily streak, level up from *Curious Mind* to *Polymath*, and share spoiler-free score grids with friends.

| Home | Play | Explanation | Results |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Play](docs/screenshots/play.png) | ![Feedback](docs/screenshots/feedback.png) | ![Results](docs/screenshots/results.png) |

## Features

- **Daily Challenge:** 10 cards, the same for every player each day (deterministic seeded shuffle), with a day streak and a shareable 🟩🟥 grid.
- **Classic:** 10-card rounds in any discipline. A light **spaced-repetition** scheduler puts new cards first and brings back cards you missed.
- **Blitz:** answer as many as you can in 60 seconds. Wrong answers cost 3 seconds.
- **Review mistakes:** replay every card you got wrong.
- **Submit a fact (Pro):** players suggest new cards with a source link; submissions are validated in-app and sent to the developer for review.
- **Progression:** XP scaled by difficulty and streak, a 10-tier level curve, per-discipline mastery, and 10 achievements.
- **159 hand-written, explained facts** across Science, History, Mathematics, Geography, Literature, Technology, Philosophy, Economics, Art History and Psychology, with schema validation in CI.
- **Native feel:** pointer-based swipe physics, haptics, synthesized sound effects (no audio files), Android back-button handling, safe-area aware layout, reduced-motion support and offline play.
- **Monetization:** AdMob interstitials (capped at one every 3 rounds, never mid-round), an opt-in rewarded "double XP" ad, and a one-time **Polymath Pro** in-app purchase through RevenueCat. GDPR/UMP consent and iOS App Tracking Transparency are handled.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict), Tailwind CSS v4 |
| Build | Vite |
| Native | Capacitor 9 (Android + iOS), Preferences, Haptics, Share, Splash Screen, Status Bar |
| Monetization | `@capacitor-community/admob`, RevenueCat (`@revenuecat/purchases-capacitor`) |
| Testing | Vitest for the game engine, plus a fact-bank validator |
| CI/CD | GitHub Actions: test, build, Android APK artifact, GitHub Pages deploy |

## Architecture

```
src/
├── game/          # Pure, framework-free game engine (unit-tested)
│   ├── deck.ts        spaced-repetition deck builder, Blitz stream, review deck
│   ├── daily.ts       date → challenge number → seeded daily deck
│   ├── xp.ts          XP rewards and level curve
│   ├── progress.ts    immutable progress updates, streaks, storage hardening
│   ├── achievements.ts
│   └── share.ts       spoiler-free share text
├── platform/      # Thin adapters over native capabilities (web fallbacks included)
│   ├── storage.ts     Capacitor Preferences on native, localStorage on web
│   ├── ads.ts         consent → ATT → AdMob, frequency capping, rewarded ads
│   ├── purchases.ts   RevenueCat "pro" entitlement
│   └── feedback.ts    Web Audio tones + haptics
├── screens/       # Home, Play, Results, Stats, Settings, Onboarding
├── components/    # SwipeCard, CardArt, UI primitives
└── data/facts.json
```

The engine has no React or Capacitor imports, so it can be tested in isolation and reused if the UI layer ever changes.

## Getting started

Requires **Node 24+** (Capacitor 9's CLI requires it).

```bash
npm install
npm run dev            # play in the browser at http://localhost:5173
npm test               # engine unit tests
npm run validate:facts # check the fact bank
```

### Run on a device

```bash
npm run android        # builds, syncs and opens Android Studio
npm run ios            # builds, syncs and opens Xcode (macOS only)
```

Every push to `main` also builds a debug APK in GitHub Actions. Download it from the workflow run's **Artifacts** section.

## Adding facts

Facts live in [`src/data/facts.json`](src/data/facts.json):

```json
{ "id": "sci-019", "discipline": "Science", "difficulty": 2, "isFact": true,
  "statement": "A claim, written as a statement rather than a question.",
  "explanation": "One or two sentences on why it's true or false.",
  "motif": "🧪" }
```

Use `image` (a file in `public/cards/`, without the extension) for painted art, or `motif` (an emoji) for generated card art. Run `npm run validate:facts` before committing.

## Releasing

See **[docs/RELEASE.md](docs/RELEASE.md)** for the full Play Store and App Store checklist, and **[docs/STORE_LISTING.md](docs/STORE_LISTING.md)** for ready-to-paste store copy.

## License

- **Code:** [PolyForm Noncommercial 1.0.0](LICENSE). You're welcome to read, learn from and modify it for non-commercial purposes. Commercial use, including publishing the app or a derivative in an app store, is not permitted.
- **Content and brand:** the fact bank (`src/data/facts.json`), the original card paintings, the app icon, the store art and the name "Fact or Fiction: Polymath" are © kek-kistech, all rights reserved.
- **Third-party images:** photos in `public/cards/` that are listed in [`src/data/image-credits.json`](src/data/image-credits.json) come from Wikimedia Commons and remain under their own licences (public domain, CC0, CC BY or CC BY-SA), as credited in the app.
- **Original card illustrations:** cards without a suitable licensed photo use minimal drawings generated by [`scripts/card-art.mjs`](scripts/card-art.mjs); they are part of this project and covered by its licence.
