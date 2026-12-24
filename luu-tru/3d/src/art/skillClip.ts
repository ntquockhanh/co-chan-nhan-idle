/**
 * Chiêu 3D quay sẵn thành chuỗi ảnh (assets/art/skills, quay bằng luu-tru/3d/tools/quay-chieu). Chiêu nào chưa quay thì sân 2D dùng hiệu ứng vẽ tay.
 * Mỗi chiêu có 1 hoặc 3 hướng: 0 ngang phải, 1 chéo lên phải, 2 chéo xuống phải; đánh sang trái thì lật ngang.
 */
interface Meta { px: number; fps: number; from: [number, number]; dim: number; move: [number, number]; shakes: [much: number, wait: number][]; lights: [x: number, z: number, much: number, wait: number, ms: number, color: string][]; frames: number[][] } // from: người đứng đâu so với đích lúc quay (ô) · frames: [x, y, rộng, cao trong tờ, lệch x, lệch y so với đích]
export interface Clip extends Meta { img: HTMLImageElement; flip: boolean; ms: number }

const urls = import.meta.glob<string>("../assets/art/skills/*.webp", { eager: true, query: "?url", import: "default" }), metas = import.meta.glob<Meta>("../assets/art/skills/*.json", { eager: true, import: "default" });
const sheets = new Map<string, HTMLImageElement>(), KEEP = 4; // giữ nhiều nhất ngần này tờ trong bộ nhớ: mỗi tờ lúc bung ra tới vài chục MB
const slug = (name: string) => name.replace(/ Cổ$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/ /g, "-");
const has = (id: string) => `../assets/art/skills/${id}.webp` in urls;
/** Hướng quay gần nhất với hướng đánh (dx, dz tính theo ô) */
function keyOf(name: string, dx: number, dz: number) {
  const id = slug(name); if (!has(`${id}-0`)) return null;
  const steep = Math.abs(dz) > Math.abs(dx) * 0.58 ? (dz < 0 ? 1 : 2) : 0;
  return has(`${id}-${steep}`) ? `${id}-${steep}` : `${id}-0`;
}
function sheet(key: string) {
  let img = sheets.get(key);
  if (img) sheets.delete(key); else { img = Object.assign(new Image(), { src: urls[`../assets/art/skills/${key}.webp`] }); img.decode().catch(() => {}); }
  sheets.set(key, img); if (sheets.size > KEEP) sheets.delete(sheets.keys().next().value!); return img;
}
/** Tải trước tờ ảnh lúc vừa xếp chiêu hoặc đang tụ lực */
export function warmClip(name: string, dx: number, dz: number) { const k = keyOf(name, dx, dz); if (k) sheet(k); }
/** Chuỗi ảnh của chiêu; null: chưa quay, hoặc ảnh chưa tải xong */
export function clipOf(name: string, dx: number, dz: number): Clip | null {
  const key = keyOf(name, dx, dz), img = key ? sheet(key) : null; if (!key || !img?.complete || !img.naturalWidth) return null;
  const m = metas[`../assets/art/skills/${key}.json`]; return { ...m, img, flip: dx < -0.01, ms: (m.frames.length * 1000) / m.fps };
}
