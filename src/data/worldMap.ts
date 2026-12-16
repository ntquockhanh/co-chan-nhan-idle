/**
 * Bản đồ lớn (Ngũ Vực → vực → khu): một hệ toạ độ chung là pixel tranh Ngũ Vực (1536×1024).
 * Tranh vực (maps/<vực>.jpg) đặt vừa khung bao của vực trên tranh Ngũ Vực; tranh khu (zones/<khu>.jpg) đặt
 * quanh chỗ của khu trên tranh vực. Phóng to tới đâu tranh chi tiết hiện dần tới đó (WorldMap.tsx).
 * Game (tự chế, người chơi chốt 2026-12-15): cách ghép tranh, chỗ đặt khu và sơn trại, mức phóng, bán kính tan sương.
 */
import worldArt from "../assets/art/ban-do-ngu-vuc.jpg";
import { REGION_MAPS, REGION_MAP_W, REGION_MAP_H } from "./regionMaps";
import { EXPLORE_ZONES, SITE_AREA } from "./exploreZones";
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

/** Bề ngang tranh khu, tính bằng pixel tranh vực */
export const AREA_W = 200;
/** Chỗ của khu trên tranh vực (tâm tranh khu). Khu theo vực (vd. "nam-cuong") thì đặt ở cờ thế lực của người chơi */
const AREA_AT: Record<string, { region: RegionId; at: [number, number] }> = {
  // giữa ba cờ Cổ Nguyệt, Bạch gia, Hùng gia
  "thanh-mao-son": { region: "nam-cuong", at: [240, 150] },
  // đường thương đội qua Bạch Cốt sơn, Tuyết Lôi sơn (nhãn trên tranh vực)
  "thuong-doi": { region: "nam-cuong", at: [540, 200] },
  "tam-xoa": { region: "nam-cuong", at: [880, 158] },
  // khu lớn thêm 2026-12-16: đặt đúng chỗ địa danh nhỏ cũ trên tranh Ngũ Vực (worldSites.ts, đổi sang toạ độ tranh vực;
  // tranh vực Nam Cương / Bắc Nguyên không phủ tới chỗ này thì toạ độ nằm ngoài 0–1536, vẫn đúng chỗ trên Ngũ Vực)
  "thuong-gia-thanh": { region: "nam-cuong", at: [1226, 288] },
  "nghia-thien": { region: "nam-cuong", at: [1532, 382] },
  "thiet-gia-thanh": { region: "nam-cuong", at: [1643, 663] },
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
  const r = REGION_RECT[region], k = r.w / REGION_MAP_W;
  const w = AREA_W * k, h = w / 1.5;
  return { x: r.x + at[0] * k - w / 2, y: r.y + at[1] * k - h / 2, w, h };
}

/** Điểm 0–1 trên tranh khu → toạ độ Ngũ Vực */
export const inRect = (r: Rect, [u, v]: readonly [number, number]): [number, number] => [r.x + u * r.w, r.y + v * r.h];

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
export const FOG_ALPHA = 0.55;
