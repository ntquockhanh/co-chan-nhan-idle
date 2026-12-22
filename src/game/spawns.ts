/**
 * Thú và Cổ hiện trên bản đồ (người chơi chốt 2026-12-18, thay vòng thám hiểm theo lượt ở bản đồ riêng một vực):
 * dã thú, dã Cổ và vật liệu tự hiện ngẫu nhiên quanh người (ringBeasts, ringItems), lấy từ bảng của chỗ gần nhất. Người chơi tự đi tới rồi săn / nhặt.
 * Ai tới trước được trước: mọi người cùng thấy một bộ (hạt giống theo vực + khung giờ / lượt); bản ghi nhận (SpawnClaim) giữ rõ ai, lúc nào,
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
import { kingName } from "../data/beastTraits";
import { PACKS } from "../data/packs";
import { KING_WILD_GU } from "../data/wildGuHost";
import { ENEMIES, playerFighter, simulateBattle, type EnemyDef } from "../combat/battle";
import { newGu } from "./guSystem";
import { encounterEnemy } from "./explore";
import { rollWildGu } from "./wildGuHost";
import { seeded } from "./trade";
import { randInt, weightedPick } from "./rng";
import type { Character, Progress } from "./types";

type Who = Pick<Character, "regionId" | "factionId">;

/** Mỗi khung giờ làm mới một lần */
export const SPAWN_WINDOW_MS = 2 * 3600_000;
/** Bãi vật liệu: số món cùng loại; dã Cổ hiếm nên đi lẻ một con */
export const SPAWN_PATCH: readonly [number, number] = [2, 3];
/** Bán kính cụm quanh ổ / tâm bãi (pixel tranh) */
export const SPAWN_CLUSTER_R = 16;
/** Mọi món lùi vào trong viền tranh ít nhất ngần này (pixel tranh; người chơi chốt 2026-12-18) */
export const SPAWN_INSET = 54;
/** Không đặt dã thú, vật phẩm trong thành / trại (người chơi chốt 2026-12-18): món nào rơi vào vòng này quanh trại thế lực, cửa thành thì đẩy ra rìa (pixel tranh) */
export const SPAWN_TOWN_R = 45;
/** Hai món (thú / vật phẩm) cách nhau ít nhất ngần này (pixel tranh) để hình không đè nhau ở mức phóng to nhất */
export const SPAWN_GAP = 16;
/** Game (tự đặt, chờ chốt): phần ô (RING_CELL) có đồ giới hạn (dã Cổ, vật liệu hiếm), gieo theo khung SPAWN_WINDOW_MS: đứng một chỗ chờ lượt không ra thêm.
 *  Bằng mật độ rải sẵn trước đây (0,35 mỗi ô 85px) */
export const LIMITED_CELL_CHANCE = 0.17;
/** Game (tự đặt, chờ chốt): phần ô có bãi vật liệu thường, đổi theo lượt BEAST_SLOT_MS như dã thú */
export const ITEM_CELL_CHANCE = 0.2;
/** Trong phần dã Cổ / vật liệu: phần là dã Cổ (chỗ có dã Cổ) */
export const SPAWN_GU_SHARE = 0.35;
/** Đứng cách hình trong tầm này (pixel tranh) thì săn / nhặt được luôn: tới một con trong bầy là lấy được cả bầy */
export const SPAWN_NEAR = 40;
/** Thể lực mỗi lần săn / nhặt (cộng thêm thể lực đi đường) */
export const SPAWN_ACT_STAMINA = 2;

export type SpawnKind = "thu" | "co" | "vat";
/** `at`: chỗ hiện trên bản đồ; `anchor`: chỗ (vùng / địa danh) gần đó, đứng ở đó mới săn / nhặt được; `until`: dã thú bỏ đi lúc này (ms); `pack`: số con theo con đầu đàn (bầy; không có = con lẻ); `king`: thú vương */
export interface Spawn { id: string; kind: SpawnKind; def: string; anchor: string; window: number; at: [number, number]; until?: number; pack?: number; king?: boolean }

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

/** Tâm các thành / trại trên tranh: ấn các thế lực trong vực và cổng các khu (sơn trại, cửa thành) */
export function towns(c: Who): [number, number][] {
  const region = c.regionId as RegionId, r = SOLO_MAP[region]?.art ?? REGION_RECT[region], k = r.w / REGION_MAP_W;
  const pins = Object.values(REGION_MAPS[region]?.pins ?? {}).map(({ at }) => [r.x + at[0] * k, r.y + at[1] * k] as [number, number]);
  const gates = Object.keys(EXPLORE_ZONES).filter((a) => a !== SITE_AREA && areaRegion(a, region) === region).map((a) => anchorAt(c, zonesOf(a)[0].id));
  return [...pins, ...gates];
}

/** Tên hiện trên thẻ */
export function spawnName(s: Spawn): string {
  if (s.kind === "thu") { const n = ENEMIES.find((e) => e.id === s.def)?.name ?? s.def; return s.king ? kingName(n) : s.pack ? `Bầy ${s.pack + 1} ${n}` : n; }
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
  p.soloAt ? Math.hypot(p.soloAt[0] - s.at[0], p.soloAt[1] - s.at[1]) <= SPAWN_NEAR : p.exploreZone === s.anchor;

export const claimed = (p: Pick<Progress, "spawnClaims">, id: string) => p.spawnClaims.some((c) => c.id === id);

/** Game: vật liệu từ bậc này trở lên (3 = Hiếm, theo itemRarity) là vật phẩm giới hạn, như dã Cổ */
export const LIMIT_TIER = 3;
/** Vật phẩm giới hạn: mỗi chỗ chỉ ra một lần trong khung SPAWN_WINDOW_MS, không đổi theo lượt */
export const limited = (s: Pick<Spawn, "kind" | "def">) => s.kind === "co" || (s.kind === "vat" && goodRarity("mat", s.def) >= LIMIT_TIER);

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

/** Thú dữ: đuổi theo người (hexWalk.ts), và chỉ những loài này mới có thú vương trên bản đồ. Game (tự đặt, chờ chốt) */
export const HUNTERS = new Set(["da-lang", "heo-rung", "loi-quan-lang", "dien-lang", "dung-dien-lang", "cuong-dien-lang", "gau-nui", "da-tru-vuong", "anh-bao", "ac-khuyen", "soi-gio", "soi-rau-doc", "phi-hung", "ung-minh", "ba-hoang"]);
/** Game (tự đặt, chờ chốt): thú vương gieo theo lưới ô lớn cạnh này (pixel tranh), phần ô có thú vương trong mỗi khung SPAWN_WINDOW_MS (hạ rồi thì chờ khung mới) */
export const KING_CELL = 240, KING_CELL_CHANCE = 0.25;
/** Quanh thú vương ngần này (pixel tranh) không có ổ thú khác */
export const KING_GAP = 40;
/** Dã Cổ cộng sinh trong người thú vương này (nguyên tác: một hai con); gieo theo con thú nên ai gặp cũng như nhau */
export const kingGu = (s: Spawn): string[] | undefined =>
  s.king ? rollWildGu(s.def, ENEMIES.find((e) => e.id === s.def)?.rank ?? 1, KING_WILD_GU, seeded(`king-gu:${s.id}`)) : undefined;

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
  // thú vương: gieo riêng theo ô lớn và khung giờ, ngang chuyển nhân vật, đứng một mình
  const kings: Spawn[] = [], lords = [...pool].filter(([e]) => HUNTERS.has(e) && !PACKS[e]?.size[1]); // Lôi Quan Lang luôn dẫn bầy riêng (data/packs)
  if (lords.length) for (let j = Math.floor((cy - r) / KING_CELL); j <= Math.floor((cy + r) / KING_CELL); j++) for (let i = Math.floor((cx - r) / KING_CELL); i <= Math.floor((cx + r) / KING_CELL); i++) {
    const rr = seeded(`king:${region}:${window}:${i}:${j}`);
    if (rr() >= KING_CELL_CHANCE) continue;
    const at: [number, number] = [(i + rr()) * KING_CELL, (j + rr()) * KING_CELL];
    if (d0(at) > r || !ok(at)) continue;
    const anchor = pos.reduce((a, b) => (Math.hypot(b[1][0] - at[0], b[1][1] - at[1]) < Math.hypot(a[1][0] - at[0], a[1][1] - at[1]) ? b : a))[0];
    const k = Math.max(...lords.map(([e]) => rankOf(e)!).filter((x) => x <= p.rank)), fit = lords.filter(([e]) => rankOf(e) === k), local = fit.filter(([e]) => ZONE_BY_ID[anchor].beasts[e]);
    if (!fit.length) continue;
    const s: Spawn = { id: `${window}:k-${i}-${j}:${anchor}`, kind: "thu", def: weightedPick(local.length ? local : fit, ([, w]) => w, rr)[0], anchor, window, at, until: (window + 1) * SPAWN_WINDOW_MS, king: true };
    if (!claimed(p, s.id)) kings.push(s);
  }
  const feet = (x: { s: Spawn }) => d0(x.s.at) < 1;
  const far = (x: { s: Spawn }) => d0(x.s.at) > SPAWN_NEAR;
  // ổ ngay dưới chân (vừa đi tới, có thể là ổ bù bên dưới) luôn giữ để săn
  const pick = dens.filter((x) => (x.roll < BEAST_CELL_CHANCE || feet(x)) && !kings.some((k) => Math.hypot(k.at[0] - x.s.at[0], k.at[1] - x.s.at[1]) < KING_GAP));
  // không có ổ nào để đi tới: ổ có số gieo nhỏ nhất (ngoài tầm đứng) vẫn ra thú
  if (!pick.some(far)) { const next = dens.filter((x) => far(x) && !pick.includes(x)).sort((a, b) => a.roll - b.roll)[0]; if (next) pick.push(next); }
  return [...pick.map((x) => x.s), ...kings];
}

/**
 * Dã Cổ / vật liệu tự sinh trong vòng tròn quanh người, như dã thú (người chơi chốt 2026-12-22; không còn rải sẵn khắp bản đồ).
 * Lưới RING_CELL lệch nửa ô so với ổ thú. Mỗi ô: đồ giới hạn gieo theo khung giờ; không có thì vật liệu thường gieo theo lượt BEAST_SLOT_MS.
 * Hạt giống theo vực nên ai đứng đó cũng thấy như nhau; món lấy từ bảng của chỗ gần nhất trong `anchors` (theo địa hình).
 */
export function ringItems(c: Who, p: Pick<Progress, "rank" | "spawnClaims">, now: number, center: [number, number], r: number, anchors: string[]): Spawn[] {
  const region = c.regionId as RegionId, window = spawnWindow(now), slot = Math.floor(now / BEAST_SLOT_MS), v: Rect = SOLO_MAP[region]?.view ?? REGION_RECT[region];
  const pos = anchors.map((id) => [id, anchorAt(c, id)] as const), t = towns(c), out: Spawn[] = [], [cx, cy] = center;
  const ok = ([x, y]: [number, number]) => Math.hypot(x - cx, y - cy) <= r && x >= v.x + SPAWN_INSET && x <= v.x + v.w - SPAWN_INSET && y >= v.y + SPAWN_INSET && y <= v.y + v.h - SPAWN_INSET
    && !t.some(([tx, ty]) => Math.hypot(x - tx, y - ty) < SPAWN_TOWN_R);
  if (!pos.length) return out;
  const reach = r + SPAWN_CLUSTER_R;
  for (let j = Math.floor((cy - reach) / RING_CELL); j <= Math.ceil((cy + reach) / RING_CELL); j++) for (let i = Math.floor((cx - reach) / RING_CELL); i <= Math.ceil((cx + reach) / RING_CELL); i++) {
    const at0 = [i * RING_CELL, j * RING_CELL];
    const anchor = pos.reduce((a, b) => (Math.hypot(b[1][0] - at0[0], b[1][1] - at0[1]) < Math.hypot(a[1][0] - at0[0], a[1][1] - at0[1]) ? b : a))[0], z = ZONE_BY_ID[anchor], mats = Object.entries(z.gather);
    let rr = seeded(`item:${region}:${window}:${i}:${j}`), pick: Pick<Spawn, "kind" | "def"> | null = null, key = "g", until: number | undefined;
    if (rr() < LIMITED_CELL_CHANCE) {
      if (z.wildGu.length && (rr() < SPAWN_GU_SHARE || !mats.length)) pick = { kind: "co", def: weightedPick(z.wildGu, (g) => 1 / (GU_GAME[g]?.rank ?? 1) ** 2, rr) }; // Cổ chuyển cao hiếm hơn
      else if (mats.length) pick = { kind: "vat", def: weightedPick(mats, ([, w]) => w, rr)[0] };
    }
    if (!pick || !limited(pick)) {
      rr = seeded(`item:${region}:s${slot}:${i}:${j}`); pick = null;
      const common = mats.filter(([m]) => !limited({ kind: "vat", def: m }));
      if (common.length && rr() < ITEM_CELL_CHANCE) { pick = { kind: "vat", def: weightedPick(common, ([, w]) => w, rr)[0] }; key = `v${slot}`; until = (slot + 1) * BEAST_SLOT_MS; }
    }
    if (!pick) continue;
    // bãi vật liệu quây quanh tâm; dã Cổ đi lẻ
    const n = pick.kind === "co" ? 1 : randInt(SPAWN_PATCH[0], SPAWN_PATCH[1], rr), a0 = rr() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k * Math.PI * 2) / n, d = n === 1 ? 0 : SPAWN_CLUSTER_R, at: [number, number] = [at0[0] + Math.cos(a) * d, at0[1] + Math.sin(a) * d];
      const s: Spawn = { id: `${window}:${key}-${i}-${j}-${k}:${anchor}`, ...pick, anchor, window, at, ...(until ? { until } : {}) };
      if (ok(at) && spawnRankOk(p, s) && !claimed(p, s.id)) out.push(s);
    }
  }
  return out;
}

/** Lý do chưa lấy được (null = được) */
export function spawnBlock(p: Progress, s: Spawn, now: number): string | null {
  if (s.window !== spawnWindow(now)) return "Đã tan mất, khung giờ mới rồi.";
  if (s.until && now >= s.until) return s.kind === "thu" ? "Con thú đã bỏ đi mất." : "Không còn ở đó nữa.";
  if (claimed(p, s.id)) return "Đã lấy rồi.";
  if (!spawnRankOk(p, s)) return "Tu vi chưa đủ.";
  if (p.travel) return "Đang đi đường.";
  if (p.pendingEvent) return "Đang có chuyện cần xử lý.";
  if (!spawnHere(p, s)) return `Phải tới ${ZONE_BY_ID[s.anchor]?.name ?? "nơi đó"} trước.`;
  if (p.stamina < SPAWN_ACT_STAMINA) return `Cần ${SPAWN_ACT_STAMINA} thể lực.`;
  return null;
}

/** Ghi nhận món đã lấy (bản ghi chỉ giữ khung hiện tại) */
const withClaim = (p: Progress, s: Spawn, now: number): Progress =>
  ({ ...p, spawnClaims: [...p.spawnClaims.filter((c) => c.window === s.window), { id: s.id, window: s.window, at: now }] });
/** Chạm trán một con thú / bầy trên bản đồ (bất biến): mở sự kiện dã thú */
export const meetBeast = (p: Progress, s: Spawn, now: number): Progress =>
  ({ ...withClaim(p, s, now), pendingEvent: { id: "da-thu", at: now, enemyId: s.def, ...(s.pack ? { pack: s.pack } : {}), ...(s.king ? { king: true, wildGu: kingGu(s) } : {}) } });

/**
 * Săn / nhặt (bất biến). Thú: mở sự kiện dã thú như khi thám hiểm gặp (thẻ đánh, chiến lợi phẩm, đếm nhiệm vụ giữ nguyên).
 * Dã Cổ / vật liệu: cho luôn. Bản ghi nhận chỉ giữ khung hiện tại.
 */
export function claimSpawn(p0: Progress, s: Spawn, now: number, rand: () => number = Math.random): { progress: Progress; message: string } {
  const why = spawnBlock(p0, s, now);
  if (why) return { progress: p0, message: why };
  const paid = { ...p0, stamina: p0.stamina - SPAWN_ACT_STAMINA };
  if (s.kind === "thu") return { progress: meetBeast(paid, s, now), message: `Đã đuổi kịp ${spawnName(s)}.` };
  const p = withClaim(paid, s, now);
  if (s.kind === "co") return { progress: { ...p, gu: [...p.gu, newGu(s.def, "hoang", p.rank)] }, message: `Bắt được ${spawnName(s)}!` };
  const n = randInt(1, 2, rand);
  return { progress: { ...p, materials: { ...p.materials, [s.def]: (p.materials[s.def] ?? 0) + n } }, message: `Nhặt được ${spawnName(s)} ×${n}.` };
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
 * (so với sức tay không của mình). `lordGu`: thú vương, kèm dã Cổ trong người nó (kingGu).
 */
export function beastIntel(c: Character, p: Progress, enemyId: string, pack = 0, lordGu?: string[]): BeastIntel | null {
  const one = ENEMIES.find((x) => x.id === enemyId);
  if (!one) return null;
  const e = pack || lordGu ? encounterEnemy({ enemyId, pack, king: !!lordGu, wildGu: lordGu }) : one;
  const me = playerFighter(c, p), rand = seeded(`intel:${enemyId}:${pack}${lordGu ? ":vuong" : ""}`);
  let wins = 0;
  for (let i = 0; i < INTEL_SIMS; i++) if (simulateBattle(c, p, e, rand).outcome === "win") wins++;
  const tier: BeastTier = wins >= INTEL_SIMS * INTEL_WIN_EASY ? "yeu" : wins < INTEL_SIMS * INTEL_WIN_RISKY ? "manh" : "ngang";
  const label = `${tier === "yeu" ? "Yếu hơn mình" : tier === "manh" ? "Mạnh hơn mình, nguy hiểm" : "Ngang sức"} · đánh thử thắng ${wins}/${INTEL_SIMS}`;
  const tips: string[] = [];
  if (e.atk - me.def >= me.hp * INTEL_HEAVY_HIT) tips.push("Đòn nặng: mang Cổ phòng ngự hoặc trị liệu");
  if (e.def >= me.atk * INTEL_TOUGH) tips.push("Da dày: cần Cổ công mạnh");
  if (e.speed > me.speed) tips.push("Nhanh hơn mình: trọng thương khó thoát");
  else if (e.speed < me.speed) tips.push("Chậm hơn mình: dễ thoát nếu đuối");
  if (e.king) tips.push("Thú vương: muốn thu phục cần Nô đạo Cổ hơn nó một chuyển");
  if (e.pack) tips.push(`Bầy ${e.pack.size + 1} con, đánh cả bầy một trận; hạ ${e.pack.leaderName} thì bầy rã, không nô dịch được`);
  if (e.wildGu?.length) tips.push("Mang dã Cổ ký sinh");
  return { rank: e.rank, tier, label, enemy: e, tips, wins };
}

/** Rê chuột lên vật liệu / dã Cổ: bậc hiếm, đang có bao nhiêu, có phải vật phẩm giới hạn không, dùng vào đâu (người chơi chốt 2026-12-18) */
export interface ItemIntel { tier: number; tierLabel: string; have: number; limited: boolean; uses: string[]; useCount: number; note?: string }
/** Số tên Cổ phương hiện trong thẻ (còn lại ghi "và N món khác") */
export const INTEL_USES_SHOWN = 2;

/** Thông tin vật liệu / dã Cổ cho thẻ rê chuột */
export function itemIntel(p: Pick<Progress, "materials" | "gu">, s: Spawn): ItemIntel | null {
  if (s.kind === "thu") return null;
  if (s.kind === "co") {
    const g = GU_GAME[s.def], tier = goodRarity("gu", s.def);
    const uses = RECIPES.filter((r) => r.gu.includes(s.def)).map((r) => r.name);
    return { tier, tierLabel: RARITY_TIERS[tier].label, have: p.gu.filter((x) => x.defId === s.def).length, limited: true,
      uses: uses.slice(0, INTEL_USES_SHOWN), useCount: uses.length, note: g ? `Cổ ${g.rank} chuyển` : undefined };
  }
  const tier = goodRarity("mat", s.def), uses = RECIPES.filter((r) => r.mats?.[s.def]).map((r) => r.name);
  return { tier, tierLabel: RARITY_TIERS[tier].label, have: p.materials[s.def] ?? 0, limited: limited(s), uses: uses.slice(0, INTEL_USES_SHOWN), useCount: uses.length };
}

/** Tên chỗ có thú / Cổ */
export const spawnPlace = (s: Spawn) => ZONE_BY_ID[s.anchor]?.name ?? s.anchor;
