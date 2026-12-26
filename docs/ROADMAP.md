# Roadmap

## Done in v1.0 (store-ready rebuild)

- [x] Rebuilt the single-file prototype as React + TypeScript + Vite + Capacitor 9
- [x] Fact bank grown from 20 to 159 explained facts; fixed an inaccurate card (Venus is not the only planet with retrograde rotation)
- [x] Daily Challenge with day streaks and share grid
- [x] Classic rounds with spaced repetition; Blitz with a time penalty; free Review mode
- [x] Pro "Submit a fact": validated in-app, emailed to the developer for review
- [x] Progression: difficulty-weighted XP, level curve, mastery, achievements
- [x] Onboarding, settings, reset, Android back button, haptics, offline PWA
- [x] AdMob (consent + ATT + frequency caps + rewarded) and a RevenueCat Pro purchase
- [x] Native icons and splash screens, privacy policy, store copy, CI with APK build, Pages deploy
- [x] Art on all 159 cards: credited Wikimedia photos, original paintings and minimal illustrations
- [x] iOS cloud build on GitHub's macOS runners, with a manual TestFlight upload

## Next

- [ ] **Remote fact packs:** fetch new cards from GitHub Pages so content updates ship without a store release (the original prototype had a manual version of this)
- [ ] **Daily reminder notification** at a time the user picks (`@capacitor/local-notifications`); one of the strongest retention levers for daily games
- [x] **Multiplayer Blitz** phase 1: arenas and private rooms (plan: docs/multiplayer-blitz.md)
- [ ] **Leaderboards:** Google Play Games / Game Center for Blitz high scores
- [ ] **Premium fact packs** (for example Astronomy, Music, African History) as additional in-app purchases
- [ ] **Localisation:** French and Twi/Akan versions of the fact bank
- [ ] **Accessibility pass:** larger text mode, VoiceOver/TalkBack labels on the swipe card
- [ ] **Submission backend:** replace the email hand-off with a form endpoint (for example Google Forms/Sheets or a small serverless function) so submissions land in one review queue
- [ ] **Analytics** (privacy-respecting, opt-in) to tune difficulty and see which cards people miss most
