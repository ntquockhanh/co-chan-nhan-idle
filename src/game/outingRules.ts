/**
 * Luật chuyến đi có mục tiêu. Game (tự chế); người chơi đã chốt mọi con số 2026-12-15 (QUYET-DINH.md).
 * Tách riêng, không import game/explore, để explore.ts dùng được mà không vòng import.
 */
import type { Progress } from "./types";

/** Số chặng mỗi chuyến; số chặng được đi thêm sau khi hết chuyến */
export const OUTING_STEPS = 5;
export const OUTING_EXTRA = 3;
/** Thẻ khớp mục tiêu ra nhiều gấp bấy nhiêu */
export const GOAL_BIAS = 2;
/** Xong mục tiêu: thưởng thêm, tính theo số đồ của mục tiêu */
export const GOAL_BONUS = 1.5;
/** Mục tiêu gom vật liệu: cần bấy nhiêu cái */
export const GATHER_NEED = 8;
/** Đang gom đúng thứ cần tìm: mỗi lần nhặt được gấp bấy nhiêu (để 8 cái vừa sức trong 5 chặng) */
export const GOAL_GATHER_MULT = 2;
/** Chặng đi thêm: dã thú và của quý (túi nguyên thạch, thi thể Cổ Sư) ra nhiều gấp bấy nhiêu */
export const EXTRA_MULT = 1.5;

/** Mục tiêu nào đẩy sự kiện nào lên */
export const GOAL_EVENT = { vat: "nhat-vat-lieu", thu: "da-thu" } as const;
const EXTRA_EVENTS = new Set(["da-thu", "tui-nguyen-thach", "thi-the-co-su"]);

export const outingKey = (p: Pick<Progress, "areaKey" | "exploreZone">) => `${p.areaKey}:${p.exploreZone}`;
/** Chuyến đi của nơi đang đứng (đổi chỗ thì chuyến cũ bỏ) */
export const outingHere = (p: Progress) => (p.outing && p.outing.zone === outingKey(p) ? p.outing : null);
/** Mục tiêu loại `kind` đang theo đuổi (chưa hết chuyến) */
export function goalOf(p: Progress, kind: "vat" | "thu") {
  const o = outingHere(p);
  return o && !o.done && o.goal.kind === kind ? o.goal : null;
}
/** Đang ở chặng đi thêm */
export const inExtra = (p: Progress) => { const o = outingHere(p); return !!o && !o.done && o.step >= OUTING_STEPS; };

/** Hệ số trọng số sự kiện theo chuyến đi */
export function outingEventMult(p: Progress, id: string) {
  const o = outingHere(p);
  if (!o || o.done) return 1;
  return (GOAL_EVENT[o.goal.kind] === id ? GOAL_BIAS : 1) * (inExtra(p) && EXTRA_EVENTS.has(id) ? EXTRA_MULT : 1);
}

/** Được thêm n đồ của mục tiêu (đột biến p) */
export function addGoal(p: Progress, kind: "vat" | "thu", id: string, n: number) {
  const o = outingHere(p);
  if (o && !o.done && o.goal.kind === kind && o.goal.id === id) p.outing = { ...o, got: o.got + n };
}

/** Bẫy chín mà bỏ quá lâu thì hỏng (mồi thối) */
export const TRAP_SPOIL_MS = 24 * 3600_000;
/** Thú sa bẫy: mất bấy nhiêu phần khí huyết trước khi đánh (người chơi 2026-12-16: bẫy chỉ làm thú yếu đi; con số tự đặt) */
export const TRAP_HP_CUT = 0.3;

/**
 * Gặp dã thú ở nơi có bẫy đã chín (đột biến p): bẫy dùng xong thì bỏ; còn tốt thì trả loài thú sa bẫy, hỏng thì null.
 */
export function springTrap(p: Progress, zoneId: string, now: number): string | null {
  const t = p.traps.find((x) => x.area === p.areaKey && x.zone === zoneId && now >= x.readyAt);
  if (!t) return null;
  p.traps = p.traps.filter((x) => x !== t);
  return now <= t.readyAt + TRAP_SPOIL_MS ? t.target : null;
}
