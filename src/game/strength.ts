/**
 * Tập sức bằng Thỉ Cổ (nguyên tác: mỗi ngày dùng một lúc, sức tăng dần tới sức một con heo, thuộc về thân thể).
 * Số liệu ở data/guGame.ts (PERMA_STRENGTH…).
 */
import {
  OVERTRAIN_HP, OVERTRAIN_INJURE, OVERTRAIN_MULT, PERMA_STRENGTH, STRENGTH_SESSIONS, STRENGTH_STAMINA, GU_GAME,
} from "../data/guGame";
import type { Progress } from "./types";
import { INJURED_BELOW, maxHpOf } from "./vitality";

const dayKey = (now: number) => new Date(now).toDateString();

/** Tổng sức lực vĩnh viễn đã tập được */
export const permaStrength = (p: Progress) => Object.values(p.strength ?? {}).reduce((s, x) => s + x.gained, 0);
export const strengthGained = (p: Progress, id: string) => p.strength?.[id]?.gained ?? 0;
export const strengthCap = (id: string) => PERMA_STRENGTH[id] ?? 0;
export const strengthPerSession = (id: string) => strengthCap(id) / STRENGTH_SESSIONS;

/** Lý do chưa tập được hôm nay (null = tập được) */
export function trainBlock(p: Progress, id: string, now = Date.now()): string | null {
  if (!PERMA_STRENGTH[id]) return "Cổ này không tăng sức vĩnh viễn.";
  if (!p.gu.some((g) => g.defId === id && g.refined)) return `Cần ${GU_GAME[id].name} đã luyện hóa.`;
  if (strengthGained(p, id) >= strengthCap(id) - 1e-9) return "Đã đạt trần: sức một con heo.";
  if (p.strength?.[id]?.day === dayKey(now)) return "Hôm nay đã tập, mai tập tiếp.";
  if (p.activity === "tham-hiem") return "Đang thám hiểm — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  if (p.stamina < STRENGTH_STAMINA) return `Cần ${STRENGTH_STAMINA} thể lực.`;
  return null;
}

/** Một buổi tập. `over`: tập quá giờ — tăng gấp đôi nhưng đau đớn, mất khí huyết, có thể trọng thương */
export function trainStrength(p: Progress, id: string, over = false, now = Date.now(), rand: () => number = Math.random): Progress {
  if (trainBlock(p, id, now)) return p;
  const next: Progress = { ...p, strength: { ...p.strength }, log: [...p.log] };
  const before = strengthGained(p, id);
  const gained = Math.min(strengthCap(id), Math.round((before + strengthPerSession(id) * (over ? OVERTRAIN_MULT : 1)) * 1000) / 1000);
  next.strength[id] = { gained, day: dayKey(now) };
  next.stamina = p.stamina - STRENGTH_STAMINA;
  const name = GU_GAME[id].name;
  let msg = `Tập sức với ${name}: sức lực +${(gained - before).toFixed(1)} (${gained.toFixed(1)}/${strengthCap(id)}).`;
  if (over) {
    const max = maxHpOf(p);
    next.hp = Math.max(1, p.hp - max * OVERTRAIN_HP);
    if (rand() < OVERTRAIN_INJURE || next.hp <= max * INJURED_BELOW) {
      next.injured = true;
      msg += " Gân cốt đau như xé, trọng thương!";
    } else msg += " Quá giờ, toàn thân đau nhức.";
  }
  if (gained >= strengthCap(id) - 1e-9) msg += ` Đã đạt sức một con heo — ${name} không giúp thêm được nữa.`;
  next.log.unshift(msg);
  if (next.log.length > 40) next.log.length = 40;
  return next;
}
