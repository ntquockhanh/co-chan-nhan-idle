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
import { GU_GAME } from "../data/guGame";
import { lootName } from "../data/exploreLoot";
import type { RegionId } from "../data/regions";
import { ENEMIES } from "../combat/battle";
import { newGu } from "./guSystem";
import { seeded } from "./trade";
import { randInt, weightedPick } from "./rng";
import type { Character, Progress, SpawnClaim } from "./types";

type Who = Pick<Character, "regionId" | "factionId">;

/** Mỗi khung giờ làm mới một lần */
export const SPAWN_WINDOW_MS = 2 * 3600_000;
/** Rải theo lưới trên cả tranh vực: mỗi ô (cạnh này, pixel tranh Ngũ Vực) tối đa một cụm (bầy thú / bãi vật phẩm), lệch ngẫu nhiên trong ô */
export const SPAWN_CELL = 85;
/** Bầy thú: số con cùng loài quanh một ổ (người chơi chốt 2026-12-18 bày theo bầy và bãi) */
export const SPAWN_PACK: readonly [number, number] = [2, 4];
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
/** Phần cụm là bầy thú (còn lại là bãi vật liệu / dã Cổ) */
export const SPAWN_BEAST_SHARE = 0.65;
/** Trong phần dã Cổ / vật liệu: phần là dã Cổ (chỗ có dã Cổ) */
export const SPAWN_GU_SHARE = 0.35;
/** Game: ô thuộc vùng cao chuyển có phần này là bầy thú 1 chuyển (gắn vào chỗ 1 chuyển gần nhất), để người mới có thêm chỗ săn */
export const SPAWN_WEAK_SHARE = 0.35;
/** Đứng cách hình trong tầm này (pixel tranh) thì săn / nhặt được luôn: tới một con trong bầy là lấy được cả bầy */
export const SPAWN_NEAR = 40;
/** Thể lực mỗi lần săn / nhặt (cộng thêm thể lực đi đường) */
export const SPAWN_ACT_STAMINA = 2;

export type SpawnKind = "thu" | "co" | "vat";
/** `at`: chỗ hiện trên bản đồ; `anchor`: chỗ (vùng / địa danh) gần đó, đứng ở đó mới săn / nhặt được */
export interface Spawn { id: string; kind: SpawnKind; def: string; anchor: string; window: number; at: [number, number] }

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

/** Bộ thú / Cổ của vực trong khung giờ: bầy thú và bãi vật phẩm rải thưa theo lưới trên cả tranh, chừa lề viền. Cùng hạt giống nên ngoài khu nhà chung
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
  const rank1 = (e: string) => (ENEMIES.find((x) => x.id === e)?.rank ?? 99) <= 1;
  // chỗ 1 chuyển có thú 1 chuyển: nhận bầy thú yếu rải sang vùng cao chuyển
  const weakAnchors = anchors.filter(([id]) => (ZONE_BY_ID[id].minRank ?? 1) <= 1 && Object.keys(ZONE_BY_ID[id].beasts).some(rank1));
  // lưới phủ tới sát vạch lùi vào trong viền (SPAWN_INSET): góc, mép tranh không có món
  const x0 = v.x + SPAWN_INSET, y0 = v.y + SPAWN_INSET, cols = Math.floor((v.w - 2 * SPAWN_INSET) / SPAWN_CELL), rows = Math.floor((v.h - 2 * SPAWN_INSET) / SPAWN_CELL);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    // tâm cụm lệch trong phần giữa ô: giữa các cụm luôn có khoảng trống
    const c0: [number, number] = [x0 + (i + 0.25 + 0.5 * r()) * SPAWN_CELL, y0 + (j + 0.25 + 0.5 * r()) * SPAWN_CELL];
    const roll = r();
    let best: string | null = null, bd = SPAWN_REACH;
    for (const [id, [ax, ay]] of anchors) { const d = Math.hypot(ax - c0[0], ay - c0[1]); if (d < bd) { bd = d; best = id; } }
    if (!best) continue;
    // vùng cao chuyển: một phần ô là bầy thú 1 chuyển, gắn vào chỗ 1 chuyển gần nhất (đi tới, săn như ở chỗ đó)
    if ((ZONE_BY_ID[best].minRank ?? 1) > 1 && weakAnchors.length && r() < SPAWN_WEAK_SHARE) {
      let wa = weakAnchors[0][0], wd = Infinity;
      for (const [id, [ax, ay]] of weakAnchors) { const d = Math.hypot(ax - c0[0], ay - c0[1]); if (d < wd) { wd = d; wa = id; } }
      const def = weightedPick(Object.entries(ZONE_BY_ID[wa].beasts).filter(([e]) => rank1(e)), ([, w]) => w, r)[0];
      const n = randInt(SPAWN_PACK[0], SPAWN_PACK[1], r), a0 = r() * Math.PI * 2;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k * Math.PI * 2) / n, rr = SPAWN_CLUSTER_R * (0.8 + 0.2 * r());
        out.push({ id: `${window}:w${i}-${j}-${k}:${wa}`, kind: "thu", def, anchor: wa, window, at: [c0[0] + Math.cos(a) * rr, c0[1] + Math.sin(a) * rr] });
      }
      continue;
    }
    // theo địa hình: cả cụm lấy từ bảng của chỗ nó nằm (ven sông ra rắn, cá; hang đá ra quặng…)
    const z = ZONE_BY_ID[best], anchor = best;
    const beasts = Object.entries(z.beasts).filter(([e]) => ENEMIES.some((x) => x.id === e)), mats = Object.entries(z.gather);
    let kind: SpawnKind, def: string, n: number;
    if (beasts.length && (roll < SPAWN_BEAST_SHARE || (!mats.length && !z.wildGu.length))) {
      kind = "thu"; def = weightedPick(beasts, ([, w]) => w, r)[0]; n = randInt(SPAWN_PACK[0], SPAWN_PACK[1], r);
    } else if (z.wildGu.length && (r() < SPAWN_GU_SHARE || !mats.length)) {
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
  // chỗ nào lưới chưa phủ (quá sát chỗ khác, hay nằm sát mép) vẫn có cái ngay tại đó: một bầy thú nhỏ và một món vật liệu (chỗ nào có)
  const has = new Set(out.map((s) => s.anchor));
  for (const [id, [ax, ay]] of anchors) {
    if (has.has(id)) continue;
    const z = ZONE_BY_ID[id], mats = Object.entries(z.gather), beasts = Object.entries(z.beasts).filter(([e]) => ENEMIES.some((x) => x.id === e));
    const at: [number, number] = [Math.min(Math.max(ax, v.x + SPAWN_PAD), v.x + v.w - SPAWN_PAD), Math.min(Math.max(ay - SPAWN_PAD / 2, v.y + SPAWN_PAD), v.y + v.h - SPAWN_PAD)];
    if (beasts.length) {
      // chỗ có thú: một bầy nhỏ quây quanh, để quanh nhà cũng có thú săn
      const def = weightedPick(beasts, ([, w]) => w, r)[0], n = randInt(SPAWN_PACK[0], SPAWN_PACK[1] - 1, r), a0 = r() * Math.PI * 2;
      for (let k = 0; k < n; k++) {
        const ag = a0 + (k * Math.PI * 2) / n;
        out.push({ id: `${window}:o${k}:${id}`, kind: "thu", def, anchor: id, window, at: [at[0] + Math.cos(ag) * SPAWN_CLUSTER_R, at[1] + Math.sin(ag) * SPAWN_CLUSTER_R] });
      }
    }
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
  const outOfTown = (q: number[]) => {
    // lùi vào trong viền tranh trước, rồi mới đẩy khỏi thành
    q[0] = Math.min(Math.max(q[0], v.x + SPAWN_INSET), v.x + v.w - SPAWN_INSET);
    q[1] = Math.min(Math.max(q[1], v.y + SPAWN_INSET), v.y + v.h - SPAWN_INSET);
    for (let it = 0; it < 8; it++) {
      const hit = t.find(([x, y]) => Math.hypot(q[0] - x, q[1] - y) < SPAWN_TOWN_R);
      if (!hit) return;
      const dx = q[0] - hit[0], dy = q[1] - hit[1], d = Math.hypot(dx, dy) || 1;
      q[0] = hit[0] + (dx / d || 1) * (SPAWN_TOWN_R + 2); q[1] = hit[1] + (dy / d) * (SPAWN_TOWN_R + 2);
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
  if (s.kind === "thu") return ENEMIES.find((e) => e.id === s.def)?.name ?? s.def;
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

/** Những con thú / Cổ người chơi này còn thấy được (đủ chuyển, chưa lấy) */
export function visibleSpawns(p: Pick<Progress, "rank" | "spawnClaims">, c: Who, now: number): Spawn[] {
  return regionSpawns(c, now).filter((s) => spawnRankOk(p, s) && !claimed(p, s.id));
}

/** Lý do chưa lấy được (null = được) */
export function spawnBlock(p: Progress, s: Spawn, now: number): string | null {
  if (s.window !== spawnWindow(now)) return "Đã tan mất, khung giờ mới rồi.";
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
  if (s.kind === "thu") return { progress: { ...p, pendingEvent: { id: "da-thu", at: now, enemyId: s.def } }, message: `Đã đuổi kịp ${spawnName(s)}.` };
  if (s.kind === "co") return { progress: { ...p, gu: [...p.gu, newGu(s.def, "hoang", p.rank)] }, message: `Bắt được ${spawnName(s)}!` };
  const n = randInt(1, 2, rand);
  return { progress: { ...p, materials: { ...p.materials, [s.def]: (p.materials[s.def] ?? 0) + n } }, message: `Nhặt được ${spawnName(s)} ×${n}.` };
}

/** Tên chỗ có thú / Cổ */
export const spawnPlace = (s: Spawn) => ZONE_BY_ID[s.anchor]?.name ?? s.anchor;
