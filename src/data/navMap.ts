// Bản đồ sơn trại là màn chính: mỗi nơi trong trại gom một hoặc vài trang, bấm vào thì chuyển cảnh tới đó.
// Nguyên tác: Cổ Nguyệt sơn trại nằm trên sườn Thanh Mao sơn, tộc nhân ở nhà tre, có học đường,
// thương đoàn ghé trại buôn bán. Game: việc gom trang theo nơi và vị trí các điểm là tự chế.

import sonTraiDoc from "../assets/art/maps/son-trai-doc.jpg";
import sonTraiNgang from "../assets/art/maps/son-trai-ngang.jpg";
import thuongDoan from "../assets/art/maps/thuong-doan.webp";
import type { UiIconName } from "../art/uiIcons";

/** Ảnh nền bản đồ (Gemini, BD-ST v5): dọc 9:16 cho điện thoại, ngang 16:9 cho máy tính. null thì vẽ tạm bằng SVG. */
export const NAV_MAP_ART: { tall: string | null; wide: string | null } = { tall: sonTraiDoc, wide: sonTraiNgang };
/** Đoàn ngựa thương đoàn chạy trên bản đồ (Gemini TD-01, đã tách nền), quay mặt sang trái */
export const CARAVAN_ART = thuongDoan;

export type NavTab = "tu-luyen" | "tham-hiem" | "nhiem-vu" | "co-trung" | "giao-dich" | "thuong-doan" | "dau-gia" | "co-pho" | "nhan-vat" | "khach-diem";
export type NavPlace = "tham-hiem" | "gia-toc" | "nha" | "giao-dich" | "thuong-doan" | "dau-gia" | "khach-diem";

export interface NavPlaceInfo {
  id: NavPlace;
  /** tên nơi */
  label: string;
  /** icon nhỏ đánh dấu nơi */
  icon: UiIconName;
  /** các trang trong nơi này; trang đầu mở mặc định */
  tabs: { tab: NavTab; label: string }[];
}

/** nơi có điểm bấm cố định trên bản đồ */
export interface NavSpot extends NavPlaceInfo {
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
  // Nguyên tác: sơn trại có khách điếm cho Cổ Sư không nhà thuê ở. Game: vị trí trên ảnh tự chọn (một gian nhà trống giữa trại)
  { id: "khach-diem", label: "Khách điếm", icon: "inn", x: 37, y: 51, wx: 22, wy: 51,
    tabs: [{ tab: "khach-diem", label: "Khách điếm" }] },
  { id: "giao-dich", label: "Giao dịch", icon: "scale", x: 30, y: 75, wx: 31, wy: 67,
    tabs: [{ tab: "giao-dich", label: "Giao dịch" }] },
  // Game: sàn đấu giá đặt ở dãy nhà cạnh chợ (vị trí tự chế)
  { id: "dau-gia", label: "Đấu giá", icon: "gavel", x: 70, y: 74, wx: 48, wy: 74,
    tabs: [{ tab: "dau-gia", label: "Đấu giá" }] },
];

/** Thương đoàn: không có điểm cố định, vào bằng cách bấm đoàn ngựa trên bản đồ */
export const CARAVAN_PLACE: NavPlaceInfo = { id: "thuong-doan", label: "Thương đoàn", icon: "wagon",
  tabs: [{ tab: "thuong-doan", label: "Thương đoàn" }] };

/** mọi nơi vào được từ bản đồ */
export const NAV_PLACES: NavPlaceInfo[] = [...NAV_SPOTS, CARAVAN_PLACE];

/**
 * Đường đoàn ngựa thương đoàn (% khung ảnh), đo trên ảnh BD-ST v5, chia thành 5 khúc nối 6 trạm:
 * ngoài cổng chợ → bãi chợ → giữa phố → đầu dốc → chòi canh → rời trại (điểm cuối nằm ngoài khung;
 * bản dọc qua cầu treo ra rìa phải, bản ngang theo đường núi ra mép trên). Mỗi khúc bắt đầu bằng trạm trước nó.
 * Game: đường đi trong thành và các trạm do người chơi chọn; hai bản phải cùng số khúc; đổi ảnh thì đo lại.
 */
export const CARAVAN_LEGS: { tall: [number, number][][]; wide: [number, number][][] } = {
  tall: [
    [[17, 93], [26.5, 88], [31, 82], [39, 78.5], [49, 75.5]],
    [[49, 75.5], [52, 71], [55, 66]],
    [[55, 66], [57, 61], [58, 56], [58, 52], [58, 47]],
    [[58, 47], [58, 42], [59, 37], [61.5, 33.5], [66, 31.5]],
    [[66, 31.5], [72, 30.5], [82, 31.5], [92, 31], [106, 30]],
  ],
  wide: [
    [[14, 92.5], [23.5, 84], [31, 78]],
    [[31, 78], [42, 70], [47, 63], [52, 58]],
    [[52, 58], [57, 52], [58, 46], [60, 40]],
    [[60, 40], [63, 34], [67, 29]],
    [[67, 29], [72, 22], [75, 14], [78, 6], [80, -5]],
  ],
};

/** nơi chứa một trang */
export const spotOf = (t: NavTab): NavPlaceInfo => NAV_PLACES.find((s) => s.tabs.some((x) => x.tab === t))!;
