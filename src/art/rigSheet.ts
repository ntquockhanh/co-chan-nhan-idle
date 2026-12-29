/**
 * Bộ phận rời của rồng, rắn, rết, hạc, chim (fx/xuong.webp, cắt bằng tools/cat-xuong-thu.py từ HU-TO-5, HU-TO-6): lấy từng mảnh và nhuộm theo màu chiêu.
 * Ghép thành con vật cử động được: skillSerpent.ts (thân dài), skillBird.ts (chim).
 */
import META from "../assets/art/fx/xuong.json";
import sheetSrc from "../assets/art/fx/xuong.webp";

export type PartId = keyof typeof META;
/** px, py: khớp nối của mảnh · dx, dy: khớp này lệch bao nhiêu so với khớp của mảnh cha (hàm so với đầu, cẳng so với đùi) */
export interface Part { el: HTMLCanvasElement; w: number; h: number; px: number; py: number; dx: number; dy: number }
type Rgb = [number, number, number];

const sheet = Object.assign(new Image(), { src: sheetSrc }), made = new Map<string, Part>();
void sheet.decode?.().catch(() => {}); // giải nén sẵn, chiêu đầu trận khỏi khựng
const { min, max } = Math, clamp = (v: number) => min(1, max(0, v)), mix = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as Rgb;
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const css = (c: Rgb) => `rgb(${c.map(Math.round).join()})`;
/** Màu lửa: tranh vốn vẽ màu này nên để nguyên */
const isFire = ([r, g, b]: Rgb) => r > 200 && b < 90 && g / r < 0.62;
/** Giữ sẵn chừng này mảnh đã nhuộm, đầy thì bỏ bớt mảnh cũ nhất */
const KEEP = 210;
const WHITE: Rgb = [255, 255, 255];

/** Rồng, rắn, rết: vảy theo `c`, còn bờm, sừng, vuốt, bụng theo `c2`. Sáng tối của nét vẽ giữ nguyên, răng và mắt để trắng */
function dyeScales(g: CanvasRenderingContext2D, w: number, h: number, c: Rgb, c2: Rgb) {
  const img = g.getImageData(0, 0, w, h), d = img.data, tone = (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255, dark = tone < 0.2, deep = tone > 0.55 ? 0.8 : 0.94; // màu sáng thì hạ xuống một bậc cho rõ vảy
  const ramp = (base: Rgb) => { const ink = base.map((v) => (v * v * 0.28) / 255) as Rgb, top = mix(base, WHITE, dark ? 0.62 : 0.86), out = new Uint8ClampedArray(768); for (let i = 0; i < 256; i++) { const l = i / 255, q = l < 0.5 ? mix(ink, base, (l / 0.5) ** 1.5) : mix(base, top, ((l - 0.5) / 0.5) ** 1.3); out.set(q, i * 3); } return out; };
  const A = ramp(c), B = ramp(c2);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2], hi = max(r, gg, b), lo = min(r, gg, b); if (hi > 150 && hi - lo < 46) continue; // răng, mắt
    const l = Math.round(min(255, (0.6 * hi + 0.4 * (0.3 * r + 0.59 * gg + 0.11 * b)) * deep)) * 3, t = clamp((gg / max(1, r) - 0.42) / 0.24);
    for (let j = 0; j < 3; j++) d[i + j] = A[l + j] + (B[l + j] - A[l + j]) * t;
  }
  g.putImageData(img, 0, 0);
}
/** Chim: lông vốn trắng nên nhân màu vào, lông đen thì nâng lên thành màu sẫm cho khỏi thủng một mảng */
function dyeFeathers(g: CanvasRenderingContext2D, w: number, h: number, c: Rgb, c2: Rgb, keep: HTMLCanvasElement) {
  const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, css(mix(c, WHITE, 0.12))); q.addColorStop(1, css(mix(c2, WHITE, 0.12)));
  g.globalCompositeOperation = "lighten"; g.fillStyle = css(mix([0, 0, 0], c, 0.42)); g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "multiply"; g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "destination-in"; g.drawImage(keep, 0, 0); g.globalCompositeOperation = "source-over";
}
/** Một mảnh đã nhuộm, làm một lần cho mỗi màu. null: tranh chưa tải xong. `far`: bản tối hơn cho cánh, chân ở phía xa */
export function part(id: PartId, c: string, c2 = c, far = false): Part | null {
  if (!sheet.complete || !sheet.naturalWidth) return null;
  const a = rgbOf(c), bird = id.startsWith("hac") || id.startsWith("chim"), own = bird ? min(...a) > 236 : isFire(a), key = `${id}|${own ? "" : c + c2}|${far}`; let p = made.get(key);
  if (!p) {
    const [x, y, w, h, px, py, dx = 0, dy = 0] = META[id] as number[], cut = () => { const el = document.createElement("canvas"); el.width = w; el.height = h; el.getContext("2d")!.drawImage(sheet, x, y, w, h, 0, 0, w, h); return el; };
    const el = cut(), g = el.getContext("2d", { willReadFrequently: false })!;
    if (!own) { if (bird) dyeFeathers(g, w, h, a, rgbOf(c2), cut()); else dyeScales(g, w, h, a, rgbOf(c2)); }
    if (far) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(26, 20, 34, .34)"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; }
    if (made.size > KEEP) [...made.keys()].slice(0, KEEP / 3).forEach((old) => made.delete(old)); p = { el, w, h, px, py, dx, dy }; made.set(key, p);
  }
  return p;
}

/** Vẽ nhanh nhiều mảnh: tự nhân ma trận với khung của sân thay vì save / restore từng mảnh */
export class Pen {
  constructor(readonly g: CanvasRenderingContext2D, private T: DOMMatrix = g.getTransform(), private old = g.globalAlpha) {}
  /** Đặt khung cục bộ theo sáu số của ma trận */
  frame(a: number, b: number, c: number, d: number, e: number, f: number) { const T = this.T; this.g.setTransform(T.a * a + T.c * b, T.b * a + T.d * b, T.a * c + T.c * d, T.b * c + T.d * d, T.a * e + T.c * f + T.e, T.b * e + T.d * f + T.f); }
  /** Khung quay `ang` tại (x, y), co giãn sx, sy */
  at(x: number, y: number, ang: number, sx: number, sy = sx) { const co = Math.cos(ang), si = Math.sin(ang); this.frame(co * sx, si * sx, -si * sy, co * sy, x, y); }
  /** Bút con: mọi khung sau đó tính theo khung này (chân gắn vào thân, hàm gắn vào đầu…) */
  child(x: number, y: number, ang: number, sx: number, sy = sx) { const co = Math.cos(ang), si = Math.sin(ang); return new Pen(this.g, this.T.multiply(new DOMMatrix([co * sx, si * sx, -si * sy, co * sy, x, y])), this.old); }
  alpha(a: number) { this.g.globalAlpha = this.old * clamp(a); }
  /** Vẽ nguyên mảnh, khớp đặt ở gốc khung */
  put(p: Part) { this.g.drawImage(p.el, -p.px, -p.py); }
  /**
   * Uốn một dải tranh dọc theo đường (X, Y): cắt thành lát, lát sau đè mép lát trước. `V`: chỗ của từng điểm trên dải (điểm ảnh) · `sy`: bề dày, âm thì lật ·
   * `half`: nửa bề dày thật, để lát đủ dài mà che kẽ hở ở chỗ ngoặt · `show`: lát thứ j đậm bao nhiêu · `y0`, `h`: chỉ lấy dải ngang này của tranh · `slip`: xê dịch dọc dải
   */
  strip(p: Part, X: number[], Y: number[], V: number[], sy: number, half: number, show: (j: number) => number, y0 = 0, h = p.h, slip?: (j: number) => number) {
    for (let j = 0; j < X.length - 1; j++) {
      const a = show(j); if (a <= 0.01) continue;
      const dx = X[j + 1] - X[j], dy = Y[j + 1] - Y[j], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), next = j + 2 < X.length ? Math.atan2(Y[j + 2] - Y[j + 1], X[j + 2] - X[j + 1]) : ang;
      const bend = min(0.4, Math.abs(((next - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI)), tw = V[j + 1] - V[j], sx = max(0.02, len / tw), w = tw + (0.9 + half * 1.5 * bend) / max(0.05, sx);
      this.alpha(a); this.at(X[j], Y[j], ang, sx, sy); this.g.drawImage(p.el, V[j] + (slip ? slip(j) / sx : 0), y0, w, h, 0, y0 - p.py, w, h);
    }
  }
  done() { this.g.setTransform(this.T); this.g.globalAlpha = this.old; }
}
