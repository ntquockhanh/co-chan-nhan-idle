/**
 * Tranh khu cho địa danh nguyên tác trên bản đồ lớn (art-jobs/BD-VD-*): mỗi vực chia lưới ô 3:2 không chồng nhau,
 * mỗi ô một tranh vẽ các địa danh nằm trong ô (vị trí khớp worldSites.ts). Khung tính bằng pixel tranh Ngũ Vực 1536×1024.
 */
import type { RegionId } from "./regions";
import bn1 from "../assets/art/vien-dia/bd-vd-bn-1.jpg";
import bn2 from "../assets/art/vien-dia/bd-vd-bn-2.jpg";
import bn3 from "../assets/art/vien-dia/bd-vd-bn-3.jpg";
import bn4 from "../assets/art/vien-dia/bd-vd-bn-4.jpg";
import dh1 from "../assets/art/vien-dia/bd-vd-dh-1.jpg";
import dh2 from "../assets/art/vien-dia/bd-vd-dh-2.jpg";
import nc1 from "../assets/art/vien-dia/bd-vd-nc-1.jpg";
import nc2 from "../assets/art/vien-dia/bd-vd-nc-2.jpg";
import nc3 from "../assets/art/vien-dia/bd-vd-nc-3.jpg";
import nc4 from "../assets/art/vien-dia/bd-vd-nc-4.jpg";
import nc5 from "../assets/art/vien-dia/bd-vd-nc-5.jpg";
import nc6 from "../assets/art/vien-dia/bd-vd-nc-6.jpg";
import tc1 from "../assets/art/vien-dia/bd-vd-tc-1.jpg";
import tc2 from "../assets/art/vien-dia/bd-vd-tc-2.jpg";
import tm1 from "../assets/art/vien-dia/bd-vd-tm-1.jpg";
import tm2 from "../assets/art/vien-dia/bd-vd-tm-2.jpg";

export interface SiteTile { region: RegionId; img: string; x: number; y: number; w: number; h: number }

/** Ô tranh: [vực, ảnh, x, y, rộng, cao] — khung ghi trong từng file art-jobs/BD-VD-*.md */
export const SITE_TILES: SiteTile[] = ([
  ["bac-nguyen", bn1, 261, 119, 252, 168],
  ["bac-nguyen", bn2, 513, 119, 252, 168],
  ["bac-nguyen", bn3, 765, 119, 252, 168],
  ["bac-nguyen", bn4, 1017, 119, 252, 168],
  ["dong-hai", dh1, 1037, 193, 512, 341],
  ["dong-hai", dh2, 1037, 534, 512, 341],
  ["nam-cuong", nc1, 1, 480, 489, 326],
  ["nam-cuong", nc2, 490, 480, 489, 326],
  ["nam-cuong", nc3, 980, 480, 489, 326],
  ["nam-cuong", nc4, 1, 806, 489, 326],
  ["nam-cuong", nc5, 490, 806, 489, 326],
  ["nam-cuong", nc6, 980, 806, 489, 326],
  ["trung-chau", tc1, 215, 269, 528, 352],
  ["trung-chau", tc2, 743, 269, 528, 352],
  ["tay-mac", tm1, 1, 162, 442, 295],
  ["tay-mac", tm2, 1, 457, 442, 295],
] as const).map(([region, img, x, y, w, h]) => ({ region, img, x, y, w, h }));
