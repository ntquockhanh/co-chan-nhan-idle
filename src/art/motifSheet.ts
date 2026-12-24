/** Các tờ hình chiêu vẽ tay (fx/spells2.webp…, cắt bằng tools/cat-hieu-ung.py): cắt ô, nhuộm màu theo chiêu, lót mực cho nổi trên sân nhạt */
import META from "../assets/art/fx/spells2.json";
import sheetSrc from "../assets/art/fx/spells2.webp";

export { META };
export type Drawn = keyof typeof META;
/** Màu gốc của hình (sắc, độ): màu chiêu gần đó thì giữ nguyên hình, khác thì nhuộm. null: luôn giữ màu gốc */
const HUE: Record<Drawn, number | null> = { bangtien: 200, loithuong: 235, cotthuong: 42, quyen: 42, bangmoc: 200, daygai: 85, baotuyet: 200, locgio: 160, setgiang: 235, docvu: 75, song: 195, muasao: 220, quy: 150, songvan: null, rong: 18, hoacau: 22, bienlua: 22, ran: 18, chim: 45, datroi: 32, songam: 42, haccau: 268, xich: 232 };
/** Hình chỉ có ánh sáng: trên sân nhạt màu dễ chìm, nên lót một lớp mực đậm phía dưới */
const PALE = new Set<Drawn>(["baotuyet", "locgio", "setgiang", "loithuong", "muasao", "songam", "hoacau"]);
/** Hình vốn trắng bạc: chiêu màu trắng, thép thì giữ nguyên chất hình thay vì khử hết màu */
const SILVER = new Set<Drawn>(["bangtien", "bangmoc", "baotuyet", "cotthuong", "muasao", "xich", "chim"]);
const { min, max } = Math;
const sheet = Object.assign(new Image(), { src: sheetSrc }), cache = new Map<string, HTMLCanvasElement>();
export const PAD = 8;
const hueOf = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), hi = max(r, g, b), d = hi - min(r, g, b); return { h: d < 0.001 ? 0 : (60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)), s: hi ? d / hi : 0 }; };
/** Hình đã nhuộm màu và lót mực, làm một lần cho mỗi màu */
export function art(m: Drawn, color: string): HTMLCanvasElement | null {
  if (!sheet.complete || !sheet.naturalWidth) return null;
  const { h: hue, s: sat } = hueOf(color), own = HUE[m], keep = own === null || (sat <= 0.12 && SILVER.has(m)) || (sat > 0.12 && min(Math.abs(hue - own), 360 - Math.abs(hue - own)) < 26), key = `${m}|${keep ? "" : color}`; let el = cache.get(key);
  if (!el) {
    const [x, y, w, h] = META[m], c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d")!, put = () => q.drawImage(sheet, x, y, w, h, 0, 0, w, h); put();
    if (!keep) { q.globalCompositeOperation = "color"; q.fillStyle = color; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-in"; put(); }
    el = document.createElement("canvas"); el.width = w + PAD * 2; el.height = h + PAD * 2; const g = el.getContext("2d")!;
    if (PALE.has(m) || m === "docvu") { const d = document.createElement("canvas"); d.width = w; d.height = h; const z = d.getContext("2d")!; z.drawImage(c, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = `hsl(${keep ? own ?? 220 : hue}, ${keep ? 60 : Math.round(sat * 60)}%, 17%)`; z.fillRect(0, 0, w, h); g.globalAlpha = m === "docvu" ? 0.13 : 0.34; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.drawImage(d, PAD + a, PAD + b); g.globalAlpha = 1; }
    g.drawImage(c, PAD, PAD); if (cache.size > 40) cache.clear(); cache.set(key, el);
  }
  return el;
}

