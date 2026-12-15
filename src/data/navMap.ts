// Bản đồ sơn trại là màn chính: mỗi nơi trong trại gom một hoặc vài trang, bấm vào thì chuyển cảnh tới đó.
// Nguyên tác: Cổ Nguyệt sơn trại nằm trên sườn Thanh Mao sơn, tộc nhân ở nhà tre, có học đường,
// thương đoàn ghé trại buôn bán. Game: việc gom trang theo nơi và vị trí các điểm là tự chế.

import sonTraiDoc from "../assets/art/maps/son-trai-doc.jpg";
import sonTraiNgang from "../assets/art/maps/son-trai-ngang.jpg";
import thuongDoan from "../assets/art/maps/thuong-doan.webp";
import evThuongDoan from "../assets/art/events/ev-thuong-doan.webp";
import giaTocNgang from "../assets/art/maps/gia-toc-ngang.jpg";
import giaTocDoc from "../assets/art/maps/gia-toc-doc.jpg";
import vuon from "../assets/art/nha/vuon.jpg";
import nha0 from "../assets/art/maps/nha-0.jpg";
import nha1 from "../assets/art/maps/nha-1.jpg";
import nha2 from "../assets/art/maps/nha-2.jpg";
import nha3 from "../assets/art/maps/nha-3.jpg";
import nha4 from "../assets/art/maps/nha-4.jpg";
import hinhNom from "../assets/art/nha/hinh-nom.webp";
import raoTre from "../assets/art/nha/rao-tre.webp";
import raoTreThuong from "../assets/art/nha/rao-tre-thuong.webp";
import type { UiIconName } from "../art/uiIcons";

/** Ảnh nền bản đồ (Gemini, BD-ST v5): dọc 9:16 cho điện thoại, ngang 16:9 cho máy tính. null thì vẽ tạm bằng SVG. */
export const NAV_MAP_ART: { tall: string | null; wide: string | null } = { tall: sonTraiDoc, wide: sonTraiNgang };
/** Thương đoàn Giả gia chạy trên bản đồ: Bảo Đồng Thiềm dẫn đầu (Gemini TD-02, ch. 39, đã tách nền), quay mặt sang trái */
export const CARAVAN_ART = thuongDoan;
/** Tranh thương đoàn vào sơn trại, đầu trang Thương đoàn (Gemini EV-TD, ch. 39) */
export const CARAVAN_SCENE = evThuongDoan;

export type NavTab = "tu-luyen" | "tham-hiem" | "nhiem-vu" | "co-trung" | "giao-dich" | "thuong-doan" | "dau-gia" | "co-pho" | "nhan-vat" | "khach-diem" | "nha-nom" | "nha-vuon" | "nha-rao" | "kho-gia-toc" | "duoc-duong" | "bi-dia" | "giang-duong" | "san-dau" | "dai-dien";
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
    tabs: [{ tab: "nhiem-vu", label: "Nhiệm vụ" }, { tab: "co-pho", label: "Cẩm nang" }, { tab: "giang-duong", label: "Giảng đường" }, { tab: "san-dau", label: "Sân đấu võ" }, { tab: "dai-dien", label: "Đại điện" }, { tab: "kho-gia-toc", label: "Kho gia tộc" }, { tab: "duoc-duong", label: "Dược đường" }, { tab: "bi-dia", label: "Bí địa" }] },
  { id: "nha", label: "Nhà", icon: "home", x: 86, y: 60, wx: 70, wy: 61,
    tabs: [{ tab: "nhan-vat", label: "Nhân vật" }, { tab: "tu-luyen", label: "Tu luyện" }, { tab: "co-trung", label: "Cổ trùng" },
      { tab: "nha-nom", label: "Hình nộm" }, { tab: "nha-vuon", label: "Vườn" }, { tab: "nha-rao", label: "Hàng rào" }] },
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

// ── Bản đồ con: vào Gia tộc / Nhà thì hiện ảnh khu đó, bấm từng công trình mới mở trang (người chơi chốt 2026-12-14).
//    Vị trí (%) đo trên ảnh; đổi ảnh thì đo lại. Game: cách bố trí và việc gom trang là tự chế.

/** điểm bấm trên bản đồ con; tabs rỗng = công trình chưa mở */
export interface SubSpot { id: string; label: string; icon: UiIconName; x: number; y: number; tabs: { tab: NavTab; label: string }[] }
export interface SubMap {
  art: string;
  /** rộng / cao của ảnh */
  ratio: number;
  /** "scroll": phủ kín chiều cao, khung hẹp thì kéo ngang; "contain": vừa khít khung */
  fit: "scroll" | "contain";
  spots: SubSpot[];
}

/** Gia tộc (GT-MAP, ảnh ngang 16:9; điện thoại kéo ngang) */
export const CLAN_MAP: SubMap = {
  art: giaTocNgang, ratio: 1344 / 756, fit: "scroll",
  spots: [
    { id: "dai-dien", label: "Đại điện", icon: "clan", x: 63, y: 21, tabs: [{ tab: "dai-dien", label: "Đại điện" }] },
    { id: "hoc-duong", label: "Học đường", icon: "hint", x: 25, y: 41, tabs: [{ tab: "giang-duong", label: "Giảng đường" }, { tab: "co-pho", label: "Cẩm nang" }] },
    // Game: mới vào game thì tới đây chọn bản mệnh Cổ (người chơi chốt 2026-12-14)
    { id: "kho", label: "Kho gia tộc", icon: "bag", x: 84, y: 50, tabs: [{ tab: "kho-gia-toc", label: "Kho gia tộc" }] },
    { id: "san-dau", label: "Sân đấu võ", icon: "fight", x: 46, y: 72, tabs: [{ tab: "san-dau", label: "Sân đấu võ" }] },
    { id: "bang-nhiem-vu", label: "Bảng nhiệm vụ", icon: "flag", x: 71, y: 76, tabs: [{ tab: "nhiem-vu", label: "Nhiệm vụ" }] },
    // Game (người chơi chốt 2026-12-15): Dược đường ở góc trái dưới cạnh tường; Bí địa là cửa hầm dưới thềm đá trước Đại điện.
    // Vị trí đo trên ảnh GT-MAP-2 (đã vẽ thêm hai công trình này).
    { id: "duoc-duong", label: "Dược đường", icon: "herb", x: 20, y: 69, tabs: [{ tab: "duoc-duong", label: "Dược đường" }] },
    { id: "bi-dia", label: "Bí địa", icon: "lair", x: 68, y: 55, tabs: [{ tab: "bi-dia", label: "Bí địa" }] },
  ],
};
/** Gia tộc ảnh dọc 9:16 (GT-MAP-DOC) cho khung đứng: cùng công trình, vị trí đo lại */
const CLAN_TALL_POS: Record<string, [number, number]> = {
  "dai-dien": [66, 26], "hoc-duong": [20, 46], kho: [85, 50], "san-dau": [46, 66], "bang-nhiem-vu": [79, 74],
  "duoc-duong": [14.5, 64], "bi-dia": [60, 47],
};
export const CLAN_MAP_TALL: SubMap = {
  art: giaTocDoc, ratio: 756 / 1344, fit: "contain",
  spots: CLAN_MAP.spots.map((s) => ({ ...s, x: CLAN_TALL_POS[s.id][0], y: CLAN_TALL_POS[s.id][1] })),
};

/** Nhà (NH-MAP, 4:3): ảnh theo bậc nhà, hàng rào và hình nộm là ảnh đặt đè */
export const HOME_ART = [nha0, nha1, nha2, nha3, nha4];
/** hàng rào theo bậc (0 = chưa có) */
export const FENCE_ART: (string | null)[] = [null, raoTre, raoTreThuong];
export const DUMMY_ART = hinhNom;
/** cảnh vườn cận cảnh (NH-VUON-CC, 4:3) và tâm 6 luống (%), xếp theo thứ tự mở: hàng trước rồi hàng sau */
export const GARDEN_ART = vuon;
export const GARDEN_BEDS: [number, number][] = [[24, 61], [45, 69], [68, 77], [44, 48], [64, 53], [83, 58]];
/** `garden`: đã mở vườn (hasFeature "vuon"); ảnh từ bậc 3 trở lên có vẽ vườn */
export const homeMap = (house: number, garden: boolean): SubMap => ({
  art: HOME_ART[Math.min(house, HOME_ART.length - 1)], ratio: 4 / 3, fit: "contain",
  spots: [
    { id: "nha", label: "Nhà", icon: "home", x: 60, y: 42, tabs: [{ tab: "nhan-vat", label: "Nhân vật" }, { tab: "tu-luyen", label: "Tu luyện" }, { tab: "co-trung", label: "Cổ trùng" }] },
    { id: "hinh-nom", label: "Hình nộm", icon: "fight", x: 25, y: 70, tabs: [{ tab: "nha-nom", label: "Hình nộm" }] },
    ...(garden ? [{ id: "vuon", label: "Vườn", icon: "reward" as const, x: 80, y: 70, tabs: [{ tab: "nha-vuon" as const, label: "Vườn" }] }] : []),
    { id: "hang-rao", label: "Hàng rào", icon: "shield", x: 78, y: 87, tabs: [{ tab: "nha-rao", label: "Hàng rào" }] },
  ],
});

/** điểm bản đồ con chứa trang t (để chỉ hiện các trang cùng công trình) */
export const subSpotOf = (t: NavTab): SubSpot | undefined =>
  [...CLAN_MAP.spots, ...homeMap(HOME_ART.length - 1, true).spots].find((s) => s.tabs.some((x) => x.tab === t));
