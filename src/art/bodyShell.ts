/**
 * Lớp phủ ôm khít người theo từng thế: lấy bóng của tranh dáng (bỏ viền trắng nhãn dán), lấy sáng tối của nếp áo, rồi vẽ giáp, lửa, ánh vàng… lên đúng hình ấy.
 * `bodyOf` đo một tranh · `shellOf` vẽ một lớp phủ · `soulOf` lấy ra hồn của người, thú trong tranh; đều làm một lần cho mỗi thế.
 */
const { min, max, round } = Math, TALL = 420, RIM = 7; // tranh thu về cao nhất chừng này điểm ảnh; bỏ viền trắng dày chừng này
type G = CanvasRenderingContext2D;
export interface Body { w: number; h: number; /** bóng người đã gọt viền */ mask: HTMLCanvasElement; /** sáng tối: nếp áo và độ tròn của thân, dùng để nhân lên lớp phủ */ shade: HTMLCanvasElement; head: { x: number; y: number; r: number }; /** mép trái, mép phải của người ở từng nấc cao (0 đỉnh khung, 1 đế giày) */ span: (v: number) => [number, number] }
const ROWS = 48;
const bodies = new Map<string, Body>(), shells = new Map<string, HTMLCanvasElement>();
const canvas = (w: number, h: number) => { const el = document.createElement("canvas"); el.width = w; el.height = h; return [el, el.getContext("2d")!] as const; };

export function bodyOf(img: HTMLImageElement): Body {
  const old = bodies.get(img.src); if (old) return old; const k = min(1, TALL / max(img.naturalWidth, img.naturalHeight)), w = round(img.naturalWidth * k), h = round(img.naturalHeight * k), rim = RIM * k;
  const [mask, m] = canvas(w, h); m.drawImage(img, 0, 0, w, h); m.globalCompositeOperation = "destination-in"; for (let i = 0; i < 10; i++) m.drawImage(img, Math.cos(i * 0.628) * rim, Math.sin(i * 0.628) * rim, w, h); // giao của các bản xê dịch: hình co lại một vòng
  const [soft, z] = canvas(max(2, round(w / 18)), max(2, round(h / 18))); z.drawImage(mask, 0, 0, soft.width, soft.height); const [, y3] = canvas(w, h); y3.imageSmoothingQuality = "high"; y3.drawImage(soft, 0, 0, w, h); // thu nhỏ rồi phóng to: nhoè, để mép người tối dần như thân tròn
  const [shade, s] = canvas(w, h); s.drawImage(img, 0, 0, w, h); const src = s.getImageData(0, 0, w, h), d = src.data, r = y3.getImageData(0, 0, w, h).data, inside = m.getImageData(0, 0, w, h).data; let sum = 0, many = 1, top = h, hx = 0, hn = 0; const L = new Float32Array(ROWS).fill(w), R = new Float32Array(ROWS).fill(0);
  for (let i = 0; i < d.length; i += 4) if (inside[i + 3] > 128) { sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; many++; const y = (i / 4 / w) | 0, x = (i / 4) % w, n = Math.min(ROWS - 1, ((y / h) * ROWS) | 0); if (y < top) top = y; if (x < L[n]) L[n] = x; if (x > R[n]) R[n] = x; }
  const mean = sum / many; for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], v = max(84, min(255, (214 + 0.8 * (l - mean)) * (0.58 + 0.56 * (r[i + 3] / 255)))); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; const y = (i / 4 / w) | 0; if (y < top + h * 0.12 && inside[i + 3] > 128) { hx += (i / 4) % w; hn++; } }
  s.putImageData(src, 0, 0); const b: Body = { w, h, mask, shade, head: { x: hn ? hx / hn : w / 2, y: top + h * 0.125, r: h * 0.098 }, span: (v) => { const n = max(0, min(ROWS - 1, (v * ROWS) | 0)); return L[n] < R[n] ? [L[n], R[n]] : [w * 0.4, w * 0.6]; } }; if (bodies.size > 24) bodies.clear(); bodies.set(img.src, b); return b;
}
/** Lớp phủ tên `key` cho tranh `img`: `paint` vẽ trong khung w × h của tranh, sau đó được đổ bóng theo nếp áo và cắt theo bóng người */
export function shellOf(img: HTMLImageElement, key: string, paint: (z: G, b: Body) => void, fold = true): HTMLCanvasElement {
  const id = `${img.src}|${key}`, old = shells.get(id); if (old) return old; const b = bodyOf(img), [el, z] = canvas(b.w, b.h); paint(z, b); if (fold) { const [only, o] = canvas(b.w, b.h); o.drawImage(el, 0, 0); z.globalCompositeOperation = "multiply"; z.drawImage(b.shade, 0, 0); z.globalCompositeOperation = "destination-in"; z.drawImage(only, 0, 0); } /* chỗ lớp phủ để hở (mặt người) thì vẫn hở */ z.globalCompositeOperation = "destination-in"; z.drawImage(b.mask, 0, 0); if (shells.size > 24) shells.clear(); shells.set(id, el); return el;
}
/** Hồn của người, thú trong tranh: trong mờ, sáng ở mép, chỗ tối thành khói mỏng, chân tan dần. `rim`: tranh có viền trắng nhãn dán thì gọt đi */
export function soulOf(img: HTMLImageElement, rgb: string, rim: boolean): HTMLCanvasElement {
  const id = `${img.src}|hồn ${rgb}`, old = shells.get(id); if (old) return old; const k = min(1, 300 / max(img.naturalWidth, img.naturalHeight)), w = round(img.naturalWidth * k), h = round(img.naturalHeight * k), [el, z] = canvas(w, h), [tiny, q] = canvas(max(2, round(w / 14)), max(2, round(h / 14))), [, y3] = canvas(w, h);
  z.drawImage(img, 0, 0, w, h); if (rim) { z.globalCompositeOperation = "destination-in"; z.drawImage(bodyOf(img).mask, 0, 0, w, h); z.globalCompositeOperation = "source-over"; } q.drawImage(el, 0, 0, tiny.width, tiny.height); y3.imageSmoothingQuality = "high"; y3.drawImage(tiny, 0, 0, w, h);
  const src = z.getImageData(0, 0, w, h), d = src.data, soft = y3.getImageData(0, 0, w, h).data, [r, gg, b] = rgb.split(",").map(Number); let sum = 0, many = 1; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 160) { sum += d[i] + d[i + 1] + d[i + 2]; many++; }
  const lift = 0.5 / max(0.14, min(0.8, sum / many / 765)); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const y = (i / 4 / w) | 0, x = (i / 4) % w, l = min(1, ((d[i] + d[i + 1] + d[i + 2]) / 765) * lift), edge = min(1, max(0, 1.25 - (soft[i + 3] / 255) * 1.25)), foot = min(1, max(0, (h * (0.95 + 0.05 * Math.sin(x * 0.35)) - y) / (h * 0.36))), v = min(1, l * 0.8 + edge * 0.7), dim = 0.5 + 0.5 * v, hot = v * v * 0.85; d[i] = r * dim + (255 - r) * hot; d[i + 1] = gg * dim + (255 - gg) * hot; d[i + 2] = b * dim + (255 - b) * hot; d[i + 3] *= (0.5 + 0.5 * v) * foot; }
  z.putImageData(src, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = `rgb(${rgb})`; q.fillRect(0, 0, tiny.width, tiny.height); z.globalCompositeOperation = "destination-over"; z.globalAlpha = 0.4; z.drawImage(tiny, -w * 0.05, -h * 0.05, w * 1.1, h * 1.02); // quầng mờ quanh hồn
  if (shells.size > 24) shells.clear(); shells.set(id, el); return el;
}
