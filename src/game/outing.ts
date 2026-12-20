/**
 * Chuyến đi có mục tiêu và bẫy (người chơi chốt 2026-12-15). Hàm thuần: nhận Progress / now / rand.
 * Game (tự chế): chuyến 5 chặng, thưởng khi xong mục tiêu, bẫy làm thú mất máu, mọi con số.
 */
import { BEAST_LOOT, lootName } from "../data/exploreLoot";
import { ITEMS } from "../data/guGame";
import { ENEMIES } from "../combat/battle";
import { currentZone, log } from "./explore";
import { GATHER_NEED, GOAL_BONUS, OUTING_EXTRA, OUTING_STEPS, TRAP_SPOIL_MS, outingHere, outingKey } from "./outingRules";
import type { OutingGoal, Progress } from "./types";

/** Mồi bẫy thú */
export const TRAP_BEAST_BAIT = { item: "thit-thu", n: 2 } as const;
/** Bẫy chín sau; tối đa mấy bẫy (hỏng sau TRAP_SPOIL_MS, xem outingRules) */
export const TRAP_MS = 4 * 3600_000;
export const TRAP_MAX = 3;

const beastName = (id: string) => ENEMIES.find((e) => e.id === id)?.name ?? id;
export const goalName = (g: OutingGoal) =>
  g.kind === "vat" ? `Gom ${g.need} ${lootName(g.id)}` : `Săn ${beastName(g.id)}`;

/** Các mục tiêu chọn được ở nơi đang đứng */
export function goalsOf(p: Progress): OutingGoal[] {
  const z = currentZone(p);
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  return [
    ...top(z.gather).slice(0, 3).map((id) => ({ kind: "vat" as const, id, need: GATHER_NEED })),
    ...top(z.beasts).filter((id) => { const e = ENEMIES.find((x) => x.id === id); return e && e.rank <= p.rank + 1; }).slice(0, 3)
      .map((id) => ({ kind: "thu" as const, id, need: 1 })),
  ];
}

/** Bắt đầu chuyến có mục tiêu ở nơi đang đứng (null = dạo tự do). Gọi setActivity("tham-hiem") sau đó */
export function startOuting(p: Progress, goal: OutingGoal | null): Progress {
  return { ...p, outing: goal && { zone: outingKey(p), goal, step: 0, got: 0, extra: 0, done: false }, exploreForks: null, exploreTimer: 0 };
}
/** Hết chuyến: đi thêm vài chặng (một lần) */
export function extendOuting(p: Progress): Progress {
  const o = outingHere(p);
  return o?.done && !o.extra ? { ...p, outing: { ...o, extra: OUTING_EXTRA, done: false } } : p;
}
export const endOuting = (p: Progress): Progress => ({ ...p, outing: null });

/** Đi xong một chặng (đột biến p) */
export function stepOuting(p: Progress) {
  const o = outingHere(p);
  if (o && !o.done) p.outing = { ...o, step: o.step + 1 };
}

/** Thưởng thêm khi xong mục tiêu (đột biến p): phần đồ mục tiêu × (GOAL_BONUS − 1) */
function goalBonus(p: Progress, g: OutingGoal, got: number, rand: () => number): string {
  const k = GOAL_BONUS - 1;
  if (g.kind === "vat") {
    const n = Math.max(1, Math.round(got * k));
    p.materials[g.id] = (p.materials[g.id] ?? 0) + n;
    return `${lootName(g.id)} ×${n}`;
  }
  const got2 = (BEAST_LOOT[g.id] ?? []).filter((d) => rand() < d.chance * k);
  for (const d of got2) p.materials[d.id] = (p.materials[d.id] ?? 0) + 1;
  p.items["thit-thu"] = (p.items["thit-thu"] ?? 0) + 1;
  return ["Thịt thú ×1", ...got2.map((d) => `${d.name} ×1`)].join(", ");
}

/**
 * Hết chặng thì kết thúc chuyến (đột biến p; chờ xong sự kiện đang dở). Tự đi: thưởng rồi mở chuyến mới cùng mục tiêu;
 * tự chọn: dừng lại, chờ người chơi về hay đi thêm.
 */
export function settleOuting(p: Progress, rand: () => number = Math.random) {
  const o = outingHere(p);
  if (!o || o.done || p.pendingEvent || p.lootDrop || o.step < OUTING_STEPS + o.extra) return;
  const ok = o.got >= o.goal.need;
  const bonus = ok ? goalBonus(p, o.goal, o.got, rand) : "";
  log(p, `Hết chuyến · ${goalName(o.goal)}: ${ok ? `xong${bonus ? `, thưởng ${bonus}` : ""}` : `chưa xong (${o.got}/${o.goal.need})`}.`);
  if (p.autoExplore) { p.outing = { ...o, step: 0, got: 0, extra: 0 }; return; }
  p.outing = { ...o, done: true };
  p.activity = "nghi";
  p.resumeExplore = false;
}

// ── Bẫy ── (người chơi 2026-12-16: bẫy chỉ làm thú mất máu, không tự bắt được gì)

/** Thú đặt bẫy được ở nơi đang đứng */
export const trapTargets = (p: Progress) => goalsOf(p).filter((g) => g.kind === "thu").map((g) => g.id);
export const trapsHere = (p: Progress) => p.traps.filter((t) => t.area === p.areaKey && t.zone === currentZone(p).id);
/** Bẫy còn dùng được (bẫy hỏng không chiếm chỗ) */
const liveTraps = (p: Progress, now: number) => p.traps.filter((t) => now <= t.readyAt + TRAP_SPOIL_MS);

/** Lý do không đặt được (null = được) */
export function trapBlock(p: Progress, target: string, now: number): string | null {
  const live = liveTraps(p, now);
  if (live.length >= TRAP_MAX) return `Đã đặt đủ ${TRAP_MAX} bẫy.`;
  if (live.some((t) => t.area === p.areaKey && t.zone === currentZone(p).id)) return "Nơi này đã có bẫy.";
  const b = TRAP_BEAST_BAIT;
  if ((p.items[b.item] ?? 0) < b.n) return `Cần ${b.n} ${ITEMS[b.item]?.name ?? b.item} làm mồi.`;
  return target ? null : "Không có thú để dụ.";
}
export function placeTrap(p: Progress, target: string, now: number): Progress {
  if (trapBlock(p, target, now)) return p;
  const b = TRAP_BEAST_BAIT, zone = currentZone(p).id;
  const keep = liveTraps(p, now).filter((t) => !(t.area === p.areaKey && t.zone === zone));
  const next = { ...p, items: { ...p.items, [b.item]: p.items[b.item] - b.n }, log: [...p.log],
    traps: [...keep, { area: p.areaKey, zone, kind: "thu" as const, target, setAt: now, readyAt: now + TRAP_MS }] };
  log(next, `Đặt bẫy dụ ${beastName(target)} ở ${currentZone(p).name} (mồi ${ITEMS[b.item]?.name ?? b.item} ×${b.n}).`);
  return next;
}
