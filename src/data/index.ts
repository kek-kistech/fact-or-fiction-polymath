import raw from "./facts.json";
import type { Fact } from "../game/types";

export const FACTS = raw as Fact[];
export const FACTS_BY_ID = new Map(FACTS.map((f) => [f.id, f]));
