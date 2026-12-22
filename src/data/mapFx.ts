/**
 * Không khí từng nơi trên bản đồ riêng (chỉ để nhìn, không đụng luật chơi). Vẽ ở art/mapAir.ts.
 * Toạ độ `at`: pixel tranh vực 1536×1024 như SOLO_SITE_AT; `r`: bán kính (cùng đơn vị).
 */
import type { RegionId } from "./regions";

/** tuyet-loi: tuyết rơi, sét giáng · cot: bụi xương, sương lạnh · than: tàn lửa, hơi nóng · mua: mưa như trút · gio-tuyet: gió quất tuyết ngang · thac: thác đổ, bọt nước */
export type AirKind = "tuyet-loi" | "cot" | "than" | "mua" | "gio-tuyet" | "thac";
export interface AirPlace { name: string; kind: AirKind; at: [number, number]; r: number; src: "nguyen-tac" | "tu-che"; note: string }

export const MAP_AIR: Partial<Record<RegionId, AirPlace[]>> = {
  "nam-cuong": [
    { name: "Tuyết Lôi sơn", kind: "tuyet-loi", at: [975, 575], r: 52, src: "nguyen-tac", note: "núi tuyết có sấm sét, bầy Điện Lang do Lôi Quan Lang dẫn đầu" },
    { name: "Bạch Cốt sơn", kind: "cot", at: [1352, 517], r: 44, src: "nguyen-tac", note: "núi xương trắng đứng một mình" },
    { name: "Hỏa Thán sơn", kind: "than", at: [831, 442], r: 42, src: "nguyen-tac", note: "núi lửa ngủ, đất nóng, than lộ thiên" },
    { name: "Tụ Vũ sơn", kind: "mua", at: [1020, 420], r: 46, src: "nguyen-tac", note: "núi trũng như hố, mưa như trút thùng" },
    { name: "Sương Phong", kind: "gio-tuyet", at: [533, 618], r: 50, src: "nguyen-tac", note: "đỉnh núi phủ tuyết" },
    { name: "Thác sau Thanh Mao", kind: "thac", at: [1376, 659], r: 7, src: "nguyen-tac", note: "thác và suối gần Bạch gia" },
    { name: "Vách thác Nghĩa Thiên", kind: "thac", at: [752, 768], r: 7, src: "tu-che", note: "Game: theo tên vùng trong bản đồ" },
  ],
};

/** Game (tự chế, người chơi đồng ý 2026-12-23; số chờ chốt): một ngày đêm trên bản đồ dài ngần này, đêm phủ tối nhất ngần này. Chỉ để nhìn */
export const DAY_MS = 24 * 60_000, NIGHT_ALPHA = 0.36;
/** Phần ngày dành cho hoàng hôn / bình minh (mỗi bên) */
const DUSK = 0.1;
/** Đang tối cỡ nào: 0 = ban ngày, 1 = đêm hẳn. Nửa đầu chu kỳ là ngày, nửa sau là đêm; tính theo giờ thật nên máy nào cũng như nhau */
export function nightOf(now: number): number {
  const d = ((now % DAY_MS) + DAY_MS) % DAY_MS / DAY_MS, k = Math.min(1, Math.max(0, d < 0.75 ? (d - 0.5 + DUSK / 2) / DUSK : (1 - d) / DUSK));
  return k * k * (3 - 2 * k);
}

/** Lang triều trên bản đồ: số sói lúc đầy đủ / nhẹ, phần sói lảng vảng lúc báo động, tốc độ chạy (px tranh / giây). Tự đặt, chờ chốt */
export const TIDE_WOLVES = { "day-du": 240, nhe: 90 } as const, TIDE_ALARM_SHARE = 0.12, TIDE_SPEED = 26;
/** Mỗi làng có ngần này dòng sói, bắt đầu cách làng chừng này px tranh */
export const TIDE_STREAMS = 4, TIDE_FAR = 210;
