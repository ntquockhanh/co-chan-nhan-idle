// Truyền thừa Khuyển Vương — logic thuần (nhận Progress / now / rand, trả bản mới). Dữ liệu & số liệu: data/khuyenVuong.ts.
import type { TrueClaim } from "./tamVuongTrue";
import type { Progress } from "./types";
import { maxTamLuc } from "./noDao";
import type { Doc, WorldStore } from "./worldStore";
import { seeded } from "./trade";
import {
  CAU_DAM_RANGE, CUC_THU_KING_HIDE, CUC_THU_TEAM_BONUS, CUC_THU_TEAM_MIN, DOG_BREEDS, DOG_FEAR_MORALE, DOGS_PER_TAM_LUC, FORMATIONS,
  KING_FALL_MORALE, KING_FEAR, KING_MORALE, KING_MULT, KV_BASE_COUNT, KV_CAPTURE, KV_CYCLE_DAYS, KV_ENEMY_KING, KV_ENTRIES_PER_DAY, KV_EPOCH,
  KV_COMMAND_BASE, KV_COMMAND_PER_REALM, KV_ENEMY_MORALE, KV_EXIT_EVERY, KV_GROWTH_FIRST, KV_IN_TIER, KV_MAX_TICKS, KV_NK_EVERY, KV_OPEN_DAYS, KV_ROUNDS, KV_SEASON_CYCLES, KV_STAMINA, KV_START_DOGS, KV_STONES_PER_ROUND,
  KV_TIER_MULT, NO_KHUYEN_CAP, VAY_MIN_RATIO, VAY_WEAK,
  type DogBreed, type Formation, type KingTier, type KvReward,
} from "../data/khuyenVuong";

export interface KvKing { breed: DogBreed; tier: KingTier }
export interface KvState {
  inside: boolean;
  /** vòng đã qua (0–100) */
  round: number;
  /** mốc đã lưu (lần sau vào tiếp từ đây) */
  checkpoint: number;
  dogs: Partial<Record<DogBreed, number>>;
  kings: KvKing[];
  /** Nô Khuyển Cổ nhận trong truyền thừa, theo chuyển (không tính con dùng để vào) */
  noKhuyen: Record<number, number>;
  /** Cẩu Đảm Cổ chuyển cao nhất đang có (0 = chưa) */
  cauDam: number;
  /** đợt mở đã vào gần nhất + số lần vào ngày hôm đó */
  entryDay: string;
  entries: number;
  /** hạt giống bầy chó mỗi vòng của lần vào này */
  seed: number;
  best: number;
  /** đợt mở lúc vào (đợt đóng mà còn bên trong thì tự ra ở mốc đã lưu) */
  cycle?: number;
  /** mùa truyền thừa của tiến độ này (sang mùa mới thì làm lại) */
  season?: number;
  /** chân truyền vòng 100 (game/tamVuongTrue.ts) */
  claim?: TrueClaim;
}
export const newKvState = (): KvState => ({ inside: false, round: 0, checkpoint: 0, dogs: {}, kings: [], noKhuyen: {}, cauDam: 0, entryDay: "", entries: 0, seed: 0, best: 0 });

// ── Lịch mở chung ──
const DAY = 86_400_000;
export function kvClock(now = Date.now()) {
  const since = now - KV_EPOCH;
  const cycle = Math.floor(since / (KV_CYCLE_DAYS * DAY));
  const inCycle = since - cycle * KV_CYCLE_DAYS * DAY;
  const open = inCycle < KV_OPEN_DAYS * DAY;
  const start = KV_EPOCH + cycle * KV_CYCLE_DAYS * DAY;
  const season = Math.floor(cycle / KV_SEASON_CYCLES);
  return {
    cycle, season, wave: cycle - season * KV_SEASON_CYCLES + 1, open, closesAt: start + KV_OPEN_DAYS * DAY, opensAt: open ? start : start + KV_CYCLE_DAYS * DAY,
    seasonEnds: KV_EPOCH + (season + 1) * KV_SEASON_CYCLES * KV_CYCLE_DAYS * DAY,
  };
}
/** Ngày (giờ Việt Nam) để đếm lượt vào mỗi ngày */
const vnDay = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10);

// ── Sức chứa / sĩ khí ──
/** Nô Khuyển Cổ dùng được (không cao hơn chuyển người chơi); con nhất chuyển dùng để vào cũng tính */
export function usableNoKhuyen(p: Progress, s: KvState): Record<number, number> {
  const out: Record<number, number> = { 1: 1 };
  for (const [r, n] of Object.entries(s.noKhuyen)) if (Number(r) <= p.rank) out[Number(r)] = (out[Number(r)] ?? 0) + n;
  return out;
}
export function dogCap(p: Progress, s: KvState) {
  let n = 0; for (const [r, k] of Object.entries(usableNoKhuyen(p, s))) n += k * NO_KHUYEN_CAP[Number(r)].dogs;
  return n;
}
/** Ô thú vương theo bậc (mỗi Nô Khuyển nhị chuyển trở lên giữ một thú vương bậc tương ứng hoặc thấp hơn) */
export function kingSlots(p: Progress, s: KvState): KingTier[] {
  const out: KingTier[] = [];
  for (const [r, k] of Object.entries(usableNoKhuyen(p, s))) { const t = NO_KHUYEN_CAP[Number(r)].king; if (t) for (let i = 0; i < k; i++) out.push(t); }
  return out.sort((a, b) => b - a);
}
/** Đủ ô Nô Khuyển cho các thú vương này không (ghép thú vương bậc cao với ô bậc cao) */
export function canHold(slots: KingTier[], tiers: KingTier[]) {
  const t = [...tiers].sort((a, b) => b - a);
  return t.length <= slots.length && t.every((x, i) => x <= slots[i]);
}
export const dogCount = (s: KvState) => Object.values(s.dogs).reduce((a, b) => a + (b ?? 0), 0);
/** Sĩ khí bầy chó của ta: chó trong tầm tâm lực / Cẩu Đảm đánh đủ sức, còn lại sợ hãi */
export function kvMorale(p: Progress, s: KvState, total = dogCount(s)) {
  if (!total) return 1;
  const controlled = maxTamLuc(p) * DOGS_PER_TAM_LUC * p.rank;
  const brave = s.cauDam && s.cauDam <= p.rank ? CAU_DAM_RANGE[s.cauDam] ?? 0 : 0;
  const full = Math.min(total, controlled + brave);
  return (full + (total - full) * DOG_FEAR_MORALE) / total;
}

/** Hệ số chỉ huy theo cảnh giới Nô đạo */
export const kvCommand = (p: Progress) => KV_COMMAND_BASE + KV_COMMAND_PER_REALM * (p.paths?.realm?.no ?? 0);

// ── Bầy địch mỗi vòng ──
export interface KvOffer { breed: DogBreed; count: number; king: KingTier | 0; reward: KvReward }
export const kvTier = (round: number) => Math.floor((round - 1) / 10);
export function enemyCount(round: number) {
  if (round <= 10) return Math.round(KV_BASE_COUNT * KV_GROWTH_FIRST ** (round - 1));
  const t = kvTier(round);
  return Math.round(60 * KV_TIER_MULT ** t / 1.5 * (1 + KV_IN_TIER * (round - 1 - 10 * t)));
}
export function enemyKing(round: number): KingTier | 0 {
  let k: KingTier | 0 = 0; for (const [from, t] of KV_ENEMY_KING) if (round >= from) k = t;
  return k;
}
/** Chuyển Nô Khuyển / Cẩu Đảm thưởng theo bậc 10 vòng */
const NK_RANK = [1, 2, 2, 3, 3, 3, 4, 4, 4, 5];
const CD_RANK = [0, 0, 2, 3, 3, 4, 4, 4, 5, 5];
const BREEDS = Object.keys(DOG_BREEDS) as DogBreed[];
/** Hai bầy cho chọn ở vòng `round` (cố định theo hạt giống lần vào) */
export function kvOffers(s: KvState, round: number): KvOffer[] {
  const rand = seeded(`kv:${s.seed}:${round}`);
  const t = kvTier(round);
  const base = enemyCount(round);
  const mk = (reward: KvReward): KvOffer => ({ breed: BREEDS[Math.floor(rand() * BREEDS.length)], count: Math.max(1, Math.round(base * (0.85 + rand() * 0.3))), king: enemyKing(round), reward });
  const second: KvReward = CD_RANK[t] && rand() < 0.35 ? { kind: "cau-dam", rank: CD_RANK[t] } : { kind: "stones", n: round * KV_STONES_PER_ROUND * 3 };
  const first: KvReward = t === 0 || round % KV_NK_EVERY === 0 ? { kind: "no-khuyen", rank: NK_RANK[t], n: t === 0 ? 2 : 1 } : { kind: "stones", n: round * KV_STONES_PER_ROUND * 2 };
  return [mk(first), mk(second)];
}

// ── Giao tranh ──
interface Side { stacks: { breed: DogBreed; hp: number; max: number }[]; kings: { breed: DogBreed; tier: KingTier; hp: number }[]; morale: number; hidden?: boolean }
const sideHp = (s: Side) => s.stacks.reduce((a, x) => a + x.hp, 0) + s.kings.reduce((a, k) => a + k.hp, 0);
function sideAtk(s: Side) {
  let a = 0;
  for (const x of s.stacks) {
    const n = Math.ceil(x.hp / DOG_BREEDS[x.breed].hp);
    a += n * DOG_BREEDS[x.breed].atk * (x.breed === "cuc-thu" && n >= CUC_THU_TEAM_MIN ? 1 + CUC_THU_TEAM_BONUS : 1);
  }
  for (const k of s.kings) if (k.hp > 0) a += DOG_BREEDS[k.breed].atk * KING_MULT[k.tier].atk;
  return a * Math.max(0.1, s.morale + (s.kings.some((k) => k.hp > 0) ? KING_MORALE : 0));
}
function hit(s: Side, dmg: number) {
  const dogs = s.stacks.reduce((a, x) => a + x.hp, 0);
  const startDogs = s.stacks.reduce((a, x) => a + x.max, 0);
  const kingsOpen = !s.hidden || dogs < startDogs * CUC_THU_KING_HIDE;
  const kingHp = kingsOpen ? s.kings.reduce((a, k) => a + k.hp, 0) : 0;
  const pool = dogs + kingHp;
  if (pool <= 0) return;
  for (const x of s.stacks) x.hp = Math.max(0, x.hp - dmg * (x.hp / pool));
  if (kingsOpen) for (const k of s.kings) {
    const was = k.hp > 0;
    k.hp = Math.max(0, k.hp - dmg * (k.hp / pool));
    if (was && k.hp <= 0) s.morale -= KING_FALL_MORALE;
  }
}
export interface KvFight { win: boolean; lost: Partial<Record<DogBreed, number>>; kingsLost: number; captured: number; capturedKing: boolean; reward: KvReward | null; ticks: number }

/** Đánh vòng tiếp theo với bầy thứ `pick`. Thua: bị đẩy khỏi truyền thừa, mất cả bầy, tiến độ về 0 (giữ Cổ đã nhận). */
export function kvFight(p0: Progress, pick: number, formation: Formation, rand: () => number = Math.random): { progress: Progress; fight: KvFight } {
  const s0 = p0.khuyenVuong;
  const round = s0.round + 1;
  const offer = kvOffers(s0, round)[pick];
  const total = dogCount(s0);
  const me: Side = {
    stacks: BREEDS.filter((b) => s0.dogs[b]).map((b) => ({ breed: b, hp: s0.dogs[b]! * DOG_BREEDS[b].hp, max: s0.dogs[b]! * DOG_BREEDS[b].hp })),
    kings: s0.kings.map((k) => ({ ...k, hp: DOG_BREEDS[k.breed].hp * KING_MULT[k.tier].hp })), morale: kvMorale(p0, s0, total),
  };
  const foe: Side = {
    stacks: [{ breed: offer.breed, hp: offer.count * DOG_BREEDS[offer.breed].hp, max: offer.count * DOG_BREEDS[offer.breed].hp }],
    kings: offer.king ? [{ breed: offer.breed, tier: offer.king, hp: DOG_BREEDS[offer.breed].hp * KING_MULT[offer.king].hp }] : [],
    morale: KV_ENEMY_MORALE, hidden: offer.breed === "cuc-thu",
  };
  const myTop = Math.max(0, ...s0.kings.map((k) => k.tier));
  if (offer.king > myTop) me.morale = Math.max(0.1, me.morale - KING_FEAR * (offer.king - myTop));
  const f = FORMATIONS[formation];
  const myAtkMult = kvCommand(p0) * (formation === "vay" ? (total >= offer.count * VAY_MIN_RATIO ? f.atk : VAY_WEAK) : f.atk);
  const h0Me = sideHp(me), h0Foe = sideHp(foe);
  let ticks = 0;
  for (; ticks < KV_MAX_TICKS && sideHp(me) > 0 && sideHp(foe) > 0; ticks++) {
    const a = sideAtk(me) * myAtkMult * (0.9 + rand() * 0.2);
    const b = sideAtk(foe) * f.taken * (0.9 + rand() * 0.2);
    hit(foe, a); hit(me, b);
  }
  const win = sideHp(foe) <= 0 || (sideHp(me) > 0 && sideHp(me) / h0Me > sideHp(foe) / h0Foe);
  const s: KvState = { ...s0, dogs: { ...s0.dogs }, kings: [...s0.kings], noKhuyen: { ...s0.noKhuyen } };
  const lost: Partial<Record<DogBreed, number>> = {};
  for (const x of me.stacks) { const left = Math.ceil(x.hp / DOG_BREEDS[x.breed].hp); lost[x.breed] = (s0.dogs[x.breed] ?? 0) - left; s.dogs[x.breed] = left; }
  const kingsLeft = me.kings.filter((k) => k.hp > 0).map(({ breed, tier }) => ({ breed, tier }));
  const kingsLost = s0.kings.length - kingsLeft.length;
  s.kings = kingsLeft;
  let p: Progress = { ...p0 };
  const fight: KvFight = { win, lost, kingsLost, captured: 0, capturedKing: false, reward: null, ticks };
  if (!win) {
    // thua: bị đẩy ra, mất bầy, làm lại từ vòng 1 (Cổ đã nhận vẫn giữ)
    p.khuyenVuong = { ...s, inside: false, round: 0, checkpoint: 0, dogs: {}, kings: [] };
    return { progress: p, fight };
  }
  // thắng: nô dịch một phần bầy địch (trong sức chứa), thú vương nếu còn ô
  const free = Math.max(0, dogCap(p0, s) - dogCount(s));
  const cap = Math.min(free, Math.floor(offer.count * KV_CAPTURE));
  s.dogs[offer.breed] = (s.dogs[offer.breed] ?? 0) + cap; fight.captured = cap;
  if (offer.king) {
    if (canHold(kingSlots(p0, s), [...s.kings.map((k) => k.tier), offer.king])) { s.kings.push({ breed: offer.breed, tier: offer.king }); fight.capturedKing = true; }
  }
  const rw = offer.reward; fight.reward = rw;
  if (rw.kind === "no-khuyen") s.noKhuyen[rw.rank] = (s.noKhuyen[rw.rank] ?? 0) + rw.n;
  if (rw.kind === "cau-dam") s.cauDam = Math.max(s.cauDam, rw.rank);
  const stones = round * KV_STONES_PER_ROUND + (rw.kind === "stones" ? rw.n : 0);
  s.round = round; s.best = Math.max(s.best, round);
  if (round >= KV_ROUNDS && !s.claim) s.claim = "cho"; // chờ kho chung chốt ai nhận chân truyền (khuyển hoàng)
  p = { ...p, nguyenThach: p.nguyenThach + stones, khuyenVuong: s };
  return { progress: p, fight };
}

// ── Vào / ra ──
export function kvEnterBlock(p: Progress, now = Date.now()): string | null {
  const s = p.khuyenVuong;
  if (!kvClock(now).open) return "Truyền thừa đang đóng — chờ đợt mở sau.";
  if (s.inside) return "Đang ở trong truyền thừa.";
  if (p.tinVuong?.inside) return "Đang ở trong cột lam.";
  if (p.areaKey !== "tam-xoa") return "Phải tới Tam Xoa sơn.";
  if (!p.gu.some((g) => g.defId === "dog-enslave-gu" && g.refined)) return "Phải luyện hóa Nô Khuyển Cổ nhất chuyển mới vào được cột vàng.";
  if (s.round >= KV_ROUNDS && s.season === kvClock(now).season) return "Đã qua đủ 100 vòng mùa này.";
  if (p.injured) return "Đang trọng thương.";
  if (p.travel) return "Đang đi đường.";
  if (p.activity === "tham-hiem" || p.resumeExplore || p.pendingEvent) return "Đang thám hiểm.";
  if ((p.stamina ?? 0) < KV_STAMINA) return `Cần ${KV_STAMINA} thể lực.`;
  if (s.entryDay === vnDay(now) && s.entries >= KV_ENTRIES_PER_DAY) return "Hôm nay đã vào rồi — thiên lực không cho vào lại.";
  return null;
}
export function kvEnter(p: Progress, now = Date.now(), rand: () => number = Math.random): Progress {
  const s = p.khuyenVuong;
  const day = vnDay(now);
  const clock = kvClock(now);
  // sang mùa mới: truyền thừa làm mới — bầy chó, Cổ nhận bên trong, tiến độ, kỷ lục mùa về 0
  const s0 = s.season === clock.season ? s : { ...newKvState(), entryDay: s.entryDay, entries: s.entries };
  const fresh = s0.round === 0 && dogCount(s0) === 0;
  return {
    ...p, stamina: p.stamina - KV_STAMINA,
    khuyenVuong: {
      ...s0, inside: true, round: s0.checkpoint, seed: Math.floor(rand() * 1e9), cycle: clock.cycle, season: clock.season,
      dogs: fresh ? { "loi-van": KV_START_DOGS } : s0.dogs,
      entries: s0.entryDay === day ? s0.entries + 1 : 1, entryDay: day,
    },
  };
}
/** Lối ra chỉ mở sau mỗi KV_EXIT_EVERY vòng (hoặc khi truyền thừa đóng) */
export const kvCanExit = (s: KvState, now = Date.now()) => s.inside && ((s.round > 0 && s.round % KV_EXIT_EVERY === 0) || !kvClock(now).open);
/** Còn ở trong mà đợt đã đóng / đã sang đợt khác: bị thiên lực đưa ra (về mốc đã lưu) */
export const kvMustLeave = (s: KvState, now = Date.now()) => s.inside && (!kvClock(now).open || (s.cycle != null && s.cycle !== kvClock(now).cycle));
export function kvExit(p: Progress): Progress {
  const s = p.khuyenVuong;
  const cp = Math.floor(s.round / KV_EXIT_EVERY) * KV_EXIT_EVERY;
  return { ...p, khuyenVuong: { ...s, inside: false, checkpoint: cp, round: cp } };
}

// ── Bảng xếp hạng chung (kho chung, bộ "tamvuong", mỗi đợt một tài liệu) — người qua vòng 100 đầu tiên lấy chân truyền, cột tắt ──
export interface KvBoard { id: string; season: number; best: Record<string, { name: string; round: number; at: number }>; claimedBy?: { tag: string; name: string; at: number } }
/** Cột: "khuyen" (vàng), "tin" (lam), "bao" (đỏ) */
export type Pillar = "khuyen" | "tin" | "bao";
/** Bảng xếp hạng theo mùa */
export const kvBoardId = (season: number, pillar: Pillar = "khuyen") => `${pillar}-mua-${season}`;
export async function kvReport(store: WorldStore, season: number, tag: string, name: string, round: number, now = Date.now(), pillar: Pillar = "khuyen") {
  return store.mutate("tamvuong", kvBoardId(season, pillar), (prev) => {
    const b = (prev as unknown as KvBoard | null) ?? { id: kvBoardId(season, pillar), season, best: {} };
    if ((b.best[tag]?.round ?? 0) >= round && !(round >= KV_ROUNDS && !b.claimedBy)) return null;
    const next: KvBoard = { ...b, best: { ...b.best, [tag]: { name, round: Math.max(round, b.best[tag]?.round ?? 0), at: now } } };
    if (round >= KV_ROUNDS && !b.claimedBy) next.claimedBy = { tag, name, at: now };
    return next as unknown as Doc;
  });
}
export const kvBoard = async (store: WorldStore, season: number, pillar: Pillar = "khuyen") => (await store.get("tamvuong", kvBoardId(season, pillar))) as unknown as KvBoard | null;
