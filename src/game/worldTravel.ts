// Đi tới một địa danh trên bản đồ lớn (hàm thuần): tốn thể lực theo đường xa, khoá theo chuyển và theo vực bích.
import { SITE_AREA, SITE_AT, SITE_REGION, ZONE_BY_ID } from "../data/exploreZones";
import { REGIONS } from "../data/regions";
import { inRect } from "../data/worldMap";
import { currentZone, log } from "./explore";
import { areaBox } from "./worldFog";
import type { Character, Progress } from "./types";

/** Game (tự đặt): thể lực đi tới một địa danh = gốc + 1 mỗi SITE_STAMINA_PX pixel tranh Ngũ Vực, không quá mức trần */
export const SITE_STAMINA = { base: 10, perPx: 40, max: 40 } as const;
/**
 * Nguyên tác: vực bích ngăn năm vực, phàm nhân hầu như không vượt được.
 * Game (tự đặt): sang địa danh ở vực khác vực nhà cần đạt chuyển này (chuyển cao nhất của phàm nhân).
 */
export const REGION_GATE_RANK = 5;

/** Chỗ nhân vật đang đứng (toạ độ Ngũ Vực) */
export function herePos(c: Pick<Character, "regionId" | "factionId">, p: Progress): [number, number] {
  return inRect(areaBox(c, p.areaKey), currentZone(p).pos);
}

/** Thể lực đi từ chỗ đang đứng tới địa danh */
export function siteCost(c: Pick<Character, "regionId" | "factionId">, p: Progress, id: string): number {
  const [x0, y0] = herePos(c, p), [x1, y1] = SITE_AT[id];
  return Math.min(SITE_STAMINA.max, SITE_STAMINA.base + Math.floor(Math.hypot(x1 - x0, y1 - y0) / SITE_STAMINA.perPx));
}

/** Khoá theo chuyển và vực bích (không xét thể lực, đang bận): null = mở */
export function siteLock(c: Pick<Character, "regionId">, rank: number, id: string): string | null {
  const z = ZONE_BY_ID[id], region = SITE_REGION[id];
  if (!z || !region) return "Không có đường tới nơi này.";
  if (region !== c.regionId && rank < REGION_GATE_RANK) return `Vực bích ngăn đường sang ${REGIONS[region].name}: cần đạt ${REGION_GATE_RANK} chuyển.`;
  return rank < z.minRank ? `Cần đạt ${z.minRank} chuyển.` : null;
}

/** Lý do chưa đi được (null = đi được) */
export function siteBlock(c: Character, p: Progress, id: string): string | null {
  if (p.areaKey === SITE_AREA && p.exploreZone === id) return "Đang ở đây rồi.";
  if (p.activity === "tham-hiem" || p.pendingEvent) return "Đang thám hiểm — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  const lock = siteLock(c, p.rank, id);
  if (lock) return lock;
  const cost = siteCost(c, p, id);
  return p.stamina < cost ? `Cần ${cost} thể lực.` : null;
}

/** Tới địa danh: đứng ở đó, tính là đã tới (tan sương), trừ thể lực */
export function travelToSite(c: Character, p: Progress, id: string): Progress {
  if (siteBlock(c, p, id)) return p;
  const next: Progress = {
    ...p, areaKey: SITE_AREA, exploreZone: id, exploreTimer: 0, zoneTurns: 0, zoneFrom: null,
    stamina: p.stamina - siteCost(c, p, id), visitedZones: [...new Set([...p.visitedZones, id])], log: [...p.log],
  };
  log(next, `Lên đường tới ${ZONE_BY_ID[id].name}.`);
  return next;
}
