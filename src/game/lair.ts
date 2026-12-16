/**
 * Sào huyệt thú vương — hàm thuần (số liệu ở data/lairs.ts).
 * Một lần vào: các tầng bầy thú (đánh liên tiếp, khí huyết không hồi), rồi thú vương dẫn hộ vệ và mang dã Cổ.
 * Rút lui giữa các trận: giữ đồ đã nhặt. Chết: phạt như chết khi thám hiểm.
 */
import { ENEMIES, type BattleResult, type EnemyDef } from "../combat/battle";
import { BEAST_LOOT, LOOT_BY_ID } from "../data/exploreLoot";
import { ROUTE_AREAS, areaKeyOf } from "../data/exploreZones";
import { GU_GAME, ITEMS } from "../data/guGame";
import { KILLER_MOVES, bookId } from "../data/killerMoves";
import {
  LAIRS, LAIR_BY_ID, LAIR_KING_EYES, LAIR_KING_LOOT_ROLLS, LAIR_KING_MULT, LAIR_RANK_STEP, LAIR_KING_STONES, LAIR_MEMBER_LOOT, LAIR_STAMINA, LAIR_WILD_CAPTURE, LAIR_WILD_GU, type LairDef,
} from "../data/lairs";
import { ROUTE_BEAST_MULT } from "../data/packs";
import { villageOf } from "../data/tide";
import { beastTrait } from "../data/beastTraits";
import { applyWear, cloneGuState, newGu } from "./guSystem";
import { applyMoveUses } from "./killerMoves";
import { applyPathXp } from "./paths";
import { applyPetHp } from "./noDao";
import { groupEnemy, routeScale } from "./packs";
import { randInt } from "./rng";
import { seeded } from "./inheritance";
import type { Character, LairRun, Progress } from "./types";
import { applyBattleHp, dieAndRevive } from "./vitality";
import { rollWildGu } from "./wildGuHost";

const dayKey = (now: number) => new Date(now).toDateString();
const byId = (id: string) => ENEMIES.find((e) => e.id === id)!;
export const newLairState = () => ({ done: {} as Record<string, string>, cleared: [] as string[], run: null as LairRun | null });

/** Sào huyệt ở nơi người chơi đang đứng */
export function lairsHere(c: Character, p: Progress): LairDef[] {
  const home = p.areaKey === areaKeyOf(c);
  return LAIRS.filter((l) => (l.area === "thanh-mao" ? home && villageOf(c.factionId) === "thanh-mao" : l.area === p.areaKey));
}

export function lairBlock(c: Character, p: Progress, l: LairDef, now = Date.now()): string | null {
  if (!lairsHere(c, p).includes(l)) return "Không ở gần sào huyệt này.";
  if (p.rank < l.minRank) return `Cần đạt ${l.minRank} chuyển.`;
  if (p.lair?.run) return "Đang ở trong một sào huyệt.";
  if (p.lair?.done[l.id] === dayKey(now)) return "Hôm nay đã vào rồi — mai quay lại.";
  if (p.travel) return "Đang đi đường — dừng chân trước đã.";
  if (p.activity === "tham-hiem" || p.resumeExplore || p.pendingEvent) return "Đang thám hiểm — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  if (p.stamina < LAIR_STAMINA) return `Cần ${LAIR_STAMINA} thể lực.`;
  return null;
}

export function enterLair(c: Character, p: Progress, id: string, now = Date.now(), rand: () => number = Math.random): Progress {
  const l = LAIR_BY_ID[id];
  if (!l || lairBlock(c, p, l, now)) return p;
  const lair = p.lair ?? newLairState();
  return {
    ...p, stamina: p.stamina - LAIR_STAMINA,
    lair: { ...lair, done: { ...lair.done, [id]: dayKey(now) }, run: { id, floor: 0, fight: 0, seed: Math.floor(rand() * 1e9) } },
    log: [`Tiến vào ${l.name}.`, ...p.log].slice(0, 40),
  };
}

/** Bước hiện tại: tầng thường hay thú vương */
export const isKingStep = (l: LairDef, run: LairRun) => run.floor >= l.floors.length;
export const stepName = (l: LairDef, run: LairRun) =>
  isKingStep(l, run) ? `Thú vương (tầng ${l.floors.length + 1})` : `${l.floors[run.floor].name} (tầng ${run.floor + 1}) · trận ${run.fight + 1}/${l.floors[run.floor].fights}`;

/** Kẻ địch của trận hiện tại (cố định theo seed của lần vào) */
export function lairEnemy(l: LairDef, run: LairRun): EnemyDef {
  const r = seeded(`${run.seed}:${run.floor}:${run.fight}`);
  const mult = ROUTE_AREAS[l.area] ? ROUTE_BEAST_MULT : 1;
  if (!isKingStep(l, run)) {
    const f = l.floors[run.floor];
    const L = byId(f.leader), M = byId(f.member);
    return routeScale(groupEnemy(L, M, randInt(f.size[0], f.size[1], r), Math.max(L.rank, M.rank)), mult);
  }
  const k = l.king;
  const base = byId(k.base);
  const king: EnemyDef = {
    ...base, king: true, name: k.name, rank: k.rank,
    hp: Math.round(base.hp * LAIR_KING_MULT.hp), atk: Math.round(base.atk * LAIR_KING_MULT.atk), def: Math.round(base.def * LAIR_KING_MULT.def),
    reward: [base.reward[0] * LAIR_KING_MULT.reward, base.reward[1] * LAIR_KING_MULT.reward],
  };
  // thú vương chuyển cao hơn loài gốc: tăng tiếp theo số chuyển chênh lệch
  for (let i = base.rank; i < k.rank; i++) { king.hp = Math.round(king.hp * LAIR_RANK_STEP.hp); king.atk = Math.round(king.atk * LAIR_RANK_STEP.atk); king.def = Math.round(king.def * LAIR_RANK_STEP.def); }
  const g = groupEnemy(king, byId(k.guards), randInt(k.size[0], k.size[1], r), k.rank);
  return { ...routeScale(g, mult), king: true, wildGu: rollWildGu(base.id, k.rank, LAIR_WILD_GU, r) };
}

const lootName = (id: string) => LOOT_BY_ID[id]?.name ?? id;
function lootFrom(p: Progress, id: string, times: number, chanceMult: number, rand: () => number, got: Record<string, number>) {
  for (let i = 0; i < times; i++) for (const d of BEAST_LOOT[id] ?? []) if (rand() < Math.min(1, d.chance * chanceMult)) got[d.id] = (got[d.id] ?? 0) + 1;
  void p;
}

export interface LairOutcome { progress: Progress; message: string; ended: boolean }

/** Áp kết quả một trận trong sào huyệt */
export function applyLairFight(p0: Progress, enemy: EnemyDef, r: BattleResult, rand: () => number = Math.random): LairOutcome {
  let p = cloneGuState(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
  p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
  const run = p.lair?.run;
  const l = run ? LAIR_BY_ID[run.id] : undefined;
  if (!run || !l) return { progress: p, message: "", ended: true };
  p.lair = { ...p.lair!, run: null, cleared: [...p.lair!.cleared] };
  if (r.outcome === "death") return { progress: dieAndRevive(p, `bị ${enemy.name} giết trong ${l.name}`, rand, true), message: `Bị ${enemy.name} giết trong ${l.name} — mất sạch đồ mang theo.`, ended: true };
  applyBattleHp(p, r.hpAfter);
  if (r.outcome !== "win") return { progress: p, message: `Không hạ nổi ${enemy.name}, đành rút khỏi ${l.name}.`, ended: true };

  // vật liệu: thủ lĩnh đủ tỉ lệ, mỗi con theo một nửa
  const got: Record<string, number> = {};
  const king = isKingStep(l, run);
  const leaderId = king ? l.king.base : l.floors[run.floor].leader;
  const memberId = king ? l.king.guards : l.floors[run.floor].member;
  lootFrom(p, leaderId, king ? LAIR_KING_LOOT_ROLLS : 1, 1, rand, got);
  lootFrom(p, memberId, enemy.pack?.size ?? 0, LAIR_MEMBER_LOOT, rand, got);
  p.materials = { ...p.materials };
  for (const [id, n] of Object.entries(got)) p.materials[id] = (p.materials[id] ?? 0) + n;
  const parts = Object.entries(got).map(([id, n]) => `${lootName(id)} ×${n}`);

  if (!king) {
    const f = l.floors[run.floor];
    const next: LairRun = run.fight + 1 < f.fights ? { ...run, fight: run.fight + 1 } : { ...run, floor: run.floor + 1, fight: 0 };
    p.lair.run = next;
    return { progress: p, message: `Hạ ${enemy.name}.${parts.length ? " Nhặt: " + parts.join(", ") + "." : ""}`, ended: false };
  }

  // hạ thú vương
  const stones = Math.round(randInt(enemy.reward[0], enemy.reward[1], rand) * LAIR_KING_STONES);
  p.nguyenThach += stones; parts.push(`${stones} nguyên thạch`);
  if (l.king.rank >= 3) { p.materials["mat-bach-thu-vuong"] = (p.materials["mat-bach-thu-vuong"] ?? 0) + LAIR_KING_EYES; parts.push(`Mắt Bách Thú Vương ×${LAIR_KING_EYES}`); }
  if (enemy.wildGu?.length && rand() < LAIR_WILD_CAPTURE) {
    const id = enemy.wildGu[Math.floor(rand() * enemy.wildGu.length)];
    p.gu = [...p.gu, newGu(id, "hoang", p.rank)];
    parts.push(`bắt được dã Cổ ${GU_GAME[id].name}`);
  } else if (enemy.wildGu?.length) parts.push("dã Cổ bay tán loạn, không bắt kịp con nào");
  if (!p.lair.cleared.includes(l.id)) {
    p.lair.cleared.push(l.id);
    const path = beastTrait(l.king.base).path;
    const books = KILLER_MOVES.filter((m) => m.bookPrice && m.minRank <= p.rank && GU_GAME[m.core]?.path === path);
    if (books.length) {
      const b = bookId(books[Math.floor(rand() * books.length)].id);
      p.items = { ...p.items, [b]: (p.items[b] ?? 0) + 1 };
      parts.push(`lần đầu phá sào huyệt: ${ITEMS[b].name}`);
    }
  }
  const msg = `Hạ ${enemy.name}! ${parts.join(", ")}.`;
  p.log = [msg, ...p.log].slice(0, 40);
  return { progress: p, message: msg, ended: true };
}

// ── Đi cùng tổ (phòng trận tổ đội): mỗi người tự trả thể lực, lượt trong ngày; chiến lợi phẩm vào kho tổ ──
/** Bước sau khi thắng một trận thường */
export function nextLairRun(l: LairDef, run: LairRun): LairRun {
  const f = l.floors[run.floor];
  return run.fight + 1 < f.fights ? { ...run, fight: run.fight + 1 } : { ...run, floor: run.floor + 1, fight: 0 };
}
/** Áp một trận đi cùng tổ cho riêng mình (khí huyết, Cổ, chết, bước kế tiếp); không nhặt đồ */
export function applyLairPartyFight(p0: Progress, enemy: EnemyDef, r: BattleResult, rand: () => number = Math.random): LairOutcome {
  let p = cloneGuState(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
  p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
  const run = p.lair?.run;
  const l = run ? LAIR_BY_ID[run.id] : undefined;
  if (!run || !l) return { progress: p, message: "", ended: true };
  p.lair = { ...p.lair!, run: null, cleared: [...p.lair!.cleared] };
  if (r.outcome === "death") return { progress: dieAndRevive(p, `bị ${enemy.name} giết trong ${l.name}`, rand, true), message: `Bị ${enemy.name} giết trong ${l.name} — mất sạch đồ mang theo.`, ended: true };
  applyBattleHp(p, r.hpAfter);
  if (r.outcome !== "win") return { progress: p, message: `Rút khỏi ${l.name}.`, ended: true };
  if (isKingStep(l, run)) {
    if (!p.lair.cleared.includes(l.id)) p.lair.cleared.push(l.id);
    const msg = `Cả tổ hạ ${enemy.name}! Chiến lợi phẩm vào kho tổ, tổ trưởng chia.`;
    p.log = [msg, ...p.log].slice(0, 40);
    return { progress: p, message: msg, ended: true };
  }
  p.lair.run = nextLairRun(l, run);
  p.lair.run.party = run.party;
  return { progress: p, message: `Cả tổ hạ ${enemy.name}.`, ended: false };
}
/**
 * Chiến lợi phẩm một trận thắng đi cùng tổ (chủ phòng tính một lần, vào kho tổ).
 * Như đi một mình; bí kíp lần đầu phá sào huyệt: mỗi người còn sống mà chưa phá một quyển (theo chuyển người đó).
 */
export function lairPartyLoot(l: LairDef, run: LairRun, enemy: EnemyDef, firstClearRanks: number[], rand: () => number = Math.random) {
  const got: Record<string, number> = {};
  const king = isKingStep(l, run);
  lootFrom({} as Progress, king ? l.king.base : l.floors[run.floor].leader, king ? LAIR_KING_LOOT_ROLLS : 1, 1, rand, got);
  lootFrom({} as Progress, king ? l.king.guards : l.floors[run.floor].member, enemy.pack?.size ?? 0, LAIR_MEMBER_LOOT, rand, got);
  if (!king) return { materials: got };
  if (l.king.rank >= 3) got["mat-bach-thu-vuong"] = (got["mat-bach-thu-vuong"] ?? 0) + LAIR_KING_EYES;
  const stones = Math.round(randInt(enemy.reward[0], enemy.reward[1], rand) * LAIR_KING_STONES);
  const gu = enemy.wildGu?.length && rand() < LAIR_WILD_CAPTURE ? [enemy.wildGu[Math.floor(rand() * enemy.wildGu.length)]] : [];
  const items: Record<string, number> = {};
  const path = beastTrait(l.king.base).path;
  for (const rank of firstClearRanks) {
    const books = KILLER_MOVES.filter((m) => m.bookPrice && m.minRank <= rank && GU_GAME[m.core]?.path === path);
    if (!books.length) continue;
    const b = bookId(books[Math.floor(rand() * books.length)].id);
    items[b] = (items[b] ?? 0) + 1;
  }
  return { stones, materials: got, items, gu };
}

/** Rút khỏi sào huyệt (giữ đồ đã nhặt) */
export const leaveLair = (p: Progress): Progress => (p.lair?.run ? { ...p, lair: { ...p.lair, run: null } } : p);
