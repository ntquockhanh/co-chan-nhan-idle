/** Dã Cổ ký sinh trong thú vương (hằng số ở data/wildGuHost.ts) */
import { GU_GAME, type GuGameDef } from "../data/guGame";
import { beastTrait } from "../data/beastTraits";
import { WILD_GU_PATH_WEIGHT } from "../data/wildGuHost";
import { randInt, weightedPick } from "./rng";

/** Dã Cổ có thể cộng sinh: Cổ công kích, phòng ngự, trị liệu, tăng cường — không phải Cổ tiện ích / nô dịch / tu luyện */
export const hostable = (g: GuGameDef) =>
  !g.util && !g.enslave && !g.cultivate && !g.combat?.ctrl && !g.desc.includes("Chưa dùng được") &&
  (!!(g.combat && g.combat.power > 0) || !!g.guard || !!g.heal || !!(g.passive && (g.passive.atk || g.passive.hp || g.passive.speed)));

/** Bốc dã Cổ cho một con thú: chuyển từ (rank−1) tới rank, ưu tiên cùng lưu phái với loài */
export function rollWildGu(enemyId: string, rank: number, range: [number, number], rand: () => number = Math.random): string[] {
  const path = beastTrait(enemyId).path;
  const pool = Object.values(GU_GAME).filter((g) => g.rank <= rank && g.rank >= Math.max(1, rank - 1) && hostable(g));
  const out: string[] = [];
  const n = randInt(range[0], range[1], rand);
  for (let i = 0; i < n && pool.length; i++) {
    const g = weightedPick(pool, (x) => (x.path && x.path === path ? WILD_GU_PATH_WEIGHT : 1), rand);
    out.push(g.id);
    pool.splice(pool.indexOf(g), 1);
  }
  return out;
}
