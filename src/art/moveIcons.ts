/** Hình các Cổ thành phần của một sát chiêu (hạch tâm trước), để diễn cảnh từng con sáng lên rồi hợp lại. Lấy đúng Cổ đang có trong không khiếu */
import { GU_GAME } from "../data/guGame";
import { guArtOf } from "../data/guArt";
import { KILLER_MOVES } from "../data/killerMoves";
import { matchMove } from "../game/killerMoves";
import type { Progress } from "../game/types";
import { glowOf } from "./dodgeFx";

export interface MoveIcon { src: string; rgb: string }
export function moveIcons(p: Pick<Progress, "gu">, name: string): MoveIcon[] {
  const def = KILLER_MOVES.find((m) => m.name === name);
  if (!def) return [];
  const ids = matchMove(def, p.gu)?.map((g) => g.defId) ?? [def.core, ...def.supports.flatMap((s) => s.gu ?? s.anyOf?.[0] ?? [])];
  return ids.map((id) => { const path = GU_GAME[id]?.path ?? null; return { src: guArtOf(id, path), rgb: glowOf(path) }; });
}
