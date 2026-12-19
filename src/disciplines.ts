import type { Discipline } from "./game/types";

export const DISCIPLINE_META: Record<Discipline, { icon: string; from: string; to: string; accent: string }> = {
  Science: { icon: "🔬", from: "#0c4a6e", to: "#0e7490", accent: "#38bdf8" },
  History: { icon: "🏛️", from: "#78350f", to: "#b45309", accent: "#fbbf24" },
  Mathematics: { icon: "📐", from: "#3b0764", to: "#6d28d9", accent: "#a78bfa" },
  Geography: { icon: "🌍", from: "#064e3b", to: "#047857", accent: "#34d399" },
  Literature: { icon: "📚", from: "#4c0519", to: "#9f1239", accent: "#fb7185" },
  Technology: { icon: "💻", from: "#083344", to: "#155e75", accent: "#22d3ee" },
  Philosophy: { icon: "🦉", from: "#2e1065", to: "#581c87", accent: "#c084fc" },
  Economics: { icon: "💹", from: "#14532d", to: "#3f6212", accent: "#a3e635" },
  "Art History": { icon: "🎨", from: "#500724", to: "#9d174d", accent: "#f472b6" },
  Psychology: { icon: "🧠", from: "#1e1b4b", to: "#3730a3", accent: "#818cf8" },
};
