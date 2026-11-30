import { GRADES } from "../data/aptitude";
import { randInt, weightedPick } from "./rng";
import type { Aptitude } from "./types";

/** Random tư chất: tung hạng theo tỉ lệ, rồi tung % trong khoảng của hạng */
export function rollAptitude(): Aptitude {
  const g = weightedPick(GRADES, (x) => x.weight);
  return { grade: g.id, percent: randInt(g.percentRange[0], g.percentRange[1]) };
}
