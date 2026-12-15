// Nguyên tuyền trong Bí địa (module nhẹ để progression gọi không vòng import). Số liệu: data/secretGround.ts.
import { ELDER_RANK, SPRING_DAILY_S, SPRING_MULT } from "../data/secretGround";
import type { Progress, SecretState } from "./types";

export const newSecretState = (): SecretState => ({ passUntil: 0, spring: false, springDay: "", springUsed: 0 });
const dayKey = (now: number) => new Date(now).toDateString();

/** Giây nguyên tuyền còn dùng được hôm nay */
export const springLeft = (p: Progress, now = Date.now()) =>
  p.secret.springDay === dayKey(now) ? Math.max(0, SPRING_DAILY_S - p.secret.springUsed) : SPRING_DAILY_S;
/** Đang tu luyện cạnh nguyên tuyền (trưởng lão, đang tu luyện, còn giờ trong ngày) */
export const springActive = (p: Progress, now = Date.now()) =>
  !!p.secret?.spring && p.activity === "tu-luyen" && p.rank >= ELDER_RANK && springLeft(p, now) > 0;
export const springMult = (p: Progress) => (springActive(p) ? SPRING_MULT : 1);

/** Ngồi xuống nguyên tuyền: p phải đã chuyển sang tu luyện (gọi setActivity trước) */
export function enterSpring(p: Progress, now = Date.now()): Progress {
  if (p.rank < ELDER_RANK || p.activity !== "tu-luyen" || p.secret.spring || springLeft(p, now) <= 0) return p;
  const day = dayKey(now);
  const secret = p.secret.springDay === day ? { ...p.secret, spring: true } : { ...p.secret, spring: true, springDay: day, springUsed: 0 };
  return { ...p, secret, log: ["Ngồi tu luyện cạnh nguyên tuyền: nguyên khí dày đặc, tu luyện nhanh hơn.", ...p.log].slice(0, 40) };
}
export const leaveSpring = (p: Progress): Progress => (p.secret.spring ? { ...p, secret: { ...p.secret, spring: false } } : p);

/** Đếm giờ dùng nguyên tuyền (đột biến p — bản sao trong vòng tick); hết giờ hoặc thôi tu luyện thì rời nguyên tuyền */
export function tickWellspring(p: Progress, dt: number, now = Date.now()) {
  if (!p.secret?.spring) return;
  if (p.activity !== "tu-luyen" || p.rank < ELDER_RANK) { p.secret = { ...p.secret, spring: false }; return; }
  const day = dayKey(now);
  const used = (p.secret.springDay === day ? p.secret.springUsed : 0) + dt;
  p.secret = { ...p.secret, springDay: day, springUsed: Math.min(used, SPRING_DAILY_S), spring: used < SPRING_DAILY_S };
  if (used >= SPRING_DAILY_S) p.log = ["Hết giờ ở nguyên tuyền hôm nay — trở về tu luyện thường.", ...p.log].slice(0, 40);
}
