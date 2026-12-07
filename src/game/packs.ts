/** Bầy thú có thủ lĩnh (hằng số ở data/packs.ts) */
import { ENEMIES, type EnemyDef } from "../combat/battle";
import { LEADER_BREAK_ATK, LEADER_BUFF, LEADER_FLEE, PACKS, PACK_LEADER_ATK, PACK_MEMBER_ATK, PACK_MEMBER_HP, PACK_RANK } from "../data/packs";
import { randInt } from "./rng";

/** Số con theo thủ lĩnh (0 = loài này đi lẻ ở đây) */
export function rollPackSize(leaderId: string, route: boolean, rand: () => number = Math.random) {
  const pk = PACKS[leaderId];
  if (!pk) return 0;
  const [a, b] = route ? pk.routeSize : pk.size;
  return b > 0 ? randInt(a, b, rand) : 0;
}
export const packMember = (leaderId: string) => PACKS[leaderId]?.member;

/** Thủ lĩnh `leaderId` dẫn `n` con theo, gộp thành một đơn vị trận đấu */
export function packEnemy(n: number, leaderId = "loi-quan-lang"): EnemyDef {
  const L = ENEMIES.find((e) => e.id === leaderId)!, M = ENEMIES.find((e) => e.id === PACKS[leaderId].member)!;
  return groupEnemy(L, M, n);
}

/** Thủ lĩnh `L` (có thể đã là thú vương) dẫn `n` con `M` — luật thủ lĩnh ngã */
export function groupEnemy(L: EnemyDef, M: EnemyDef, n: number, rank = Math.max(L.rank, PACK_RANK)): EnemyDef {
  const memberHp = Math.round(M.hp * PACK_MEMBER_HP * n);
  const memberAtk = M.atk * PACK_MEMBER_ATK * n;
  return {
    ...L, name: L.name === M.name ? `Bầy ${n + 1} ${L.name}` : `${L.name} và ${n} ${M.name}`, rank,
    hp: L.hp + memberHp,
    atk: Math.round((L.atk * PACK_LEADER_ATK + memberAtk) * (1 + LEADER_BUFF)),
    reward: [L.reward[0] + n * M.reward[0], L.reward[1] + n * M.reward[1]],
    pack: { leaderName: L.name === M.name ? `${L.name} đầu đàn` : L.name, packHp: memberHp, brokenAtk: Math.round(memberAtk * (1 - LEADER_BREAK_ATK) * (1 - LEADER_FLEE)), flee: LEADER_FLEE, size: n },
  };
}

/** Thú ở vùng đi xa mạnh hơn */
export const routeScale = (e: EnemyDef, mult: number): EnemyDef =>
  mult === 1 ? e : { ...e, hp: Math.round(e.hp * mult), atk: Math.round(e.atk * mult), pack: e.pack && { ...e.pack, packHp: Math.round(e.pack.packHp * mult), brokenAtk: Math.round(e.pack.brokenAtk * mult) } };
