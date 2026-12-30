/**
 * Các mảnh rời vẽ tay cho chiêu thức: thân và chân thú (fx/thu.webp, cắt bằng tools/cat-thu.py) · tay, binh khí, giáp, cánh… (fx/vat.webp, cắt bằng tools/cat-vat.py).
 * · mặt quỷ, bóng ma (fx/quy.webp, cắt bằng tools/cat-quy.py), chỉ tải khi có chiêu hồn phách.
 * Lấy một mảnh, nhuộm theo màu chiêu nếu cần, làm một lần cho mỗi màu. Ghép và cho cử động: skillBeast.ts, skillFly.ts, skillGrip.ts…
 */
import THU from "../assets/art/fx/thu.json";
import thuSrc from "../assets/art/fx/thu.webp";
import VAT from "../assets/art/fx/vat.json";
import vatSrc from "../assets/art/fx/vat.webp";
import QUY from "../assets/art/fx/quy.json";
import quySrc from "../assets/art/fx/quy.webp";

export type PieceId = keyof typeof THU | keyof typeof VAT | keyof typeof QUY;
/** j: các khớp (x, y liền nhau) trong khung của mảnh, xem đầu file công cụ cắt */
export interface Piece { el: HTMLCanvasElement; w: number; h: number; j: number[] }
/** bong: bóng thú, giữ màu thật, ánh nhẹ màu chiêu · doi: đổi hẳn sang màu chiêu, giữ sáng tối · hon: hồn trong mờ, chỗ sáng ngả trắng */
export type Dye = "bong" | "doi" | "hon";
type Rgb = [number, number, number];

/** Giữ sẵn chừng này mảnh đã nhuộm; đầy thì bỏ bớt mảnh cũ nhất, khỏi phải nhuộm lại tất cả giữa trận */
const KEEP = 330;
const META: Record<string, number[]> = { ...THU, ...VAT, ...QUY }, made = new Map<string, Piece>(), { min, max, round } = Math;
let sheets: { thu: HTMLImageElement; vat: HTMLImageElement } | null = null;
const load = (src: string) => { const el = Object.assign(new Image(), { src }); void el.decode?.().catch(() => {}); return el; };
/** Tải sẵn khi vào trận, để chiêu đầu tiên khỏi thiếu hình */
export const warmPieces = () => (sheets ??= { thu: load(thuSrc), vat: load(vatSrc) });
let ghosts: HTMLImageElement | null = null;
const ghostSheet = () => (ghosts ??= load(quySrc)), loaded = (el: HTMLImageElement) => el.complete && el.naturalWidth > 0;
/** Hai tờ tranh (`ghost`: cả tờ mặt quỷ) đã tải xong chưa */
export const piecesReady = (ghost = false) => { const s = warmPieces(); return [s.thu, s.vat, ...(ghost ? [ghostSheet()] : [])].every(loaded); };
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Số đo của một mảnh, có ngay cả khi tranh chưa tải xong */
export const sizeOf = (id: PieceId) => { const [, , w, h, ...j] = META[id]; return { w, h, j }; };
/** null: tranh chưa tải xong. `far`: tối hơn, cho chân và cánh ở phía xa */
export function piece(id: PieceId, c = "", how: Dye = "bong", far = false): Piece | null {
  const src = id in QUY ? ghostSheet() : warmPieces()[id in THU ? "thu" : "vat"]; if (!loaded(src)) return null;
  const key = `${id}|${c && how}${c}|${far}`; let p = made.get(key);
  if (!p) {
    const [x, y, w, h, ...j] = META[id], el = document.createElement("canvas"); el.width = w; el.height = h; const g = el.getContext("2d")!; g.drawImage(src, x, y, w, h, 0, 0, w, h);
    if (c && how === "bong") { g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.2; g.fillStyle = c; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    else if (c) {
      const [r, gg, b] = rgbOf(c), img = g.getImageData(0, 0, w, h), d = img.data, soul = how === "hon", ramp = new Uint8ClampedArray(768);
      const tone = (i: number) => min(255, 0.5 * max(d[i], d[i + 1], d[i + 2]) + 0.5 * (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2])); let sum = 0, many = 1; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { sum += tone(i); many++; }
      const bend = min(3, max(0.6, Math.log(soul ? 0.6 : 0.46) / Math.log(min(0.92, max(0.12, sum / many / 255))))); // mảnh vẽ sáng hay tối gì cũng kéo về cùng một độ đậm rồi mới nhuộm, khỏi bạc trắng hoặc đen kịt
      for (let i = 0; i < 256; i++) { const l = i / 255, dark = min(1, l / 0.55), hot = max(0, (l - 0.55) / 0.45); [r, gg, b].forEach((v, k) => { ramp[i * 3 + k] = v * (soul ? 0.28 + 0.72 * dark : 0.1 + 0.9 * dark) + (255 - v) * hot * (soul ? 0.95 : 0.8); }); }
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = round(255 * (tone(i) / 255) ** bend) * 3; d[i] = ramp[l]; d[i + 1] = ramp[l + 1]; d[i + 2] = ramp[l + 2]; }
      g.putImageData(img, 0, 0);
    }
    if (far) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = 1; g.fillStyle = "rgba(26, 20, 34, .34)"; g.fillRect(0, 0, w, h); }
    if (made.size > KEEP) [...made.keys()].slice(0, KEEP / 3).forEach((old) => made.delete(old)); p = { el, w, h, j }; made.set(key, p);
  }
  return p;
}
