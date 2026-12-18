/**
 * Thú và Cổ hiện trên bản đồ (người chơi chốt 2026-12-18, thay vòng thám hiểm theo lượt ở bản đồ riêng một vực):
 * mỗi khung giờ, quanh các chỗ trong vực hiện dã thú và dã Cổ / vật liệu lấy từ bảng của chỗ đó. Người chơi tự đi tới rồi săn / nhặt.
 * Ai tới trước được trước: mọi người cùng thấy một bộ (hạt giống theo vực + khung giờ); bản ghi nhận (SpawnClaim) giữ rõ ai, lúc nào,
 * khung nào để sau này máy chủ chốt người tới trước. Hiện chưa có máy chủ: mỗi máy chỉ biết bản ghi của chính mình.
 * Game (tự chế, chờ người chơi chốt): mọi con số dưới đây.
 */
import { EXPLORE_ZONES, SITE_AREA, ZONE_BY_ID, zonesOf } from "../data/exploreZones";
import { WORLD_SITES } from "../data/worldSites";
import { AREA_OF_ZONE, REGION_RECT, SOLO_MAP, areaRect, areaRegion, inRect, siteAt, type Rect } from "../data/worldMap";
import { REGION_MAPS, REGION_MAP_W } from "../data/regionMaps";
import { GU_GAME, RECIPES } from "../data/guGame";
import { lootName } from "../data/exploreLoot";
import { RARITY_TIERS, goodRarity } from "../data/itemRarity";
import type { RegionId } from "../data/regions";
import { ENEMIES, playerFighter, simulateBattle, type EnemyDef } from "../combat/battle";
import { newGu } from "./guSystem";
import { encounterEnemy } from "./explore";
import { seeded } from "./trade";
import { randInt, weightedPick } from "./rng";
import type { Character, Progress, SpawnClaim } from "./types";

type Who = Pick<Character, "regionId" | "factionId">;

/** Mỗi khung giờ làm mới một lần */
export const SPAWN_WINDOW_MS = 2 * 3600_000;
/** Rải theo lưới trên cả tranh vực: mỗi ô (cạnh này, pixel tranh Ngũ Vực) tối đa một cụm (bầy thú / bãi vật phẩm), lệch ngẫu nhiên trong ô */
export const SPAWN_CELL = 85;
/** Bãi vật liệu: số món cùng loại; dã Cổ hiếm nên đi lẻ một con */
export const SPAWN_PATCH: readonly [number, number] = [2, 3];
/** Bán kính cụm quanh ổ / tâm bãi (pixel tranh) */
export const SPAWN_CLUSTER_R = 16;
/** Mỗi cụm lấy loài / món theo chỗ gần nhất trong tầm này (đi thẳng tới hình nên chỗ xa cũng được); ô xa hơn thì bỏ */
export const SPAWN_REACH = 400;
/** Món bù cho chỗ lưới chưa phủ: đặt lệch khỏi chỗ ngần này (pixel tranh), không ra sát mép hơn mức này */
export const SPAWN_PAD = 24;
/** Mọi món lùi vào trong viền tranh ít nhất ngần này (pixel tranh; người chơi chốt 2026-12-18: lùi thêm 30px) */
export const SPAWN_INSET = SPAWN_PAD + 30;
/** Không đặt dã thú, vật phẩm trong thành / trại (người chơi chốt 2026-12-18): món nào rơi vào vòng này quanh trại thế lực, cửa thành thì đẩy ra rìa (pixel tranh) */
export const SPAWN_TOWN_R = 45;
/** Hai món (thú / vật phẩm) cách nhau ít nhất ngần này (pixel tranh) để hình không đè nhau ở mức phóng to nhất */
export const SPAWN_GAP = 16;
/** Phần ô lưới có bãi vật liệu / dã Cổ (giữ mật độ cũ: dã thú không còn rải theo lưới mà tự sinh quanh người, xem ringBeasts) */
export const SPAWN_ITEM_SHARE = 0.35;
/** Trong phần dã Cổ / vật liệu: phần là dã Cổ (chỗ có dã Cổ) */
export const SPAWN_GU_SHARE = 0.35;
/** Đứng cách hình trong tầm này (pixel tranh) thì săn / nhặt được luôn: tới một con trong bầy là lấy được cả bầy */
export const SPAWN_NEAR = 40;
/** Thể lực mỗi lần săn / nhặt (cộng thêm thể lực đi đường) */
export const SPAWN_ACT_STAMINA = 2;

export type SpawnKind = "thu" | "co" | "vat";
/** `at`: chỗ hiện trên bản đồ; `anchor`: chỗ (vùng / địa danh) gần đó, đứng ở đó mới săn / nhặt được; `until`: dã thú bỏ đi lúc này (ms); `pack`: số con theo con đầu đàn (bầy; không có = con lẻ) */
export interface Spawn { id: string; kind: SpawnKind; def: string; anchor: string; window: number; at: [number, number]; until?: number; pack?: number }

export const spawnWindow = (now: number) => Math.floor(now / SPAWN_WINDOW_MS);

/** Chỗ có thể hiện thú / Cổ trong vực: các vùng của mọi khu trong vực (trừ cổng khu: là sơn trại / cửa thành) và địa danh của vực */
export function spawnAnchors(region: RegionId): string[] {
  const zones = Object.keys(EXPLORE_ZONES).filter((k) => k !== SITE_AREA && areaRegion(k, region) === region)
    .flatMap((k) => zonesOf(k).slice(1).map((z) => z.id));
  return [...new Set([...zones, ...WORLD_SITES.filter((s) => s[2] === region).map((s) => s[0])])];
}

/** Toạ độ chỗ trên tranh của người chơi này (khu nhà chung nằm ở ấn thế lực mình, chỗ khác như nhau với mọi người) */
function anchorAt(c: Who, id: string): [number, number] {
  const k = AREA_OF_ZONE[id];
  return k === SITE_AREA ? siteAt(c.regionId, id) : inRect(areaRect(k, c.regionId, c.factionId), ZONE_BY_ID[id].pos);
}

/** Bộ dã Cổ / vật liệu của vực trong khung giờ: bãi vật phẩm rải thưa theo lưới trên cả tranh, chừa lề viền (dã thú không rải ở đây, xem ringBeasts). Cùng hạt giống nên ngoài khu nhà chung
 *  mọi người thấy như nhau; id kèm tên chỗ để quanh khu nhà chung (mỗi thế lực một nơi) không lẫn bản ghi */
const spawnCache = new Map<string, Spawn[]>();
export function regionSpawns(c: Who, now: number): Spawn[] {
  // hàm thuần, xếp chỗ tốn ~0,1 giây: giữ lại theo vực / thế lực / khung giờ (vài bộ gần nhất)
  const key = `${c.regionId}/${c.factionId}/${spawnWindow(now)}`, hit = spawnCache.get(key);
  if (hit) return hit;
  const out = buildSpawns(c, now);
  spawnCache.set(key, out);
  if (spawnCache.size > 4) spawnCache.delete(spawnCache.keys().next().value!);
  return out;
}

function buildSpawns(c: Who, now: number): Spawn[] {
  const region = c.regionId as RegionId, window = spawnWindow(now), r = seeded(`spawn:${region}:${window}`), out: Spawn[] = [];
  const v: Rect = SOLO_MAP[region]?.view ?? REGION_RECT[region];
  const anchors = spawnAnchors(region).map((id) => [id, anchorAt(c, id)] as const);
  // lưới phủ tới sát vạch lùi vào trong viền (SPAWN_INSET): góc, mép tranh không có món
  const x0 = v.x + SPAWN_INSET, y0 = v.y + SPAWN_INSET, cols = Math.floor((v.w - 2 * SPAWN_INSET) / SPAWN_CELL), rows = Math.floor((v.h - 2 * SPAWN_INSET) / SPAWN_CELL);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    // tâm cụm lệch trong phần giữa ô: giữa các cụm luôn có khoảng trống
    const c0: [number, number] = [x0 + (i + 0.25 + 0.5 * r()) * SPAWN_CELL, y0 + (j + 0.25 + 0.5 * r()) * SPAWN_CELL];
    const roll = r();
    let best: string | null = null, bd = SPAWN_REACH;
    for (const [id, [ax, ay]] of anchors) { const d = Math.hypot(ax - c0[0], ay - c0[1]); if (d < bd) { bd = d; best = id; } }
    if (!best || roll >= SPAWN_ITEM_SHARE) continue;
    // theo địa hình: cả cụm lấy từ bảng của chỗ nó nằm (ven sông ra cá; hang đá ra quặng…)
    const z = ZONE_BY_ID[best], anchor = best, mats = Object.entries(z.gather);
    let kind: SpawnKind, def: string, n: number;
    if (z.wildGu.length && (r() < SPAWN_GU_SHARE || !mats.length)) {
      // Cổ chuyển cao hiếm hơn, đi lẻ
      kind = "co"; def = weightedPick(z.wildGu, (g) => 1 / (GU_GAME[g]?.rank ?? 1) ** 2, r); n = 1;
    } else if (mats.length) {
      kind = "vat"; def = weightedPick(mats, ([, w]) => w, r)[0]; n = randInt(SPAWN_PATCH[0], SPAWN_PATCH[1], r);
    } else continue;
    const a0 = r() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k * Math.PI * 2) / n, rr = n === 1 ? 0 : SPAWN_CLUSTER_R * (0.8 + 0.2 * r());
      out.push({ id: `${window}:${i}-${j}-${k}:${anchor}`, kind, def, anchor, window, at: [c0[0] + Math.cos(a) * rr, c0[1] + Math.sin(a) * rr] });
    }
  }
  // chỗ nào lưới chưa phủ (quá sát chỗ khác, hay nằm sát mép) vẫn có cái ngay tại đó: một món vật liệu (chỗ nào có)
  const has = new Set(out.map((s) => s.anchor));
  for (const [id, [ax, ay]] of anchors) {
    if (has.has(id)) continue;
    const mats = Object.entries(ZONE_BY_ID[id].gather);
    const at: [number, number] = [Math.min(Math.max(ax, v.x + SPAWN_PAD), v.x + v.w - SPAWN_PAD), Math.min(Math.max(ay - SPAWN_PAD / 2, v.y + SPAWN_PAD), v.y + v.h - SPAWN_PAD)];
    if (mats.length) out.push({ id: `${window}:o:${id}`, kind: "vat", def: weightedPick(mats, ([, w]) => w, r)[0], anchor: id, window, at });
  }
  return settle(c, out, v);
}

/** Tâm các thành / trại trên tranh: ấn các thế lực trong vực và cổng các khu (sơn trại, cửa thành) */
export function towns(c: Who): [number, number][] {
  const region = c.regionId as RegionId, r = SOLO_MAP[region]?.art ?? REGION_RECT[region], k = r.w / REGION_MAP_W;
  const pins = Object.values(REGION_MAPS[region]?.pins ?? {}).map(({ at }) => [r.x + at[0] * k, r.y + at[1] * k] as [number, number]);
  const gates = Object.keys(EXPLORE_ZONES).filter((a) => a !== SITE_AREA && areaRegion(a, region) === region).map((a) => anchorAt(c, zonesOf(a)[0].id));
  return [...pins, ...gates];
}

/** Xếp chỗ lần cuối: lùi vào trong viền tranh, đẩy khỏi thành ra rìa, nới các món đứng quá sát cho khỏi đè nhau. Lặp vài lượt vì
 *  nới ra có thể lại rơi vào thành, thành sát nhau thì đẩy khỏi thành này có thể rơi vào thành kia */
function settle(c: Who, list: Spawn[], v: Rect): Spawn[] {
  const t = towns(c), pts = list.map((s) => [s.at[0], s.at[1]]);
  const inset = (q: number[]) => {
    q[0] = Math.min(Math.max(q[0], v.x + SPAWN_INSET), v.x + v.w - SPAWN_INSET);
    q[1] = Math.min(Math.max(q[1], v.y + SPAWN_INSET), v.y + v.h - SPAWN_INSET);
  };
  const outOfTown = (q: number[]) => {
    // lùi vào trong viền tranh trước, rồi mới đẩy khỏi thành; đẩy ra rồi lại lùi vào trong viền
    inset(q);
    for (let it = 0; it < 8; it++) {
      const hit = t.find(([x, y]) => Math.hypot(q[0] - x, q[1] - y) < SPAWN_TOWN_R);
      if (!hit) return;
      const dx = q[0] - hit[0], dy = q[1] - hit[1], d = Math.hypot(dx, dy) || 1;
      q[0] = hit[0] + (dx / d || 1) * (SPAWN_TOWN_R + 2); q[1] = hit[1] + (dy / d) * (SPAWN_TOWN_R + 2);
      inset(q);
    }
  };
  for (let round = 0; round < 60; round++) {
    pts.forEach(outOfTown);
    let moved = false;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], d = Math.hypot(dx, dy);
      if (d >= SPAWN_GAP) continue;
      // trùng hẳn chỗ: tách theo hướng cố định theo thứ tự (không ngẫu nhiên, mọi máy như nhau)
      const [ux, uy] = d > 0.001 ? [dx / d, dy / d] : [Math.cos(i + j), Math.sin(i + j)], k = (SPAWN_GAP - d) / 2 + 0.05;
      pts[i][0] -= ux * k; pts[i][1] -= uy * k; pts[j][0] += ux * k; pts[j][1] += uy * k;
      outOfTown(pts[i]); outOfTown(pts[j]);
      moved = true;
    }
    if (!moved) break;
  }
  pts.forEach(outOfTown);
  return list.map((s, i) => (pts[i][0] === s.at[0] && pts[i][1] === s.at[1] ? s : { ...s, at: [pts[i][0], pts[i][1]] as [number, number] }));
}

/** Tên hiện trên thẻ */
export function spawnName(s: Spawn): string {
  if (s.kind === "thu") { const n = ENEMIES.find((e) => e.id === s.def)?.name ?? s.def; return s.pack ? `Bầy ${s.pack + 1} ${n}` : n; }
  if (s.kind === "co") return GU_GAME[s.def]?.name ?? s.def;
  return lootName(s.def);
}

/** Đủ chuyển để thấy / lấy: chỗ đó mở với mình, thú không mạnh hơn mình quá một chuyển, dã Cổ không cao hơn chuyển của mình */
export function spawnRankOk(p: Pick<Progress, "rank">, s: Spawn): boolean {
  if (p.rank < (ZONE_BY_ID[s.anchor]?.minRank ?? 1)) return false;
  if (s.kind === "thu") return (ENEMIES.find((e) => e.id === s.def)?.rank ?? 1) <= p.rank + 1;
  if (s.kind === "co") return (GU_GAME[s.def]?.rank ?? 1) <= p.rank;
  return true;
}

/** Đang đứng đủ gần để săn / nhặt: đúng chỗ, và (bản đồ riêng) trong tầm hình */
export const spawnHere = (p: Pick<Progress, "exploreZone" | "soloAt">, s: Spawn) =>
  p.exploreZone === s.anchor && (!p.soloAt || Math.hypot(p.soloAt[0] - s.at[0], p.soloAt[1] - s.at[1]) <= SPAWN_NEAR);

const claimed = (p: Pick<Progress, "spawnClaims">, id: string) => p.spawnClaims.some((c) => c.id === id);

/** Game: nhặt xong vật liệu thì món cùng loại mọc lại ở chỗ khác gần đó, cách ngần này (pixel tranh; người chơi chốt 2026-12-18) */
export const REGROW_DIST: readonly [number, number] = [40, 90];
/** Game: vật phẩm giới hạn không mọc lại: dã Cổ và vật liệu từ bậc này trở lên (3 = Hiếm, theo itemRarity) */
export const REGROW_LIMIT_TIER = 3;

/** Món này mọc lại sau khi nhặt không (vật liệu thường; dã Cổ, vật liệu hiếm trở lên thì không) */
export const regrows = (s: Spawn) => s.kind === "vat" && goodRarity("mat", s.def) < REGROW_LIMIT_TIER;

/**
 * Món mọc lại sau mỗi lần nhặt: suy ra từ bản ghi nhận (không cần lưu thêm), hạt giống theo id món vừa nhặt nên mọi máy như nhau.
 * Cùng loại, cùng chỗ đứng nhặt, đặt ngẫu nhiên cách món cũ REGROW_DIST, tránh thành / trại và viền tranh. Món mọc lại nhặt xong lại mọc tiếp.
 */
function regrowSpawns(c: Who, p: Pick<Progress, "spawnClaims">, now: number, base: Spawn[]): Spawn[] {
  const region = c.regionId as RegionId, window = spawnWindow(now), v: Rect = SOLO_MAP[region]?.view ?? REGION_RECT[region], t = towns(c);
  const known = new Map(base.map((s) => [s.id, s])), out: Spawn[] = [];
  for (const k of p.spawnClaims) {
    const s = k.window === window ? known.get(k.id) : undefined;
    if (!s || !regrows(s)) continue;
    const r = seeded(`regrow:${s.id}`);
    for (let tries = 0; tries < 8; tries++) {
      const a = r() * Math.PI * 2, d = REGROW_DIST[0] + r() * (REGROW_DIST[1] - REGROW_DIST[0]);
      const at: [number, number] = [s.at[0] + Math.cos(a) * d, s.at[1] + Math.sin(a) * d];
      if (at[0] < v.x + SPAWN_INSET || at[0] > v.x + v.w - SPAWN_INSET || at[1] < v.y + SPAWN_INSET || at[1] > v.y + v.h - SPAWN_INSET) continue;
      if (t.some(([x, y]) => Math.hypot(at[0] - x, at[1] - y) < SPAWN_TOWN_R)) continue;
      const n: Spawn = { ...s, id: `${s.id}+`, at };
      known.set(n.id, n); out.push(n);
      break;
    }
  }
  return out;
}

/** Những con thú / Cổ người chơi này còn thấy được (đủ chuyển, chưa lấy), kể cả món mọc lại sau khi nhặt */
export function visibleSpawns(p: Pick<Progress, "rank" | "spawnClaims">, c: Who, now: number): Spawn[] {
  const base = regionSpawns(c, now);
  return [...base, ...regrowSpawns(c, p, now, base)].filter((s) => spawnRankOk(p, s) && !claimed(p, s.id));
}

/** Game: dã thú tự sinh quanh người xét theo lưới ô cạnh này (pixel tranh), mỗi ô một ổ có thể ra bầy */
export const RING_CELL = 60;
/** Game: mỗi ổ ra một con lẻ hoặc một bầy (người chơi chốt 2026-12-18); phần ổ ra bầy */
export const BEAST_PACK_CHANCE = 0.5;
/** Game: bầy gồm ngần này con cùng loài (cả con đầu đàn); đánh bầy là đánh cả bầy trong một trận */
export const BEAST_PACK: readonly [number, number] = [2, 4];
/** Phần ô ổ được lệch quanh tâm ô: hai ổ kề nhau cách ≥ RING_CELL × (1 − SPREAD) ≥ SPAWN_GAP */
export const BEAST_DEN_SPREAD = 0.3;
/** Game: phần ô trong vòng có bầy dã thú (người chơi chốt 2026-12-18: thú tự sinh ngẫu nhiên trong vòng tầm nhìn) */
export const BEAST_CELL_CHANCE = 0.3;
/** Game: mỗi lượt sinh dài ngần này; hết lượt con chưa săn bỏ đi, ô ra con mới (chia hết SPAWN_WINDOW_MS) */
export const BEAST_SLOT_MS = 10 * 60_000;
/** Game: độ nguy hiểm theo chuyển nhân vật (người chơi chốt 2026-12-18): [lệch so với chuyển mình, trọng số] — yếu hơn một chuyển / ngang / mạnh hơn một chuyển */
export const BEAST_TIER_WEIGHT: [number, number][] = [[-1, 0.25], [0, 0.6], [1, 0.15]];

/**
 * Dã thú tự sinh trong vòng tròn (tâm `center`, bán kính `r`) quanh người (người chơi chốt 2026-12-18; thú không còn rải khắp bản đồ).
 * Mỗi ô lưới RING_CELL một ổ cố định trong lượt BEAST_SLOT_MS (hạt giống theo vực + lượt + ô), ra một con lẻ hoặc một bầy BEAST_PACK con cùng loài
 * (BEAST_PACK_CHANCE): đi tới vẫn là con / bầy đó; qua lượt ra mới. Săn bầy là đánh cả bầy trong một trận (luật thủ lĩnh ngã, game/packs).
 * Chuyển của thú theo chuyển nhân vật (BEAST_TIER_WEIGHT, không quá p.rank + 1); loài ưu tiên bảng của chỗ gần nhất trong `anchors`
 * (theo địa hình), chỗ đó không có thú chuyển ấy thì lấy từ bảng các chỗ khác trong `anchors`.
 * Vòng luôn có ít nhất một ổ cách xa hơn SPAWN_NEAR để đi tới. Bỏ chỗ trong thành / trại, sát viền tranh, sát món ở `avoid`, con đã săn.
 */
export function ringBeasts(c: Who, p: Pick<Progress, "rank" | "spawnClaims">, now: number, center: [number, number], r: number, anchors: string[], avoid: [number, number][] = []): Spawn[] {
  const region = c.regionId as RegionId, window = spawnWindow(now), slot = Math.floor(now / BEAST_SLOT_MS), v: Rect = SOLO_MAP[region]?.view ?? REGION_RECT[region];
  const pos = anchors.map((id) => [id, anchorAt(c, id)] as const), t = towns(c);
  const rankOf = (e: string) => ENEMIES.find((x) => x.id === e)?.rank;
  // bể thú của các chỗ đi tới được (cộng trọng số), chỉ những con lấy được (không quá p.rank + 1)
  const pool = new Map<string, number>();
  for (const [id] of pos) for (const [e, w] of Object.entries(ZONE_BY_ID[id].beasts)) { const k = rankOf(e); if (k && k <= p.rank + 1) pool.set(e, (pool.get(e) ?? 0) + w); }
  const ranks = [...new Set([...pool.keys()].map((e) => rankOf(e)!))];
  if (!ranks.length) return [];
  /** chuyển thú có trong vực gần mức muốn nhất (hoà thì lấy chuyển thấp) */
  const tierOf = (want: number) => [...ranks].sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b)[0];
  const [cx, cy] = center, d0 = (q: [number, number]) => Math.hypot(q[0] - cx, q[1] - cy);
  const ok = (q: [number, number]) => q[0] >= v.x + SPAWN_INSET && q[0] <= v.x + v.w - SPAWN_INSET && q[1] >= v.y + SPAWN_INSET && q[1] <= v.y + v.h - SPAWN_INSET
    && !t.some(([x, y]) => Math.hypot(q[0] - x, q[1] - y) < SPAWN_TOWN_R);
  const dens: { s: Spawn; roll: number }[] = [];
  for (let j = Math.floor((cy - r) / RING_CELL); j <= Math.floor((cy + r) / RING_CELL); j++) {
    for (let i = Math.floor((cx - r) / RING_CELL); i <= Math.floor((cx + r) / RING_CELL); i++) {
      const rr = seeded(`beast:${region}:${slot}:${i}:${j}`);
      // ổ lệch ít trong giữa ô (BEAST_DEN_SPREAD) nên bầy hai ô kề nhau không đè nhau
      const den: [number, number] = [(i + 0.5 + BEAST_DEN_SPREAD * (rr() - 0.5)) * RING_CELL, (j + 0.5 + BEAST_DEN_SPREAD * (rr() - 0.5)) * RING_CELL], roll = rr();
      if (d0(den) > r || !ok(den)) continue;
      // sát vật phẩm đang hiện: đẩy ổ ra khỏi món đó (ổ dưới chân giữ nguyên); đẩy rồi vẫn phải trong vòng, ngoài thành / viền
      const near = () => avoid.find(([ax, ay]) => Math.hypot(den[0] - ax, den[1] - ay) < SPAWN_GAP);
      for (let it = 0, hit = near(); it < 4 && hit && d0(den) >= 1; it++, hit = near()) {
        const dx = den[0] - hit[0], dy = den[1] - hit[1], d = Math.hypot(dx, dy) || 1;
        den[0] = hit[0] + (dx / d || 1) * (SPAWN_GAP + 1); den[1] = hit[1] + (dy / d) * (SPAWN_GAP + 1);
      }
      if (d0(den) >= 1 && (d0(den) > r || !ok(den) || near())) continue;
      // con lẻ hay cả bầy (số con kể cả đầu đàn)
      // loài / chuyển / số con gieo theo hạt riêng: không dính với số gieo chọn ổ (roll) nên ổ được chọn không lệch chuyển
      const rk = seeded(`beast-kind:${region}:${slot}:${i}:${j}`);
      const size = rk() < BEAST_PACK_CHANCE ? randInt(BEAST_PACK[0], BEAST_PACK[1], rk) : 1;
      let anchor = pos[0][0], bd = Infinity;
      for (const [id, [ax, ay]] of pos) { const d = Math.hypot(ax - den[0], ay - den[1]); if (d < bd) { bd = d; anchor = id; } }
      // cả bầy cùng một loài, chuyển theo chuyển nhân vật
      const k = tierOf(p.rank + weightedPick(BEAST_TIER_WEIGHT, ([, w]) => w, rk)[0]);
      const local = Object.entries(ZONE_BY_ID[anchor].beasts).filter(([e]) => rankOf(e) === k);
      const def = weightedPick(local.length ? local : [...pool].filter(([e]) => rankOf(e) === k), ([, w]) => w, rk)[0];
      const s: Spawn = { id: `${window}:b${slot}-${i}-${j}:${anchor}`, kind: "thu", def, anchor, window, at: den, until: (slot + 1) * BEAST_SLOT_MS, ...(size > 1 ? { pack: size - 1 } : {}) };
      // bỏ ổ đã săn
      if (!claimed(p, s.id)) dens.push({ s, roll });
    }
  }
  const feet = (x: { s: Spawn }) => d0(x.s.at) < 1;
  const far = (x: { s: Spawn }) => d0(x.s.at) > SPAWN_NEAR;
  // ổ ngay dưới chân (vừa đi tới, có thể là ổ bù bên dưới) luôn giữ để săn
  const pick = dens.filter((x) => x.roll < BEAST_CELL_CHANCE || feet(x));
  // không có ổ nào để đi tới: ổ có số gieo nhỏ nhất (ngoài tầm đứng) vẫn ra thú
  if (!pick.some(far)) { const next = dens.filter((x) => far(x) && !pick.includes(x)).sort((a, b) => a.roll - b.roll)[0]; if (next) pick.push(next); }
  return pick.map((x) => x.s);
}

/** Lý do chưa lấy được (null = được) */
export function spawnBlock(p: Progress, s: Spawn, now: number): string | null {
  if (s.window !== spawnWindow(now)) return "Đã tan mất, khung giờ mới rồi.";
  if (s.until && now >= s.until) return "Con thú đã bỏ đi mất.";
  if (claimed(p, s.id)) return "Đã lấy rồi.";
  if (!spawnRankOk(p, s)) return "Tu vi chưa đủ.";
  if (p.travel) return "Đang đi đường.";
  if (p.pendingEvent) return "Đang có chuyện cần xử lý.";
  if (!spawnHere(p, s)) return `Phải tới ${ZONE_BY_ID[s.anchor]?.name ?? "nơi đó"} trước.`;
  if (p.stamina < SPAWN_ACT_STAMINA) return `Cần ${SPAWN_ACT_STAMINA} thể lực.`;
  return null;
}

/**
 * Săn / nhặt (bất biến). Thú: mở sự kiện dã thú như khi thám hiểm gặp (thẻ đánh, chiến lợi phẩm, đếm nhiệm vụ giữ nguyên).
 * Dã Cổ / vật liệu: cho luôn. Bản ghi nhận chỉ giữ khung hiện tại.
 */
export function claimSpawn(p0: Progress, s: Spawn, now: number, rand: () => number = Math.random): { progress: Progress; message: string } {
  const why = spawnBlock(p0, s, now);
  if (why) return { progress: p0, message: why };
  const claim: SpawnClaim = { id: s.id, window: s.window, at: now };
  const p: Progress = { ...p0, stamina: p0.stamina - SPAWN_ACT_STAMINA, spawnClaims: [...p0.spawnClaims.filter((c) => c.window === s.window), claim] };
  if (s.kind === "thu") return { progress: { ...p, pendingEvent: { id: "da-thu", at: now, enemyId: s.def, ...(s.pack ? { pack: s.pack } : {}) } }, message: `Đã đuổi kịp ${spawnName(s)}.` };
  if (s.kind === "co") return { progress: { ...p, gu: [...p.gu, newGu(s.def, "hoang", p.rank)] }, message: `Bắt được ${spawnName(s)}!` };
  const n = randInt(1, 2, rand);
  return { progress: { ...p, materials: { ...p.materials, [s.def]: (p.materials[s.def] ?? 0) + n } }, message: `Nhặt được ${spawnName(s)} ×${n}.${regrows(s) ? " Gần đó lại mọc thêm." : ""}` };
}

/** Game: đòn thú trừ thủ mình còn từ phần này khí huyết của mình trở lên thì coi là đòn nặng */
export const INTEL_HEAVY_HIT = 0.2;
/** Game: thủ của thú từ phần này sức đánh tay không của mình trở lên thì coi là da dày */
export const INTEL_TOUGH = 0.5;

/** Game: số trận đánh thử ngầm (Cổ, sát chiêu, khí huyết hiện tại đều tính) để xếp thú mạnh / yếu so với mình */
export const INTEL_SIMS = 6;
/** Game: thắng từ phần này số trận thử trở lên thì thú "yếu hơn mình" */
export const INTEL_WIN_EASY = 0.8;
/** Game: thắng dưới phần này số trận thử thì thú "mạnh hơn mình, nguy hiểm" (ở giữa là ngang sức) */
export const INTEL_WIN_RISKY = 0.4;

export type BeastTier = "yeu" | "ngang" | "manh";
/** `wins`: số trận thắng trong `INTEL_SIMS` trận thử */
export interface BeastIntel { rank: number; tier: BeastTier; label: string; enemy: EnemyDef; tips: string[]; wins: number }

/**
 * Đánh giá dã thú so với nhân vật (hiện khi rê chuột lên thú, người chơi chốt 2026-12-18): mạnh / yếu theo tỉ lệ thắng
 * của `INTEL_SIMS` trận đánh thử ngầm (seed cố định theo loài + số con nên nhãn không nhảy), và gợi ý đối phó theo chỉ số
 * (so với sức tay không của mình).
 */
export function beastIntel(c: Character, p: Progress, enemyId: string, pack = 0): BeastIntel | null {
  const one = ENEMIES.find((x) => x.id === enemyId);
  if (!one) return null;
  const e = pack ? encounterEnemy({ enemyId, pack }) : one;
  const me = playerFighter(c, p), rand = seeded(`intel:${enemyId}:${pack}`);
  let wins = 0;
  for (let i = 0; i < INTEL_SIMS; i++) if (simulateBattle(c, p, e, rand).outcome === "win") wins++;
  const tier: BeastTier = wins >= INTEL_SIMS * INTEL_WIN_EASY ? "yeu" : wins < INTEL_SIMS * INTEL_WIN_RISKY ? "manh" : "ngang";
  const label = `${tier === "yeu" ? "Yếu hơn mình" : tier === "manh" ? "Mạnh hơn mình, nguy hiểm" : "Ngang sức"} · đánh thử thắng ${wins}/${INTEL_SIMS}`;
  const tips: string[] = [];
  if (e.atk - me.def >= me.hp * INTEL_HEAVY_HIT) tips.push("Đòn nặng: mang Cổ phòng ngự hoặc trị liệu");
  if (e.def >= me.atk * INTEL_TOUGH) tips.push("Da dày: cần Cổ công mạnh");
  if (e.speed > me.speed) tips.push("Nhanh hơn mình: trọng thương khó thoát");
  else if (e.speed < me.speed) tips.push("Chậm hơn mình: dễ thoát nếu đuối");
  if (e.pack) tips.push(`Bầy ${e.pack.size + 1} con, đánh cả bầy một trận; hạ ${e.pack.leaderName} thì bầy rã, không nô dịch được`);
  if (e.wildGu?.length) tips.push("Mang dã Cổ ký sinh");
  return { rank: e.rank, tier, label, enemy: e, tips, wins };
}

/** Rê chuột lên vật liệu / dã Cổ: bậc hiếm, đang có bao nhiêu, có mọc lại không, dùng vào đâu (người chơi chốt 2026-12-18) */
export interface ItemIntel { tier: number; tierLabel: string; have: number; regrow: boolean; uses: string[]; useCount: number; note?: string }
/** Số tên Cổ phương hiện trong thẻ (còn lại ghi "và N món khác") */
export const INTEL_USES_SHOWN = 2;

/** Thông tin vật liệu / dã Cổ cho thẻ rê chuột */
export function itemIntel(p: Pick<Progress, "materials" | "gu">, s: Spawn): ItemIntel | null {
  if (s.kind === "thu") return null;
  if (s.kind === "co") {
    const g = GU_GAME[s.def], tier = goodRarity("gu", s.def);
    const uses = RECIPES.filter((r) => r.gu.includes(s.def)).map((r) => r.name);
    return { tier, tierLabel: RARITY_TIERS[tier].label, have: p.gu.filter((x) => x.defId === s.def).length, regrow: false,
      uses: uses.slice(0, INTEL_USES_SHOWN), useCount: uses.length, note: g ? `Cổ ${g.rank} chuyển` : undefined };
  }
  const tier = goodRarity("mat", s.def), uses = RECIPES.filter((r) => r.mats?.[s.def]).map((r) => r.name);
  return { tier, tierLabel: RARITY_TIERS[tier].label, have: p.materials[s.def] ?? 0, regrow: regrows(s), uses: uses.slice(0, INTEL_USES_SHOWN), useCount: uses.length };
}

/** Tên chỗ có thú / Cổ */
export const spawnPlace = (s: Spawn) => ZONE_BY_ID[s.anchor]?.name ?? s.anchor;
