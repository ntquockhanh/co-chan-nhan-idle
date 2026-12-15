/**
 * Mảnh nhân vật vẽ tay cho InkRig (cắt từ tờ art-jobs/NV-RIG-*, cùng tỉ lệ 0,5 so với tờ gốc).
 * Mỗi mảnh: kích thước ảnh (px) và vị trí khớp trên ảnh (tỉ lệ 0–1 theo ngang / dọc).
 *  - chi: `top` = khớp nối lên (vai / háng / khuỷu / gối), `bot` = khớp nối xuống (khuỷu / gối) hoặc đầu mút.
 *  - thân: cổ và điểm gắn từng chi. Đầu: `top` = điểm cổ.
 * Chưa có ảnh của góc nhìn nào thì InkRig vẽ bằng nét (giữ nguyên khớp, động tác CSS dùng chung).
 */
import type { RigView } from "../art/inkRig";

type Pt = [number, number];
export interface RigPart { src: string; w: number; h: number; top: Pt; bot: Pt }
export interface RigSet {
  head: RigPart;
  /** khớp trên thân: `neck` và điểm gắn của từng chi (cùng tên chi) */
  torso: { src: string; w: number; h: number; joints: Record<string, Pt> };
  /** tên chi = lớp CSS `rig-<tên>` (back: legL legR armL armR · side: legB armB legF armF) */
  limbs: Record<string, [RigPart, RigPart]>;
}

const files = import.meta.glob<string>("../assets/art/rig/*.webp", { eager: true, import: "default" });
const img = (name: string) => files[`../assets/art/rig/${name}.webp`];

const P = (name: string, w: number, h: number, top: Pt, bot: Pt): RigPart => ({ src: img(name), w, h, top, bot });

export const RIG_ART: Partial<Record<RigView, RigSet>> = {
  back: {
    head: P("back-head", 182, 218, [0.46, 0.92], [0.46, 0.92]),
    torso: { src: img("back-torso"), w: 243, h: 362, joints: { neck: [0.5, 0.05], armL: [0.15, 0.15], armR: [0.85, 0.15], legL: [0.27, 0.92], legR: [0.73, 0.92] } },
    limbs: {
      armL: [P("back-armL", 130, 156, [0.78, 0.14], [0.2, 0.83]), P("back-armL-lo", 100, 215, [0.69, 0.09], [0.26, 0.92])],
      armR: [P("back-armR", 132, 144, [0.22, 0.14], [0.76, 0.82]), P("back-armR-lo", 100, 215, [0.31, 0.09], [0.74, 0.92])],
      legL: [P("back-legL", 121, 202, [0.58, 0.12], [0.44, 0.87]), P("back-legL-lo", 114, 218, [0.58, 0.08], [0.4, 0.95])],
      legR: [P("back-legR", 121, 202, [0.42, 0.12], [0.56, 0.87]), P("back-legR-lo", 112, 218, [0.38, 0.08], [0.6, 0.95])],
    },
  },
  side: {
    head: P("side-head", 306, 258, [0.61, 0.92], [0.61, 0.92]),
    torso: { src: img("side-torso"), w: 233, h: 313, joints: { neck: [0.49, 0.19], armB: [0.29, 0.26], armF: [0.6, 0.26], legB: [0.39, 0.94], legF: [0.63, 0.94] } },
    limbs: {
      armB: [P("side-armB", 138, 186, [0.67, 0.16], [0.32, 0.82]), P("side-armB-lo", 144, 290, [0.24, 0.12], [0.75, 0.92])],
      armF: [P("side-armF", 134, 180, [0.36, 0.11], [0.6, 0.85]), P("side-armF-lo", 150, 271, [0.26, 0.14], [0.79, 0.93])],
      legB: [P("side-legB", 148, 264, [0.52, 0.09], [0.36, 0.88]), P("side-legB-lo", 157, 282, [0.39, 0.08], [0.49, 0.93])],
      legF: [P("side-legF", 143, 260, [0.47, 0.09], [0.36, 0.89]), P("side-legF-lo", 164, 270, [0.33, 0.09], [0.43, 0.98])],
    },
  },
};
