# DESIGN.md — Fact or Fiction: Polymath

## Core Aesthetic: "Museum at Night Meets Tactile Mobile Game"
Every screen should feel like an illuminated gallery exhibit or a physical archival artifact—warm, intimate, unhurried, and tactile. Never generic dark-mode SaaS or a colorful gamified habit tracker.

## Color Tokens
- **Surfaces:**
  - `obsidian` (`#0C0B0E`): Primary app background. Never pure `#000000` or cool slate/navy (`#0F172A`, `#12141D`).
  - `gallery` (`#151319`): Elevated card and placard surfaces.
  - `velvet` (`#1E1B24`): Hover, active press, and subtle inset wells.
- **Ink:**
  - `parchment` (`#F3EFE6`): Primary headlines and card statements.
  - `stone` (`#9E988D`): Secondary descriptions, metadata, and inactive navigation.
  - `ash` (`#5E5950`): Hairline dividers and disabled states.
- **Accents & Verdicts:**
  - `brass` (`#D4AF37`): Antique gold for streaks, primary CTAs, active tabs, and Pro status.
  - `brass-soft` (`#E5C158`): Hover highlight for brass elements.
  - `emerald` (`#2E7D5B`): Burnished emerald for "Fact" verdict states.
  - `terracotta` (`#B84A39`): Terracotta crimson for "Fiction" verdict states.

## Typography
- **Display & Card Statements (`font-serif`):** `Fraunces` (optical size enabled, tight tracking `-0.02em`). Use Roman numerals for levels where appropriate.
- **UI & Explanations (`font-sans`):** `Plus Jakarta Sans` or `Instrument Sans`—never `Inter` or `Roboto`.
- **Numbers:** Always apply `tabular-nums` on streaks, XP counters, timers, and scores.

## Iconography & Illustration Rules
- **ZERO Unicode Emojis** anywhere in UI chrome, badges, mode cards, or navigation bars.
- Use custom inline `1.25px` stroke SVGs colored in `brass` (`#D4AF37`) or `stone` (`#9E988D`) with an archival/editorial feel (compass, hourglass, bookmark, column, astrolabe).
- Trivia cards should use moody photography or minimal editorial illustrations framed with a subtle dark vignette and a `1px solid rgba(212, 175, 55, 0.22)` border.

## Banned AI Slop Patterns
- NO cool slate/gray Tailwind defaults (`slate-*`, `gray-*`, `indigo-*`, `purple-*`, `yellow-400/500`).
- NO purple-to-blue gradients, neon glows, or `backdrop-blur` glassmorphism blobs.
- NO `rounded-full` pill buttons for primary CTAs—use `rounded-lg` (`8px`) or `rounded-xl` (`12px`) with crisp hairline borders.
- NO rubbery bounce animations; use weighted, tactile card transitions.

## Mobile, Desktop & Capacitor 9 Layout Rules
- Constrain primary play/navigation views to `max-w-[440px]` centered on desktop viewports so the app feels like a precision handheld instrument on web while matching iOS/Android.
- Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
- Reserve a fixed, non-shifting bottom slot (`50px`–`60px`) for AdMob banners on the free tier so layout never shifts; collapse cleanly when RevenueCat Pro is unlocked.
- Keep interactive controls at least `48px × 48px`.
