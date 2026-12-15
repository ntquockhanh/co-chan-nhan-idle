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
    ["td-thanh-ngoai", "td-quan-dao"], ["td-quan-dao", "td-hoang-kim-son"],
    ["td-hoang-kim-son", "td-deo-tuyet"], ["td-deo-tuyet", "td-tuyet-loi-son"],
    ["td-tuyet-loi-son", "td-doc-xuong"], ["td-doc-xuong", "td-bach-cot-son"],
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
  ],
};

/**
 * Điểm uốn của từng đoạn đường (toạ độ 0–1 của tranh khu vực), dò theo lối mòn / gờ vách / bờ nước vẽ trong tranh
 * (2026-12-15). Khoá "a|b" theo chiều trong LINKS; đi ngược thì đảo thứ tự. Chỉ để vẽ — độ dài, thể lực vẫn tính theo đường thẳng.
 */
const ROAD_VIA: Record<string, [number, number][]> = {
  // thanh-mao-son
  "tms-ven-trai|tms-rung-truc": [[0.37, 0.79], [0.28, 0.73]],
  "tms-rung-truc|tms-vach-hau": [[0.17, 0.6], [0.15, 0.53]],
  "tms-ven-trai|tms-thac-nuoc": [[0.52, 0.8], [0.6, 0.77], [0.66, 0.74]],
  "tms-thac-nuoc|tms-doc-lien-minh": [[0.74, 0.64], [0.77, 0.57]],
  "tms-vach-hau|tms-loi-vach": [[0.17, 0.42], [0.23, 0.37]],
  "tms-loi-vach|tms-khe-da": [[0.35, 0.41], [0.41, 0.42]],
  "tms-khe-da|tms-ham-ngam": [[0.4, 0.28], [0.34, 0.24]],
  "tms-ham-ngam|tms-thach-lam": [[0.22, 0.22], [0.15, 0.21]],
  "tms-khe-da|tms-suon-gio": [[0.45, 0.27], [0.43, 0.21]],
  "tms-suon-gio|tms-dinh-nui": [[0.5, 0.12], [0.55, 0.09]],
  "tms-doc-lien-minh|tms-lang-coc": [[0.79, 0.45], [0.75, 0.41]],
  "tms-lang-coc|tms-dong-ngo-cong": [[0.79, 0.3], [0.85, 0.25]],
  // thuong-doi
  "td-thanh-ngoai|td-quan-dao": [[0.74, 0.77], [0.69, 0.7]],
  "td-quan-dao|td-hoang-kim-son": [[0.58, 0.64], [0.48, 0.6], [0.53, 0.54]],
  "td-hoang-kim-son|td-deo-tuyet": [[0.43, 0.47], [0.38, 0.45]],
  "td-deo-tuyet|td-tuyet-loi-son": [[0.27, 0.37], [0.2, 0.33]],
  "td-tuyet-loi-son|td-doc-xuong": [[0.24, 0.25], [0.31, 0.22]],
  "td-doc-xuong|td-bach-cot-son": [[0.42, 0.17], [0.46, 0.13]],
  // tam-xoa
  "tx-chan-nui|tx-son-coc": [[0.52, 0.76], [0.5, 0.66]],
  "tx-son-coc|tx-phuc-dia": [[0.46, 0.48], [0.44, 0.38], [0.47, 0.3]],
  "tx-chan-nui|tx-dam-doc": [[0.4, 0.8], [0.3, 0.7], [0.24, 0.58]],
  "tx-dam-doc|tx-hoa-than": [[0.2, 0.4], [0.17, 0.31]],
  "tx-chan-nui|tx-deo-phi-lai": [[0.62, 0.79], [0.72, 0.66]],
  "tx-deo-phi-lai|tx-phi-lai": [[0.79, 0.5], [0.8, 0.44]],
  // nam-cuong
  "nc-ven-trai|nc-rung-chuong": [[0.38, 0.75], [0.31, 0.67], [0.33, 0.6]],
  "nc-rung-chuong|nc-phi-hau-son": [[0.24, 0.48], [0.17, 0.45]],
  "nc-phi-hau-son|nc-van-thu": [[0.24, 0.36], [0.3, 0.32]],
  "nc-van-thu|nc-hu-ne-son": [[0.36, 0.22], [0.46, 0.18], [0.52, 0.14]],
  "nc-ven-trai|nc-dam-doc": [[0.53, 0.76], [0.62, 0.72]],
  "nc-dam-doc|nc-thac-doc": [[0.77, 0.6], [0.8, 0.52]],
  "nc-thac-doc|nc-hang-doi": [[0.77, 0.44]],
  "nc-hang-doi|nc-hu-ne-son": [[0.74, 0.32], [0.71, 0.2], [0.62, 0.14]],
  // trung-chau
  "tc-dong-ruong|tc-truc-lam": [[0.4, 0.77], [0.32, 0.74]],
  "tc-truc-lam|tc-linh-diep-coc": [[0.24, 0.6], [0.22, 0.52]],
  "tc-linh-diep-coc|tc-duong-may": [[0.27, 0.36], [0.3, 0.27]],
  "tc-duong-may|tc-lac-phach-coc": [[0.4, 0.15], [0.46, 0.11]],
  "tc-dong-ruong|tc-mo-dong": [[0.6, 0.76], [0.67, 0.72]],
  "tc-mo-dong|tc-thien-the-son": [[0.72, 0.6], [0.75, 0.53], [0.79, 0.45]],
  "tc-thien-the-son|tc-co-chien-truong": [[0.8, 0.3], [0.76, 0.22]],
  "tc-co-chien-truong|tc-lac-phach-coc": [[0.65, 0.12], [0.58, 0.09]],
  // bac-nguyen
  "bn-thao-nguyen|bn-dong-co": [[0.5, 0.82], [0.35, 0.78]],
  "bn-dong-co|bn-ho-nuoc": [[0.22, 0.65]],
  "bn-ho-nuoc|bn-gio-bac": [[0.3, 0.46], [0.31, 0.4]],
  "bn-gio-bac|bn-tuyet-nguyen": [[0.4, 0.3], [0.48, 0.24]],
  "bn-thao-nguyen|bn-doi-cat": [[0.63, 0.78], [0.66, 0.72]],
  "bn-doi-cat|bn-doc-thao": [[0.72, 0.58], [0.77, 0.5]],
  // dong-hai
  "dh-bai-cat|dh-ngap-man": [[0.34, 0.75], [0.28, 0.66]],
  "dh-ngap-man|dh-phong-hoa": [[0.18, 0.48], [0.17, 0.38], [0.22, 0.3]],
  "dh-bai-cat|dh-ran-san-ho": [[0.45, 0.68], [0.55, 0.62]],
  "dh-ran-san-ho|dh-dao-hoang": [[0.65, 0.46], [0.7, 0.35]],
  // tay-mac
  "tm-oc-dao|tm-sa-mac": [[0.36, 0.72], [0.3, 0.6], [0.25, 0.53]],
  "tm-sa-mac|tm-phe-tich": [[0.22, 0.35], [0.24, 0.24]],
  "tm-oc-dao|tm-xich-nham": [[0.52, 0.8], [0.62, 0.74]],
  "tm-xich-nham|tm-han-thon": [[0.77, 0.55], [0.79, 0.45]],
};

/** Các điểm của đoạn a → b: đầu, điểm uốn, cuối */
export function roadPts(a: { id: string; pos: [number, number] }, b: { id: string; pos: [number, number] }): [number, number][] {
  const fwd = ROAD_VIA[`${a.id}|${b.id}`];
  const via = fwd ?? [...(ROAD_VIA[`${b.id}|${a.id}`] ?? [])].reverse();
  return [a.pos, ...via, b.pos];
}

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
/** Game: số giây hoạt ảnh đi hết 1 đơn vị độ dài; mỗi đoạn tối thiểu WALK_MIN_SEC */
export const WALK_SEC_PER = 2.4;
export const WALK_MIN_SEC = 0.6;
/** Game: tỉ lệ gặp biến cố trên mỗi đoạn đường, theo độ hiểm vùng đến [An toàn, Nguy hiểm, Hiểm địa] */
export const ROAD_EVENT_CHANCE: [number, number, number] = [0.08, 0.15, 0.22];
