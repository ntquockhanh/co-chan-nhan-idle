/**
 * Nước có khối thật: rải giọt nước (tròn, hoặc kéo dài theo chiều chảy) lên một tấm lưới nhỏ, chỗ nhiều giọt thì dày. Rồi tính từng điểm của mặt nước:
 * dốc về phía sáng thì loá, mép mỏng thì trong và có viền sẫm, phía khuất sáng hắt lên như giọt thủy tinh, chỗ xô mạnh thì sủi bọt trắng.
 * Cách dùng: drop từng giọt rồi pour để vẽ hết ra sân. Các con số TỰ ĐẶT.
 */
import { grain } from "./glowSheet";
import { clamp, mix, soft, type G } from "./skillKit";

const { sin, cos, sqrt, min, max, floor, ceil, abs } = Math;
/** lưới rộng, cao nhất · nhiều nhất mấy điểm lưới một khung (nhiều hơn thì vẽ thưa đi) · dày tới đâu thì thành nước · mép mềm chừng nào */
const WIDE = 448, TALL = 336, MOST = 42000, SKIN = 0.3, EDGE = 0.13;
type Rgb = readonly [number, number, number];
/** sắc của nước: chỗ sâu, chỗ vừa, chỗ mỏng hứng sáng · bọt */
export interface Hue { deep: Rgb; mid: Rgb; pale: Rgb; foam: Rgb }
export const CREEK: Hue = { deep: [12, 66, 100], mid: [84, 170, 208], pale: [218, 243, 249], foam: [248, 253, 254] };
export const BLOOD: Hue = { deep: [44, 0, 6], mid: [138, 8, 20], pale: [214, 62, 60], foam: [240, 150, 140] };
export const MOONLIT: Hue = { deep: [14, 28, 56], mid: [62, 104, 158], pale: [204, 224, 248], foam: [240, 247, 255] };

const F = new Float32Array(WIDE * TALL), A = new Float32Array(WIDE * TALL), D = new Float32Array(WIDE * TALL);
let W = 0, H = 0, X = 0, Y = 0, K = 1, img: ImageData | null = null, turn = 0;
const sheets: HTMLCanvasElement[] = [], ramps = new Map<Hue, Uint8ClampedArray>();
/** Vân bọt lặp lại được, tính một lần */
let froth: Float32Array | null = null;
function bubbles() { if (froth) return froth; froth = new Float32Array(128 * 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) froth[(y << 7) | x] = 0.55 * grain(x / 4, y / 4) + 0.45 * grain(x / 2 + 64, y / 2 + 64); return froth; }
function ramp(h: Hue) { let r = ramps.get(h); if (r) return r; r = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const k = i / 255; for (let c = 0; c < 3; c++) r[i * 3 + c] = k < 0.5 ? mix(h.deep[c], h.mid[c], k * 2) : mix(h.mid[c], h.pale[c], (k - 0.5) * 2); } ramps.set(h, r); return r; }

/** Các giọt của khung đang dựng: x, y, bán kính, dày, bọt, sắc, kéo dài, hướng */
const EACH = 8, MANY = 900, list = new Float32Array(MANY * EACH); let count = 0;
/** Thêm một giọt tại (x, y) bán kính `r`. much: dày · foam: bọt 0..1 · tone: 0 sẫm, 1 nhạt · long: kéo dài mấy lần theo hướng `ang` (âm: kéo dài mà không có gân, cho vũng nước trên đất) */
export function drop(x: number, y: number, r: number, much = 1, foam = 0, tone = 0.5, long = 1, ang = 0) { if (count >= MANY || r < 0.5 || much <= 0.02) return; list.set([x, y, r, much, foam, tone, long, ang], count++ * EACH); }
/** Sợi nước: mỗi giọt có mấy đường gân chạy dọc chiều chảy, giọt nào gân nấy */
const VEIN = 24; let veins: Float32Array | null = null;
function threads() { if (veins) return veins; veins = new Float32Array(VEIN * 64); for (let i = 0; i < 64; i++) for (let j = 0; j < VEIN; j++) veins[i * VEIN + j] = 0.35 + 1.3 * grain(i * 9.7 + j * 0.62, i * 3.1); return veins; }
function dab(x: number, y: number, r: number, much: number, foam: number, tone: number, long: number, ang: number, id: number) {
  const px = (x - X) * K, py = (y - Y) * K, ra = r * abs(long) * K, rb = r * K, c = cos(ang), s = sin(ang), ex = sqrt((ra * c) ** 2 + (rb * s) ** 2), ey = sqrt((ra * s) ** 2 + (rb * c) ** 2), x0 = max(0, ceil(px - ex)), x1 = min(W - 1, floor(px + ex)), y0 = max(0, ceil(py - ey)), y1 = min(H - 1, floor(py + ey)), ia = 1 / (ra * ra), ib = 1 / rb, tex = threads(), row = (id & 63) * VEIN, plain = long < 1.5, half = VEIN / 2 - 0.01;
  for (let j = y0; j <= y1; j++) { const dy = j - py; for (let q = x0, i = j * WIDE + x0; q <= x1; q++, i++) { const dx = q - px, u = dx * c + dy * s, v = (dy * c - dx * s) * ib, z = 1 - u * u * ia - v * v; if (z <= 0) continue; const n = plain ? 1 : tex[row + ((v + 1) * half | 0)], m = z * z * much * n; F[i] += m; A[i] += m * foam * n; D[i] += m * tone; } }
}
/** a: đậm nhạt · clear: nước trong tới đâu (0 đặc, 1 nhìn xuyên) · fine: mấy điểm lưới cho một đơn vị sân · drift: vân bọt trôi đi đâu */
export interface Pour { a?: number; clear?: number; fine?: number; drift?: { x: number; y: number } }
/** Dựng các giọt đã thêm thành mặt nước rồi vẽ ra sân */
export function pour(g: G, hue: Hue, { a = 1, clear = 0.3, fine = 0.85, drift }: Pour = {}) {
  const n = count; count = 0; if (!n || a <= 0.01) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n * EACH; i += EACH) { const z = list[i + 2] * max(1, abs(list[i + 6])) + 2; x0 = min(x0, list[i] - z); x1 = max(x1, list[i] + z); y0 = min(y0, list[i + 1] - z); y1 = max(y1, list[i + 1] + z); }
  const w = x1 - x0, h = y1 - y0; K = min(fine, WIDE / w, TALL / h, sqrt(MOST / (w * h))); X = x0; Y = y0; W = max(3, min(WIDE, ceil(w * K))); H = max(3, min(TALL, ceil(h * K))); const m = H * WIDE; F.fill(0, 0, m); A.fill(0, 0, m); D.fill(0, 0, m);
  for (let i = 0; i < n * EACH; i += EACH) dab(list[i], list[i + 1], list[i + 2], list[i + 3], list[i + 4], list[i + 5], list[i + 6], list[i + 7], i / EACH); paint(g, hue, a, clear, drift);
}
function paint(g: G, hue: Hue, a: number, clear: number, drift = { x: 0, y: 0 }) {
  img ??= new ImageData(WIDE, TALL); const o = img.data, col = ramp(hue), tex = bubbles(), [fr, fg, fb] = hue.foam, ox = floor(drift.x * K) & 127, oy = floor(drift.y * K) & 127; let any = false;
  for (let y = 0; y < H; y++) { let i = y * WIDE, p = i * 4; for (let x = 0; x < W; x++, i++, p += 4) {
    const f = F[i]; if (f <= SKIN) { o[p + 3] = 0; continue; } any = true;
    const l = x ? F[i - 1] : f, r = x < W - 1 ? F[i + 1] : f, u = y ? F[i - WIDE] : f, d = y < H - 1 ? F[i + WIDE] : f, k = 2.5 / (0.5 + f), nx = (l - r) * k, ny = (u - d) * k, q = 1 / sqrt(nx * nx + ny * ny + 1);
    const lit = (0.52 - 0.46 * nx - 0.72 * ny) * q, back = max(0, (0.5 * nx + 0.68 * ny) * q), h = max(0, (0.84 - 0.3 * nx - 0.46 * ny) * q), h2 = h * h, h4 = h2 * h2, h8 = h4 * h4, gleam = h8 * h8 * h8 * h4; // mũ 28: đốm loá
    const rim = 1 - soft((f - SKIN) / 0.4), n = tex[(((y + oy) & 127) << 7) | ((x + ox) & 127)], foam = A[i] / f, wh = clamp((foam * 1.35 + n * 0.75 - 0.86) * 1.9), c = clamp(0.1 + (D[i] / f) * 0.62 + (lit - 0.45) * 0.75 + back * back * 0.7 - rim * (0.42 - 0.3 * D[i] / f) + (n - 0.5) * 0.16), z = floor(c * 255) * 3, spark = clamp((gleam - 0.42) * 1.9) * (1 - rim * 0.5), w = clamp(wh * (0.72 + 0.4 * lit) + spark), e = soft((f - SKIN) / EDGE), thick = (1 - clear) * (0.5 + 0.5 * min(1, f * 0.5)) + 0.26 * rim + 0.2 * back;
    o[p] = col[z] + (fr - col[z]) * w; o[p + 1] = col[z + 1] + (fg - col[z + 1]) * w; o[p + 2] = col[z + 2] + (fb - col[z + 2]) * w; o[p + 3] = 255 * e * min(1, thick + (1 - thick) * w);
  } }
  if (!any) return; const el = (sheets[(turn = (turn + 1) % 4)] ??= Object.assign(document.createElement("canvas"), { width: WIDE, height: TALL })), c = el.getContext("2d")!; c.putImageData(img, 0, 0, 0, 0, W, H); const old = g.globalAlpha; g.globalAlpha = old * min(1, a); g.drawImage(el, 0, 0, W, H, X, Y, W / K, H / K); g.globalAlpha = old;
}
