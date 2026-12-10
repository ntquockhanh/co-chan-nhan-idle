// Bản đồ sơn trại là màn chính: mỗi nơi trong trại gom một hoặc vài trang, bấm vào thì chuyển cảnh tới đó.
// Nguyên tác: Cổ Nguyệt sơn trại nằm trên sườn Thanh Mao sơn, tộc nhân ở nhà tre, có học đường,
// thương đoàn ghé trại buôn bán. Game: việc gom trang theo nơi và vị trí các điểm là tự chế.

import sonTraiDoc from "../assets/art/maps/son-trai-doc.jpg";
import sonTraiNgang from "../assets/art/maps/son-trai-ngang.jpg";
import type { UiIconName } from "../art/uiIcons";

/** Ảnh nền bản đồ (Gemini, BD-ST v5): dọc 9:16 cho điện thoại, ngang 16:9 cho máy tính. null thì vẽ tạm bằng SVG. */
export const NAV_MAP_ART: { tall: string | null; wide: string | null } = { tall: sonTraiDoc, wide: sonTraiNgang };

export type NavTab = "tu-luyen" | "tham-hiem" | "nhiem-vu" | "co-trung" | "giao-dich" | "co-pho" | "nhan-vat";
export type NavPlace = "tham-hiem" | "gia-toc" | "nha" | "giao-dich";

export interface NavSpot {
  id: NavPlace;
  /** tên nơi hiện trên bản đồ */
  label: string;
  /** icon nhỏ đánh dấu nơi */
  icon: UiIconName;
  /** các trang trong nơi này; trang đầu mở mặc định */
  tabs: { tab: NavTab; label: string }[];
  /** vị trí (%) trên khung dọc 9:16 */
  x: number;
  y: number;
  /** vị trí (%) trên khung ngang 16:9 */
  wx: number;
  wy: number;
}

/** Thứ tự từ đỉnh núi xuống cổng trại; đường mòn nối các điểm theo thứ tự này. Vị trí = tâm công trình trong ảnh BD-ST v5
 *  (tâm ấn đặt đúng điểm này; đổi ảnh thì đo lại). */
export const NAV_SPOTS: NavSpot[] = [
  { id: "tham-hiem", label: "Thám hiểm", icon: "mountain", x: 74, y: 17, wx: 74, wy: 14.5,
    tabs: [{ tab: "tham-hiem", label: "Thám hiểm" }] },
  { id: "gia-toc", label: "Gia tộc", icon: "clan", x: 26, y: 34, wx: 41.7, wy: 32,
    tabs: [{ tab: "nhiem-vu", label: "Nhiệm vụ" }, { tab: "co-pho", label: "Cẩm nang" }] },
  { id: "nha", label: "Nhà", icon: "home", x: 86, y: 60, wx: 70, wy: 61,
    tabs: [{ tab: "nhan-vat", label: "Nhân vật" }, { tab: "tu-luyen", label: "Tu luyện" }, { tab: "co-trung", label: "Cổ trùng" }] },
  { id: "giao-dich", label: "Giao dịch", icon: "scale", x: 30, y: 75, wx: 31, wy: 67,
    tabs: [{ tab: "giao-dich", label: "Giao dịch" }] },
];

/** nơi chứa một trang */
export const spotOf = (t: NavTab): NavSpot => NAV_SPOTS.find((s) => s.tabs.some((x) => x.tab === t))!;
