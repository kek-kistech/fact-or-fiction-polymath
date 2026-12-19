import credits from "./image-credits.json";
import raw from "./facts.json";
import type { Fact } from "../game/types";

export const FACTS = raw as Fact[];
export const FACTS_BY_ID = new Map(FACTS.map((f) => [f.id, f]));

/** Attribution for photos sourced from Wikimedia Commons, keyed by image name. */
export interface ImageCredit {
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}
export const IMAGE_CREDITS = credits as Record<string, ImageCredit>;
