# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(A React web app that also ships as Android and iOS apps through a Capacitor wrapper; the same UI runs everywhere, portrait, phone-first.)

## Users

Curious adults and students worldwide, with some content aimed at players in Ghana. They play in short sessions on their phones (commutes, breaks, before bed), and come back each day for the daily challenge and to keep their streak going.

## Product Purpose

Fact or Fiction: Polymath is a quick quiz game. Each card is a surprising statement, and the player decides whether it is Fact or Fiction by swiping or tapping. Every answer is followed by a short explanation, so a round teaches something as well as scoring it. Success means people come back daily, learn something they didn't know, and share their results.

## Positioning

It combines two things: learning in 60 seconds and a premium, beautiful feel.

- **Learning:** surprising claims across 10 disciplines, an explanation after every card, and missed cards coming back for review.
- **Premium feel:** a cinematic, carefully made experience, so it feels like a small museum of ideas rather than a busy arcade trivia app.

## Operating Context

- Played one-handed on a phone in portrait mode, often in short bursts.
- **Daily Challenge:** 10 cards, the same for everyone that day, with a streak.
- **Classic:** 10 cards, optionally filtered by discipline.
- **Blitz:** 60 seconds, with a time penalty for wrong answers.
- **Review mistakes:** free for everyone.
- Results are shared as an emoji grid.

## Capabilities and Constraints

- **Content:** 159 facts across 10 disciplines: Science, History, Mathematics, Geography, Literature, Technology, Philosophy, Economics, Art History and Psychology. Each card has one image: a credited Wikimedia photo, an original painting, or a minimal illustration.
- **Progression:** XP and levels with named titles, achievements and per-discipline stats.
- **Monetization:**
  - AdMob: an interstitial ad at most every 3 finished rounds, plus a rewarded ad that doubles XP.
  - Pro, a one-time purchase through RevenueCat: no ads, double XP, and a "Submit a fact" form that sends suggestions to the developer.
- **Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4, with Capacitor 9 for native builds. Progress is stored on the device; there are no accounts or backend. The web build is hosted on GitHub Pages.
- **Undecided:** a custom domain (a Namecheap `.me` via GitHub Education is planned), and whether to replace the illustrations with AI-generated images later.

## Brand Commitments

- **Name:** "Fact or Fiction: Polymath". The app name on devices is "Polymath".
- **Assets:** app icon, splash screen and store art are in `assets/`. The existing UI uses the Fraunces and Inter fonts.
- **Voice:** confident, witty and concise, never condescending.
- **Licence:** source code is PolyForm Noncommercial 1.0.0. Third-party photos must keep their credits visible in the app.

## Evidence on Hand

- **Screenshots:** `docs/screenshots/` (home, play, feedback, results).
- **Store listing copy:** `docs/STORE_LISTING.md`.
- **Fact bank:** `src/data/facts.json`, with image credits in `src/data/image-credits.json`.
- **Not available yet:** user reviews, testimonials, download numbers and press. Don't invent any.

## Product Principles

1. Every card teaches: the explanation matters as much as being right.
2. Respect short attention: one hand, one thumb, a full round in about a minute.
3. Premium, not noisy: polish and restraint over clutter, and ads never interrupt a round.
4. Never spoil the answer: card art and copy must not give away whether a statement is fact or fiction.
5. Fair to free players: core play and review are free; Pro adds comfort, not power.

## Accessibility & Inclusion

- Meet WCAG 2.1 AA: readable contrast, large touch targets, and respect for reduced-motion settings.
- The Fact and Fiction buttons are always available as an alternative to swiping, and keyboard controls work on the web.
