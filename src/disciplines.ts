import type { Discipline } from "./game/types";

/**
 * Each discipline's pigment, muted to sit with the "Museum at Night" palette (DESIGN.md): `accent` tints its icon and bars,
 * `from`/`to` paint the fallback card art when a card has no image. Icons are SVGs (DisciplineIcon), never emoji.
 */
export const DISCIPLINE_META: Record<Discipline, { from: string; to: string; accent: string }> = {
  Science: { from: "#12302C", to: "#1F4A43", accent: "#6FA898" }, // verdigris
  History: { from: "#33240F", to: "#5A3F19", accent: "#C99A45" }, // ochre
  Mathematics: { from: "#18233A", to: "#26375A", accent: "#7F98C4" }, // lapis
  Geography: { from: "#1D2A14", to: "#344A22", accent: "#8DAA62" }, // moss
  Literature: { from: "#331515", to: "#552424", accent: "#C77A6B" }, // oxblood
  Technology: { from: "#132A2D", to: "#1F4549", accent: "#5FA7A6" }, // patina
  Philosophy: { from: "#2A2028", to: "#463543", accent: "#B394A8" }, // mauve
  Economics: { from: "#2B2911", to: "#4A461C", accent: "#BFAF55" }, // olive gold
  "Art History": { from: "#351623", to: "#58273A", accent: "#C9758C" }, // madder
  Psychology: { from: "#1C2833", to: "#2D4152", accent: "#86A4B8" }, // woad
};
