/**
 * Bản đồ lớn (Ngũ Vực → vực → khu): một hệ toạ độ chung là pixel tranh Ngũ Vực (1536×1024).
 * Tranh vực (maps/<vực>.jpg) đặt vừa khung bao của vực trên tranh Ngũ Vực; tranh khu (zones/<khu>.jpg) đặt
 * quanh chỗ của khu trên tranh vực. Phóng to tới đâu tranh chi tiết hiện dần tới đó (WorldMap.tsx).
 * Game (tự chế, người chơi chốt 2026-12-15): cách ghép tranh, chỗ đặt khu và sơn trại, mức phóng, bán kính tan sương.
 */
import worldArt from "../assets/art/ban-do-ngu-vuc.jpg";
import { REGION_MAPS, REGION_MAP_W, REGION_MAP_H } from "./regionMaps";
import { EXPLORE_ZONES, SITE_AREA, SITE_AT, ZONE_BY_ID, areaKeyOf, defaultZoneId } from "./exploreZones";
import { factionById } from "./factions";
import type { Character } from "../game/types";
import type { RegionId } from "./regions";

export const WORLD_ART = worldArt;
export const WORLD_W = 1536;
export const WORLD_H = 1024;
/** Chuyển tối thiểu để băng qua vực bích sang vực khác (nguyên tác: Cổ sư ngũ chuyển trở lên mới vượt được vực bích) */
export const REGION_GATE_RANK = 5;

export interface Rect { x: number; y: number; w: number; h: number }

/** Khung bao của từng vực trên tranh Ngũ Vực (đo từ ranh giới trong worldMapShapes.ts) */
const REGION_BBOX: Record<RegionId, [number, number, number, number]> = {
  "bac-nguyen": [261, 119, 1269, 287],
  "tay-mac": [1, 219, 443, 695],
  "trung-chau": [403, 269, 1083, 621],
  "dong-hai": [1051, 193, 1535, 875],
  "nam-cuong": [1, 589, 1469, 1023],
};
/** Tranh vực giữ tỉ lệ 3:2, co vừa khung bao (cạnh nào chạm trước thì dừng), đặt giữa khung */
export const REGION_RECT = Object.fromEntries(
  (Object.entries(REGION_BBOX) as [RegionId, [number, number, number, number]][]).map(([id, [x0, y0, x1, y1]]) => {
    const s = Math.min((x1 - x0) / REGION_MAP_W, (y1 - y0) / REGION_MAP_H);
    const w = REGION_MAP_W * s, h = REGION_MAP_H * s;
    return [id, { x: (x0 + x1 - w) / 2, y: (y0 + y1 - h) / 2, w, h }];
  }),
) as Record<RegionId, Rect>;

/**
 * Thử nghiệm (người chơi chọn 2026-12-18): người chơi thuộc vực này thấy riêng tranh vực làm bản đồ lớn, không có tranh Ngũ Vực / tranh khu.
 * `view`: phần có cảnh của tranh (y 128–896 trên 1024, bỏ dải mây), đặt phủ cả 45 địa danh Nam Cương nên toạ độ địa danh giữ nguyên.
 * `art`: cả tranh 1536×1024 (kèm dải mây). Khu của vực này đặt theo `art` thay cho REGION_RECT.
 */
const NC_VIEW: Rect = { x: 0, y: 289.5, w: 1469, h: 734.5 };
const NC_K = NC_VIEW.w / REGION_MAP_W;
export const SOLO_MAP: Partial<Record<RegionId, { img: string; view: Rect; art: Rect }>> = {
  "nam-cuong": { img: REGION_MAPS["nam-cuong"].img, view: NC_VIEW, art: { x: 0, y: NC_VIEW.y - 128 * NC_K, w: NC_VIEW.w, h: REGION_MAP_H * NC_K } },
};

/**
 * Địa danh đặt lại trên tranh vực riêng (pixel tranh vực 1536×1024), theo ghi chú của người chơi 2026-12-18.
 * Chỉ người chơi thuộc vực đó dùng; địa danh không có ở đây giữ toạ độ Ngũ Vực cũ.
 */
export const SOLO_SITE_AT: Partial<Record<RegionId, Record<string, [number, number]>>> = {
  "nam-cuong": {
    "vnc-nhan-yen": [384, 272],
    "vnc-van-truc": [119, 369],
    "vnc-gia-y": [433, 501],
    "vnc-vu-gia-ngan": [418, 714],
    "vnc-vu-di": [185, 757],
    "vnc-suong-phong": [533, 604],
    "vnc-phuong-chuyen": [979, 500],
    "vnc-tu-vu": [1020, 436],
    "vnc-nhat-nguyet": [1022, 243],
    "vnc-lanh-chien": [935, 366],
    "vnc-ngoc-ho": [1131, 363],
    "vnc-hon-moc": [1107, 427],
    "vnc-tu-u": [1417, 448],
    "vnc-tieu-nguyet": [1086, 506],
    "vnc-hu-trach": [1330, 598],
    "vnc-ne-gia": [1078, 647],
    "vnc-noan-ngoc": [1313, 744],
    "vnc-bach-thu-son": [1347, 830],
    // Game: địa danh còn lại, đổi từ toạ độ Ngũ Vực sang tranh vực rồi dời theo tranh mới (2026-12-22)
    "vnc-bach-tuong": [1480, 820],
    "vnc-hac-ma": [50, 820],
    "vnc-huyet-trieu": [1248, 590],
    "vnc-dan-hoa": [920, 600],
    "vnc-ngu-vuc-son": [1000, 835], // dãy núi đen sát mép nam (tranh không có năm vùng màu)
    "vnc-quy-khoc": [695, 598],
    "vnc-hong-dan": [560, 855],
    "vnc-thiet-nha": [90, 700],
    "vnc-khuong-son": [300, 510],
    "vnc-cu-phong": [688, 680],
    "vnc-cu-nhan": [381, 579],
    "vnc-sinh-tu": [1054, 694],
    "vnc-lo-tao": [662, 472],
    "vnc-luc-xuyen": [45, 640],
    "vnc-mo-bia": [545, 565],
    "vnc-khuan-nhan": [1397, 674],
    "vnc-nam-son": [450, 774],
    "vnc-doat-anh": [269, 687],
    "vnc-thien-khoc": [417, 669],
    "vnc-loa-toan-cot": [1365, 532], // nguyên tác: hang duy nhất trên Bạch Cốt sơn = cửa hang ở khối đá xương
    "vnc-linh-tuyen": [165, 850],
    "vnc-thiet-moc": [1388, 827],
    "vnc-vu-son": [495, 848],
    "vnc-hi-vu": [771, 671],
    "vnc-tuong-nha": [740, 600],
    "vnc-huyen-tu": [1287, 696],
    "vnc-chieu-trach": [226, 814],
  },
};
/** Toạ độ Ngũ Vực của một địa danh với người chơi thuộc vực `home` */
export function siteAt(home: RegionId, id: string): [number, number] {
  const solo = SOLO_MAP[home], at = SOLO_SITE_AT[home]?.[id];
  if (!solo || !at) return SITE_AT[id];
  const k = solo.art.w / REGION_MAP_W;
  return [solo.art.x + at[0] * k, solo.art.y + at[1] * k];
}

/** Bề ngang tranh khu, tính bằng pixel tranh vực */
export const AREA_W = 200;
/** Tên chỗ đứng hiện trên màn: bản đồ riêng gộp cổng khu nhà vào sơn trại, nên cổng mang tên sơn trại */
export function placeName(c: Pick<Character, "regionId" | "factionId">, zoneId: string): string {
  const name = ZONE_BY_ID[zoneId]?.name ?? zoneId;
  return SOLO_MAP[c.regionId] && zoneId === defaultZoneId(areaKeyOf(c)) ? (factionById(c.factionId)?.name ?? name) : name;
}
/** Bản đồ riêng một vực: vùng trong khu rải rộng hơn (pixel tranh vực), không còn lớp "khu" phóng vào */
export const SOLO_AREA_W = 240;
/** Bề ngang tranh khu trên bản đồ Ngũ Vực thường (toạ độ Ngũ Vực): mốc tính thể lực đi giữa hai vùng cùng khu */
export const areaBaseW = (areaKey: string, homeRegion: RegionId) => AREA_W * REGION_RECT[areaRegion(areaKey, homeRegion)].w / REGION_MAP_W;
/** Chỗ của khu trên tranh vực (tâm tranh khu). Khu theo vực (vd. "nam-cuong") thì đặt ở cờ thế lực của người chơi */
const AREA_AT: Record<string, { region: RegionId; at: [number, number] }> = {
  // Nam Cương: theo ghi chú người chơi trên tranh vực (2026-12-18). Thanh Mao Sơn ở thác nước góc đông nam
  "thanh-mao-son": { region: "nam-cuong", at: [1370, 667] },
  // đường thương đội (đường chấm) giữa Tuyết Lôi sơn và Bạch Cốt sơn
  "thuong-doi": { region: "nam-cuong", at: [1117, 564] },
  "tam-xoa": { region: "nam-cuong", at: [830, 339] },
  // khu lớn thêm 2026-12-16. Nam Cương: đặt theo tranh vực mới 2026-12-18 (thành Thương Lương, Thiết gia, núi Ỷ Thiên).
  // Bắc Nguyên / Trung Châu: theo địa danh cũ trên tranh Ngũ Vực, toạ độ có thể nằm ngoài 0–1536
  "thuong-gia-thanh": { region: "nam-cuong", at: [728, 540] },
  "nghia-thien": { region: "nam-cuong", at: [713, 797] },
  "thiet-gia-thanh": { region: "nam-cuong", at: [1243, 255] },
  "ho-tien": { region: "trung-chau", at: [145, 236] },
  "vuong-dinh": { region: "bac-nguyen", at: [-1050, 430] },
};
const REGION_KEYS = new Set<string>(Object.keys(REGION_BBOX));

/** Vực chứa khu */
export function areaRegion(areaKey: string, homeRegion: RegionId): RegionId {
  return AREA_AT[areaKey]?.region ?? (REGION_KEYS.has(areaKey) ? (areaKey as RegionId) : homeRegion);
}

/** Khung tranh khu trên bản đồ lớn (toạ độ Ngũ Vực) */
export function areaRect(areaKey: string, homeRegion: RegionId, factionId: string): Rect {
  // địa danh nguyên tác: toạ độ theo cả tranh Ngũ Vực
  if (areaKey === SITE_AREA) return { x: 0, y: 0, w: WORLD_W, h: WORLD_H };
  const region = areaRegion(areaKey, homeRegion);
  const at = AREA_AT[areaKey]?.at ?? REGION_MAPS[region]?.pins[factionId]?.at ?? [REGION_MAP_W / 2, REGION_MAP_H / 2];
  const solo = region === homeRegion && SOLO_MAP[region];
  const r = (solo && solo.art) || REGION_RECT[region], k = r.w / REGION_MAP_W;
  const w = (solo ? SOLO_AREA_W : AREA_W) * k, h = w / 1.5;
  return { x: r.x + at[0] * k - w / 2, y: r.y + at[1] * k - h / 2, w, h };
}

/** Điểm 0–1 trên tranh khu → toạ độ Ngũ Vực */
export const inRect = (r: Rect, [u, v]: readonly [number, number]): [number, number] => [r.x + u * r.w, r.y + v * r.h];

/**
 * Game: bản đồ riêng đặt tay từng vùng của khu cố định lên hình trên tranh U Ám (pixel tranh vực 1536×1024, 2026-12-22).
 * Vùng không có ở đây (khu chung "nam-cuong" quanh cờ thế lực) vẫn rải theo khung khu.
 */
export const SOLO_ZONE_AT: Partial<Record<RegionId, Record<string, [number, number]>>> = {
  "nam-cuong": {
    // thanh-mao-son
    "tms-ven-trai": [1362, 672], "tms-rung-truc": [1325, 665], "tms-vach-hau": [1300, 640], "tms-loi-vach": [1330, 630],
    "tms-khe-da": [1362, 640], "tms-ham-ngam": [1345, 610], "tms-thach-lam": [1305, 588], "tms-suon-gio": [1385, 628],
    "tms-dinh-nui": [1408, 620], "tms-thac-nuoc": [1380, 655], "tms-doc-lien-minh": [1415, 662], "tms-lang-coc": [1450, 645],
    "tms-dong-ngo-cong": [1475, 628],
    // thuong-gia-thanh
    "tgt-cong-thanh": [760, 556], "tgt-pho-doc": [725, 564], "tgt-ngoai-thanh": [690, 556], "tgt-pho-cho": [668, 535],
    "tgt-cho": [650, 515], "tgt-duong-dau": [790, 562], "tgt-dau-truong": [815, 545], "tgt-dai-lo": [748, 535],
    "tgt-noi-thanh": [732, 518], "tgt-duong-vuon": [765, 512], "tgt-trang-vien": [785, 498], "tgt-bac-da": [722, 500],
    "tgt-dinh": [738, 484],
    // thiet-gia-thanh
    "tgia-tram": [1345, 292], "tgia-duong-doc": [1302, 281], "tgia-cong": [1265, 272], "tgia-pho-tay": [1222, 270],
    "tgia-nha-da": [1190, 258], "tgia-duong-thap": [1215, 240], "tgia-tran-ma": [1243, 222], "tgia-pho-dong": [1285, 262],
    "tgia-thap-thep": [1306, 250], "tgia-duong-phu": [1290, 226], "tgia-phu": [1262, 240],
    // nghia-thien
    "nts-nen-lang": [765, 820], "nts-loi-thung": [725, 835], "nts-thung-lung": [675, 830], "nts-song-nui": [660, 800],
    "nts-dinh": [700, 785], "nts-doc-chien": [800, 830], "nts-chien-truong": [835, 812], "nts-khe-da": [820, 785],
    "nts-hem-thac": [790, 765], "nts-vach-thac": [752, 768],
    // tam-xoa
    "tx-chan-nui": [828, 370], "tx-son-coc": [860, 352], "tx-phuc-dia": [828, 310], "tx-dam-doc": [815, 405],
    "tx-hoa-than": [838, 440], "tx-deo-phi-lai": [785, 375], "tx-phi-lai": [742, 370],
    // thuong-doi
    "td-thanh-ngoai": [860, 540], "td-quan-dao": [918, 548], "td-tuyet-loi-son": [972, 572], "td-deo-tuyet": [1035, 560],
    "td-hoang-kim-son": [1218, 470], "td-doc-xuong": [1295, 500], "td-bach-cot-son": [1345, 510],
  },
};
/** Toạ độ Ngũ Vực của một vùng trong khu `area` với người chơi `c` (bản đồ riêng: lấy chỗ đặt tay nếu có) */
export function zoneAt(c: Pick<Character, "regionId" | "factionId">, area: string, id: string): [number, number] {
  const solo = SOLO_MAP[c.regionId], at = SOLO_ZONE_AT[c.regionId]?.[id];
  if (solo && at && areaRegion(area, c.regionId) === c.regionId) {
    const k = solo.art.w / REGION_MAP_W;
    return [solo.art.x + at[0] * k, solo.art.y + at[1] * k];
  }
  return inRect(areaRect(area, c.regionId, c.factionId), ZONE_BY_ID[id].pos);
}

/** Khu chứa một vùng thám hiểm */
export const AREA_OF_ZONE: Record<string, string> = Object.fromEntries(
  Object.entries(EXPLORE_ZONES).flatMap(([k, zs]) => zs.map((z) => [z.id, k])),
);

/** Chỗ sơn trại của từng thế lực trên tranh khu (0–1); thiếu thì lấy vị trí mặc định của khu nhà */
export const VILLAGE_AT: Record<string, [number, number]> = {
  // tranh Thanh Mao Sơn: Cổ Nguyệt ở giữa chân núi, Bạch gia sau núi gần thác, Hùng gia tiền sơn gần rừng trúc
  "co-nguyet": [0.44, 0.82],
  "bach": [0.79, 0.8],
  "hung": [0.2, 0.82],
};
/** Vị trí huy hiệu sơn trại mặc định của từng khu nhà (0–1) — đúng chỗ nhân vật bắt đầu */
export const HOME_VILLAGE_AT: Record<string, [number, number]> = {
  "thanh-mao-son": [0.44, 0.82],
  "nam-cuong": [0.44, 0.82],
  "trung-chau": [0.49, 0.8],
  "bac-nguyen": [0.6, 0.86],
  "dong-hai": [0.4, 0.84],
  "tay-mac": [0.42, 0.84],
};

/**
 * Mức phóng, tính theo bội số của "vừa khít": vực hiện rõ khi tranh vực gần đầy khung, khu hiện rõ khi tranh khu gần đầy khung.
 * [bắt đầu hiện, hiện rõ] — giữa hai mốc thì tranh mờ dần.
 */
export const REGION_FADE: [number, number] = [0.45, 0.85];
export const AREA_FADE: [number, number] = [0.3, 0.65];
/** Phóng tối đa: gấp mấy lần mức tranh khu phủ kín khung */
export const MAX_AREA_ZOOM = 1.4;

/** Tan sương: bán kính quanh mỗi điểm (theo bề ngang tranh khu) và độ tan (1 = trong hẳn) */
export const FOG_REVEAL = {
  visited: { r: 0.16, a: 1 },
  /** vùng kề vùng đã tới: thấy lờ mờ, biết đường đi tiếp */
  near: { r: 0.09, a: 0.55 },
  village: { r: 0.2, a: 1 },
  /** khu đi được bằng thương đội nhưng chưa tới: chỉ thấy lờ mờ quanh tâm khu */
  route: { r: 0.25, a: 0.35 },
} as const;
/** Độ dày sương ở nơi chưa tới (0–1) */
export const FOG_ALPHA = 0.85; // người chơi chốt 2026-12-18: sương trắng hơn
/** Game: bản đồ riêng (Nam Cương) nhìn được rất ít: tan sương quanh chỗ đã đặt chân (r theo px tranh),
 *  chặng kề có đường đi tới được thì hé mờ để luôn thấy lối tiếp */
export const SOLO_SIGHT = {
  here: { r: 100, a: 1 },
  visited: { r: 80, a: 1 },
  near: { r: 60, a: 0.6 },
  village: { r: 100, a: 1 },
};
/** Game: mỗi chỗ đã tới hé thêm ngần này chỗ gần nhất chưa tới (dù xa), để không bao giờ kẹt trong sương */
export const SOLO_FRONTIER = 2;
/** Game: hé tối đa ngần này cụm vật phẩm gần nhất lấy được (mỗi cụm một món) thành dấu vết trong sương, chỉ trong SOLO_GUIDE_MAX */
export const SOLO_GUIDE = 3;
/** Game: dã thú tự sinh trong phần này của bán kính vòng tầm nhìn (để cả bầy nằm hẳn trong chỗ tan sương) */
export const SOLO_RING_FILL = 0.85;
/** Hai món dẫn đường cách nhau (và cách chỗ đứng) ít nhất ngần này pixel tranh, để mỗi món là một cụm khác */
export const SOLO_GUIDE_GAP = 60;
/** Game: dấu vết trong sương chỉ hiện gần người, cách chỗ đứng không quá ngần này pixel tranh (người chơi chốt 2026-12-18) */
export const SOLO_GUIDE_MAX = 200;
/** Game: bản đồ riêng đi thẳng, thời gian theo đúng quãng đường: giây đi bộ mỗi pixel tranh (100px ≈ 18 giây, băng ngang vực ≈ 4 phút; người chơi chốt 2026-12-18) */
export const SOLO_WALK_SEC_PER_PX = 0.175;
/** Quãng ngắn mấy cũng mất ít nhất ngần này giây */
export const SOLO_WALK_MIN_SEC = 3;
