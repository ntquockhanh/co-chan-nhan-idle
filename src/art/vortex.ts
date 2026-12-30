/**
 * Lốc, phễu mây, hố xoáy, hắc cầu: dựng bằng nhiều cụm khói quay quanh trục, cụm nào ở sau thì vẽ trước và sẫm hơn, cụm ở trước sáng hơn, nên nhìn ra khối tròn chứ không phải mấy vành nét.
 * Mỗi hình chia hai nửa "sau", "truoc" để kẻ bị cuốn nằm lọt ở giữa. Số cụm, tốc độ, độ cong TỰ ĐẶT.
 */
import { TAU, clamp, mix, put, rnd, type G, type P } from "./skillKit";
import type { MotifStage } from "./skillMotif";
import { puff } from "./smoke";

const { sin, cos, PI, min, max, floor, abs, atan2, hypot } = Math, frac = (v: number) => v - floor(v);
/** nhìn từ trên xuống chừng này: vành tròn dẹt còn mấy phần */
const TILT = 0.27, DUST = "182, 164, 130", SOIL = "134, 114, 82";
export const fill = (g: G, a: readonly P[], b: readonly P[]) => { g.beginPath(); for (const p of a) g.lineTo(p.x, p.y); for (const p of b) g.lineTo(p.x, p.y); g.fill(); };
export type Half = "sau" | "truoc";
export interface Tones { dark: string; mid: string; light: string }
const parse = (c: string) => c.split(",").map(Number), blend = (a: string, b: string, k: number) => { const p = parse(a), q = parse(b); return p.map((v, i) => Math.round(mix(v, q[i], k))).join(", "); };
/** Ba sắc của khí từ màu chiêu. `pale`: pha trắng bao nhiêu */
export const tonesOf = (rgb: string, pale = 0.35): Tones => { const m = blend(rgb, "232, 238, 236", pale); return { dark: blend(m, "34, 44, 48", 0.5), mid: m, light: blend(m, "255, 255, 255", 0.72) }; };

/** h: cao · w: miệng rộng · neck: cuống to mấy phần miệng · flare: loe nhanh hay chậm · thick: dày khói mấy lần · dusty: chân lốc cuốn bụi cao tới mấy phần · bits: thứ bị cuốn theo · fast: quay nhanh mấy lần */
export interface Twist extends P { h: number; w: number; t: number; a: number; tones: Tones; neck?: number; flare?: number; thick?: number; dusty?: number; fast?: number; seed?: number; bits?: "la" | "vang" | "bang" | "da"; lite?: boolean; cap?: number }
/** Tâm và bán kính của lốc ở độ cao `u` (0 chân, 1 miệng) */
export function eye(o: Twist, u: number) { const { t, w, seed = 0 } = o; return { x: o.x + (sin(t / 520 + u * 2.6 + seed) * 0.1 + sin(t / 215 + u * 5.2 + seed) * 0.028) * w * u, y: o.y - o.h * u, r: (w / 2) * ((o.neck ?? 0.11) + (1 - (o.neck ?? 0.11)) * u ** (o.flare ?? 1.75)) * (1 + 0.035 * sin(t / 90 + u * 9)) }; }
/** số dải mây xoắn · từ chân lên miệng xoắn bao nhiêu (rad) */
const ARMS = 2, COIL = 10;
export function twist(g: G, half: Half, o: Twist) {
  if (o.a <= 0.012 || o.h < 3 || o.w < 3) return; const { t, w, a, tones, thick = 1, dusty = 0.42, fast = 1, seed = 0, lite } = o, back = half === "sau", old = g.globalAlpha, dust: Tones = { dark: SOIL, mid: DUST, light: "222, 208, 176" }, many = Math.round((lite ? 30 : 74) * thick), spin = t * 0.0078 * fast, cap = o.cap ?? 1;
  if (back) { // thân lốc: mảng tối mờ bên trong, miệng hở nhìn xuống lòng sâu
    const n = 14, c = eye(o, 0.6), m = eye(o, 1), q = g.createLinearGradient(c.x - w * 0.42, 0, c.x + w * 0.42, 0); q.addColorStop(0, `rgba(${tones.mid}, .16)`); q.addColorStop(0.3, `rgba(${tones.mid}, .6)`); q.addColorStop(0.62, `rgba(${tones.dark}, .62)`); q.addColorStop(1, `rgba(${tones.dark}, .22)`); g.save(); g.globalAlpha = old * a; g.fillStyle = q; g.beginPath(); for (let i = 0; i <= n; i++) { const e = eye(o, i / n); g.lineTo(e.x - e.r * 0.94, e.y); } g.ellipse(m.x, m.y, m.r * 0.94, m.r * 0.94 * TILT, 0, PI, TAU); for (let i = n; i >= 0; i--) { const e = eye(o, i / n); g.lineTo(e.x + e.r * 0.94, e.y); } g.fill();
    g.translate(m.x, m.y); g.scale(1, TILT); const h = g.createRadialGradient(0, m.r * 0.2, m.r * 0.05, 0, 0, m.r * 0.94); h.addColorStop(0, `rgba(${tones.dark}, .95)`); h.addColorStop(0.55, `rgba(${tones.dark}, .6)`); h.addColorStop(1, `rgba(${tones.mid}, .1)`); g.fillStyle = h; g.beginPath(); g.arc(0, 0, m.r * 0.94, 0, TAU); g.fill(); g.restore();
  }
  for (let i = 0; i < many; i++) { // khói quấn thành mấy dải xoắn quanh thân, vừa quay vừa bốc lên; giữa hai dải hở ra lòng tối
    const u = frac(rnd(i + seed) + (t / 2300) * (0.65 + 0.7 * rnd(i + seed + 1)) * fast), loose = i % 5 === 4, j = loose ? 0 : (rnd(i + seed + 2) - 0.5) * 1.5, an = (i % ARMS) * (TAU / ARMS) + (loose ? rnd(i + seed + 2) * TAU : j) + u * COIL + spin, z = sin(an); if (z < 0 !== back) continue; const c = eye(o, u), R = c.r * (0.86 + 0.2 * rnd(i + seed + 3)), x = c.x + cos(an) * R, y = c.y + z * R * TILT, low = u < dusty * (0.6 + 0.6 * rnd(i + seed + 6)), T = low ? dust : tones, lit = -cos(an) * 0.6 + z * 0.5 + j * 0.42, size = (c.r * 0.34 + w * 0.05) * (0.74 + 0.5 * rnd(i + seed + 4)) * (loose ? 0.8 : 1);
    g.save(); g.translate(x, y); g.rotate(0.2 * (back ? -1 : 1)); g.scale(1.5, 0.8); puff(g, 0, 0, size, back ? T.dark : lit > 0.34 ? T.light : lit < -0.2 ? T.dark : T.mid, a * (back ? 0.5 : loose ? 0.4 : 0.74) * min(1, u * 9) * min(1, (1 - u) * 7 + 0.25), i + seed, 0.14 + 0.4 * u, t / 1500 + i); g.restore();
  }
  const strands = lite ? 13 : 34; for (let i = 0; i < strands; i++) { // sợi gió vút quanh thân, chếch lên theo chiều xoáy, thon hai đầu
    const u0 = frac(rnd(i + seed + 40) + (t / 1700) * (0.7 + 0.6 * rnd(i + seed + 41)) * fast), a0 = rnd(i + seed + 42) * TAU + t * (0.0165 - 0.007 * u0) * fast, len = 0.9 + 1.5 * rnd(i + seed + 43), n = 10, up = (len / COIL) * 0.72, fat = (0.8 + 2.2 * rnd(i + seed + 45)) * (0.55 + 0.6 * u0) * max(0.7, w / 130); if (sin(a0 + len / 2) < 0 !== back) continue;
    const top: P[] = [], low: P[] = []; for (let j = 0; j <= n; j++) { const v = j / n, c = eye(o, clamp(u0 + up * v)), an = a0 + len * v, R = c.r * 1.03, x = c.x + cos(an) * R, y = c.y + sin(an) * R * TILT, d = fat * sin(PI * v) * 0.5; top.push({ x, y: y - d }); low.unshift({ x, y: y + d }); }
    g.globalAlpha = old * a * (back ? 0.35 : 0.8) * min(1, (1 - u0) * 5) * min(1, u0 * 8 + 0.2); g.fillStyle = back || i % 3 === 0 ? `rgb(${tones.dark})` : i % 3 === 1 ? "#ffffff" : `rgb(${tones.light})`; fill(g, top, low);
  }
  g.globalAlpha = old; for (let i = 0; i < (lite ? 7 : 18) * min(1, cap + 0.2); i++) { // miệng lốc tan vào một vành mây
    const an = rnd(i + seed + 60) * TAU + t * 0.0048 * fast, z = sin(an); if (z < 0 !== back) continue; const c = eye(o, 1), R = c.r * (0.92 + 0.32 * rnd(i + seed + 61)) * cap; g.save(); g.translate(c.x + cos(an) * R, c.y + z * R * TILT - 2); g.scale(1.6, 0.72); puff(g, 0, 0, w * (0.09 + 0.07 * rnd(i + seed + 62)), back ? tones.dark : cos(an) < 0.1 ? tones.light : tones.mid, a * 0.55, i, 0.36, t / 1300 + i); g.restore(); }
  for (let i = 0; i < (lite ? 7 : 16); i++) { const an = rnd(i + seed + 70) * TAU + t * 0.0105 * fast, z = sin(an); if (z < 0 !== back) continue; const R = w * (0.13 + 0.3 * rnd(i + seed + 71)), T = dusty > 0.1 ? dust : tones; g.save(); g.translate(o.x + cos(an) * R, o.y + z * R * 0.42 - 3 - 7 * rnd(i + 72)); g.scale(1.5, 0.72); puff(g, 0, 0, w * (0.07 + 0.07 * rnd(i + seed + 73)), i % 3 ? T.mid : T.light, a * 0.62, i, 0.35 + 0.3 * rnd(i + 74), t / 1100 + i); g.restore(); } // chân lốc xới bụi
  if (o.bits) for (let i = 0; i < (lite ? 7 : 17); i++) { // lá, đá, lưỡi băng bị cuốn
    const u = frac(rnd(i + seed + 80) + (t / 2600) * (0.5 + 0.8 * rnd(i + seed + 81)) * fast), an = rnd(i + seed + 82) * TAU + t * (0.0118 - 0.005 * u) * fast, z = sin(an); if (z < 0 !== back) continue; const c = eye(o, u), R = c.r * (1.06 + 0.24 * rnd(i + seed + 83)), x = c.x + cos(an) * R, y = c.y + z * R * TILT, near = 0.82 + 0.28 * z, k = a * min(1, u * 8) * min(1, (1 - u) * 6) * (back ? 0.5 : 1);
    if (o.bits === "bang") { const L = (0.2 + 0.15 * u) * near * (w / 150); put(g, "dao-bang", x, y, (back ? 0 : PI) + (rnd(i + seed + 85) - 0.35) * 0.8 * (back ? -1 : 1), L * (0.16 + 0.84 * abs(z)), L, k); continue; } // lưỡi băng chém theo chiều quay: sang hai bên thì nhìn thấy đuôi, ngắn lại
    g.save(); g.translate(x, y); g.rotate(an * 1.7 + i); g.scale(near, near * (0.35 + 0.65 * abs(cos(t / 130 + i * 2)))); g.globalAlpha = old * k; const s = 3.4 + 3 * rnd(i + seed + 84); if (o.bits === "da" || (o.bits !== "vang" && i % 4 === 0)) { g.fillStyle = i % 2 ? "#7a684c" : "#9a8662"; g.strokeStyle = "rgba(40, 28, 16, .7)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-s, s * 0.2); g.lineTo(-s * 0.3, -s * 0.8); g.lineTo(s * 0.8, -s * 0.4); g.lineTo(s * 0.7, s * 0.6); g.closePath(); g.fill(); g.stroke(); } else { g.fillStyle = o.bits === "vang" ? (i % 2 ? "#e8a92c" : "#ffdc78") : i % 2 ? "#6f8f46" : "#a39a4e"; g.strokeStyle = "rgba(40, 46, 20, .55)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-s * 1.5, 0); g.quadraticCurveTo(0, -s * 1.05, s * 1.5, 0); g.quadraticCurveTo(0, s * 1.05, -s * 1.5, 0); g.fill(); g.stroke(); } g.restore();
  }
  g.globalAlpha = old;
}

/** Hố xoáy trên mặt đất, tâm (x, y), rộng `r`. on: đã mở bao nhiêu. Vẽ dưới chân mọi người */
export interface Pit extends P { r: number; t: number; a: number; squash: number; rim: string; mid: string; deep: string; ridge: string; arms?: number; speed?: number; lite?: boolean }
export function pit(g: G, o: Pit) {
  const { r, t, a, arms = 7, speed = 1 } = o; if (a <= 0.012 || r < 3) return; const sink = r * 0.16, old = g.globalAlpha, spin = (t / 620) * speed; g.save(); g.translate(o.x, o.y); g.scale(1, o.squash); g.globalAlpha = old * a;
  const e = g.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.18); e.addColorStop(0, `rgb(${o.rim})`); e.addColorStop(0.45, `rgba(${o.rim}, .72)`); e.addColorStop(1, `rgba(${o.rim}, 0)`); g.fillStyle = e; g.beginPath(); for (let i = 0; i <= 40; i++) { const f = (i / 40) * TAU, d = r * (1.12 + 0.05 * sin(f * 5 + 1) + 0.04 * sin(f * 9 + spin)); g.lineTo(cos(f) * d, sin(f) * d); } g.fill(); // vành ngoài sụt lở, nhạt dần vào đất
  const c = g.createRadialGradient(0, sink, r * 0.03, 0, sink * 0.35, r); c.addColorStop(0, `rgb(${o.deep})`); c.addColorStop(0.2, `rgb(${o.deep})`); c.addColorStop(0.62, `rgb(${o.mid})`); c.addColorStop(1, `rgb(${o.rim})`); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  const at = (v: number, f: number): P => { const d = r * (1 - v) ** 1.05; return { x: cos(f) * d, y: sin(f) * d + sink * v }; }; for (let i = 0; i < arms; i++) for (const [off, col, w] of [[0.1, `rgba(${o.deep}, .62)`, 1.15], [0, `rgb(${o.ridge})`, 0.8]] as const) { const A: P[] = [], B: P[] = [], n = 20, f0 = (i / arms) * TAU + spin; for (let j = 0; j <= n; j++) { const v = (j / n) * 0.93, f = f0 + off + 4.1 * v ** 0.8, fat = r * 0.05 * w * (1 - v) * min(1, j / 4) * (0.7 + 0.6 * rnd(i)), p = at(v, f), q = at(v, f + 0.02), l = hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l, ny = (q.x - p.x) / l; A.push({ x: p.x + nx * fat, y: p.y + ny * fat }); B.unshift({ x: p.x - nx * fat, y: p.y - ny * fat }); } g.fillStyle = col; g.globalAlpha = old * a * (off ? 0.8 : 0.72); fill(g, A, B); }
  g.globalAlpha = old * a; for (let i = 0; i < (o.lite ? 24 : 64); i++) { const v = frac(rnd(i) + (t / 1700) * speed * (0.6 + 0.8 * rnd(i + 3))) ** 1.3, f = rnd(i + 5) * TAU + spin + 4.1 * v ** 0.8, p = at(v, f), s = (1.1 + 1.7 * rnd(i + 7)) * (1 - 0.55 * v); g.fillStyle = i % 3 ? `rgb(${o.ridge})` : `rgb(${o.deep})`; g.fillRect(p.x - s / 2, p.y - s / 2, s, s); } g.restore(); // hạt trượt dần vào tâm
}

/** Dòng khí trôi theo đường `at` (0..1): chuỗi cụm khói kéo dài, đầu đậm, đuôi mảnh dần. v: đầu dòng đang ở đâu · len: dài mấy phần đường */
export function wisp(g: G, at: (v: number) => P, v: number, len: number, size: number, rgb: string, a: number, seed: number) {
  const n = 8; for (let j = n - 1; j >= 0; j--) { const k = j / n, w = v - len * k; if (w < 0 || w > 1) continue; const p = at(w), o = at(w + 0.012); g.save(); g.translate(p.x, p.y); g.rotate(atan2(o.y - p.y, o.x - p.x)); g.scale(2.3, 0.66); puff(g, 0, 0, size * (1 - 0.72 * k), rgb, a * (1 - 0.5 * k), seed + j, 0.1 + 0.6 * k); g.restore(); }
}
/** Dòng khí bốn phía bị hút xoáy vào quả cầu, ở sau thì vẽ trước */
function streams(g: G, half: Half, p: P, r: number, t: number, a: number, rgb: readonly string[], many: number, far: number) {
  for (let i = 0; i < many; i++) { const v = frac(t / (1000 + 500 * rnd(i)) + rnd(i + 3)), tilt = 0.5 + 0.4 * rnd(i + 11), f0 = rnd(i + 7) * TAU + t / 1400, at = (w: number): P => { const f = f0 + 3.1 * w, d = r * (0.94 + far * (1 - w) ** 1.4); return { x: p.x + cos(f) * d, y: p.y + sin(f) * d * mix(tilt, 1, w * w) }; }; if (sin(f0 + 3.1 * v) < 0 !== (half === "sau")) continue; wisp(g, at, v, 0.34, r * (0.09 + 0.07 * rnd(i + 13)), rgb[i % rgb.length], 0.95 * sin(PI * v) ** 0.6 * a, i); }
}
/** Quả cầu xoáy: mặt cầu là một vòng xoáy cuốn vào lõi tối, viền sáng mỏng một bên, khí bốn phía bị hút vào */
export function darkOrb(g: G, S: Pick<MotifStage, "glow">, p: P, r: number, t: number, a: number, o: { core: string; skin: string; rim: string; streams: readonly string[]; far?: number; shine?: number; lite?: boolean }) {
  if (r < 1 || a <= 0.012) return; const old = g.globalAlpha, n = o.lite ? 7 : 15, far = o.far ?? 1.5; g.save(); const halo = g.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, r * 1.9); halo.addColorStop(0, `rgba(${o.core}, ${0.5 * a})`); halo.addColorStop(1, `rgba(${o.core}, 0)`); g.fillStyle = halo; g.beginPath(); g.arc(p.x, p.y, r * 1.9, 0, TAU); g.fill(); streams(g, "sau", p, r, t, a * 0.85, o.streams, n, far);
  g.save(); g.globalAlpha = old * a; g.translate(p.x, p.y); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); const c = g.createRadialGradient(0, 0, r * 0.12, 0, 0, r); c.addColorStop(0, `rgb(${o.core})`); c.addColorStop(0.5, `rgb(${blend(o.core, o.skin, 0.75)})`); c.addColorStop(1, `rgb(${o.core})`); g.fillStyle = c; g.fillRect(-r, -r, r * 2, r * 2);
  const arms = 4, steps = o.lite ? 6 : 10, hi = blend(o.skin, o.rim, 0.42); for (let i = 0; i < arms; i++) for (let j = 0; j < steps; j++) { // khí trên mặt cầu cuốn thành mấy cánh xoáy vào lõi
    const v = (j + 0.5) / steps, f = (i / arms) * TAU + t / 340 + 4 * v ** 0.8, d = r * 0.97 * (1 - v) ** 0.9, z = r * 0.3 * (1 - 0.68 * v); for (const [off, rgb, al, sz] of [[0.34, o.core, 0.95, 1], [0, o.skin, 0.95, 0.9], [-0.16, hi, 0.75, 0.42]] as const) { g.save(); g.rotate(f + off); g.translate(d, 0); g.rotate(PI / 2 + 0.5); g.scale(1.75, 0.62); puff(g, 0, 0, z * sz, rgb, al, i * 3 + j, 0.22, j); g.restore(); }
  }
  const eyeHole = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.56); eyeHole.addColorStop(0, `rgb(${o.core})`); eyeHole.addColorStop(0.5, `rgba(${o.core}, .95)`); eyeHole.addColorStop(1, `rgba(${o.core}, 0)`); g.fillStyle = eyeHole; g.fillRect(-r, -r, r * 2, r * 2);
  const shade = g.createRadialGradient(-r * 0.26, -r * 0.3, r * 0.3, 0, 0, r * 1.03); shade.addColorStop(0, `rgba(${o.rim}, .08)`); shade.addColorStop(0.4, `rgba(${o.core}, 0)`); shade.addColorStop(0.82, `rgba(${o.core}, .62)`); shade.addColorStop(1, `rgba(${o.core}, .97)`); g.fillStyle = shade; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); // khối tròn: sáng một bên, mép tối
  const A: P[] = [], B: P[] = []; for (let j = 0; j <= 20; j++) { const v = j / 20, f = -PI * 0.75 + (v - 0.5) * 2, z = r * 0.03 * sin(PI * v); A.push({ x: p.x + cos(f) * r, y: p.y + sin(f) * r }); B.unshift({ x: p.x + cos(f) * (r - z * 1.8), y: p.y + sin(f) * (r - z * 1.8) }); } g.fillStyle = `rgba(${o.rim}, ${0.85 * a})`; fill(g, A, B); g.globalAlpha = old; streams(g, "truoc", p, r, t, a, o.streams, n, far); g.restore(); S.glow(g, p.x, p.y, r * 1.5, o.rim, (o.shine ?? 0.05) * a);
}
/** Kẻ nằm trong lốc: quay quanh trục đứng (dẹt rồi lật mặt), trôi quanh tâm. `lift`: đang bị nhấc mấy điểm ảnh, `r`: quay rộng bao nhiêu */
export const caught = (t: number, lift: number, r: number, tilt = 0.3, rate = 105) => { const f = t / rate; return { x: cos(f * 0.55) * r, y: -lift + sin(f * 0.55) * r * TILT, kx: (cos(f) < 0 ? -1 : 1) * max(0.22, abs(cos(f))), ky: 1, turn: tilt * sin(f * 0.4) }; };
