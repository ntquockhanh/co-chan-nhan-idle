/**
 * Ngã rẽ: khi gặp ngã rẽ, màn lên đường đổi sang cảnh nhìn ngang tầm mắt — lối phía trước tách 3 nhánh trái / giữa / phải
 * (art-jobs/DD-NGA-TRUC, Gemini 2026-12-15), mỗi loại nền đường (`pathKind`) một cảnh cho khớp địa hình.
 * Huy hiệu sương mù (DD-NGA-RE) thay dấu "?" cuối lối chưa dò, cảnh sương cho thẻ lối chưa rõ.
 */
import fogBadge from "../assets/art/fork/suong-tron.webp";
import fogScene from "../assets/art/fork/suong-loi.webp";

const files = import.meta.glob<string>("../assets/art/fork/*.webp", { eager: true, import: "default" });
const url = (k: string) => files[`../assets/art/fork/${k}.webp`];

/** Cảnh ngã rẽ: ảnh, tỉ lệ cao / rộng, cuối nhánh trái / giữa / phải tính theo % khung ảnh [x, y] (đo tay trên từng tranh) */
export type ForkScene = { src: string; ar: number; ends: [number, number][] };
const SCENES: Record<string, Omit<ForkScene, "src">> = {
  duong: { ar: 579 / 600, ends: [[13, 14], [50, 16], [86, 13]] },
  rung: { ar: 833 / 600, ends: [[23, 51], [47, 42], [80, 53]] },
  nui: { ar: 818 / 600, ends: [[17, 38], [52, 48], [82, 36]] },
  mo: { ar: 764 / 600, ends: [[13, 29], [49, 30], [88, 31]] },
  co: { ar: 665 / 600, ends: [[22, 27], [50, 21], [76, 24]] },
  coc: { ar: 675 / 600, ends: [[28, 30], [48, 42], [68, 20]] },
  cat: { ar: 556 / 600, ends: [[15, 19], [50, 24], [85, 20]] },
  tuyet: { ar: 864 / 600, ends: [[16, 40], [46, 35], [86, 42]] },
  nuoc: { ar: 841 / 600, ends: [[18, 58], [52, 56], [83, 58]] },
  dam: { ar: 841 / 600, ends: [[20, 47], [51, 51], [87, 51]] },
  thac: { ar: 841 / 600, ends: [[22, 43], [48, 49], [82, 52]] },
  truc: { ar: 864 / 600, ends: [[12, 43], [43, 44], [82, 42]] },
  hang: { ar: 962 / 600, ends: [[12, 45], [47, 47], [87, 46]] },
  "phe-tich": { ar: 585 / 600, ends: [[15, 33], [49, 25], [88, 31]] },
};
export const FORK_SCENE: Record<string, ForkScene> = Object.fromEntries(
  Object.entries(SCENES).filter(([k]) => url(k)).map(([k, s]) => [k, { ...s, src: url(k) }]));

/** Lối thứ i trong n lối ứng với nhánh nào của cảnh (2 lối → trái và phải) */
export const sceneLane = (n: number, i: number) => (n === 1 ? 1 : n === 2 ? i * 2 : Math.min(i, 2));

export const FOG_BADGE = fogBadge;
export const FOG_SCENE = fogScene;
