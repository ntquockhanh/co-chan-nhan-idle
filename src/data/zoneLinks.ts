/**
 * Bản đồ khu vực dạng nút: đường nối giữa các vùng thám hiểm, icon mỗi vùng, chi phí đi đường.
 * Đường nối Thanh Mao Sơn vẽ theo đường mòn trong tranh `zones/thanh-mao-son.jpg`.
 * Khu chưa có đường riêng: mọi vùng nối thẳng về vùng đầu danh sách (trại / chỗ vào khu).
 * Mọi con số ở đây là game tự đặt (Game:), chờ người chơi chốt.
 */
import { zonesOf } from "./exploreZones";

/** Loại icon (icon đơn giản dùng chung cho nhiều vùng) — hình vẽ ở `art/zoneIcons.ts` */
export type ZoneIconKind =
  | "trai" | "thanh" | "truc" | "rung" | "thac" | "nui" | "hang"
  | "coc" | "phe-tich" | "dam" | "co" | "nuoc" | "cat" | "tuyet";

export const ZONE_ICON: Record<string, ZoneIconKind> = {
  // Thanh Mao Sơn
  "tms-ven-trai": "trai", "tms-rung-truc": "truc", "tms-thac-nuoc": "thac", "tms-vach-hau": "nui",
  "tms-khe-da": "hang", "tms-dinh-nui": "nui", "tms-lang-coc": "coc",
  // đường thương đội
  "td-thanh-ngoai": "thanh", "td-hoang-kim-son": "nui", "td-tuyet-loi-son": "tuyet", "td-bach-cot-son": "phe-tich",
  // Tam Xoa sơn
  "tx-chan-nui": "nui", "tx-son-coc": "coc", "tx-dam-doc": "dam",
  // Nam Cương
  "nc-rung-chuong": "rung", "nc-dam-doc": "dam", "nc-hang-doi": "hang", "nc-van-thu": "nui",
  // Trung Châu
  "tc-dong-ruong": "co", "tc-truc-lam": "truc", "tc-mo-dong": "hang", "tc-co-chien-truong": "phe-tich",
  // Bắc Nguyên
  "bn-thao-nguyen": "co", "bn-ho-nuoc": "nuoc", "bn-doi-cat": "cat", "bn-tuyet-nguyen": "tuyet",
  // Đông Hải
  "dh-bai-cat": "cat", "dh-ngap-man": "rung", "dh-ran-san-ho": "nuoc", "dh-dao-hoang": "nuoc",
  // Tây Mạc
  "tm-oc-dao": "co", "tm-sa-mac": "cat", "tm-xich-nham": "nui", "tm-phe-tich": "phe-tich",
};

/** Đường nối riêng theo tranh khu vực (hai chiều) */
const LINKS: Record<string, [string, string][]> = {
  "thanh-mao-son": [
    ["tms-ven-trai", "tms-rung-truc"],  // bậc đá xuống tiền sơn
    ["tms-ven-trai", "tms-khe-da"],     // đường lên hang
    ["tms-ven-trai", "tms-vach-hau"],   // bậc đá bên trái
    ["tms-ven-trai", "tms-thac-nuoc"],  // theo suối lên thác
    ["tms-ven-trai", "tms-lang-coc"],   // qua cầu gỗ xuống thâm sơn
    ["tms-khe-da", "tms-dinh-nui"],
    ["tms-vach-hau", "tms-khe-da"],
    ["tms-thac-nuoc", "tms-lang-coc"],  // xuôi dòng suối
  ],
};

/** Đường nối của khu (riêng, hoặc hình sao từ vùng đầu) */
export function zoneLinks(areaKey: string): [string, string][] {
  if (LINKS[areaKey]) return LINKS[areaKey];
  const [home, ...rest] = zonesOf(areaKey);
  return rest.map((z) => [home.id, z.id]);
}

/** Tỉ lệ ngang / dọc của tranh khu vực (1536×1024) — để đo độ dài đường cho đúng */
export const MAP_ASPECT = 1.5;
/** Game: thể lực tốn cho mỗi 1 đơn vị độ dài đường (1 = chiều cao tranh); mỗi đoạn tối thiểu 1 */
export const WALK_STAMINA_PER = 10;
/** Game: số giây hoạt ảnh đi hết 1 đơn vị độ dài; mỗi đoạn tối thiểu WALK_MIN_SEC */
export const WALK_SEC_PER = 2.4;
export const WALK_MIN_SEC = 0.6;
/** Game: tỉ lệ gặp biến cố trên mỗi đoạn đường, theo độ hiểm vùng đến [An toàn, Nguy hiểm, Hiểm địa] */
export const ROAD_EVENT_CHANCE: [number, number, number] = [0.08, 0.15, 0.22];
