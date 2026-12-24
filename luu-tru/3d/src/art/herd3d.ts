/**
 * Dơi, rắn, chim, cánh, nắm đấm, mặt quỷ cho kỹ năng 3D (skill3d). Dựng bằng các ống tiết diện của beast3d, mặt quay về +z. Thú bốn chân ở pelt3d.
 * Loài nào hiện ra theo data/skillForms (nguyên tác); dáng và tỉ lệ từng loài TỰ DỰNG theo con thật.
 */
import * as THREE from "three";
import { all, bump, eye, fang, flip, loft, LR, PART, profile, snakeHead, trunk, tube, V, type Geo, type V3 } from "./beast3d";

/** legs: gốc chân đặt ở hip, vung quanh trục x; sway: nhịp chân */
export interface Body3D { body: Geo; legs: { g: Geo; hip: V3; beat: number }[]; wings?: Geo[] }
type P = [number, number, number];
const pts = (p: P[]) => p.map((q) => V(...q)), FUR = PART.long2;
/** Nắm đấm: mu bàn tay, bốn ngón gập có đốt, ngón cái khoá ngang; quay về +z */
export function fist(): Geo[] {
  const S = PART.nhan, g: Geo[] = [loft(profile([[-0.55, 0.27, 0.22, 0.22], [-0.3, 0.34, 0.27, 0.28], [0.1, 0.46, 0.33, 0.33], [0.36, 0.46, 0.33, 0.3], [0.5, 0.3, 0.2, 0.16]], 16), 24, S, (p) => (p.y > 0 ? 0.03 * Math.cos(p.x * 28.5) ** 2 * Math.max(0, p.z + 0.2) : 0))];
  for (let i = 0; i < 4; i++) { const x = -0.345 + i * 0.23, L = i === 0 || i === 3 ? 0.92 : 1, r = 0.125; g.push(tube([V(x, 0.2, 0.18), V(x, 0.29, 0.42), V(x, 0.2, 0.62 * L), V(x, -0.06, 0.66 * L), V(x, -0.26, 0.5 * L), V(x, -0.24, 0.26)], (u) => r * (1 + 0.16 * Math.exp(-(((u - 0.26) / 0.08) ** 2)) + 0.12 * Math.exp(-(((u - 0.62) / 0.07) ** 2))) * (u > 0.96 ? 0.7 : 1), S, 22, 12, 1, V(1, 0, 0))); }
  g.push(tube([V(-0.4, 0, -0.1), V(-0.5, -0.12, 0.3), V(-0.3, -0.26, 0.62), V(0.02, -0.28, 0.7)], (u) => 0.15 - 0.045 * u + 0.02 * Math.exp(-(((u - 0.55) / 0.1) ** 2)), S, 18, 12)); return g;
}
export const fistArm = (long = 1) => all([...fist(), tube([V(0, 0.02, -2.3 * long), V(0, 0.05, -1.4 * long), V(0, 0, -0.75), V(0, 0, -0.4)], (u) => 0.46 - 0.24 * u + 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.5)), PART.nhanCut, 18, 22)]);
/** Cánh tay mọc sau vai: bắp tay, khuỷu, cẳng, nắm đấm giơ lên */
export const arm3 = () => all([tube([V(0, 0, 0), V(0.34, 0.14, -0.04), V(0.68, 0.24, 0.02), V(0.72, 0.52, 0.16), V(0.68, 0.84, 0.36)], (u) => 0.115 + 0.035 * Math.sin(Math.PI * Math.min(1, u * 2.2)) - 0.035 * u, PART.nhan, 24, 14), ...fist().map((g) => g.scale(0.26, 0.26, 0.26).rotateX(-0.9).translate(0.68, 0.92, 0.42))]);

/** Cánh trái (x dương): ba lớp lông xếp, lông sơ cấp dài ở đầu cánh. skin: cánh dơi, màng căng giữa các ngón */
export function wing(skin = false): Geo {
  const bone = new THREE.CatmullRomCurve3(pts([[0, 0, 0], [0.4, 0.12, 0.2], [0.85, 0.14, 0.12], [1.3, 0.08, -0.1]])), g: Geo[] = [tube(bone.points, (u) => 0.075 * (1 - u * 0.75), skin ? FUR : PART.long, 12, 8)];
  if (skin) { const tips: P[] = [[1.75, 0, -0.55], [1.35, -0.04, -0.85], [0.85, -0.05, -0.9], [0.35, -0.04, -0.75], [0, 0, -0.5]]; const hub = bone.getPoint(0.75), pos: number[] = [], uv: number[] = [], part: number[] = [], nor: number[] = []; tips.forEach((t, i) => { g.push(tube([hub, hub.clone().lerp(V(...t), 0.5).add(V(0, 0.06, 0)), V(...t)], (u) => 0.022 * (1 - u * 0.7), PART.sung, 8, 6)); if (i) { const a = V(...tips[i - 1]), b = V(...t), m = a.clone().add(b).multiplyScalar(0.5).lerp(hub, 0.22); for (const tri of [[hub, a, m], [hub, m, b]]) for (const p of tri) { pos.push(p.x, p.y, p.z); uv.push(p.x, p.z * 3); part.push(PART.nhan); nor.push(0, 1, 0); } } }); const s = new THREE.BufferGeometry(); s.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); s.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); s.setAttribute("part", new THREE.Float32BufferAttribute(part, 1)); s.setIndex(pos.map((_, i) => i).slice(0, pos.length / 3)); g.push(s); return all(g); }
  for (const [n, L, w, y] of [[17, 1, 0.085, 0], [15, 0.58, 0.075, 0.035], [13, 0.32, 0.065, 0.06]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), p = bone.getPoint(0.04 + u * 0.96), a = 0.05 + u * u * 1.15, len = L * (0.62 + 0.5 * u - 0.12 * u * u), dx = Math.sin(a) * len, dz = -Math.cos(a) * len; g.push(tube([V(p.x, p.y + y, p.z), V(p.x + dx * 0.5, p.y + y + 0.03, p.z + dz * 0.5), V(p.x + dx, p.y + y - 0.03 - u * 0.03, p.z + dz)], (q) => w * Math.sin(Math.PI * (0.12 + q * 0.86)) ** 0.6 + 0.003, PART.long, 7, 6, 0.14)); }
  return all(g);
}
const mirror = (g: Geo) => { const c = g.clone().scale(-1, 1, 1); c.setIndex(Array.from(c.index!.array).reverse()); return c; };
/** Chim: thân, cổ, mỏ quặp, mào, đuôi xoè, vuốt co */
export function bird(): Body3D {
  const g: Geo[] = [loft(profile([[-0.62, 0.03, 0.03, 0.03], [-0.4, 0.13, 0.12, 0.12], [0, 0.23, 0.2, 0.22], [0.3, 0.2, 0.19, 0.2], [0.55, 0.12, 0.14, 0.12], [0.74, 0.13, 0.13, 0.12], [0.88, 0.09, 0.08, 0.08], [0.93, 0.02, 0.02, 0.02]], 34), 20, PART.da, (p) => (p.z > 0.5 ? 0 : 0)), fang(pts([[0, 0.02, 0.86], [0, 0.03, 1.04], [0, -0.08, 1.16]]), 0.065, 1, 9)];
  for (const x of LR) { g.push(eye(x * 0.1, 0.05, 0.78, 0.026)); for (let i = 0; i < 3; i++) g.push(fang(pts([[x * 0.1, -0.2, -0.02], [x * (0.1 + (i - 1) * 0.05), -0.32, 0.06], [x * (0.1 + (i - 1) * 0.06), -0.38, -0.04]]), 0.022, 1, 6)); }
  for (let i = 0; i < 3; i++) g.push(tube(pts([[0, 0.12, 0.72 - i * 0.05], [0, 0.26 + i * 0.03, 0.6 - i * 0.08], [0, 0.32 + i * 0.05, 0.36 - i * 0.1]]), (u) => 0.03 * (1 - u) + 0.003, PART.long, 7, 6, 0.5));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.1, L = 1 - Math.abs(i - 4) * 0.05; g.push(tube([V(0, 0.01, -0.42), V(Math.sin(a) * L * 0.5, 0.03, -0.42 - Math.cos(a) * L * 0.5), V(Math.sin(a) * L, -0.02, -0.42 - Math.cos(a) * L)], (u) => 0.075 * Math.sin(Math.PI * (0.12 + u * 0.86)) ** 0.7 + 0.003, PART.long, 8, 6, 0.14)); }
  const w = wing(); return { body: all(g), legs: [], wings: [w, mirror(w)] };
}
function bat(): Body3D { const g: Geo[] = [loft(profile([[-0.3, 0.03, 0.03, 0.03], [-0.1, 0.13, 0.12, 0.13], [0.15, 0.13, 0.13, 0.13], [0.3, 0.12, 0.12, 0.11], [0.42, 0.05, 0.05, 0.05], [0.45, 0.01, 0.01, 0.01]], 18), 16, FUR)]; for (const x of LR) g.push(eye(x * 0.07, 0.04, 0.36, 0.022), tube(pts([[0.06, 0.09, 0.26], [0.1, 0.22, 0.24], [0.11, 0.32, 0.2]]).map((p) => flip(p, x)), (u) => 0.055 * Math.sin(Math.PI * (0.3 + u * 0.68)), FUR, 7, 8, 0.4), fang(pts([[0.025, -0.04, 0.42], [0.025, -0.09, 0.43], [0.022, -0.13, 0.41]]).map((p) => flip(p, x)), 0.012, 1, 5, PART.rang)); const w = wing(true); return { body: all(g.map((x) => x.translate(0, 0.9, 0))), legs: [], wings: [w, mirror(w)] }; }
function cobra(): Body3D { const b = trunk(90, 0.18, (u) => 1 - u ** 2 * 0.95, false), h = snakeHead(); b.lay(0.13, (i, p) => { const u = i / 89; if (u < 0.35) { const f = u / 0.35; p.set(0, 1.05 - f * 0.95, 0.3 - Math.sin(f * 3) * 0.35); } else { const a = (u - 0.35) * 15; p.set(Math.sin(a) * 0.38, 0.12, -0.2 - Math.cos(a) * 0.38 + 0.38); } }); return { body: all([b.g, h.skull.scale(0.14, 0.14, 0.14).translate(0, 1.08, 0.42), h.jaw.scale(0.14, 0.14, 0.14).rotateX(0.5).translate(0, 1.04, 0.42)]), legs: [] }; }
export const beast3 = (b: "doi" | "ran"): Body3D => (b === "doi" ? bat() : cobra());
/** Mặt quỷ: sọ hóp má, hốc mắt sâu rực sáng, miệng gào đầy nanh, sừng, tóc khói bay ngược; cao chừng 2 */
export function demon(): Geo {
  const lumps = [bump(0.36, 0.3, 0.72, 0.2, 0.2), bump(0.32, 0.06, 0.82, 0.19, -0.26), bump(0.52, -0.16, 0.5, 0.2, 0.14), bump(0.5, -0.5, 0.4, 0.24, -0.16), bump(0, 0.02, 0.86, 0.12, 0.16), bump(0.09, -0.12, 0.92, 0.07, -0.1)];
  const g: Geo[] = [loft(profile([[-0.62, 0.05, 0.05, 0.05], [-0.4, 0.5, 0.55, 0.42], [0, 0.66, 0.72, 0.52], [0.4, 0.62, 0.62, 0.42], [0.7, 0.46, 0.42, 0.34], [0.84, 0.24, 0.24, 0.22], [0.9, 0.02, 0.05, 0.05]], 40), 40, PART.nhan, (p) => lumps.reduce((s, f) => s + f(p), 0)), loft(profile([[-0.1, 0.44, 0.08, 0.2], [0.3, 0.42, 0.05, 0.2], [0.62, 0.28, 0.05, 0.18], [0.76, 0.03, 0.03, 0.05]], 16), 20, PART.nhan).rotateX(0.55).translate(0, -0.5, 0.12), tube([V(0, -0.42, 0.1), V(0, -0.5, 0.5)], () => 0.3, PART.mieng, 5, 12, 0.6)];
  for (const x of LR) { g.push(eye(x * 0.29, 0.06, 0.66, 0.13), fang([V(x * 0.36, 0.56, 0.3), V(x * 0.62, 0.95, 0.2), V(x * 0.6, 1.35, -0.1), V(x * 0.42, 1.6, -0.2)], 0.12, 1, 16)); for (let i = 0; i < 4; i++) { const w = x * (0.05 + i * 0.09), big = i === 2 ? 1.9 : 1; g.push(fang([V(w, -0.3, 0.78 - i * 0.06), V(w, -0.3 - 0.09 * big, 0.8 - i * 0.06), V(w, -0.3 - 0.17 * big, 0.77 - i * 0.06)], 0.042 * big ** 0.4, 1, 6, PART.rang), fang([V(w, -0.76, 0.66 - i * 0.07), V(w, -0.68, 0.68 - i * 0.07), V(w, -0.6, 0.65 - i * 0.07)], 0.038, 1, 6, PART.rang)); } }
  for (let i = 0; i < 26; i++) { const a = (i / 25 - 0.5) * 4.4, s = Math.sin(a), c = Math.cos(a), L = 0.5 + ((i * 7) % 5) * 0.09; g.push(tube([V(s * 0.56, c * 0.6, -0.05), V(s * 0.85, c * 0.85 + 0.1, -0.5 * L), V(s * 0.95, c * 0.95 + 0.22, -1.05 * L), V(s * 1.2, c * 1.1 + 0.4, -1.5 * L)], (u) => 0.13 * (1 - u) ** 0.8 + 0.005, PART.long, 9, 6, 0.5)); }
  return all(g);
}
