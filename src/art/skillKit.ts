/** Đồ nghề dùng chung cho các cảnh chiêu thức: phép tính, rắc hạt, đặt một mảnh tranh lên sân */
import type { Bit } from "./dodgeFx";
import { piece, type Dye, type PieceId } from "./pieceSheet";
import type { MotifCast, MotifStage } from "./skillMotif";

export interface P { x: number; y: number }
export type G = CanvasRenderingContext2D;
export const TAU = Math.PI * 2, clamp = (v: number) => Math.min(1, Math.max(0, v)), soft = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** đi từ 0 lên 1 rồi về 0 trong khoảng [a, b] */
export const hump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
/** Đường cong trơn đi qua các mốc [lúc, trị số]: không giật ở mốc nào, không vọt quá mốc; trước mốc đầu và sau mốc cuối thì đứng yên */
export function track(t: number, ...k: [number, number][]): number {
  const n = k.length - 1; if (t <= k[0][0]) return k[0][1]; if (t >= k[n][0]) return k[n][1]; let i = 0; while (t > k[i + 1][0]) i++;
  const slope = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]), m = (j: number) => { if (j <= 0 || j >= n) return 0; const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u; return k[i][1] * (2 * u3 - 3 * u2 + 1) + m(i) * h * (u3 - 2 * u2 + u) + k[i + 1][1] * (3 * u2 - 2 * u3) + m(i + 1) * h * (u3 - u2);
}
/** bật quá đà một chút rồi về 1 */
export const spring = (v: number) => { const c = clamp(v) - 1; return 1 + 2.4 * c ** 3 + 1.4 * c ** 2; };
/** số "ngẫu nhiên" cố định theo n */
export const rnd = (n: number) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

/** Rắc `many` hạt từ `at` ra mọi phía, mạnh `sp`, hất lên `up` */
export const sprayer = (q: Pick<MotifCast, "lite">, S: Pick<MotifStage, "at" | "bit">) => (at: P | (() => P), wait: number, many: number, bit: Partial<Bit>, sp: number, up = 0.3) => S.at(wait, () => {
  const p = typeof at === "function" ? at() : at; for (let i = 0; i < (q.lite ? many / 2 : many); i++) { const a = Math.random() * TAU, z = sp * (0.35 + Math.random() * 0.65); S.bit({ vx: Math.cos(a) * z, vy: Math.sin(a) * z * 0.7 - sp * up, ...bit, r: (bit.r ?? 4) * (0.7 + Math.random() * 0.6), life: (bit.life ?? 0.5) * (0.7 + Math.random() * 0.6), x: p.x, y: p.y }); }
});
/** Đặt một mảnh: khớp thứ `at` (0 là khớp đầu) nằm ở (x, y), quay `ang`, dài gấp `kx`, dày gấp `ky`. false: tranh chưa tải xong */
export function put(g: G, id: PieceId, x: number, y: number, ang: number, kx: number, ky = kx, a = 1, c = "", how: Dye = "doi", at = 0, far = false): boolean {
  const p = piece(id, c, how, far); if (!p) return false; if (a <= 0.01) return true;
  const old = g.globalAlpha; g.save(); g.globalAlpha = old * Math.min(1, a); g.translate(x, y); g.rotate(ang); g.scale(kx, ky); g.drawImage(p.el, -p.j[at * 2], -p.j[at * 2 + 1]); g.restore(); return true;
}
/** Hướng nghỉ của mảnh trong tranh (từ khớp đầu tới khớp sau) và khoảng cách hai khớp */
export const axis = (id: PieceId) => { const j = piece(id)?.j; return j && j.length >= 4 ? { ang: Math.atan2(j[3] - j[1], j[2] - j[0]), len: Math.hypot(j[2] - j[0], j[3] - j[1]) } : { ang: 0, len: 100 }; };
/** Lưỡi nhọn hai đầu, bụng dày ở `belly` (0..1): dùng cho vệt sáng, ngọn thương ánh sáng */
export function spindle(g: G, x0: number, x1: number, h: number, belly = 0.7) { const m = mix(x0, x1, belly); g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(mix(x0, m, 0.6), -h, m, -h); g.quadraticCurveTo(mix(m, x1, 0.5), -h * 0.8, x1, 0); g.quadraticCurveTo(mix(m, x1, 0.5), h * 0.8, m, h); g.quadraticCurveTo(mix(x0, m, 0.6), h, x0, 0); g.fill(); }
