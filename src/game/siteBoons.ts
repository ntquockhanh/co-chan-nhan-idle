// Dấu biến cố trên bản đồ lớn: mỗi khung giờ, mỗi vực có vài địa danh "Bầy thú lớn" / "Dã Cổ lộ diện".
// Hàm thuần, bốc theo khung giờ (seeded) nên mọi người chơi cùng vực thấy cùng chỗ; sau này máy chủ chốt.
// Game (tự chế, người chơi chốt 2026-12-15): loại dấu, số dấu, khung giờ, mức thưởng.
import { SITE_AREA, SITE_REGION, ZONE_BY_ID } from "../data/exploreZones";
import { WORLD_SITES } from "../data/worldSites";
import type { RegionId } from "../data/regions";
import { seeded } from "./trade";
import type { Progress } from "./types";

/** Mỗi khung dài 2 giờ */
export const BOON_WINDOW_MS = 2 * 3600_000;
/** Số dấu mỗi vực mỗi khung */
export const BOON_COUNT = 3;
/** Bầy thú lớn: vật liệu ×1,5 trong 30 lượt săn đầu ở đó (mỗi khung) */
export const BOON_LOOT_MULT = 1.5;
export const BOON_LOOT_TURNS = 30;
/** Dã Cổ lộ diện: sự kiện gặp dã Cổ ×2 suốt khung */
export const BOON_WILD_MULT = 2;

export type BoonKind = "bay-thu" | "da-co";
export const BOON_NAME: Record<BoonKind, string> = { "bay-thu": "Bầy thú lớn", "da-co": "Dã Cổ lộ diện" };
export interface SiteBoon { site: string; kind: BoonKind; endsAt: number; key: string }

const windowOf = (now: number) => Math.floor(now / BOON_WINDOW_MS);

/** Các dấu đang có ở một vực */
export function regionBoons(region: RegionId, now: number): SiteBoon[] {
  const w = windowOf(now), r = seeded(`boon:${region}:${w}`), endsAt = (w + 1) * BOON_WINDOW_MS;
  const pool = WORLD_SITES.map(([id]) => id).filter((id) => SITE_REGION[id] === region && Object.keys(ZONE_BY_ID[id]?.beasts ?? {}).length);
  const out: SiteBoon[] = [];
  while (out.length < BOON_COUNT && pool.length) {
    const site = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const kind: BoonKind = ZONE_BY_ID[site].wildGu.length && r() < 0.5 ? "da-co" : "bay-thu";
    out.push({ site, kind, endsAt, key: `${w}:${site}` });
  }
  return out;
}

/** Dấu ở chỗ đang đứng (chỉ địa danh nguyên tác mới có dấu) */
export function boonHere(p: Pick<Progress, "areaKey" | "exploreZone">, now: number): SiteBoon | null {
  if (p.areaKey !== SITE_AREA) return null;
  const region = SITE_REGION[p.exploreZone];
  return (region && regionBoons(region, now).find((b) => b.site === p.exploreZone)) || null;
}

/** Bầy thú lớn còn hiệu lực cho lượt săn này không */
export function lootBoonLeft(p: Pick<Progress, "areaKey" | "exploreZone" | "boonTurns">, now: number): number {
  const b = boonHere(p, now);
  if (b?.kind !== "bay-thu") return 0;
  return BOON_LOOT_TURNS - (p.boonTurns.key === b.key ? p.boonTurns.n : 0);
}

/**
 * Tổ dã Cổ (người chơi chốt hướng 2026-12-15; học cách "tổ dời chỗ" của game săn thú). Game (tự chế): mỗi vực NEST_COUNT
 * địa danh có dã Cổ thành tổ của một loài trong số dã Cổ nơi đó; sau mỗi NEST_WINDOW_MS tổ dời chỗ, mọi người chơi thấy như nhau.
 * Ở tổ: dễ gặp dã Cổ gấp NEST_WILD_MULT, và gặp là đúng loài của tổ.
 */
export const NEST_WINDOW_MS = 3 * 24 * 3600_000;
export const NEST_COUNT = 2;
export const NEST_WILD_MULT = 3;
export interface SiteNest { site: string; gu: string; endsAt: number }

/** Các tổ dã Cổ đang có ở một vực */
export function regionNests(region: RegionId, now: number): SiteNest[] {
  const w = Math.floor(now / NEST_WINDOW_MS), r = seeded(`nest:${region}:${w}`), endsAt = (w + 1) * NEST_WINDOW_MS;
  const pool = WORLD_SITES.map(([id]) => id).filter((id) => SITE_REGION[id] === region && ZONE_BY_ID[id]?.wildGu.length);
  const out: SiteNest[] = [];
  while (out.length < NEST_COUNT && pool.length) {
    const site = pool.splice(Math.floor(r() * pool.length), 1)[0], gus = ZONE_BY_ID[site].wildGu;
    out.push({ site, gu: gus[Math.floor(r() * gus.length)], endsAt });
  }
  return out;
}

/** Tổ dã Cổ ở chỗ đang đứng */
export function nestHere(p: Pick<Progress, "areaKey" | "exploreZone">, now: number): SiteNest | null {
  if (p.areaKey !== SITE_AREA) return null;
  const region = SITE_REGION[p.exploreZone];
  return (region && regionNests(region, now).find((n) => n.site === p.exploreZone)) || null;
}
