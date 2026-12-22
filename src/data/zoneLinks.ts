/**
 * Bản đồ khu vực dạng nút: đường nối giữa các vùng thám hiểm, icon mỗi vùng, chi phí đi đường.
 * Tuyến (người chơi chốt 2026-12-15): điểm lớn nguyên tác nối nhau qua đường farm; phải vượt đủ lượt trong đường mới sang điểm kế.
 * Khu chưa có đường riêng: mọi vùng nối thẳng về vùng đầu danh sách (trại / chỗ vào khu).
 * Mọi con số ở đây là game tự đặt (Game:), chờ người chơi chốt.
 */
import { SITE_AREA, zonesOf } from "./exploreZones";

/** Loại icon (icon đơn giản dùng chung cho nhiều vùng) — hình vẽ ở `art/zoneIcons.ts` */
export type ZoneIconKind =
  | "trai" | "thanh" | "truc" | "rung" | "thac" | "nui" | "hang"
  | "coc" | "phe-tich" | "dam" | "co" | "nuoc" | "cat" | "tuyet"
  | "doc" | "thach" | "duong" | "loi" | "cot" | "leu" | "cua" | "lua" | "ruong" | "mo"
  | "thang" | "ho" | "dao" | "dai" | "oc-dao" | "thon" | "tuong";

/** Icon mỗi vùng: chọn theo cảnh vẽ trong tranh khu vực */
export const ZONE_ICON: Record<string, ZoneIconKind> = {
  // Thanh Mao Sơn
  "tms-ven-trai": "trai", "tms-rung-truc": "truc", "tms-thac-nuoc": "thac", "tms-vach-hau": "nui",
  "tms-khe-da": "hang", "tms-dinh-nui": "nui", "tms-lang-coc": "coc",
  "tms-doc-lien-minh": "doc", "tms-thach-lam": "thach", "tms-dong-ngo-cong": "hang",
  "tms-loi-vach": "duong", "tms-ham-ngam": "hang", "tms-suon-gio": "nui",
  // đường thương đội
  "td-thanh-ngoai": "thanh", "td-quan-dao": "duong", "td-hoang-kim-son": "mo", "td-deo-tuyet": "tuyet",
  "td-tuyet-loi-son": "loi", "td-doc-xuong": "duong", "td-bach-cot-son": "cot",
  // Tam Xoa sơn
  "tx-chan-nui": "leu", "tx-son-coc": "coc", "tx-phuc-dia": "cua", "tx-dam-doc": "dam", "tx-hoa-than": "lua",
  "tx-deo-phi-lai": "duong", "tx-phi-lai": "trai",
  // Nam Cương
  "nc-ven-trai": "trai", "nc-rung-chuong": "rung", "nc-phi-hau-son": "nui", "nc-dam-doc": "dam", "nc-thac-doc": "thac",
  "nc-van-thu": "rung", "nc-hang-doi": "hang", "nc-hu-ne-son": "nui",
  // Trung Châu
  "tc-dong-ruong": "ruong", "tc-truc-lam": "truc", "tc-linh-diep-coc": "co", "tc-mo-dong": "mo", "tc-thien-the-son": "thang",
  "tc-duong-may": "duong", "tc-co-chien-truong": "phe-tich", "tc-lac-phach-coc": "coc",
  // Bắc Nguyên
  "bn-thao-nguyen": "leu", "bn-dong-co": "co", "bn-ho-nuoc": "ho", "bn-doi-cat": "cat", "bn-doc-thao": "co",
  "bn-gio-bac": "duong", "bn-tuyet-nguyen": "tuyet",
  // Đông Hải
  "dh-bai-cat": "cat", "dh-ngap-man": "rung", "dh-phong-hoa": "dai", "dh-ran-san-ho": "nuoc", "dh-dao-hoang": "dao",
  // Tây Mạc
  "tm-oc-dao": "oc-dao", "tm-sa-mac": "cat", "tm-phe-tich": "tuong", "tm-xich-nham": "nui", "tm-han-thon": "thon",
  // khu lớn thêm 2026-12-16
  "tgt-cong-thanh": "cua", "tgt-ngoai-thanh": "thanh", "tgt-dau-truong": "dai", "tgt-noi-thanh": "cua", "tgt-cho": "thanh",
  "tgt-trang-vien": "thon", "tgt-dinh": "nui",
  "nts-nen-lang": "phe-tich", "nts-thung-lung": "rung", "nts-chien-truong": "phe-tich", "nts-song-nui": "duong", "nts-hem-thac": "thac", "nts-dinh": "nui",
  "tgia-tram": "leu", "tgia-duong-doc": "duong", "tgia-cong": "cua", "tgia-nha-da": "thanh", "tgia-thap-thep": "dai", "tgia-phu": "thanh", "tgia-tran-ma": "dai",
  "ht-dong-hoa": "co", "ht-dang-hon": "nui", "ht-dong-soi": "co", "ht-ho-dong": "ho", "ht-phe-tich": "phe-tich", "ht-dat-da": "thach", "ht-dat-nut": "cat",
  "vd-leu": "leu", "vd-bai-chan": "duong", "vd-doi-tuyet": "tuyet", "vd-man-gio": "cat", "vd-thap-nho": "dai", "vd-chan-duong-lau": "dai", "vd-dong-ngoc": "co",
  "tgt-pho-doc": "duong", "tgt-duong-dau": "duong", "tgt-pho-cho": "duong", "tgt-dai-lo": "duong", "tgt-duong-vuon": "duong", "tgt-bac-da": "duong",
  "nts-loi-thung": "duong", "nts-doc-chien": "duong", "nts-khe-da": "duong", "nts-vach-thac": "duong",
  "tgia-pho-tay": "duong", "tgia-pho-dong": "duong", "tgia-duong-phu": "duong", "tgia-duong-thap": "duong",
  "ht-loi-hoa": "duong", "ht-doc-soi": "duong", "ht-co-tay": "duong", "ht-dat-hoang": "duong",
  "vd-duong-tuyet": "duong", "vd-co-gio": "duong", "vd-loi-vang": "duong", "vd-go-ngoc": "duong",
};

/** Đường nối theo tuyến (hai chiều): điểm lớn — đường farm — điểm lớn. Vùng đầu danh sách là chỗ vào khu. */
const LINKS: Record<string, [string, string][]> = {
  "thanh-mao-son": [
    ["tms-ven-trai", "tms-rung-truc"], ["tms-rung-truc", "tms-vach-hau"],
    ["tms-ven-trai", "tms-thac-nuoc"], ["tms-thac-nuoc", "tms-doc-lien-minh"],
    ["tms-vach-hau", "tms-loi-vach"], ["tms-loi-vach", "tms-khe-da"],
    ["tms-khe-da", "tms-ham-ngam"], ["tms-ham-ngam", "tms-thach-lam"],
    ["tms-khe-da", "tms-suon-gio"], ["tms-suon-gio", "tms-dinh-nui"],
    ["tms-doc-lien-minh", "tms-lang-coc"], ["tms-lang-coc", "tms-dong-ngo-cong"],
  ],
  "thuong-doi": [
    // theo tranh U Ám, người chơi chốt 2026-12-22: Thương gia → Tuyết Lôi → Hoàng Kim → Bạch Cốt
    ["td-thanh-ngoai", "td-quan-dao"], ["td-quan-dao", "td-tuyet-loi-son"],
    ["td-tuyet-loi-son", "td-deo-tuyet"], ["td-deo-tuyet", "td-hoang-kim-son"],
    ["td-hoang-kim-son", "td-doc-xuong"], ["td-doc-xuong", "td-bach-cot-son"],
  ],
  "tam-xoa": [
    ["tx-chan-nui", "tx-son-coc"], ["tx-son-coc", "tx-phuc-dia"],
    ["tx-chan-nui", "tx-dam-doc"], ["tx-dam-doc", "tx-hoa-than"],
    ["tx-chan-nui", "tx-deo-phi-lai"], ["tx-deo-phi-lai", "tx-phi-lai"],
  ],
  "nam-cuong": [
    ["nc-ven-trai", "nc-rung-chuong"], ["nc-rung-chuong", "nc-phi-hau-son"],
    ["nc-ven-trai", "nc-dam-doc"], ["nc-dam-doc", "nc-thac-doc"],
    ["nc-phi-hau-son", "nc-van-thu"], ["nc-van-thu", "nc-hu-ne-son"],
    ["nc-thac-doc", "nc-hang-doi"], ["nc-hang-doi", "nc-hu-ne-son"],
  ],
  "trung-chau": [
    ["tc-dong-ruong", "tc-truc-lam"], ["tc-truc-lam", "tc-linh-diep-coc"],
    ["tc-dong-ruong", "tc-mo-dong"], ["tc-mo-dong", "tc-thien-the-son"],
    ["tc-linh-diep-coc", "tc-duong-may"], ["tc-duong-may", "tc-lac-phach-coc"],
    ["tc-thien-the-son", "tc-co-chien-truong"], ["tc-co-chien-truong", "tc-lac-phach-coc"],
  ],
  "bac-nguyen": [
    ["bn-thao-nguyen", "bn-dong-co"], ["bn-dong-co", "bn-ho-nuoc"],
    ["bn-thao-nguyen", "bn-doi-cat"], ["bn-doi-cat", "bn-doc-thao"],
    ["bn-ho-nuoc", "bn-gio-bac"], ["bn-gio-bac", "bn-tuyet-nguyen"],
  ],
  "dong-hai": [
    ["dh-bai-cat", "dh-ngap-man"], ["dh-ngap-man", "dh-phong-hoa"],
    ["dh-bai-cat", "dh-ran-san-ho"], ["dh-ran-san-ho", "dh-dao-hoang"],
  ],
  "tay-mac": [
    ["tm-oc-dao", "tm-sa-mac"], ["tm-sa-mac", "tm-phe-tich"],
    ["tm-oc-dao", "tm-xich-nham"], ["tm-xich-nham", "tm-han-thon"],
  ], "thuong-gia-thanh": [
    ["tgt-cong-thanh", "tgt-pho-doc"], ["tgt-pho-doc", "tgt-ngoai-thanh"], ["tgt-ngoai-thanh", "tgt-pho-cho"], ["tgt-pho-cho", "tgt-cho"],
    ["tgt-cong-thanh", "tgt-duong-dau"], ["tgt-duong-dau", "tgt-dau-truong"],
    ["tgt-cong-thanh", "tgt-dai-lo"], ["tgt-dai-lo", "tgt-noi-thanh"],
    ["tgt-noi-thanh", "tgt-duong-vuon"], ["tgt-duong-vuon", "tgt-trang-vien"], ["tgt-noi-thanh", "tgt-bac-da"], ["tgt-bac-da", "tgt-dinh"],
  ],
  "nghia-thien": [
    ["nts-nen-lang", "nts-loi-thung"], ["nts-loi-thung", "nts-thung-lung"], ["nts-thung-lung", "nts-song-nui"], ["nts-song-nui", "nts-dinh"],
    ["nts-nen-lang", "nts-doc-chien"], ["nts-doc-chien", "nts-chien-truong"], ["nts-chien-truong", "nts-khe-da"], ["nts-khe-da", "nts-hem-thac"],
    ["nts-hem-thac", "nts-vach-thac"], ["nts-vach-thac", "nts-dinh"],
  ],
  "thiet-gia-thanh": [
    ["tgia-tram", "tgia-duong-doc"], ["tgia-duong-doc", "tgia-cong"],
    ["tgia-cong", "tgia-pho-tay"], ["tgia-pho-tay", "tgia-nha-da"], ["tgia-nha-da", "tgia-duong-thap"], ["tgia-duong-thap", "tgia-tran-ma"],
    ["tgia-cong", "tgia-pho-dong"], ["tgia-pho-dong", "tgia-thap-thep"], ["tgia-thap-thep", "tgia-duong-phu"], ["tgia-duong-phu", "tgia-phu"],
  ],
  "ho-tien": [
    ["ht-dong-hoa", "ht-loi-hoa"], ["ht-loi-hoa", "ht-dang-hon"], ["ht-dong-hoa", "ht-doc-soi"], ["ht-doc-soi", "ht-dat-da"],
    ["ht-dong-hoa", "ht-phe-tich"], ["ht-phe-tich", "ht-ho-dong"],
    ["ht-dang-hon", "ht-co-tay"], ["ht-co-tay", "ht-dong-soi"], ["ht-dang-hon", "ht-dat-hoang"], ["ht-dat-hoang", "ht-dat-nut"],
  ],
  "vuong-dinh": [
    ["vd-leu", "vd-bai-chan"], ["vd-bai-chan", "vd-thap-nho"], ["vd-leu", "vd-duong-tuyet"], ["vd-duong-tuyet", "vd-doi-tuyet"],
    ["vd-leu", "vd-co-gio"], ["vd-co-gio", "vd-man-gio"], ["vd-man-gio", "vd-loi-vang"], ["vd-loi-vang", "vd-chan-duong-lau"],
    ["vd-man-gio", "vd-go-ngoc"], ["vd-go-ngoc", "vd-dong-ngoc"],
  ],
};

/** Đường nối của khu (riêng, hoặc hình sao từ vùng đầu) */
export function zoneLinks(areaKey: string): [string, string][] {
  if (LINKS[areaKey]) return LINKS[areaKey];
  if (areaKey === SITE_AREA) return []; // địa danh trên bản đồ lớn: không nối nhau, chạm là đi thẳng (worldTravel.ts)
  const [home, ...rest] = zonesOf(areaKey);
  return rest.map((z) => [home.id, z.id]);
}

/** Tỉ lệ ngang / dọc của tranh khu vực (1536×1024) — để đo độ dài đường cho đúng */
export const MAP_ASPECT = 1.5;
/** Game: thể lực tốn cho mỗi 1 đơn vị độ dài đường (1 = chiều cao tranh); mỗi đoạn tối thiểu 1 */
export const WALK_STAMINA_PER = 10;
/** Game: tỉ lệ gặp biến cố trên mỗi đoạn đường, theo độ hiểm vùng đến [An toàn, Nguy hiểm, Hiểm địa] */
export const ROAD_EVENT_CHANCE: [number, number, number] = [0.08, 0.15, 0.22];
/** Game (người chơi chốt 2026-12-16): đi đường tốn thời gian thật, 1 thể lực đi bộ = 1 phút */
/** Số giây đi bộ cho mỗi điểm thể lực */
export const TRAVEL_SEC_PER_STAMINA = 5;
