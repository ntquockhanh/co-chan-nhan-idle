/**
 * Nạp tài nguyên cho Phaser.
 * - "svg": vẽ SVG thành ảnh bằng trình duyệt rồi đưa vào Texture Manager (không cần file).
 * - "image"/"atlas": dùng loader chuẩn của Phaser (gọi trong preload()).
 * - "spine": để dành — xem README phần Spine.
 */
import { toDataUri } from "../art/ink";
import type { AssetEntry } from "./manifest";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Scene = any;

const imageCache = new Map<string, HTMLImageElement | HTMLCanvasElement>();

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Đổi màu giữ chỗ (vd. dải lưng #ff00ff) sang màu lưu phái — giữ nguyên pixel */
function recolor(img: HTMLImageElement, pairs: [string, string][]) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const map = pairs.map(([a, b]) => [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)]);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    const hit = map.find(([from]) => from === v);
    if (hit) { d[i] = (hit[1] >> 16) & 255; d[i + 1] = (hit[1] >> 8) & 255; d[i + 2] = hit[1] & 255; }
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

/** Vẽ trước SVG và nạp sprite pixel (đã đổi màu) — chạy trước khi tạo game Phaser */
export function rasterizeSvgAssets(entries: AssetEntry[]): Promise<void> {
  return Promise.all(
    entries.map(async (e) => {
      if (imageCache.has(e.key)) return;
      if (e.kind === "svg") {
        const img = await loadImage(toDataUri(e.svg));
        if (img) imageCache.set(e.key, img); // thiếu 1 hình thì bỏ qua, không làm hỏng trận đấu
      } else if (e.kind === "spritesheet") {
        const img = await loadImage(e.url);
        if (img) imageCache.set(e.key, e.recolor?.length ? recolor(img, e.recolor) : img);
      }
    })
  ).then(() => undefined);
}

/** Gọi trong preload(): xếp hàng các asset dạng file */
export function queueFileAssets(scene: Scene, entries: AssetEntry[]) {
  for (const e of entries) {
    if (scene.textures.exists(e.key)) continue;
    if (e.kind === "image") scene.load.image(e.key, e.url);
    if (e.kind === "atlas") scene.load.atlas(e.key, e.png, e.json);
    // spine: scene.load.spineBinary(e.key, e.skeleton); scene.load.spineAtlas(`${e.key}-atlas`, e.atlas);
  }
}

/** Gọi đầu create(): đưa SVG và spritesheet pixel đã chuẩn bị vào Texture Manager */
export function registerSvgTextures(scene: Scene, entries: AssetEntry[], nearestFilter = 1) {
  for (const e of entries) {
    if (scene.textures.exists(e.key)) continue;
    const img = imageCache.get(e.key);
    if (!img) continue;
    if (e.kind === "svg") scene.textures.addImage(e.key, img);
    if (e.kind === "spritesheet") {
      scene.textures.addSpriteSheet(e.key, img, { frameWidth: e.frameWidth, frameHeight: e.frameHeight });
      scene.textures.get(e.key)?.setFilter?.(nearestFilter); // pixel sắc nét, không nhoè
    }
  }
}
