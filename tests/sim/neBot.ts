/** Bot né đòn dùng chung cho bot đo (ne.ts) và tests/dodge.test.ts */
import { LOCK_AT, spitAngles, type DodgeSession } from "../../src/combat/dodge";

/** Hướng né: rời đường lao, rời vòng, né đạn */
export function dodgeInput(d: DodgeSession): { x: number; y: number } {
  const h = d.w.hero; let x = 0, y = 0;
  const cy = (d.field.top + d.field.h - d.field.bottom) / 2 - h.y, cx = d.field.w / 2 - h.x;
  for (const f of d.w.foes) if (f.phase === "lao" || (f.phase === "ngam" && f.attack !== "phun" && f.t > f.dur * 0.6)) {
    const dx = h.x - f.x, dy = h.y - f.y, side = Math.cos(f.ang) * dy - Math.sin(f.ang) * dx, along = Math.cos(f.ang) * dx + Math.sin(f.ang) * dy;
    if (along < -40 || Math.abs(side) > 100) continue;
    let sg = side >= 0 ? 1 : -1; const nx = -Math.sin(f.ang), ny = Math.cos(f.ang);
    if (Math.abs(side) < 30) sg = nx * cx + ny * cy > 0 ? 1 : -1;
    x += nx * sg; y += ny * sg;
  }
  for (const k of d.w.circles) { const dx = h.x - k.x, dy = h.y - k.y, q = Math.hypot(dx, dy); if (k.t > 0 && q < k.r + 38) { x += q > 5 ? dx / q : cx > 0 ? 1 : -1; y += q > 5 ? dy / q : 0; } }
  for (const k of d.w.spits) { const dx = h.x - k.x, dy = h.y - k.y, v = Math.hypot(k.vx, k.vy), side = (k.vx * dy - k.vy * dx) / v, along = (k.vx * dx + k.vy * dy) / v; if (along > 0 && along < 330 && Math.abs(side) < 58) { const sg = side >= 0 ? 1 : -1; x += (-k.vy / v) * sg; y += (k.vx / v) * sg; } }
  // đạn sắp phun: đọc vệt báo, bước vào kẽ gần nhất
  for (const f of d.w.foes) if (f.phase === "ngam" && f.attack === "phun" && f.t > f.dur * LOCK_AT) {
    const dx = h.x - f.x, dy = h.y - f.y, r = Math.hypot(dx, dy), me = Math.atan2(dy, dx);
    const off = spitAngles(f).map((o) => { const a = me - f.ang - o; return Math.atan2(Math.sin(a), Math.cos(a)); }).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    if (Math.abs(off) * r < 58) { const sg = off >= 0 ? 1 : -1; x += (-dy / r) * sg; y += (dx / r) * sg; }
  }
  return { x, y };
}
