/**
 * Khói, bụi, sương có vân thật: mỗi cụm là một mảng nhiễu cuộn, sáng ở trên, sẫm ở dưới, mép bị gặm dần thành sợi rồi tan. Vẽ sẵn bằng phép tính (không cần ảnh), nhuộm theo màu.
 * `puff` vẽ một cụm · `plume` thả cả luồng: cụm mới sinh ở gốc, phồng ra, xoay, bốc lên, tan. Các con số TỰ ĐẶT.
 */
const { sin, cos, min, max, floor, hypot, exp, PI } = Math, TAU = PI * 2;
/** cỡ tấm vẽ sẵn · số dáng khác nhau · số nấc từ đặc tới tơi */
const N = 96, KINDS = 5, STAGES = 3, KEEP = 26;
const clamp = (v: number) => min(1, max(0, v)), step = (a: number, b: number, v: number) => { const c = clamp((v - a) / (b - a)); return c * c * (3 - 2 * c); };
const rnd = (n: number) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

const hash = (x: number, y: number, s: number) => { const v = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - floor(v); };
function noise(x: number, y: number, s: number) { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; }
const fbm = (x: number, y: number, s: number, oct: number) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise(x * f, y * f, s + i * 13); a *= 0.5; f *= 2.03; } return v / (1 - 0.5 ** oct); };

/** Độ đặc và sáng tối của từng dáng, tính một lần */
interface Field { d: Float32Array; lit: Float32Array }
const fields: Field[] = [];
/** Một cụm là nhiều quả tròn to nhỏ dính nhau như bông súp lơ, mặt sần bằng nhiễu; sáng tối tính theo độ dốc của mặt */
function field(v: number): Field {
  if (fields[v]) return fields[v]; const d = new Float32Array(N * N), h = new Float32Array(N * N), lit = new Float32Array(N * N), s = 3 + v * 17, balls: [number, number, number][] = [[0, 0.06, 0.52]];
  for (let i = 0; i < 24; i++) { const big = i < 9, a = (i / (big ? 9 : 15)) * TAU + rnd(s + i) * 0.9, r = big ? 0.2 + 0.24 * rnd(s + i + 50) : 0.44 + 0.24 * rnd(s + i + 50); balls.push([cos(a) * r * (big ? 1.25 : 1), sin(a) * r * (big ? 1.12 : 0.94), big ? 0.28 + 0.16 * rnd(s + i + 90) : 0.13 + 0.12 * rnd(s + i + 90)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = (x / N) * 2 - 1, py = (y / N) * 2 - 1, qx = px + (fbm(px * 2.4 + 5, py * 2.4 + 2, s, 3) - 0.5) * 0.26, qy = py + (fbm(px * 2.4 + 9, py * 2.4 + 7, s + 3, 3) - 0.5) * 0.26; let sum = 0;
    for (const [bx, by, r] of balls) { const z = r * r - (qx - bx) ** 2 - (qy - by) ** 2; if (z > 0) sum += (z / (r * 0.62)) ** 3; }
    const top = Math.cbrt(sum), grain = fbm(px * 4.2 + 4, py * 4.2 + 4, s + 9, 4), rim = 1 - step(0.78, 0.99, hypot(px, py)); h[y * N + x] = top * 0.8 + grain * 0.2; d[y * N + x] = step(0, 0.62, top) * (0.42 + 0.78 * grain) * rim;
  }
  const at = (x: number, y: number) => h[min(N - 1, max(0, y)) * N + min(N - 1, max(0, x))];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let gx = 0, gy = 0; for (const w of [2, 4, 7]) { gx += (at(x + w, y) - at(x - w, y)) / w; gy += (at(x, y + w) - at(x, y - w)) / w; } lit[y * N + x] = max(0.34, min(1.42, 0.94 + 2.1 * (gx * 0.4 + gy * 0.85) - 0.22 * ((y / N) * 2 - 1))); }
  return (fields[v] = { d, lit });
}
/** Tính sẵn từng dáng một, rải ra nhiều nhịp nghỉ để không khựng lúc dùng lần đầu */
export function warmSmoke() { for (let v = 0; v < KINDS; v++) if (!fields[v]) setTimeout(() => field(v), 120 + v * 60); }

const dyed = new Map<string, (HTMLCanvasElement | undefined)[]>();
function sprite(rgb: string, v: number, s: number): HTMLCanvasElement {
  let set = dyed.get(rgb); if (!set) { if (dyed.size >= KEEP) dyed.delete(dyed.keys().next().value!); dyed.set(rgb, (set = [])); } const i = v * STAGES + s, old = set[i]; if (old) return old;
  const { d, lit } = field(v), el = document.createElement("canvas"); el.width = el.height = N; const g = el.getContext("2d")!, img = g.createImageData(N, N), o = img.data, [r, gg, b] = rgb.split(",").map(Number), low = [0.02, 0.2, 0.42][s], gleam = 1.5 * min(1, 0.3 + (1.1 * max(r, gg, b)) / 255); // khói màu tối thì chỗ hứng sáng cũng chỉ sáng vừa
  for (let p = 0; p < N * N; p++) { const a = step(low, low + 0.78, d[p]); if (a <= 0) continue; const l = lit[p], dark = min(1, 0.36 + 0.64 * l), hot = max(0, l - 1) * gleam; [r, gg, b].forEach((c, k) => { const z = c * dark; o[p * 4 + k] = z + (255 - z) * min(0.8, hot); }); o[p * 4 + 3] = 255 * a * (0.96 - 0.1 * s); }
  g.putImageData(img, 0, 0); return (set[i] = el);
}
/** Một cụm khói tâm (x, y), bán kính `r`. v: dáng nào · age: 0 mới sinh, đặc; 1 sắp tan, tơi thành sợi · turn: xoay (rad) */
export function puff(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number, v = 0, age = 0, turn = 0) {
  if (a <= 0.012 || r < 0.6) return; const kind = floor(v) % KINDS, z = clamp(age) * (STAGES - 1), s = min(STAGES - 2, floor(z)), f = z - s, old = g.globalAlpha, w = r * 2.24, flip = floor(v / KINDS) % 2 ? -1 : 1;
  g.save(); g.translate(x, y); if (turn) g.rotate(turn); if (flip < 0) g.scale(-1, 1); if (f < 0.98) { g.globalAlpha = old * min(1, a) * (1 - f * f); g.drawImage(sprite(rgb, kind, s), -w / 2, -w / 2, w, w); } if (f > 0.02) { g.globalAlpha = old * min(1, a) * (1 - (1 - f) ** 2); g.drawImage(sprite(rgb, kind, s + 1), -w / 2, -w / 2, w, w); } g.restore();
}
const shades = new Map<string, [string, string, string]>();
/** Ba sắc của một màu khói: phần khuất, phần giữa, phần hứng sáng */
function tones(rgb: string): [string, string, string] { let t = shades.get(rgb); if (!t) { const c = rgb.split(",").map(Number), mul = (m: number, w: number) => c.map((v) => floor(v * m + (255 - v * m) * w)).join(", "); shades.set(rgb, (t = [mul(0.66, 0), rgb, mul(1, 0.3)])); } return t; }

/** t: đã thả bao lâu · born: thả dần trong bao lâu · life: mỗi cụm sống bao lâu (đều là mili giây) · r: cỡ một cụm · spread: toả rộng · rise: bốc cao · wind: bị đẩy đi · flat: bẹp xuống (khói bò sát đất) · swirl: quay quanh tâm mấy vòng · from: nơi phun ra, cụm khói bay từ đó tới chỗ toả */
export interface Plume { x: number; y: number; t: number; n: number; born: number; life: number; r: number; spread: number; rise: number; rgb: string; a?: number; seed?: number; flat?: number; wind?: { x: number; y: number }; swirl?: number; from?: { x: number; y: number }; fly?: number }
export function plume(g: CanvasRenderingContext2D, o: Plume) {
  const { t, n, born, life, seed = 0, a = 1, flat = 0.55, swirl = 0, fly = 0 } = o, [dark, mid, light] = tones(o.rgb);
  for (let i = 0; i < n; i++) {
    const s = i * 3.7 + seed * 19, t0 = (i / n) * born, L = life * (0.72 + 0.56 * rnd(s)), k = (t - t0) / L; if (k <= 0 || k >= 1) continue;
    const open = 1 - exp(-3.4 * k), way = rnd(s + 1) * TAU + swirl * TAU * k, d = o.spread * open * (0.28 + 0.72 * Math.sqrt(rnd(s + 2))), size = o.r * (0.42 + 0.72 * (1 - exp(-4.2 * k))) * (0.68 + 0.64 * rnd(s + 3)), up = o.rise * (0.55 + 0.9 * rnd(s + 4)) * k ** 0.85;
    let x = o.x + cos(way) * d + (o.wind?.x ?? 0) * k + sin(k * 5 + s) * o.spread * 0.07, y = o.y + sin(way) * d * flat - up + (o.wind?.y ?? 0) * k; if (o.from && fly) { const m = clamp((t - t0) / fly), e = 1 - (1 - m) ** 2.1; x = o.from.x + (x - o.from.x) * e; y = o.from.y + (y - o.from.y) * e - sin(PI * e) * o.r * 0.3; }
    const hi = clamp(0.5 - (sin(way) * d * flat - up) / (o.spread * 1.1 + 1)); puff(g, x, y, size, hi > 0.72 ? light : hi < 0.34 ? dark : mid, a * min(1, k * 7) * (1 - k) ** 0.55, floor(rnd(s + 5) * KINDS * 2), 0.12 + k * 0.95, (rnd(s + 6) - 0.5) * (0.9 + 1.7 * k));
  }
}
