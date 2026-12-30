/**
 * Ánh sáng, sét, sao, đao khí: tính sẵn từng điểm ảnh một lần rồi dùng lại, nên có độ loá, vân chảy và mép mềm, không phải hình phẳng tô màu.
 * lance ngọn thương ánh sáng · burst chùm sáng bùng ra · glint ánh sao có tia · qi vệt đao khí như nét cọ khô · comet sao băng · bolt tia sét · nova cú nổ ánh sáng. Các con số TỰ ĐẶT.
 */
import { TAU, clamp, rnd, soft, type G, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";
import { puff } from "./smoke";

const { sin, cos, exp, abs, hypot, atan2, min, max, floor, PI } = Math, KEEP = 40, SIDE = 128;
let grid: Float32Array | null = null;
const table = () => { if (grid) return grid; grid = new Float32Array(SIDE * SIDE); let s = 1234567; for (let i = 0; i < grid.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; grid[i] = s / 0x7fffffff; } return grid; };
/** Nhiễu mượt lấy từ bảng số có sẵn, nhanh hơn tính sin từng điểm */
export function grain(x: number, y: number) { const t = table(), i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (p: number, q: number) => t[((q & 127) << 7) | (p & 127)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }
const fbm = (x: number, y: number, n: number) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { v += a * grain(x * f + i * 17, y * f + i * 31); a *= 0.5; f *= 2.03; } return v / (1 - 0.5 ** n); };

type Px = [number, number, number, number];
const baked = new Map<string, HTMLCanvasElement>(), rgbOf = (s: string) => s.split(",").map(Number) as [number, number, number];
/** f nhận (u: 0..1 theo chiều dài, v: -1..1 theo bề ngang), trả [trắng bao nhiêu, đậm bao nhiêu, độ đặc]: màu đi từ tối qua `rgb` tới trắng */
function bake(key: string, w: number, h: number, rgb: string, f: (u: number, v: number, o: Px) => void) {
  let el = baked.get(key); if (el) return el; el = document.createElement("canvas"); el.width = w; el.height = h; const g = el.getContext("2d")!, img = g.createImageData(w, h), d = img.data, [r, gg, b] = rgbOf(rgb), o: Px = [0, 1, 0, 0];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { o[0] = 0; o[1] = 1; o[2] = 0; f((x + 0.5) / w, ((y + 0.5) / h) * 2 - 1, o); const z = clamp(o[0]), k = o[1], a = clamp(o[2]); if (a < 0.004) continue; d[i] = r * k + (255 - r * k) * z; d[i + 1] = gg * k + (255 - gg * k) * z; d[i + 2] = b * k + (255 - b * k) * z; d[i + 3] = a * 255; }
  g.putImageData(img, 0, 0); if (baked.size >= KEEP) baked.delete(baked.keys().next().value!); baked.set(key, el); return el;
}
/** Ngọn thương ánh sáng: bụng dày, hai đầu nhọn, lõi trắng, vân sáng chảy dọc thân. Mũi ở bên phải */
export const lance = (rgb: string) => bake(`thương|${rgb}`, 420, 150, rgb, (u, v, o) => {
  const W = 0.52 * (u < 0.7 ? soft(u / 0.7) ** 0.75 : max(0, 1 - (u - 0.7) / 0.3) ** 0.74), n = fbm(u * 6, v * 8, 3), q = fbm(u * 3 + 7, v * 24, 2), e = abs(v) / (W * (0.78 + 0.44 * n) + 0.002), body = exp(-(e ** 2.6) * 1.05), core = exp(-((v / (W * 0.5 + 0.002)) ** 2) * 1.3), halo = exp(-max(0, abs(v) - W * 0.7) / 0.15) * 0.4 * soft(u / 0.4) * (1 - soft((u - 0.93) / 0.07)), tail = soft(u / 0.34);
  o[0] = core * 1.05 + body * 0.5 * q; o[1] = 0.82 + 0.3 * body; o[2] = (body * (0.72 + 0.5 * q) + core * 0.6) * tail + halo * tail * (1 - abs(v) ** 3);
});
/** Chùm sáng bùng ra: tia dài ngắn không đều, giữa loá trắng */
export const burst = (rgb: string, k = 0) => bake(`nổ|${rgb}|${k}`, 280, 280, rgb, (u, v, o) => {
  const x = u * 2 - 1, r = hypot(x, v), c = r > 0.001 ? x / r : 1, s = r > 0.001 ? v / r : 0, p = grain(c * 15 + 20 + k * 40, s * 15 + 20) ** 2.6 * 1.5 + grain(c * 5 + 60 + k * 9, s * 5 + 33) ** 2 * 0.5, I = exp((-r / (0.12 + 0.62 * p)) * 1.7), core = exp(-((r / 0.19) ** 2)); o[0] = core * 1.2 + I * 0.95 - r * 0.35; o[1] = 1; o[2] = (I * 1.15 + core) * (1 - soft((r - 0.74) / 0.26));
});
/** Ánh sao: đốm sáng có bốn tia dài, bốn tia ngắn */
export const glint = (rgb: string) => bake(`sao|${rgb}`, 200, 200, rgb, (u, v, o) => {
  const x = u * 2 - 1, r = hypot(x, v), a = abs(x), b = abs(v), p = abs(x + v) * 0.707, q = abs(x - v) * 0.707, ray = exp(-b / 0.011 - a / 0.3) + exp(-a / 0.011 - b / 0.3) + 0.6 * (exp(-p / 0.01 - q / 0.13) + exp(-q / 0.01 - p / 0.13)), core = exp(-((r / 0.075) ** 2)), halo = exp(-r / 0.15) * 0.42; o[0] = core * 1.3 + ray * 0.9 + halo * 0.2; o[1] = 1; o[2] = (core * 1.2 + ray * 1.1 + halo) * (1 - soft((r - 0.8) / 0.2));
});
/** Đao khí: vầng khuyết như nét cọ khô, mép trước sắc và sáng, mép sau tơi ra từng sợi. Bay về bên phải */
export const qi = (rgb: string) => bake(`khí|${rgb}`, 260, 230, rgb, (u, v, o) => {
  const X = (u * 2 - 1) * 1.13 + 0.62, r = hypot(X, v), f = atan2(v, X), wide = 0.98; if (abs(f) > wide) return; const R = 1.34, th = 0.62 * cos((f * PI) / 2 / wide) ** 0.72, s = (R - r) / (th + 0.001); if (s < -0.12 || s > 1) return;
  const hair = grain(r * 46, f * 4 + 3) * 0.62 + grain(r * 19 + 40, f * 9) * 0.38, edge = exp(-((s / 0.07) ** 2)), dry = soft((hair + 0.42 - s * 0.98) / 0.3); o[0] = edge * 0.9; o[1] = 0.55 + 0.6 * s; o[2] = s < 0 ? edge : max(edge * 0.95, dry * (1 - s) ** 0.55 * 0.95) * (1 - soft((abs(f) - wide * 0.86) / (wide * 0.14)));
});
/** Sao băng: đầu cháy trắng, đuôi lửa tơi dài. Đầu ở bên phải */
export const comet = (rgb: string, k = 0) => bake(`băng|${rgb}|${k}`, 440, 170, rgb, (u, v, o) => {
  const hd = hypot((u - 0.84) * 5.18, v), W = u < 0.84 ? 0.07 + 0.46 * (u / 0.84) ** 1.9 : 0.53 * Math.sqrt(max(0, 1 - ((u - 0.84) / 0.1) ** 2)), n = fbm(u * 4.2 + k * 5.3, v * 8.5 + k * 2.1, 4), d = (W * 1.18 - abs(v)) / (0.13 + 0.12 * u) + (n - 0.55) * 4.6 * (1.04 - u * 0.72), head = exp(-((hd / 0.4) ** 2)); o[0] = head * 1.7 + soft((d - 1.2) * 0.55) * u * u * 0.95; o[1] = 0.28 + 0.85 * soft(d * 0.5); o[2] = max(soft(d * 0.55 + 0.08) * soft(u / 0.14) * (0.22 + 0.78 * u), soft((0.62 - hd) / 0.26));
});
/** Lưỡi trăng lưỡi liềm: phần nằm giữa hai cung tròn, mép ngoài sáng gắt, mép trong tơi thành sợi mờ. Bụng cong về bên phải, hai mũi nhọn ở trên dưới */
export const sickle = (rgb: string) => bake(`liềm|${rgb}`, 200, 360, rgb, (u, v, o) => {
  const X = u * 1.02 - 0.3, out = 1.1 - hypot(X + 0.55, v), inn = hypot(X + 1.8, v) - 2.0393, tip = 1 - soft((abs(v) - 0.8) / 0.15); if (out < 0) { const h = exp(out / 0.028) * 0.6 * tip; o[0] = 0.5; o[2] = h; return; } if (inn < -0.03) return;
  const s = out / (out + max(0, inn) + 0.001), f = atan2(v, X + 0.55), hair = grain(s * 9 + 7, f * 5 + 5) * 0.55 + grain(out * 60 + 3, f * 9 + 40) * 0.45, edge = exp(-((out / 0.035) ** 2)); o[0] = edge * 1.2 + (1 - s) ** 2 * 0.62 + 0.25 * hair; o[1] = 0.72 + 0.4 * (1 - s); o[2] = max(edge, soft((1.12 - s + (hair - 0.5) * 0.8) / 0.5) * (0.92 - 0.35 * s)) * soft((inn + 0.03) / 0.05);
});
/** Trăng tròn: mặt trăng có vệt sẫm, quầng sáng toả quanh */
export const moon = (rgb: string) => bake(`trăng|${rgb}`, 260, 260, rgb, (u, v, o) => { const x = u * 2 - 1, r = hypot(x, v), n = fbm(x * 2.7 + 12, v * 2.7 + 7, 4), sea = soft((n - 0.44) / 0.2), disc = 1 - soft((r - 0.44) / 0.025), halo = exp(-max(0, r - 0.43) / 0.12) * 0.5 * (1 - soft((r - 0.7) / 0.3)); o[0] = disc * (0.96 - 0.92 * sea - 0.25 * (r / 0.44) ** 4) + halo * 0.1; o[1] = 1 - 0.2 * disc * sea; o[2] = max(disc, halo); });
/** Lớp khí bị tiếng động ép lại, nhìn ra một vỏ cầu mỏng: mép trước sẫm rồi loá trắng, sau mép là hơi mờ kéo sợi về phía nguồn, thêm hai nếp dội yếu dần. Tâm ở giữa tấm, mép trước ở 0,95 nửa bề rộng. open: loe về mỗi bên bao nhiêu (rad), từ 3 trở lên là cả vòng tròn */
export const boom = (rgb: string, open = 9) => bake(`ép|${rgb}|${open}`, 320, 320, rgb, (u, v, o) => {
  const x = u * 2 - 1, r = hypot(x, v) / 0.95, d = 1 - r; if (d < -0.045 || d > 0.62) return; const f = atan2(v, x), win = open > 3 ? 1 : 1 - soft((abs(f) - open * 0.5) / (open * 0.5)); if (win <= 0) return; const c = cos(f), s = sin(f), hair = grain(c * 21 + 30, s * 21 + 30 + r * 2) * 0.6 + grain(c * 47 + 60, s * 47 + 60 + r * 3) * 0.4, whole = open > 3, fold = whole ? 0.12 + 1.15 * soft((grain(c * 2.6 + 9, s * 2.6 + 9) * 0.7 + grain(c * 7 + 40, s * 7 + 40) * 0.3 - 0.24) / 0.5) : 0.65 + 0.5 * grain(c * 6 + 9, s * 6 + 9); // cả vòng thì chỗ đậm chỗ nhạt, khỏi thành cái đai tròn
  if (d < 0) { o[1] = 0.28; o[2] = 0.42 * exp(-((d / 0.02) ** 2)) * win; return; } const edge = exp(-((d / 0.013) ** 2)) * fold, sheen = exp(-d / (whole ? 0.17 : 0.12)) * (whole ? (0.3 + 0.35 * hair) * fold : 0.12 + 0.95 * soft((hair - 0.28) / 0.4)) * 0.62, echo = (exp(-(((d - 0.15) / 0.016) ** 2)) * 0.5 + exp(-(((d - 0.27) / 0.02) ** 2)) * 0.28) * fold; o[0] = edge * 1.1 + sheen * 0.75 + echo * 0.8; o[1] = 0.92; o[2] = min(1, edge + sheen + echo) * win * (1 - soft((d - 0.42) / 0.2));
});
/** Đặt một tấm sáng: tâm (x, y), xoay `ang`, dài `long`, bề ngang nhân thêm `fat`. add: cộng sáng, cho chỗ chồng lên nhau rực hơn */
export function shine(g: G, el: HTMLCanvasElement, x: number, y: number, ang: number, long: number, a: number, fat = 1, add = false) { if (a <= 0.01 || long < 1) return; const k = long / el.width; g.save(); g.globalAlpha *= min(1, a); if (add) g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(ang); g.scale(k, k * fat); g.drawImage(el, -el.width / 2, -el.height / 2); g.restore(); }
/** Ánh sao tại (x, y), tia dài `r` */
export const twinkle = (g: G, x: number, y: number, r: number, rgb: string, a: number, turn = 0) => shine(g, glint(rgb), x, y, turn, r * 2, a);

/** Tia sét từ a tới b: gãy khúc, đâm nhánh. Cùng `seed` thì cùng hình; `jag` gãy mạnh tới đâu */
export function bolt(g: G, a: P, b: P, seed: number, w: number, rgb: string, al: number, jag = 0.13, forks = 2) {
  if (al <= 0.02) return; const far = hypot(b.x - a.x, b.y - a.y); if (far < 2) return; let pts: P[] = [a, b], d = far * jag, s = seed * 7.3 + 1; const steps = far > 70 ? 5 : 4;
  for (let k = 0; k < steps; k++) { const q: P[] = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], L = hypot(p1.x - p0.x, p1.y - p0.y) || 1, o = (rnd((s += 1.37)) - 0.5) * 2 * d; q.push(p0, { x: (p0.x + p1.x) / 2 - ((p1.y - p0.y) / L) * o, y: (p0.y + p1.y) / 2 + ((p1.x - p0.x) / L) * o }); } q.push(b); pts = q; d *= 0.55; }
  g.save(); g.lineJoin = g.lineCap = "round"; g.beginPath(); for (const p of pts) g.lineTo(p.x, p.y); for (const [k, c] of [[5.4, `rgba(${rgb}, ${0.2 * al})`], [2.3, `rgba(${rgb}, ${0.8 * al})`], [0.95, `rgba(255, 255, 255, ${al})`]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.stroke(); } g.restore();
  for (let i = 0; i < forks; i++) { const at = floor(pts.length * (0.18 + 0.6 * rnd(seed + i * 3.1))), p = pts[at], an = atan2(b.y - a.y, b.x - a.x) + (rnd(seed + i * 5.7) < 0.5 ? -1 : 1) * (0.45 + 0.6 * rnd(seed + i)), L = far * (0.14 + 0.18 * rnd(seed + i * 2.3)); bolt(g, p, { x: p.x + cos(an) * L, y: p.y + sin(an) * L }, seed + 11 + i, w * 0.55, rgb, al * 0.8, 0.16, 0); }
}
/** Điện chạy lằng nhằng trên một vùng quanh `p`, rộng w, cao h. t để tia nhảy liên tục */
export function crackle(g: G, p: P, w: number, h: number, t: number, n: number, rgb: string, a: number) { for (let i = 0; i < n; i++) { const s = floor(t / 52 + i * 0.37) * 3.7 + i * 11, x0 = p.x + (rnd(s) - 0.5) * w, y0 = p.y + (rnd(s + 1) - 0.5) * h, an = rnd(s + 2) * TAU, L = (0.35 + 0.4 * rnd(s + 3)) * max(w, h); bolt(g, { x: x0, y: y0 }, { x: x0 + cos(an) * L, y: y0 + sin(an) * L * 0.8 }, s, 1.15, rgb, a * (0.5 + 0.5 * rnd(s + 4)), 0.2, 0); } }

/** Nổ ánh sáng: loá trắng, chùm tia không đều, sóng ép mềm quét trên mặt đất, bụi bị thổi dạt ra. pit: để lại hố cháy sém */
export function nova(q: MotifCast, S: MotifStage, p: P, wait: number, R: number, rgb: string, o: { pit?: boolean; dust?: string; ground?: P } = {}) {
  const at = o.ground ?? { x: p.x, y: p.y + 24 }, dust = o.dust ?? "198, 182, 150"; S.add(wait, 660, (g, k) => { const e = 1 - (1 - k) ** 3, f = (1 - k) ** 1.4; shine(g, burst(rgb, 0), p.x, p.y, k * 0.2, R * (1.7 + 2.3 * e), f); shine(g, burst(rgb, 1), p.x, p.y, 1 - k * 0.35, R * (1.1 + 1.7 * e), f, 1, true); S.glow(g, p.x, p.y, R * (1 - 0.45 * k), "255, 255, 255", f * f); twinkle(g, p.x, p.y, R * (1.5 + 0.5 * e), rgb, (1 - k) ** 2.4, 0.12); });
  S.add(wait, 560, (g, k) => { const e = 1 - (1 - k) ** 2.6, r = R * (0.4 + 2.1 * e), f = (1 - k) ** 1.3; g.save(); g.translate(at.x, at.y); g.scale(1, q.squash * 0.8); const c = g.createRadialGradient(0, 0, r * 0.58, 0, 0, r); c.addColorStop(0, `rgba(${rgb}, 0)`); c.addColorStop(0.72, `rgba(${rgb}, ${0.36 * f})`); c.addColorStop(0.93, `rgba(255, 255, 255, ${0.85 * f})`); c.addColorStop(1, "rgba(255, 255, 255, 0)"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }, at.y - 1);
  S.add(wait + 40, 820, (g, k) => { const e = 1 - (1 - k) ** 2.4, n = q.lite ? 9 : 22; for (let i = 0; i < n; i++) { const b = (i / n) * TAU + rnd(i) * 0.5, d = R * (0.5 + 1.5 * e * (0.7 + 0.5 * rnd(i + 2))); puff(g, at.x + cos(b) * d, at.y + sin(b) * d * q.squash * 0.72 - R * 0.1 * e, R * (0.16 + 0.24 * e) * (0.7 + 0.6 * rnd(i + 4)), dust, 0.7 * (1 - k) ** 1.1, i, 0.3 + 0.65 * k, k + i); } }, at.y + 2);
  if (o.pit) S.add(wait, 1300, (g, k) => { const on = soft(k * 14), f = 1 - soft((k - 0.6) / 0.4), hot = exp(-k * 4.5); g.save(); g.translate(at.x, at.y + 1); g.scale(1, q.squash * 0.72); g.globalAlpha *= f * on; const c = g.createRadialGradient(0, R * 0.12, R * 0.05, 0, 0, R * 0.92); c.addColorStop(0, "rgba(22, 16, 14, .95)"); c.addColorStop(0.55, "rgba(44, 32, 24, .82)"); c.addColorStop(0.82, "rgba(88, 66, 44, .5)"); c.addColorStop(1, "rgba(88, 66, 44, 0)"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * 0.94, 0, TAU); g.fill(); for (let i = 0; i < 26; i++) { const b = (i / 26) * TAU + rnd(i) * 0.3, r = R * (0.56 + 0.2 * rnd(i + 3)), z = R * (0.05 + 0.06 * rnd(i + 6)); g.fillStyle = i % 3 ? "rgba(58, 44, 32, .85)" : "rgba(120, 98, 70, .8)"; g.beginPath(); for (let j = 0; j < 5; j++) { const f = (j / 5) * TAU + i, d = z * (0.7 + 0.6 * rnd(i * 5 + j)); g.lineTo(cos(b) * r + cos(f) * d, sin(b) * r + sin(f) * d); } g.fill(); } if (hot > 0.03) { const h = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.62); h.addColorStop(0, `rgba(255, 255, 255, ${hot})`); h.addColorStop(0.5, `rgba(${rgb}, ${0.8 * hot})`); h.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = h; g.beginPath(); g.arc(0, 0, R * 0.62, 0, TAU); g.fill(); } g.restore(); }, at.y - 3); // hố sụt, đất đá vỡ quanh miệng, đáy còn đỏ rực một lúc
}
