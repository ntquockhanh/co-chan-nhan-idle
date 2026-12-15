import { WORLD_H, WORLD_W } from "../../data/worldMap";
import { TILE_LEVELS, TILE_PX, TILE_SRC, tileUrl } from "../../data/worldTiles";
import type { Cam } from "./useWorldCamera";

/** Tranh gốc còn đủ nét tới khi mỗi pixel tranh phải giãn quá mức này trên màn */
const SHARP_SLACK = 1.15;

/** Lớp ô tranh nét khi phóng sát: chọn tầng vừa đủ nét cho màn (tính cả mật độ điểm ảnh), chỉ vẽ ô trong khung nhìn */
export default function WorldTiles({ cam, w, h }: { cam: Cam; w: number; h: number }) {
  const sx = TILE_SRC.w / WORLD_W, sy = TILE_SRC.h / WORLD_H; // pixel tranh gốc mỗi đơn vị Ngũ Vực
  const need = cam.z * (window.devicePixelRatio || 1);
  if (need <= sx * SHARP_SLACK) return null;
  const level = TILE_LEVELS.find((l) => l.k * sx >= need) ?? TILE_LEVELS[TILE_LEVELS.length - 1];
  const tw = TILE_PX / (level.k * sx), th = TILE_PX / (level.k * sy); // cỡ một ô (đơn vị Ngũ Vực)
  const lw = TILE_SRC.w * level.k, lh = TILE_SRC.h * level.k; // cỡ cả tầng (pixel ô)
  const x0 = Math.max(0, Math.floor((cam.x - w / 2 / cam.z) / tw)), x1 = Math.min(Math.ceil(lw / TILE_PX) - 1, Math.floor((cam.x + w / 2 / cam.z) / tw));
  const y0 = Math.max(0, Math.floor((cam.y - h / 2 / cam.z) / th)), y1 = Math.min(Math.ceil(lh / TILE_PX) - 1, Math.floor((cam.y + h / 2 / cam.z) / th));
  const out = [];
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const src = tileUrl(level.lv, i, j);
    if (!src) continue;
    // toạ độ nguyên theo pixel ô (trình duyệt làm tròn vị trí ảnh trước khi phóng: dùng đơn vị Ngũ Vực sẽ lệch vài pixel màn); gối 1 px cho khỏi hở
    out.push(<img key={`${level.lv}-${i}-${j}`} className="wmap-img" src={src} alt="" draggable={false} decoding="async"
      style={{ left: i * TILE_PX, top: j * TILE_PX, width: Math.min(TILE_PX, lw - i * TILE_PX) + 1, height: Math.min(TILE_PX, lh - j * TILE_PX) + 1 }} />);
  }
  return <div className="wmap-tiles" style={{ transform: `scale(${1 / (level.k * sx)}, ${1 / (level.k * sy)})` }}>{out}</div>;
}
