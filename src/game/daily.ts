/**
 * Nhiệm vụ hằng ngày (phát thưởng): chấp sự gia tộc giao DAILY_COUNT việc theo seed ngày, đếm tiến độ qua sự kiện,
 * trả ở sơn trại. Module nhẹ (không import guSystem / battle / trade) để mainQuestEvents gọi được, tránh vòng import.
 */
import { DAILY_CHEST_CONTRIB, DAILY_CHEST_MATS, DAILY_CHEST_STONES, DAILY_COUNT, DAILY_KINDS, DAILY_RARE_CHANCE, DAILY_RARE_VALUE, DAILY_TASK_CONTRIB, DAILY_TASK_STONES, type DailyKind } from "../data/daily";
import { zonesOf } from "../data/exploreZones";
import { LOOT_BY_ID, lootName } from "../data/exploreLoot";
import { addContrib } from "./contrib";
import { weightedPick } from "./rng";
import type { DailyState, DailyTask, Progress } from "./types";

const dayKey = (now: number) => new Date(now).toDateString();
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

/** Bộ sinh số theo chuỗi (cùng ngày, cùng chuyển, cùng khu thì ra cùng bộ việc) */
function seededRand(seed: string) {
  let a = 0;
  for (let i = 0; i < seed.length; i++) a = (Math.imul(a, 31) + seed.charCodeAt(i)) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Bộ việc của ngày: DAILY_COUNT loại khác nhau */
export function rollDaily(rank: number, areaKey: string, day: string): DailyTask[] {
  const r = seededRand(`hang-ngay:${day}:${rank}:${areaKey}`);
  const kinds = Object.keys(DAILY_KINDS) as DailyKind[];
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  return kinds.slice(0, DAILY_COUNT).map((kind) => {
    const [lo, hi] = DAILY_KINDS[kind].n;
    return { kind, n: lo + Math.floor(r() * (hi - lo + 1)), have: 0, claimed: false };
  });
}

/** Việc hôm nay (qua ngày thì giao bộ mới) */
export function dailyToday(p: Progress, now = Date.now()): DailyState {
  const d = p.daily;
  const day = dayKey(now);
  return d && d.day === day ? d : { day, tasks: rollDaily(p.rank, p.areaKey, day), chest: false };
}

/** Số đếm của việc: phút với tu luyện (lưu bằng giây), số lần với việc khác */
export const taskHave = (t: DailyTask) => (t.kind === "cultivate" ? Math.floor(t.have / 60) : t.have);
export const taskDone = (t: DailyTask) => taskHave(t) >= t.n;
export const taskLabel = (t: DailyTask) => DAILY_KINDS[t.kind].label(t.n);

export type DailyEvent = { type: "kill" | "explore" | "feed" | "family" | "train" };

function bump(p: Progress, kind: DailyKind, by: number, now: number) {
  const d = dailyToday(p, now);
  if (!d.tasks.some((t) => t.kind === kind && !t.claimed)) { if (d !== p.daily) p.daily = d; return; }
  p.daily = { ...d, tasks: d.tasks.map((t) => (t.kind === kind && !t.claimed ? { ...t, have: t.have + by } : t)) };
}

/** Đếm sự kiện cho việc hằng ngày (đột biến p — bản sao) */
export function dailyEvent(p: Progress, ev: DailyEvent, now = Date.now()) {
  bump(p, ev.type, 1, now);
}

/** Đếm giây bế quan (chỉ lúc online, gọi trong vòng tick) */
export function dailyCultivate(p: Progress, dt: number, now = Date.now()) {
  bump(p, "cultivate", dt, now);
}

export const taskReward = (p: Progress) => ({ stones: DAILY_TASK_STONES * p.rank, contrib: DAILY_TASK_CONTRIB });
export const chestReward = (p: Progress) => ({ stones: DAILY_CHEST_STONES * p.rank, contrib: DAILY_CHEST_CONTRIB, mats: DAILY_CHEST_MATS });

/** Trả một việc đã xong (bất biến); người gọi kiểm tra đang ở sơn trại */
export function claimDaily(p: Progress, i: number, now = Date.now()): Progress {
  const d = dailyToday(p, now);
  const t = d.tasks[i];
  if (!t || t.claimed || !taskDone(t)) return p;
  const next: Progress = { ...p, daily: { ...d, tasks: d.tasks.map((x, k) => (k === i ? { ...x, claimed: true } : x)) } };
  const r = taskReward(p);
  next.nguyenThach += r.stones;
  addContrib(next, r.contrib);
  log(next, `Hằng ngày — ${taskLabel(t)}: nhận ${r.stones} ◆, ${r.contrib} cống hiến.`);
  return next;
}

/** Mở rương khi đã trả đủ mọi việc (bất biến): nguyên thạch, cống hiến, vật liệu vùng quanh nhà, hiếm khi có vật liệu quý */
export function openDailyChest(p: Progress, rand: () => number = Math.random, now = Date.now()): Progress {
  const d = dailyToday(p, now);
  if (d.chest || !d.tasks.every((t) => t.claimed)) return p;
  const next: Progress = { ...p, daily: { ...d, chest: true }, materials: { ...p.materials } };
  const r = chestReward(p);
  next.nguyenThach += r.stones;
  addContrib(next, r.contrib);
  const pool: [string, number][] = [];
  for (const z of zonesOf(p.areaKey).filter((z) => z.minRank <= p.rank)) for (const [id, w] of Object.entries(z.gather)) if (LOOT_BY_ID[id]) pool.push([id, w]);
  const got: string[] = [];
  for (let k = 0; k < r.mats && pool.length; k++) {
    const [id] = weightedPick(pool, (x) => x[1], rand);
    next.materials[id] = (next.materials[id] ?? 0) + 1;
    got.push(lootName(id));
  }
  const rare = pool.filter(([id]) => LOOT_BY_ID[id].value >= DAILY_RARE_VALUE);
  if (rare.length && rand() < DAILY_RARE_CHANCE) {
    const [id] = weightedPick(rare, (x) => x[1], rand);
    next.materials[id] = (next.materials[id] ?? 0) + 1;
    got.push(`${lootName(id)} (quý)`);
  }
  log(next, `Rương hằng ngày: ${r.stones} ◆, ${r.contrib} cống hiến${got.length ? `, ${got.join(", ")}` : ""}.`);
  return next;
}
