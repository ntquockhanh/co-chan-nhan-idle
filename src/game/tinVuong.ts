// Truyền thừa Tín Vương — logic thuần. Dữ liệu & số liệu: data/tinVuong.ts. Lịch mở, lối ra, bảng xếp hạng dùng chung với cột vàng.
import type { Progress } from "./types";
import { seeded } from "./trade";
import { gainPathXp } from "./paths";
import { kvClock } from "./khuyenVuong";
import { remnantGaps } from "./fusionSim";
import type { TrueClaim } from "./tamVuongTrue";
import { GU_GAME, RECIPES } from "../data/guGame";
import { KV_EXIT_EVERY, KV_ROUNDS } from "../data/khuyenVuong";
import {
  TV_APPROACH, TV_ENTRIES_PER_DAY, TV_FLATTER_CAUGHT, TV_FLATTER_CAUGHT_MULT, TV_FLATTER_MULT, TV_FLATTER_UNTIL, TV_IN_TIER, TV_MAO_BASE,
  TV_MAO_SPREAD, TV_MAT_BONUS, TV_MATS_PER_WIN, TV_MAX_INVEST, TV_MAX_INVEST_PER_TIER, TV_MILESTONE_STONES, TV_RANK_POWER, TV_REWARD_FROM, TV_SKILL_BASE,
  TV_SKILL_PER_REALM, TV_STAMINA, TV_START_MATS, TV_STONES_PER_ROUND, TV_TASK_RANK, TV_TIER_MULT, TV_XP_PER_WIN,
  type TvApproach,
} from "../data/tinVuong";

export interface TvState {
  inside: boolean;
  round: number;
  checkpoint: number;
  /** vật liệu luyện Cổ tích lũy trong truyền thừa */
  mats: number;
  entryDay: string;
  entries: number;
  seed: number;
  best: number;
  cycle?: number;
  season?: number;
  /** chân truyền vòng 100 (game/tamVuongTrue.ts) */
  claim?: TrueClaim;
}
export const newTvState = (): TvState => ({ inside: false, round: 0, checkpoint: 0, mats: 0, entryDay: "", entries: 0, seed: 0, best: 0 });
const vnDay = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
const tierOf = (round: number) => Math.floor((round - 1) / 10);

/** Sức luyện Cổ gốc của người chơi (chưa tính vật liệu, cách luyện) */
export function tvPower(p: Progress) {
  return TV_RANK_POWER ** (p.rank - 1) * (TV_SKILL_BASE + TV_SKILL_PER_REALM * (p.paths?.realm?.luyen ?? 0));
}
/** Sức trung bình của mao nhân ở vòng `round` */
export function maoPower(round: number) {
  const t = tierOf(round);
  return TV_MAO_BASE * TV_TIER_MULT ** t * (1 + TV_IN_TIER * (round - 1 - 10 * t));
}
/** Vật liệu tối đa bỏ vào một vòng */
export const tvMaxInvest = (round: number) => TV_MAX_INVEST + TV_MAX_INVEST_PER_TIER * tierOf(round);
export const taskRank = (round: number) => TV_TASK_RANK[tierOf(round)];
/** Đề vòng `round`: Cổ phải luyện (tên lấy ngẫu nhiên theo chuyển, cố định theo lần vào) */
export function tvTask(s: TvState, round: number) {
  const rank = taskRank(round);
  const pool = Object.values(GU_GAME).filter((g) => g.rank === rank);
  const g = pool[Math.floor(seeded(`tv:${s.seed}:${round}`)() * pool.length)];
  return { rank, name: g?.name ?? `Cổ ${rank} chuyển`, mao: maoPower(round) };
}
/** Người chơi ước lượng cửa thắng (để giao diện hiện) */
export function tvOdds(p: Progress, round: number, invest: number, approach: TvApproach, flatter: boolean) {
  const r = seeded(`odds:${round}:${invest}:${approach}:${flatter}`);
  let w = 0; const n = 400;
  for (let i = 0; i < n; i++) if (duel(p, round, invest, approach, flatter, r).win) w++;
  return w / n;
}
/** Phân phối chuẩn gần đúng (Box–Muller) */
const gauss = (rand: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
function duel(p: Progress, round: number, invest: number, approach: TvApproach, flatter: boolean, rand: () => number) {
  if (taskRank(round) > p.rank) return { win: false, me: 0, mao: 1, caught: false, tooHigh: true };
  const a = TV_APPROACH[approach];
  const me = tvPower(p) * (1 + TV_MAT_BONUS * invest) * Math.max(0.05, a.mean * (1 + a.spread * gauss(rand)));
  let maoMult = 1, caught = false;
  if (flatter && round <= TV_FLATTER_UNTIL) { caught = rand() < TV_FLATTER_CAUGHT; maoMult = caught ? TV_FLATTER_CAUGHT_MULT : TV_FLATTER_MULT; }
  const mao = maoPower(round) * maoMult * Math.max(0.05, 1 + TV_MAO_SPREAD * gauss(rand));
  return { win: me > mao, me, mao, caught, tooHigh: false };
}

export interface TvRound { win: boolean; me: number; mao: number; caught: boolean; tooHigh: boolean; mats: number; stones: number; recipe: string | null }
/** Đấu luyện vòng tiếp theo. Thua: bị đẩy khỏi truyền thừa, mất vật liệu tích lũy, làm lại từ vòng 1. */
export function tvRound(p0: Progress, invest: number, approach: TvApproach, flatter: boolean, rand: () => number = Math.random): { progress: Progress; result: TvRound } {
  const s0 = p0.tinVuong;
  const round = s0.round + 1;
  const use = Math.max(0, Math.min(tvMaxInvest(round), Math.floor(invest), s0.mats));
  const d = duel(p0, round, use, approach, flatter, rand);
  const res: TvRound = { ...d, mats: 0, stones: 0, recipe: null };
  if (!d.win) {
    return { progress: { ...p0, tinVuong: { ...s0, inside: false, round: 0, checkpoint: 0, mats: 0 } }, result: res };
  }
  const t = tierOf(round);
  let p: Progress = { ...p0 };
  res.mats = TV_MATS_PER_WIN + t;
  res.stones = round * TV_STONES_PER_ROUND;
  // từ vòng 40: mỗi mốc 10 vòng có thưởng lớn — một cổ phương tứ chuyển chưa biết + nguyên thạch
  if (round >= TV_REWARD_FROM && round % 10 === 0) {
    res.stones += TV_MILESTONE_STONES * (t + 1);
    const unknown = RECIPES.filter((r) => r.minRank >= 4 && !p.knownRecipes.includes(r.id));
    if (unknown.length) {
      const r = unknown[Math.floor(rand() * unknown.length)];
      res.recipe = r.id;
      p.knownRecipes = [...p.knownRecipes, r.id];
      p.recipeGaps = { ...p.recipeGaps, [r.id]: remnantGaps(r, rand) }; // cổ phương tàn: thiếu một số bước
    }
  }
  p.nguyenThach += res.stones;
  gainPathXp(p, "luyen", TV_XP_PER_WIN, false);
  // vòng 100: chờ kho chung chốt ai nhận chân truyền (Bách Chiến Bất Bại Cổ)
  p.tinVuong = { ...s0, mats: s0.mats - use + res.mats, round, best: Math.max(s0.best, round), ...(round === KV_ROUNDS && !s0.claim ? { claim: "cho" as const } : {}) };
  return { progress: p, result: res };
}

// ── Vào / ra (giống cột vàng) ──
export function tvEnterBlock(p: Progress, now = Date.now()): string | null {
  const s = p.tinVuong;
  if (!kvClock(now).open) return "Truyền thừa đang đóng — chờ đợt mở sau.";
  if (s.inside) return "Đang ở trong cột lam.";
  if (p.khuyenVuong?.inside) return "Đang ở trong cột vàng.";
  if (p.areaKey !== "tam-xoa") return "Phải tới Tam Xoa sơn.";
  if (!p.gu.some((g) => g.defId === "paper-crane-gu" && g.refined)) return "Phải có Chỉ Hạc Cổ (đã luyện hóa) mới vào được cột lam.";
  if (s.round >= KV_ROUNDS && s.season === kvClock(now).season) return "Đã qua đủ 100 vòng mùa này.";
  if (p.injured) return "Đang trọng thương.";
  if (p.travel) return "Đang đi đường.";
  if (p.activity === "tham-hiem" || p.resumeExplore || p.pendingEvent) return "Đang thám hiểm.";
  if ((p.stamina ?? 0) < TV_STAMINA) return `Cần ${TV_STAMINA} thể lực.`;
  if (s.entryDay === vnDay(now) && s.entries >= TV_ENTRIES_PER_DAY) return "Hôm nay đã vào cột lam rồi.";
  return null;
}
export function tvEnter(p: Progress, now = Date.now(), rand: () => number = Math.random): Progress {
  const s = p.tinVuong;
  const day = vnDay(now);
  const clock = kvClock(now);
  // sang mùa mới: truyền thừa làm mới — vật liệu, tiến độ về 0
  const s0 = s.season === clock.season ? s : { ...newTvState(), entryDay: s.entryDay, entries: s.entries };
  const fresh = s0.round === 0 && s0.checkpoint === 0;
  return {
    ...p, stamina: p.stamina - TV_STAMINA,
    tinVuong: {
      ...s0, inside: true, round: s0.checkpoint, seed: Math.floor(rand() * 1e9), cycle: clock.cycle, season: clock.season,
      mats: fresh ? TV_START_MATS : s0.mats, entries: s0.entryDay === day ? s0.entries + 1 : 1, entryDay: day,
    },
  };
}
export const tvCanExit = (s: TvState, now = Date.now()) => s.inside && ((s.round > 0 && s.round % KV_EXIT_EVERY === 0) || !kvClock(now).open);
export const tvMustLeave = (s: TvState, now = Date.now()) => s.inside && (!kvClock(now).open || (s.cycle != null && s.cycle !== kvClock(now).cycle));
export function tvExit(p: Progress): Progress {
  const s = p.tinVuong;
  const cp = Math.floor(s.round / KV_EXIT_EVERY) * KV_EXIT_EVERY;
  return { ...p, tinVuong: { ...s, inside: false, checkpoint: cp, round: cp } };
}
export { TV_ENTRIES_PER_DAY };
