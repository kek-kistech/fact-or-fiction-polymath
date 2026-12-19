# CLAUDE.md

> **ALWAYS read [DESIGN.md](DESIGN.md) before creating, editing, or refactoring any React component, stylesheet, or SVG icon. Strictly follow its color tokens, Fraunces typography, zero-emoji rule, and Capacitor safe-area constraints.**

- When running `/impeccable` commands (`audit`, `polish`, `distill`, `bolder`, `critique`), treat `DESIGN.md` as the strict source of truth—never introduce cool slate surfaces, Inter/Roboto fonts, or Unicode emojis.
- Design tokens live in the Tailwind v4 `@theme` block in `src/index.css` (`bg-obsidian`, `text-parchment`, `text-stone`, `border-ash`, `bg-brass`, `font-serif`, `font-sans`, …). Use them instead of raw hex values or default Tailwind palettes.
- Fonts are self-hosted through `@fontsource-variable/*` (imported in `src/main.tsx`) so the Capacitor apps work offline; don't add Google Fonts `<link>` tags.
