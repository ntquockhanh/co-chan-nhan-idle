/**
 * Icon vùng thám hiểm vẽ bằng nét mực (khung 32×32). Mỗi icon là vài nét; `fill` = mảng mực đặc.
 * Dùng chung: một loại icon cho nhiều vùng (bảng ZONE_ICON trong data/zoneLinks.ts).
 */
import type { ZoneIconKind } from "../data/zoneLinks";

export interface IconStroke { d: string; fill?: boolean }

const wave = (y: number) => `M3 ${y} q4 -4 8 0 q4 4 8 0 q4 -4 10 0`;

export const ZONE_ICON_ART: Record<ZoneIconKind, IconStroke[]> = {
  // nhà sàn mái cong
  trai: [{ d: "M4 15 Q16 5 28 15" }, { d: "M8 14 V26 H24 V14" }, { d: "M14 26 V20 H18 V26", fill: true }],
  // tường thành có cổng
  thanh: [{ d: "M4 26 V14 H8 V11 H12 V14 H20 V11 H24 V14 H28 V26 Z" }, { d: "M13 26 V21 Q16 16 19 21 V26", fill: true }],
  // ba thân trúc
  truc: [{ d: "M10 28 V5 M16 28 V8 M22 28 V4" }, { d: "M8.5 12 H11.5 M8.5 20 H11.5 M14.5 15 H17.5 M20.5 11 H23.5 M20.5 19 H23.5" },
    { d: "M11 9 q5 -3 8 0 M17 17 q-5 -1 -8 3 M23 7 q4 -2 6 1" }],
  // hai cây
  rung: [{ d: "M10 6 L4 19 H16 Z M22 5 L15 18 H29 Z" }, { d: "M10 19 V27 M22 18 V27 M3 27 H29" }],
  // vách và ba dòng thác
  thac: [{ d: "M5 28 V9 Q8 5 12 8 M27 28 V10 Q24 6 20 8" }, { d: "M13 9 V23 M16 8 V25 M19 9 V23" }, { d: "M9 27 q3.5 -2.5 7 0 q3.5 2.5 7 0" }],
  // núi đá
  nui: [{ d: "M3 27 L12 8 L17 16 L21 11 L29 27 Z" }, { d: "M12 8 L10 15 M21 11 L20 17" }],
  // núi có cửa hang
  hang: [{ d: "M3 27 Q8 8 16 7 Q24 8 29 27" }, { d: "M11 27 Q11 17 16 17 Q21 17 21 27 Z", fill: true }],
  // sơn cốc: hai sườn, gió hú
  coc: [{ d: "M2 11 Q10 14 13 27 M30 11 Q22 14 19 27" }, { d: "M9 6 q4 -2 8 0 q4 2 7 0" }, { d: "M11 27 H21" }],
  // trụ đá gãy
  "phe-tich": [{ d: "M8 27 V12 L10 9 L12 12 V27 M20 27 V15 L23 12 L24 15 V27" }, { d: "M4 27 H28" }, { d: "M14 24 l3 -2 l2 2" }],
  // đầm lầy: lau sậy trên nước
  dam: [{ d: "M9 22 V9 M13 22 V12 M22 22 V8" }, { d: "M7.5 9 h3 M20.5 8 h3" }, { d: wave(24) }],
  // cỏ / đồng ruộng
  co: [{ d: "M6 26 q2 -8 0 -14 M10 26 q-1 -9 3 -15 M16 26 V9 M22 26 q1 -9 -3 -15 M26 26 q-2 -8 0 -14" }, { d: "M3 26 H29" }],
  // sóng nước
  nuoc: [{ d: wave(11) }, { d: wave(18) }, { d: wave(25) }],
  // đồi cát và mặt trời
  cat: [{ d: "M2 24 Q10 12 18 20 Q24 14 30 22" }, { d: "M4 28 Q14 23 28 28" }, { d: "M24 4 a3 3 0 1 0 0.01 0", fill: true }],
  // núi tuyết
  tuyet: [{ d: "M3 27 L14 7 L22 18 L25 14 L29 27 Z" }, { d: "M10.5 13.5 L14 7 L17.8 13.5 L15.5 12 L14 14 L12.2 12 Z", fill: true }],
};
