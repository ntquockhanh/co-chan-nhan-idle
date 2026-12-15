/**
 * Tranh Ngũ Vực (BD-NV-HD, 2336×1557) phóng ×4 bằng Real-ESRGAN (model x4plus, chạy trên máy), cắt ô 512 px ở hai tầng ×2, ×4.
 * Phóng sát thì tải ô nét đang nhìn thấy, đè lên tranh gốc (vẫn là một bức tranh, không ghép tranh khác).
 */
const URLS = import.meta.glob("../assets/art/world-tiles/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export const TILE_PX = 512;
/** Cỡ tranh gốc (pixel) */
export const TILE_SRC = { w: 2336, h: 1557 } as const;
/** Các tầng ô: `k` = bội số so với tranh gốc */
export const TILE_LEVELS = [{ lv: 1, k: 2 }, { lv: 2, k: 4 }] as const;
export const tileUrl = (lv: number, x: number, y: number): string | undefined => URLS[`../assets/art/world-tiles/${lv}-${x}-${y}.webp`];
