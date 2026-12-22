// Sương trên bản đồ lớn: tới nơi nào thì tan sương quanh nơi đó (hàm thuần, toạ độ Ngũ Vực). Số liệu ở data/worldMap.ts.
import { AREA_OF_ZONE, FOG_REVEAL, HOME_VILLAGE_AT, SOLO_MAP, VILLAGE_AT, areaRect, inRect, zoneAt, type Rect } from "../data/worldMap";
import { ROUTE_AREAS, ZONE_BY_ID, areaKeyOf, zonesOf } from "../data/exploreZones";
import { zoneLinks } from "../data/zoneLinks";
import type { Character, Progress } from "./types";

export interface RevealPt { at: [number, number]; r: number; a: number }

type Who = Pick<Character, "regionId" | "factionId">;

/** Khung tranh khu của người chơi này */
export const areaBox = (c: Who, areaKey: string): Rect => areaRect(areaKey, c.regionId, c.factionId);

/** Chỗ sơn trại nhà mình trong hệ toạ độ 0–1 của tranh khu nhà */
export function villageLocalPos(c: Who): [number, number] {
  const home = areaKeyOf(c);
  // bản đồ riêng: không còn nút cổng, sơn trại đứng đúng chỗ cổng khu nhà (đường về trại đi thẳng vào huy hiệu)
  if (SOLO_MAP[c.regionId]) return zonesOf(home)[0].pos;
  return VILLAGE_AT[c.factionId] ?? HOME_VILLAGE_AT[home] ?? zonesOf(home)[0].pos;
}

/** Chỗ sơn trại nhà mình (toạ độ Ngũ Vực) */
export function villagePos(c: Who): [number, number] {
  const home = areaKeyOf(c);
  if (SOLO_MAP[c.regionId]) return zoneAt(c, home, zonesOf(home)[0].id);
  return inRect(areaBox(c, home), villageLocalPos(c));
}

/** Vùng đã tới và vùng kề chúng (kề = có đường nối trên bản đồ khu, đủ chuyển) */
export function knownZones(p: Pick<Progress, "visitedZones" | "exploreZone" | "rank">): { visited: Set<string>; near: Set<string> } {
  const visited = new Set([...p.visitedZones, p.exploreZone]);
  const near = new Set<string>();
  const areas = new Set([...visited].map((id) => AREA_OF_ZONE[id]).filter(Boolean));
  for (const k of areas) for (const [a, b] of zoneLinks(k)) {
    if (visited.has(a) && !visited.has(b) && (ZONE_BY_ID[b]?.minRank ?? 1) <= p.rank) near.add(b);
    if (visited.has(b) && !visited.has(a) && (ZONE_BY_ID[a]?.minRank ?? 1) <= p.rank) near.add(a);
  }
  return { visited, near };
}

/** Các điểm tan sương: sơn trại, vùng đã tới, vùng kề, khu đi được bằng thương đội mà chưa tới */
export function fogPoints(c: Who, p: Pick<Progress, "visitedZones" | "exploreZone" | "rank">): RevealPt[] {
  const out: RevealPt[] = [];
  const homeBox = areaBox(c, areaKeyOf(c));
  out.push({ at: villagePos(c), r: FOG_REVEAL.village.r * homeBox.w, a: FOG_REVEAL.village.a });
  const { visited, near } = knownZones(p);
  const add = (id: string, f: { r: number; a: number }) => {
    const z = ZONE_BY_ID[id], k = AREA_OF_ZONE[id];
    if (!z || !k) return;
    const box = areaBox(c, k);
    out.push({ at: zoneAt(c, k, id), r: f.r * box.w, a: f.a });
  };
  visited.forEach((id) => add(id, FOG_REVEAL.visited));
  near.forEach((id) => add(id, FOG_REVEAL.near));
  const seenAreas = new Set([...visited].map((id) => AREA_OF_ZONE[id]));
  for (const k of Object.keys(ROUTE_AREAS)) {
    if (seenAreas.has(k)) continue;
    const b = areaBox(c, k);
    out.push({ at: [b.x + b.w / 2, b.y + b.h / 2], r: FOG_REVEAL.route.r * b.w, a: FOG_REVEAL.route.a });
  }
  return out;
}
