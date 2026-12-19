![Fact or Fiction: Polymath](assets/banner.jpg)

# Fact or Fiction: Polymath

A mobile-first **Fact or Fiction** game across **10 core disciplines** (Science, History, Mathematics, Geography, Literature, Technology, Philosophy, Economics, Art History, and Psychology), with custom `4:3` imagery, **XP & Leveling**, **60-second Blitz Mode**, **Discipline Mastery tracking**, touch **swipe gestures**, synthesized **Web Audio** sound effects, **Custom Fact creation** (with image upload & verification), and **Bulk JSON / GitHub Pages Fact Pack sync**.

## What's Inside
- `assets/banner.jpg` — Widescreen hero painting for this README & store pages
- `www/index.html` — The complete self-contained game
- `www/manifest.json`, `www/sw.js`, `www/icon-*.png`, `www/apple-touch-icon-180.png` — PWA files for "Add to Home Screen" & offline caching
- `www/facts.json` — Sample bonus expansion pack (6 extra facts across **Astronomy**, **Biology**, and **Music Theory**)
- `capacitor.config.json` & `package.json` — Capacitor setup for Android & iOS

## 1. Put on GitHub & Enable GitHub Pages
1. Create a new public repo on GitHub (e.g., `fact-or-fiction-polymath`).
2. Push this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Fact or Fiction: Polymath"
   git branch -M main
   git remote add origin https://github.com/<your-username>/fact-or-fiction-polymath.git
   git push -u origin main
   ```
3. In **Settings → Pages**, deploy from branch `main`, folder `/ (root)`.
4. Your live app URL: `https://<your-username>.github.io/fact-or-fiction-polymath/www/`
5. Your remote expansion pack URL: `https://<your-username>.github.io/fact-or-fiction-polymath/www/facts.json`

## 2. Build for Android & iOS with Capacitor
```bash
npm install
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Android Studio (Windows / macOS / Linux)
npx cap open ios       # Xcode (macOS only)
```
