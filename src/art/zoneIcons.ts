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
  // dốc có cờ hội minh
  doc: [{ d: "M3 27 L29 13" }, { d: "M12 22 V9 L19 11 L12 13" }, { d: "M3 27 H29" }],
  // rừng đá lộn ngược (thạch nhũ)
  thach: [{ d: "M3 5 H29" }, { d: "M7 5 L9 20 L11 5 M15 5 L16.5 25 L18 5 M22 5 L24 17 L26 5" }, { d: "M5 28 H27" }],
  // đường mòn uốn khúc
  duong: [{ d: "M10 29 Q4 22 13 17 Q22 12 15 4" }, { d: "M19 29 Q13 22 20 17 Q27 12 20 4" }],
  // núi tuyết có tia sét
  loi: [{ d: "M3 27 L13 9 L19 18 L22 14 L29 27 Z" }, { d: "M24 2 L20 8 H24 L21 13", fill: false }],
  // xương thú
  cot: [{ d: "M8 24 L24 8" }, { d: "M5 23 a2.5 2.5 0 1 0 4 3 M7 27 a2.5 2.5 0 1 0 -2 -4 M27 9 a2.5 2.5 0 1 0 -4 -3 M25 5 a2.5 2.5 0 1 0 2 4" }],
  // lều bạt
  leu: [{ d: "M3 27 L11 12 L19 27 Z M11 27 V20" }, { d: "M16 27 L23 15 L30 27" }, { d: "M11 12 V8" }],
  // cửa đá cổng truyền thừa
  cua: [{ d: "M5 28 V8 H27 V28" }, { d: "M3 8 H29 M7 5 H25" }, { d: "M11 28 V14 H21 V28 Z", fill: true }],
  // núi lửa phun khói
  lua: [{ d: "M3 27 L12 12 H20 L29 27 Z" }, { d: "M14 9 q-2 -3 1 -5 M18 9 q2 -3 -1 -5" }, { d: "M14 12 L16 16 L18 12", fill: true }],
  // ruộng bậc thang
  ruong: [{ d: "M3 10 Q16 6 29 10" }, { d: "M3 16 Q16 12 29 16" }, { d: "M3 22 Q16 18 29 22" }, { d: "M3 28 Q16 24 29 28" }],
  // núi có cửa mỏ và cuốc
  mo: [{ d: "M3 27 L13 8 L29 27 Z" }, { d: "M10 27 V21 H17 V27", fill: true }, { d: "M20 6 L27 13 M22 12 q3 -5 7 -4" }],
  // bậc đá như thang lên trời
  thang: [{ d: "M8 29 H14 V24 H18 V19 H21 V14 H24 V9 H26 V4" }, { d: "M4 29 L24 3" }],
  // hồ trăng khuyết
  ho: [{ d: "M6 16 Q6 6 18 7 Q10 10 11 17 Q12 25 22 24 Q8 28 6 16 Z", fill: true }, { d: "M19 15 q3 -2 6 0 M21 19 q3 -2 6 0" }],
  // đảo đá giữa sóng
  dao: [{ d: "M8 20 L13 9 L17 13 L20 8 L25 20 Z" }, { d: wave(24) }, { d: wave(29) }],
  // đài lửa trên mỏm đá
  dai: [{ d: "M10 28 L13 12 H19 L22 28" }, { d: "M11 12 H21" }, { d: "M16 10 q-3 -3 0 -7 q3 4 0 7", fill: true }],
  // cây chà là bên giếng
  "oc-dao": [{ d: "M15 27 Q16 18 14 9" }, { d: "M14 9 q-6 -2 -10 2 M14 9 q5 -4 11 -1 M14 9 q-3 -5 -8 -5 M14 9 q4 -6 9 -6" }, { d: "M4 27 Q16 22 28 27" }],
  // thôn nhà đất mái bằng
  thon: [{ d: "M3 27 V17 H13 V27 M16 27 V13 H29 V27" }, { d: "M7 27 V22 H9 V27 M21 27 V20 H24 V27", fill: true }, { d: "M2 27 H30" }],
  // tượng đá vùi nửa trong cát
  tuong: [{ d: "M12 22 V12 Q12 6 16 6 Q20 6 20 12 V22" }, { d: "M14 11 H15 M17 11 H18" }, { d: "M2 24 Q10 19 16 22 Q22 25 30 21" }],
};
