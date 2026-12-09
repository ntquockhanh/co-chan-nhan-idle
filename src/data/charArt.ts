/**
 * Ảnh nhân vật chính (ChatGPT tạo theo prompt NV-01…NV-06; đã khử viền, cắt sát, cao 520px, webp trong suốt).
 * Hiện mới có bộ nam; nhân vật nữ tạm dùng hình vẽ bằng code (art/ink.ts) cho tới khi có bộ ảnh nữ.
 *  - stand: NV-01 đứng · walk: NV-02 đi · meditate: NV-03 thiền (nhìn thẳng, hai tay khum)
 *  - rest: NV-04 ngồi nghỉ trên đá · hurt: NV-05 quỳ ôm vết thương · fight: NV-06 thế đánh
 * `h`: chiều cao hiển thị tương đối so với người đứng (để đổi tư thế không bị to nhỏ thất thường).
 */
import nv01 from "../assets/art/char/nv-01.webp";
import nv02 from "../assets/art/char/nv-02.webp";
import nv03 from "../assets/art/char/nv-03.webp";
import nv04 from "../assets/art/char/nv-04.webp";
import nv05 from "../assets/art/char/nv-05.webp";
import nv06 from "../assets/art/char/nv-06.webp";
import diNamB1 from "../assets/art/char/di-nam-b1.webp";
import diNamB2 from "../assets/art/char/di-nam-b2.webp";
import diNamB3 from "../assets/art/char/di-nam-b3.webp";
import diNamB4 from "../assets/art/char/di-nam-b4.webp";
import diNamB5 from "../assets/art/char/di-nam-b5.webp";
import diNamB6 from "../assets/art/char/di-nam-b6.webp";
import diNamB7 from "../assets/art/char/di-nam-b7.webp";
import diNamB8 from "../assets/art/char/di-nam-b8.webp";
import diNu from "../assets/art/char/di-nu.webp";
import type { Gender } from "../game/types";

export type Pose = "stand" | "walk" | "meditate" | "rest" | "hurt" | "fight";
export interface PoseArt { src: string; h: number }

export const CHAR_ART: Partial<Record<Gender, Record<Pose, PoseArt>>> = {
  nam: {
    stand: { src: nv01, h: 1 },
    walk: { src: nv02, h: 1 },
    meditate: { src: nv03, h: 0.66 },
    rest: { src: nv04, h: 0.84 },
    hurt: { src: nv05, h: 0.84 },
    fight: { src: nv06, h: 0.9 },
  },
};

/** NV-DI (Gemini, kiểu 1): nhìn sau lưng bước vào biển hoa ở lễ khai khiếu; đã tách nền, cao 360px.
 *  Nhiều ảnh = các khung một chu kỳ 2 bước (cắt chung một khung nên chồng khít), 4 dáng × 2 nét vẽ:
 *  bước chân phải → co chân trái → bước chân trái → co chân phải. Ghép sẵn (`di-nam-b1..8`): thân trên (tay, đầu, dải tóc) chung
 *  của khung 1 để tay không giật; phần chân lấy từ khung 1, 2, 3, 4 và bản lật ngang của chúng. Khung gốc 1..4 giữ lại làm nguồn. */
export const WALK_IN_ART: Record<Gender, string[]> = { nam: [diNamB1, diNamB2, diNamB3, diNamB4, diNamB5, diNamB6, diNamB7, diNamB8], nu: [diNu] };

/** Vị trí lòng bàn tay trong ảnh thiền NV-03 (tỉ lệ 0–1 theo khung ảnh đã cắt) */
export const MEDITATE_PALM = { x: 0.5175, y: 0.766 };
