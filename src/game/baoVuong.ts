// Truyền thừa Bạo Vương — logic thuần. Dữ liệu & số liệu: data/baoVuong.ts. Lịch mở, lối ra dùng chung với cột vàng.
import type { Progress } from "./types";
import type { TrueClaim } from "./tamVuongTrue";
import { seeded } from "./trade";
import { gainPathXp } from "./paths";
import { kvClock } from "./khuyenVuong";
import { newGu } from "./guSystem";
import { GU_GAME } from "../data/guGame";
import { KV_EXIT_EVERY, KV_ROUNDS } from "../data/khuyenVuong";
import {
  BV_CHECKPOINT_HEAL, BV_DOOR_MULT, BV_DOOR_ROUND, BV_EGG_BASE, BV_EGG_SPREAD, BV_EMPRESS_GU_RANK4_FROM, BV_EMPRESS_MULT, BV_EMPRESS_ROUNDS,
  BV_EMPRESS_STONES, BV_ENTRIES_PER_DAY, BV_HP, BV_HP_PRESSURE, BV_IN_TIER, BV_RANK_POWER, BV_SKILL_BASE, BV_SKILL_PER_REALM, BV_STAMINA,
  BV_STONES_PER_ROUND, BV_TACTICS, BV_TIER_MULT, BV_XP_PER_WIN, type BvTactic,
} from "../data/baoVuong";

export interface BvState {
  inside: boolean;
  round: number;
  checkpoint: number;
  /** khí huyết trong truyền thừa (đầy mỗi lần vào) */
  hp: number;
  entryDay: string;
  entries: number;
  seed: number;
  best: number;
  cycle?: number;
  season?: number;
  /** chân truyền vòng 100 (game/tamVuongTrue.ts) */
  claim?: TrueClaim;
}
export const newBvState = (): BvState => ({ inside: false, round: 0, checkpoint: 0, hp: BV_HP, entryDay: "", entries: 0, seed: 0, best: 0 });
const vnDay = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
const tierOf = (round: number) => Math.floor((round - 1) / 10);

/** Sức phá gốc của người chơi */
export function bvPower(p: Progress) {
  return BV_RANK_POWER ** (p.rank - 1) * (BV_SKILL_BASE + BV_SKILL_PER_REALM * (p.paths?.realm?.viem ?? 0));
}
export const isEmpress = (round: number) => BV_EMPRESS_ROUNDS.includes(round);
/** Sức trung bình của bầy Đản nhân (hoặc cửa đá) ở vòng `round` */
export function eggPower(round: number) {
  const t = tierOf(round);
  const base = BV_EGG_BASE * BV_TIER_MULT ** t * (1 + BV_IN_TIER * (round - 1 - 10 * t));
  return base * (isEmpress(round) ? BV_EMPRESS_MULT : round === BV_DOOR_ROUND ? BV_DOOR_MULT : 1);
}
const gauss = (rand: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
const pressure = (p: Progress, round: number, t: BvTactic) =>
  Math.min(BV_HP_PRESSURE[1], Math.max(BV_HP_PRESSURE[0], eggPower(round) / (bvPower(p) * BV_TACTICS[t].mult)));
function fight(p: Progress, round: number, t: BvTactic, rand: () => number) {
  const a = BV_TACTICS[t];
  const me = bvPower(p) * Math.max(0.05, a.mult * (1 + a.spread * gauss(rand)));
  const foe = eggPower(round) * Math.max(0.05, 1 + BV_EGG_SPREAD * gauss(rand));
  const win = me > foe;
  const hp = (win ? a.hpWin : a.hpLose) * pressure(p, round, t);
  return { win, me, foe, hp };
}
/** Ước lượng cửa thắng và khí huyết mất (để giao diện hiện) */
export function bvOdds(p: Progress, round: number, t: BvTactic) {
  const r = seeded(`bv:${round}:${t}`);
  let w = 0; const n = 400;
  for (let i = 0; i < n; i++) if (fight(p, round, t, r).win) w++;
  const pr = pressure(p, round, t);
  return { win: w / n, hpWin: BV_TACTICS[t].hpWin * pr, hpLose: BV_TACTICS[t].hpLose * pr };
}

export interface BvRound { win: boolean; me: number; foe: number; hp: number; out: boolean; stones: number; gu: string | null }
/** Đánh vòng kế tiếp. Thua: mất khí huyết, ở lại vòng đó. Khí huyết về 0 (kể cả khi thắng): bị đẩy ra, làm lại từ vòng 1. */
export function bvRound(p0: Progress, t: BvTactic, rand: () => number = Math.random): { progress: Progress; result: BvRound } {
  const s0 = p0.baoVuong;
  const round = s0.round + 1;
  const f = fight(p0, round, t, rand);
  const hp = s0.hp - f.hp;
  const res: BvRound = { ...f, hp: f.hp, out: hp <= 0, stones: 0, gu: null };
  if (hp <= 0) return { progress: { ...p0, baoVuong: { ...s0, inside: false, round: 0, checkpoint: 0, hp: BV_HP } }, result: res };
  if (!f.win) return { progress: { ...p0, baoVuong: { ...s0, hp } }, result: res };
  const p: Progress = { ...p0 };
  res.stones = round * BV_STONES_PER_ROUND;
  if (isEmpress(round)) {
    res.stones += BV_EMPRESS_STONES * (tierOf(round) + 1);
    const rank = round >= BV_EMPRESS_GU_RANK4_FROM ? 4 : 3;
    const pool = Object.values(GU_GAME).filter((g) => g.rank === rank && g.path === "viem");
    if (pool.length) {
      const g = pool[Math.floor(rand() * pool.length)];
      res.gu = g.id;
      p.gu = [...p.gu, newGu(g.id, "hoang", p.rank)];
    }
  }
  p.nguyenThach += res.stones;
  gainPathXp(p, "viem", BV_XP_PER_WIN, false);
  const healed = round % KV_EXIT_EVERY === 0 ? Math.min(BV_HP, hp + BV_CHECKPOINT_HEAL) : hp;
  // vòng 100 — phá nổ cửa đá: chờ kho chung chốt ai nhận chân truyền (Tuyền Noãn Cổ)
  p.baoVuong = { ...s0, hp: healed, round, best: Math.max(s0.best, round), ...(round === BV_DOOR_ROUND && !s0.claim ? { claim: "cho" as const } : {}) };
  return { progress: p, result: res };
}

// ── Vào / ra (giống cột vàng) ──
export function bvEnterBlock(p: Progress, now = Date.now()): string | null {
  const s = p.baoVuong;
  if (!kvClock(now).open) return "Truyền thừa đang đóng — chờ đợt mở sau.";
  if (s.inside) return "Đang ở trong cột đỏ.";
  if (p.khuyenVuong?.inside) return "Đang ở trong cột vàng.";
  if (p.tinVuong?.inside) return "Đang ở trong cột lam.";
  if (p.areaKey !== "tam-xoa") return "Phải tới Tam Xoa sơn.";
  if (!p.gu.some((g) => g.defId === "exploding-egg-gu" && g.refined)) return "Phải có Bạo Đản Cổ (đã luyện hóa) mới vào được cột đỏ.";
  if (s.round >= KV_ROUNDS && s.season === kvClock(now).season) return "Đã qua đủ 100 vòng mùa này.";
  if (p.injured) return "Đang trọng thương.";
  if (p.travel) return "Đang đi đường.";
  if (p.activity === "tham-hiem" || p.resumeExplore || p.pendingEvent) return "Đang thám hiểm.";
  if ((p.stamina ?? 0) < BV_STAMINA) return `Cần ${BV_STAMINA} thể lực.`;
  if (s.entryDay === vnDay(now) && s.entries >= BV_ENTRIES_PER_DAY) return "Hôm nay đã vào cột đỏ rồi.";
  return null;
}
export function bvEnter(p: Progress, now = Date.now(), rand: () => number = Math.random): Progress {
  const s = p.baoVuong;
  const day = vnDay(now);
  const clock = kvClock(now);
  const s0 = s.season === clock.season ? s : { ...newBvState(), entryDay: s.entryDay, entries: s.entries };
  return {
    ...p, stamina: p.stamina - BV_STAMINA,
    baoVuong: {
      ...s0, inside: true, round: s0.checkpoint, hp: BV_HP, seed: Math.floor(rand() * 1e9), cycle: clock.cycle, season: clock.season,
      entries: s0.entryDay === day ? s0.entries + 1 : 1, entryDay: day,
    },
  };
}
export const bvCanExit = (s: BvState, now = Date.now()) => s.inside && ((s.round > 0 && s.round % KV_EXIT_EVERY === 0) || !kvClock(now).open);
export const bvMustLeave = (s: BvState, now = Date.now()) => s.inside && (!kvClock(now).open || (s.cycle != null && s.cycle !== kvClock(now).cycle));
export function bvExit(p: Progress): Progress {
  const s = p.baoVuong;
  const cp = Math.floor(s.round / KV_EXIT_EVERY) * KV_EXIT_EVERY;
  return { ...p, baoVuong: { ...s, inside: false, checkpoint: cp, round: cp } };
}
export { BV_ENTRIES_PER_DAY };
