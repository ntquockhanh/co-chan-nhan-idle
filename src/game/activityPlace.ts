// Việc đang làm diễn ra ở trang nào: bấm nhãn việc đang làm trên thanh trên là tới đó.
import type { NavTab } from "../data/navMap";
import { rentActive, restingAtHome } from "./home";
import { springActive } from "./spring";
import type { Progress } from "./types";

/** Mục con cần mở sẵn trong trang (trang nào có nhiều mục) */
export type NavPart = "hang-ngay" | "luyen" | "sat-chieu" | "tuyen";

/** Trang (và mục con) nơi diễn ra việc đang làm */
export function activityPlace(p: Progress, now = Date.now()): { tab: NavTab; part?: NavPart } {
  switch (p.activity) {
    case "tu-luyen": return springActive(p, now) ? { tab: "bi-dia", part: "tuyen" } : { tab: "tu-luyen" };
    case "ren-luyen": return { tab: "nhiem-vu", part: "hang-ngay" };
    case "luyen-hoa": return { tab: "co-trung", part: "luyen" };
    case "suy-dien": return { tab: "co-trung", part: "sat-chieu" };
    case "nghe-giang": return { tab: "giang-duong" };
    case "tham-hiem":
    case "di-duong": return { tab: "tham-hiem" };
    // nghỉ ở nhà → nhà; đang thuê phòng → khách điếm; nghỉ không chọn chỗ → nhà, nơi có nút nghỉ hồi nhanh
    case "nghi": return !restingAtHome(p) && rentActive(p, now) ? { tab: "khach-diem" } : { tab: "nha-o" };
  }
}
