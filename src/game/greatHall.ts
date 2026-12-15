// Đại điện: thắp hương ở Từ đường, phong trưởng lão, bổng lộc tuần. Hàm thuần nhận now; số liệu ở data/greatHall.ts.
import { ELDER_GIFT_STONES, ELDER_GIFT_TOKENS, ELDER_SALARY, INCENSE_CONTRIB, INCENSE_STREAK, INCENSE_STREAK_CONTRIB, LORE_CO_NGUYET, LORE_GENERIC } from "../data/greatHall";
import { WEEK_MS } from "../data/clanVault";
import { addContrib } from "./contrib";
import { isElder } from "./secretGround";
import type { Character, HallState, Progress } from "./types";

export const newHallState = (): HallState => ({ incenseDay: "", incenseStreak: 0, elderAt: 0, salaryWeek: 0 });
const DAY_MS = 86_400_000;
const dayKey = (now: number) => new Date(now).toDateString();
const weekKey = (now: number) => Math.floor(now / WEEK_MS);
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

export const incensedToday = (p: Progress, now = Date.now()) => p.hall.incenseDay === dayKey(now);
export function lightIncense(p: Progress, now = Date.now()): Progress {
  if (incensedToday(p, now)) return p;
  const streak = p.hall.incenseDay === dayKey(now - DAY_MS) ? p.hall.incenseStreak + 1 : 1;
  const bonus = streak % INCENSE_STREAK === 0 ? INCENSE_STREAK_CONTRIB : 0;
  const next: Progress = { ...p, hall: { ...p.hall, incenseDay: dayKey(now), incenseStreak: streak } };
  addContrib(next, INCENSE_CONTRIB + bonus);
  log(next, `Thắp hương ở Từ đường: +${INCENSE_CONTRIB + bonus} cống hiến${bonus ? ` (${streak} ngày liền)` : ""}.`);
  return next;
}
/** Số chấm đã thắp trong vòng ${INCENSE_STREAK} ngày đang chạy (0 khi chuỗi đã đứt; đủ vòng hôm nay thì đầy) */
export function incenseMarks(p: Progress, now = Date.now()) {
  const lit = incensedToday(p, now);
  const alive = lit || p.hall.incenseDay === dayKey(now - DAY_MS);
  if (!alive || p.hall.incenseStreak < 1) return 0;
  return lit ? ((p.hall.incenseStreak - 1) % INCENSE_STREAK) + 1 : p.hall.incenseStreak % INCENSE_STREAK;
}
/** Một dữ kiện nguyên tác theo ngày */
export function loreOfDay(c: Pick<Character, "factionId">, now = Date.now()) {
  const list = c.factionId === "co-nguyet" ? LORE_CO_NGUYET : LORE_GENERIC;
  return list[Math.floor(now / DAY_MS) % list.length];
}

/** Đủ tam chuyển mà chưa được phong */
export const canBecomeElder = (p: Progress) => isElder(p) && !p.hall.elderAt;
export function becomeElder(p: Progress, now = Date.now()): Progress {
  if (!canBecomeElder(p)) return p;
  const next: Progress = { ...p, nguyenThach: p.nguyenThach + ELDER_GIFT_STONES, clan: { ...p.clan, tokens: p.clan.tokens + ELDER_GIFT_TOKENS }, hall: { ...p.hall, elderAt: now, salaryWeek: weekKey(now) } };
  log(next, `Được phong Trưởng lão: ${ELDER_GIFT_STONES} nguyên thạch, ${ELDER_GIFT_TOKENS} lệnh bài đặc cách.`);
  return next;
}
/** Bổng lộc tuần này còn nhận được (tuần được phong đã tính vào quà phong) */
export const salaryReady = (p: Progress, now = Date.now()) => !!p.hall.elderAt && isElder(p) && p.hall.salaryWeek < weekKey(now);
export function claimSalary(p: Progress, now = Date.now()): Progress {
  if (!salaryReady(p, now)) return p;
  const next: Progress = { ...p, nguyenThach: p.nguyenThach + ELDER_SALARY, hall: { ...p.hall, salaryWeek: weekKey(now) } };
  log(next, `Nhận bổng lộc trưởng lão: ${ELDER_SALARY} nguyên thạch.`);
  return next;
}
