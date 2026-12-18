/**
 * Giao dịch: Chợ · Thương đoàn · Đấu giá. Mọi kho hàng tính từ đồng hồ thật bằng số ngẫu nhiên có hạt giống,
 * nên ai mở game lúc nào cũng thấy cùng một kho trong cùng một khung giờ (và không cần lưu kho vào save).
 * Save chỉ giữ: số đã mua trong khung hiện tại, giá đặt đấu giá.
 * Số liệu là game tự đặt — chỉnh ở các hằng số dưới.
 */
import { GU_GAME, ITEMS, RECIPES, VITAL_UPGRADE } from "../data/guGame";
import { KILLER_MOVES, bookId } from "../data/killerMoves";
import { BEAST_LOOT, GATHER_LOOT, LOOT_BY_ID } from "../data/exploreLoot";
import { DEFAULT_AREA, LOCAL_AREAS, areaOfFaction } from "../data/localAreas";
import { areaKeyOf, zonesOf, type ExploreZone } from "../data/exploreZones";
import { ENEMIES } from "../combat/battle";
import { cloneGuState, newGu } from "./guSystem";
import type { Character, GuInstance, Listing, Progress } from "./types";

export const MARKET_ROTATE_MS = 5 * 60 * 1000;       // hàng luân phiên ở chợ đổi mỗi 5 phút
export const CARAVAN_EVERY_MS = 60 * 60 * 1000;      // thương đoàn ghé mỗi 1 giờ
export const CARAVAN_STAY_MS = 20 * 60 * 1000;       // ở lại 20 phút
export const AUCTION_SESSION_MS = 10 * 60 * 1000;    // mỗi phiên đấu giá 10 phút
export const AUCTION_MIN_STEP = 0.1;                 // trả giá cao hơn tối thiểu 10%
export const DEFAULT_RECIPES: string[] = [];          // Cổ phương chỉ có khi sở hữu (học đường trao khi nhị chuyển, mua, đấu giá)
const LOG_MAX = 40;

export type GoodKind = "item" | "mat" | "gu" | "recipe";
export type Rarity = 1 | 2 | 3 | 4 | 5; // thông dụng · khá · hiếm · rất hiếm · cực hiếm
export const RARITY_LABEL: Record<Rarity, string> = { 1: "Thông dụng", 2: "Khá", 3: "Hiếm", 4: "Rất hiếm", 5: "Cực hiếm" };

export interface Good { key: string; kind: GoodKind; id: string; qty: number; price: number; rarity: Rarity; stock?: number }

// ── số ngẫu nhiên có hạt giống ──
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seeded(seed: string) {
  let a = hash(seed);
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];
function pickWeighted<T>(r: () => number, arr: T[], w: (t: T) => number) {
  const tot = arr.reduce((s, x) => s + w(x), 0); let v = r() * tot;
  for (const x of arr) { v -= w(x); if (v <= 0) return x; } return arr[arr.length - 1];
}

// ── tên, giá gốc ──
const GU_PRICE: Record<string, number> = {
  "little-light-gu": 30, "liquor-worm": 80, "beast-skin-gu": 40, "white-boar-gu": 60, "black-boar-gu": 60, "jade-skin-gu": 90,
  "nine-leaf-vitality-grass": 150, "moonlight-gu": 50, "stream-gu": 50, "star-dart-gu": 50, "bone-spear-gu": 60,
  "bear-strength-gu": 70, "moonglow-gu": 400, "four-flavors-liquor-worm": 900,
  "dog-enslave-gu": 60, "wolf-enslave-gu": 90, "boar-enslave-gu": 80, "wolf-enslave-gu-2": 450, "wolf-enslave-gu-3": 1500,
  "white-jade-gu": 360, "sky-canopy-gu": 1800,
  "water-drill-gu": 380, "brown-bear-strength-gu": 420, "spiral-bone-spear-gu": 380, "star-arrow-gu": 380,
};
const RECIPE_PRICE: Record<string, number> = { "white-jade": 100, moonglow: 120, "four-flavors": 600, "water-drill": 140, "brown-bear": 150, "spiral-bone": 140, "star-arrow": 140 };
export const MAT_PRICE_MULT = 3;

export function goodName(kind: GoodKind, id: string) {
  if (kind === "item") return ITEMS[id]?.name ?? id;
  if (kind === "mat") return LOOT_BY_ID[id]?.name ?? id;
  if (kind === "gu") return GU_GAME[id]?.name ?? id;
  return `Cổ phương: ${RECIPES.find((r) => r.id === id)?.name ?? id}`;
}
export function basePrice(kind: GoodKind, id: string) {
  if (kind === "item") return ITEMS[id]?.price ?? 1;
  if (kind === "mat") return (LOOT_BY_ID[id]?.value ?? 1) * MAT_PRICE_MULT;
  if (kind === "gu") return GU_PRICE[id] ?? GU_GAME[id]?.price ?? 100;
  return RECIPE_PRICE[id] ?? 300;
}

// ── Chợ ──
const dayKey = (now: number) => new Date(now).toDateString();
/** Hệ số giá trong ngày: 0.8–1.25 */
export const dailyFactor = (id: string, now = Date.now()) => 0.8 + seeded(`day:${dayKey(now)}:${id}`)() * 0.45;

/** Chợ thành Thương gia (vùng đường thương đội): mỗi ngày bày một số Cổ tam chuyển (game) */
export const CITY_GU_PER_DAY = 12;
/** Cổ Thương gia thành luôn bán (Tâm Âm Cổ: thành phần Tam Tâm Hợp Hồn; Chỉ Hạc Cổ: chìa vào cột lam — nguyên tác mua ở thành Thương gia) */
export const CITY_GU_FIXED = ["heart-sound-gu", "paper-crane-gu", "exploding-egg-gu"];
export const CITY_ITEMS = ["ruou-gao", "thit-thu", "thit-heo", "ngoc-thach", "nguyet-lan", "nuoc-suoi", "sua", "tre-ten", "sinh-co-diep", "tieu-loi-tho-dau", "dat-vang"];
export function cityGu(now = Date.now()): string[] {
  const r = seeded(`city:${dayKey(now)}`);
  const pool = Object.values(GU_GAME).filter((g) => g.rank === 3 && g.price).map((g) => g.id).sort();
  const out: string[] = [];
  while (out.length < CITY_GU_PER_DAY && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

export function marketFixed(c: Character, now = Date.now(), areaKey?: string): Good[] {
  const out: Good[] = [];
  if (areaKey === "thuong-doi") {
    for (const id of CITY_ITEMS) out.push({ key: `i:${id}`, kind: "item", id, qty: 1, rarity: 1, price: Math.max(1, Math.round(ITEMS[id].price * dailyFactor(id, now))) });
    for (const id of CITY_GU_FIXED) out.push({ key: `cityf:${id}`, kind: "gu", id, qty: 1, rarity: 2, price: Math.round(basePrice("gu", id) * dailyFactor(id, now)) });
    for (const id of cityGu(now)) out.push({ key: `city:${dayKey(now)}:${id}`, kind: "gu", id, qty: 1, rarity: 3, stock: 1, price: Math.round(basePrice("gu", id) * dailyFactor(id, now)) });
    return out;
  }
  const area = areaOfFaction(c.factionId);
  for (const id of area.shop.items) out.push({ key: `i:${id}`, kind: "item", id, qty: 1, rarity: 1, price: Math.max(1, Math.round(ITEMS[id].price * dailyFactor(id, now))) });
  for (const l of GATHER_LOOT.filter((l) => l.value <= 2)) out.push({ key: `m:${l.id}`, kind: "mat", id: l.id, qty: 1, rarity: 1, price: Math.max(1, Math.round(l.value * MAT_PRICE_MULT * dailyFactor(l.id, now))) });
  for (const g of area.shop.gu) out.push({ key: `g:${g.id}`, kind: "gu", id: g.id, qty: 1, rarity: 2, price: Math.round(g.price * dailyFactor(g.id, now)) });
  return out;
}

const ROTATE_POOL: [GoodKind, string, Rarity][] = [
  ["item", "hau-nhi-tuu", 2], ["item", "sinh-co-diep", 2], ["item", "kho-tuu", 2], ["item", "mat-tuu", 2], ["item", "hong-mau-tuu", 2], ["item", "bach-coc-dich", 2],
  ["mat", "ginseng-roots", 2], ["mat", "chaotic-sky-copper", 2], ["mat", "fresh-beast-skins", 2], ["mat", "fresh-blood", 1], ["mat", "frenzy-needle-bee-hives", 3],
  ["gu", "liquor-worm", 3], ["gu", "little-light-gu", 2], ["gu", "stream-gu", 3], ["gu", "star-dart-gu", 3],
];
export const rotateSlot = (now = Date.now()) => Math.floor(now / MARKET_ROTATE_MS);
export function marketRotating(now = Date.now()): Good[] {
  const slot = rotateSlot(now); const r = seeded(`rot:${slot}`);
  const pool = [...ROTATE_POOL]; const out: Good[] = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const [kind, id, rarity] = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const stock = kind === "gu" ? 1 : 1 + Math.floor(r() * 4);
    out.push({ key: `rot:${slot}:${kind}:${id}`, kind, id, qty: 1, rarity, stock, price: Math.max(1, Math.round(basePrice(kind, id) * (0.85 + r() * 0.4))) });
  }
  return out;
}

// ── Thương đoàn ──
const CARAVAN_POOL: [GoodKind, string, Rarity][] = [
  ["item", "ngoc-thach", 1], ["item", "hau-nhi-tuu", 2], ["item", "kho-tuu", 2], ["item", "mat-tuu", 2], ["item", "hong-mau-tuu", 2], ["item", "bach-coc-dich", 2], ["item", "sinh-co-diep", 2],
  ["mat", "ginseng-roots", 2], ["mat", "chaotic-sky-copper", 2], ["mat", "eagle-egg", 3], ["mat", "jade-rock", 3], ["mat", "frenzy-needle-bee-hives", 3],
  ["mat", "thunder-crown-wolf-fur", 3], ["mat", "thunder-crown-wolf-blood", 4],
  ["mat", "upstream-grass", 2], ["mat", "ordinary-mucus", 1], ["mat", "xuong-thu-cu", 1], ["mat", "skull-stones", 3], ["mat", "star-stones", 3],
  ["mat", "fresh-blood", 1], ["mat", "arrow-bamboo", 1],
  ["gu", "white-boar-gu", 2], ["gu", "little-light-gu", 2],
  ["gu", "liquor-worm", 3], ["gu", "moonlight-gu", 2], ["gu", "stream-gu", 2], ["gu", "star-dart-gu", 2], ["gu", "bone-spear-gu", 3], ["gu", "bear-strength-gu", 3], ["gu", "nine-leaf-vitality-grass", 3],
  ["gu", "dog-enslave-gu", 2], ["gu", "wolf-enslave-gu", 3], ["gu", "boar-enslave-gu", 3],
  ["gu", "jade-skin-gu", 2], ["gu", "white-jade-gu", 4], ["gu", "sky-canopy-gu", 4],
  // chiêu thư nhập môn
  ...KILLER_MOVES.filter((m) => m.bookPrice && m.minRank === 1).map((m): [GoodKind, string, Rarity] => ["item", bookId(m.id), 3]),
  // Cổ thành phần sát chiêu nhất, nhị chuyển (sinh theo khuôn, 2026-12-17)
  ...movePartGu([1, 2]).map((id): [GoodKind, string, Rarity] => ["gu", id, 3]),
];
const RARITY_WEIGHT: Record<Rarity, number> = { 1: 6, 2: 5, 3: 3, 4: 1, 5: 0.3 };
export const caravanSlot = (now = Date.now()) => Math.floor(now / CARAVAN_EVERY_MS);
export function caravanState(now = Date.now()) {
  const slot = caravanSlot(now);
  const start = slot * CARAVAN_EVERY_MS;
  const here = now - start < CARAVAN_STAY_MS;
  return { slot, here, leavesAt: start + CARAVAN_STAY_MS, nextAt: start + CARAVAN_EVERY_MS };
}
const CARAVAN_NAMES = ["Thương đoàn Giả gia", "Thương đoàn Thương gia", "Đoàn buôn Tây Mạc", "Đoàn buôn muối đá", "Thuyền buôn Đông Hải"];
export function caravanGoods(now = Date.now()): { name: string; goods: Good[] } {
  const { slot } = caravanState(now); const r = seeded(`car:${slot}`);
  const name = pick(r, CARAVAN_NAMES);
  const pool = [...CARAVAN_POOL]; const goods: Good[] = [];
  for (let i = 0; i < 6 && pool.length; i++) {
    const g = pickWeighted(r, pool, (x) => RARITY_WEIGHT[x[2]]);
    pool.splice(pool.indexOf(g), 1);
    const [kind, id, rarity] = g;
    const stock = kind === "gu" ? 1 : rarity >= 3 ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 5);
    goods.push({ key: `car:${slot}:${kind}:${id}`, kind, id, qty: 1, rarity, stock, price: Math.max(1, Math.round(basePrice(kind, id) * (1.0 + r() * 0.5))) });
  }
  return { name, goods };
}

/** Cổ thành phần sát chiêu thuộc các chuyển `ranks` mà chưa có nguồn riêng (Cổ sinh theo khuôn, mô tả có ghi "Cổ thành phần sát chiêu") */
export function movePartGu(ranks: number[]): string[] {
  return Object.values(GU_GAME).filter((g) => ranks.includes(g.rank) && g.desc.includes("Cổ thành phần sát chiêu") && !GU_PRICE[g.id]).map((g) => g.id).sort();
}

// ── Đấu giá ──
const AUCTION_POOL: [GoodKind, string, number, Rarity][] = [
  ["mat", "jade-rock", 3, 3], ["mat", "eagle-egg", 2, 3], ["mat", "thunder-crown-wolf-blood", 2, 4], ["mat", "beast-soul", 1, 4],
  ["mat", "thunder-crown-wolf-fur", 3, 3],
  ["gu", "bear-strength-gu", 1, 3], ["gu", "nine-leaf-vitality-grass", 1, 3], ["gu", "moonglow-gu", 1, 4], ["gu", "four-flavors-liquor-worm", 1, 5],
  ["gu", "water-drill-gu", 1, 4], ["gu", "brown-bear-strength-gu", 1, 4], ["gu", "spiral-bone-spear-gu", 1, 4], ["gu", "star-arrow-gu", 1, 4],
  ["recipe", "four-flavors", 1, 5], ["recipe", "moonglow", 1, 3], ["recipe", "water-drill", 1, 3], ["recipe", "brown-bear", 1, 3],
  ["recipe", "spiral-bone", 1, 3], ["recipe", "star-arrow", 1, 3],
  ["gu", "wolf-enslave-gu-2", 1, 4], ["gu", "wolf-enslave-gu-3", 1, 5],
  ["gu", "white-jade-gu", 1, 4], ["gu", "sky-canopy-gu", 1, 5], ["recipe", "white-jade", 1, 3],
  // chiêu thư nhị chuyển trở lên; tên nguyên tác hiếm nhất
  ...KILLER_MOVES.filter((m) => m.bookPrice && m.minRank >= 2).map((m): [GoodKind, string, number, Rarity] => ["item", bookId(m.id), 1, m.canon === "nguyen-tac" ? 5 : 4]),
];
export const auctionSession = (now = Date.now()) => Math.floor(now / AUCTION_SESSION_MS);
export interface Lot extends Good { start: number; npcMax: number; endsAt: number }
export function auctionLots(session: number): Lot[] {
  const r = seeded(`auc:${session}`); const lots: Lot[] = [];
  // Cổ ngũ chuyển thành phần sát chiêu: mỗi phiên chỉ một con có thể lên sàn (luân phiên), cực hiếm
  const ngu = movePartGu([5]);
  const pool: typeof AUCTION_POOL = [...AUCTION_POOL, ...(ngu.length ? [["gu", ngu[session % ngu.length], 1, 5] as (typeof AUCTION_POOL)[number]] : [])];
  for (let i = 0; i < 3 && pool.length; i++) {
    const g = pickWeighted(r, pool, (x) => RARITY_WEIGHT[x[3]] + 0.5);
    pool.splice(pool.indexOf(g), 1);
    const [kind, id, qty, rarity] = g;
    const value = basePrice(kind, id) * qty;
    const start = Math.max(5, Math.round(value * 0.6));
    lots.push({ key: `auc:${session}:${i}`, kind, id, qty, rarity, price: start, start,
      npcMax: Math.round(value * (0.9 + r() * 0.8)), endsAt: (session + 1) * AUCTION_SESSION_MS });
  }
  return lots;
}
/** Giá cao nhất của khách khác lúc `now` (tăng dần theo thời gian, đuổi theo giá của ta nếu còn trong khả năng) */
export function npcBid(lot: Lot, mine: number, now = Date.now()) {
  const t = Math.max(0, Math.min(1, 1 - (lot.endsAt - now) / AUCTION_SESSION_MS));
  let b = Math.round(lot.start + (lot.npcMax - lot.start) * Math.pow(t, 1.6) * 0.85);
  if (mine > 0 && mine < lot.npcMax) b = Math.max(b, Math.min(lot.npcMax, Math.round(mine * (1 + AUCTION_MIN_STEP))));
  return Math.min(b, lot.npcMax);
}
export const minBid = (lot: Lot, mine: number, now = Date.now()) =>
  Math.max(lot.start, Math.ceil(Math.max(npcBid(lot, mine, now), mine) * (1 + AUCTION_MIN_STEP)));

// ── đột biến kho người chơi ──
const log = (p: Progress, m: string) => { p.log.unshift(m); if (p.log.length > LOG_MAX) p.log.length = LOG_MAX; };
const clone = (p: Progress): Progress => {
  const n = cloneGuState(p);
  return { ...n, materials: { ...p.materials }, knownRecipes: [...p.knownRecipes],
    trade: { ...p.trade, bought: { ...p.trade.bought }, bids: { ...p.trade.bids }, sold: { ...p.trade.sold }, listings: [...p.trade.listings] } };
};
function grant(p: Progress, g: Good, times: number) {
  const n = g.qty * times;
  if (g.kind === "item") p.items[g.id] = (p.items[g.id] ?? 0) + n;
  else if (g.kind === "mat") p.materials[g.id] = (p.materials[g.id] ?? 0) + n;
  else if (g.kind === "gu") for (let i = 0; i < n; i++) p.gu.push(newGu(g.id, "mua", p.rank));
  else {
    if (!p.knownRecipes.includes(g.id)) p.knownRecipes.push(g.id);
    if (p.recipeGaps?.[g.id]) { p.recipeGaps = { ...p.recipeGaps }; delete p.recipeGaps[g.id]; } // mua bản đầy đủ thay bản tàn
  }
}
export const boughtOf = (p: Progress, key: string) => p.trade.bought[key] ?? 0;
export const leftOf = (p: Progress, g: Good) => (g.stock == null ? Infinity : g.stock - boughtOf(p, g.key));

export function buyGood(p: Progress, g: Good, times = 1): Progress {
  const cost = g.price * times;
  if (p.nguyenThach < cost || leftOf(p, g) < times) return p;
  if (g.kind === "recipe" && p.knownRecipes.includes(g.id) && !p.recipeGaps?.[g.id]?.length) return p;
  const next = clone(p);
  next.nguyenThach -= cost;
  if (g.stock != null) next.trade.bought[g.key] = boughtOf(next, g.key) + times;
  grant(next, g, times);
  log(next, `Mua ${goodName(g.kind, g.id)}${g.qty * times > 1 ? ` ×${g.qty * times}` : ""}: −${cost} nguyên thạch.${g.kind === "gu" ? " Cần luyện hóa trước khi dùng." : ""}`);
  return next;
}

/** Đặt giá: trừ nguyên thạch ngay (giữ cọc), hoàn lại phần chênh với giá cũ */
export function placeBid(p: Progress, lot: Lot, amount: number, now = Date.now()): Progress {
  const mine = p.trade.bids[lot.key] ?? 0;
  if (now >= lot.endsAt || amount < minBid(lot, mine, now) || p.nguyenThach < amount - mine) return p;
  const next = clone(p);
  next.nguyenThach -= amount - mine;
  next.trade.bids[lot.key] = amount;
  next.trade.auctionSession = auctionSession(lot.endsAt - 1);
  return next;
}

/** Chốt phiên đấu giá đã kết thúc (gọi trong tick). Ta thắng nếu giá ta > giá tối đa của khách khác. */
export function settleAuctions(p: Progress, now = Date.now()) {
  const sess = p.trade.auctionSession;
  if (sess == null || sess >= auctionSession(now) || !Object.keys(p.trade.bids).length) return;
  const lots = auctionLots(sess);
  for (const [key, bid] of Object.entries(p.trade.bids)) {
    const lot = lots.find((l) => l.key === key);
    if (!lot) { p.nguyenThach += bid; continue; }
    if (bid > lot.npcMax) {
      grant(p, lot, 1);
      log(p, `Đấu giá: thắng ${goodName(lot.kind, lot.id)}${lot.qty > 1 ? ` ×${lot.qty}` : ""} với ${bid} nguyên thạch.`);
    } else {
      p.nguyenThach += bid;
      log(p, `Đấu giá: ${goodName(lot.kind, lot.id)} về tay người khác (${npcBid(lot, bid, lot.endsAt)} nguyên thạch). Hoàn lại ${bid}.`);
    }
  }
  p.trade.bids = {};
  p.trade.auctionSession = null;
}

/** Dọn số đã mua của các khung giờ đã qua để save không phình */
export function pruneBought(p: Progress, now = Date.now()) {
  const rot = `rot:${rotateSlot(now)}:`, car = `car:${caravanSlot(now)}:`;
  for (const k of Object.keys(p.trade.bought)) if (!k.startsWith(rot) && !k.startsWith(car)) delete p.trade.bought[k];
  const today = `${dayKey(now)}|`;
  for (const k of Object.keys(p.trade.sold ?? {})) if (!k.startsWith(today)) delete p.trade.sold[k];
}

// ── Bán cho chợ ──
/** Chợ thu mua ~40% giá gốc × giá hôm nay (0.8–1.25) → luôn thấp hơn giá mua thấp nhất (80%) */
export const SELL_RATIO = 0.4;
/** Mỗi ngày chợ chỉ thu một số lượng cho mỗi loại (giữ giá, tránh xả hàng) */
export const SELL_DAILY_CAP: Record<GoodKind, number> = { item: 20, mat: 20, gu: 3, recipe: 0 };

/** Giá trị một con Cổ cụ thể: theo độ bền; Cổ chưa luyện hóa (người mua tự luyện) có giá hơn chút */
export const guValue = (g: GuInstance) => basePrice("gu", g.defId) * (g.refined ? Math.max(0.1, g.durability / 100) : 1.1);

/** Giá mua rẻ nhất có thể của một món ở bất kỳ chợ nào (giá gốc × 0.8) — giá bán luôn thấp hơn mức này để không mua đi bán lại kiếm lời */
function buyFloor(kind: GoodKind, id: string) {
  let f = basePrice(kind, id);
  if (kind === "gu") for (const a of [...LOCAL_AREAS, DEFAULT_AREA]) for (const g of a.shop.gu) if (g.id === id) f = Math.min(f, g.price);
  return f * 0.8;
}
export function sellPrice(kind: GoodKind, id: string, now = Date.now(), g?: GuInstance) {
  const base = g ? guValue(g) : basePrice(kind, id);
  // hàng quá rẻ (giá mua 1) → 0: chợ không thu
  return Math.max(0, Math.round(Math.min(base * SELL_RATIO * dailyFactor(id, now), buyFloor(kind, id) * 0.7)));
}
const soldKey = (kind: GoodKind, id: string, now: number) => `${dayKey(now)}|${kind}|${id}`;
export const sellLeftToday = (p: Progress, kind: GoodKind, id: string, now = Date.now()) =>
  Math.max(0, SELL_DAILY_CAP[kind] - ((p.trade.sold ?? {})[soldKey(kind, id, now)] ?? 0));

/** Cổ bán được: không phải bản mệnh, không đang luyện hóa, không ký gửi */
export const guSellable = (p: Progress, g: GuInstance) => !g.vital && !(p.activity === "luyen-hoa" && p.refiningUid === g.uid);

/** Bán vật phẩm / vật liệu (qty) hoặc một con Cổ (uid) cho chợ */
export function sellGood(p: Progress, kind: "item" | "mat" | "gu", id: string, qty = 1, uid?: string, now = Date.now()): Progress {
  const left = sellLeftToday(p, kind, id, now);
  if (left <= 0 || (kind !== "gu" && sellPrice(kind, id, now) <= 0)) return p;
  const next = clone(p);
  let earned = 0, n = 0;
  if (kind === "gu") {
    const g = next.gu.find((x) => x.uid === uid && x.defId === id);
    if (!g || !guSellable(next, g)) return p;
    earned = sellPrice("gu", id, now, g); n = 1;
    next.gu = next.gu.filter((x) => x.uid !== g.uid);
  } else {
    const bag = kind === "item" ? next.items : next.materials;
    n = Math.min(qty, bag[id] ?? 0, left);
    if (n <= 0) return p;
    bag[id] -= n;
    earned = sellPrice(kind, id, now) * n;
  }
  next.trade.sold[soldKey(kind, id, now)] = (next.trade.sold[soldKey(kind, id, now)] ?? 0) + n;
  next.nguyenThach += earned;
  log(next, `Bán ${goodName(kind, id)}${n > 1 ? ` ×${n}` : ""} cho chợ: +${earned} nguyên thạch.`);
  return next;
}

// ── Ký gửi đấu giá ──
export const CONSIGN_MAX = 3;            // số món ký gửi cùng lúc
export const CONSIGN_FEE = 0.1;          // phí sàn khi bán được
export const CONSIGN_LIST_FEE = 0.02;    // phí ký gửi (không hoàn)
export const CONSIGN_MIN = 0.6, CONSIGN_MAX_RESERVE = 1.5; // giá sàn: 60%–150% giá trị
export const CONSIGN_MIN_VALUE = 40;     // đồ có giá trị từ đây (hoặc Cổ ≥ nhị chuyển / Cổ phương) mới được ký gửi

export function consignValue(kind: GoodKind, id: string, qty = 1, g?: GuInstance) {
  return Math.round((g ? guValue(g) : basePrice(kind, id)) * qty);
}
export function consignable(kind: GoodKind, id: string) {
  if (kind === "recipe") return true;
  if (kind === "gu") return (GU_GAME[id]?.rank ?? 1) >= 2 || basePrice("gu", id) >= CONSIGN_MIN_VALUE;
  return basePrice(kind, id) >= CONSIGN_MIN_VALUE / 2;   // tính theo lô: món ≥ 20 thì lô vài món đủ đáng đấu giá
}
/** Phiên kết thúc của món ký gửi: cuối phiên hiện tại, hoặc phiên sau nếu còn dưới 2 phút */
export function consignEndsAt(now = Date.now()) {
  const end = (auctionSession(now) + 1) * AUCTION_SESSION_MS;
  return end - now < 2 * 60 * 1000 ? end + AUCTION_SESSION_MS : end;
}

export function consign(p: Progress, kind: GoodKind, id: string, qty: number, reserve: number, uid?: string, now = Date.now()): Progress {
  if (!consignable(kind, id) || (p.trade.listings ?? []).length >= CONSIGN_MAX) return p;
  const next = clone(p);
  let g: GuInstance | undefined;
  if (kind === "gu") {
    g = next.gu.find((x) => x.uid === uid && x.defId === id);
    if (!g || !guSellable(next, g)) return p;
    next.gu = next.gu.filter((x) => x.uid !== g!.uid); qty = 1;
  } else if (kind === "recipe") {
    if (!next.knownRecipes.includes(id) || next.recipeGaps?.[id]?.length) return p; // cổ phương tàn không ký gửi được
    next.knownRecipes = next.knownRecipes.filter((r) => r !== id); qty = 1;
  } else {
    const bag = kind === "item" ? next.items : next.materials;
    if ((bag[id] ?? 0) < qty || qty < 1) return p;
    bag[id] -= qty;
  }
  const value = consignValue(kind, id, qty, g);
  const res = Math.round(Math.min(value * CONSIGN_MAX_RESERVE, Math.max(value * CONSIGN_MIN, reserve)));
  const fee = Math.max(1, Math.round(value * CONSIGN_LIST_FEE));
  if (next.nguyenThach < fee) return p;
  next.nguyenThach -= fee;
  const l: Listing = { uid: `${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`, kind, id, qty, gu: g, value, reserve: res, createdAt: now, endsAt: consignEndsAt(now) };
  next.trade.listings.push(l);
  log(next, `Ký gửi ${goodName(kind, id)}${qty > 1 ? ` ×${qty}` : ""} lên sàn đấu giá, giá sàn ${res} (phí ${fee}).`);
  return next;
}

function returnListing(p: Progress, l: Listing) {
  if (l.kind === "gu" && l.gu) p.gu.push(l.gu);
  else if (l.kind === "recipe") { if (!p.knownRecipes.includes(l.id)) p.knownRecipes.push(l.id); }
  else if (l.kind === "item") p.items[l.id] = (p.items[l.id] ?? 0) + l.qty;
  else p.materials[l.id] = (p.materials[l.id] ?? 0) + l.qty;
}
/** Rút lại món ký gửi trước khi phiên kết thúc (mất phí ký gửi) */
export function cancelListing(p: Progress, uid: string, now = Date.now()): Progress {
  const l = (p.trade.listings ?? []).find((x) => x.uid === uid);
  if (!l || now >= l.endsAt) return p;
  const next = clone(p);
  next.trade.listings = next.trade.listings.filter((x) => x.uid !== uid);
  returnListing(next, l);
  log(next, `Rút ${goodName(l.kind, l.id)} khỏi sàn đấu giá.`);
  return next;
}
/** Giá khách NPC trả cao nhất cho món ký gửi: 70%–160% giá trị, đồ hiếm biên độ rộng hơn (tạm thời — sau thay bằng người chơi thật) */
export function listingBestBid(l: Listing) {
  const r = seeded(`lst:${l.uid}`);
  const spread = l.kind === "recipe" || (l.kind === "gu" && (GU_GAME[l.id]?.rank ?? 1) >= 2) ? 1.1 : 0.9;
  return Math.round(l.value * (0.7 + r() * spread));
}
/** Chốt các món ký gửi đã hết phiên (đột biến p, gọi trong tick) */
export function settleListings(p: Progress, now = Date.now()) {
  if (!p.trade.listings?.length || !p.trade.listings.some((l) => now >= l.endsAt)) return;
  p.items = { ...p.items }; p.materials = { ...p.materials }; p.gu = [...p.gu]; p.knownRecipes = [...p.knownRecipes];
  const keep: Listing[] = [];
  for (const l of p.trade.listings) {
    if (now < l.endsAt) { keep.push(l); continue; }
    const bid = listingBestBid(l);
    if (bid >= l.reserve) {
      const got = Math.floor(bid * (1 - CONSIGN_FEE));
      p.nguyenThach += got;
      log(p, `Đấu giá: ${goodName(l.kind, l.id)}${l.qty > 1 ? ` ×${l.qty}` : ""} bán được ${bid} — nhận ${got} sau phí sàn.`);
    } else {
      returnListing(p, l);
      log(p, `Đấu giá: ${goodName(l.kind, l.id)} không ai trả tới giá sàn ${l.reserve} (cao nhất ${bid}). Đã trả về túi.`);
    }
  }
  p.trade = { ...p.trade, listings: keep };
}

// ── Cách tìm vật phẩm (popup khi thiếu) ──
export type SourceKind = "cho" | "cho-luan-phien" | "thuong-doan" | "dau-gia" | "tham-hiem" | "nhiem-vu" | "cay" | "hop-luyen" | "hoc-duong";
export interface Source { kind: SourceKind; text: string }

export function findSources(c: Character, kind: GoodKind, id: string): Source[] {
  const out: Source[] = [];
  const area = areaOfFaction(c.factionId);
  const inFixed = marketFixed(c).find((g) => g.kind === kind && g.id === id);
  if (inFixed) out.push({ kind: "cho", text: `Chợ ${area.name} bán thường xuyên, hôm nay ◆${inFixed.price}.` });
  if (ROTATE_POOL.some(([k, i]) => k === kind && i === id)) out.push({ kind: "cho-luan-phien", text: "Thỉnh thoảng có ở quầy hàng luân phiên của chợ (đổi mỗi 5 phút)." });
  if (CARAVAN_POOL.some(([k, i]) => k === kind && i === id)) out.push({ kind: "thuong-doan", text: "Thương đoàn có thể mang tới (ghé mỗi giờ, ở lại 20 phút)." });
  if (AUCTION_POOL.some(([k, i]) => k === kind && i === id)) out.push({ kind: "dau-gia", text: "Có lúc lên sàn đấu giá (mỗi phiên 10 phút)." });
  const zones = zonesOf(areaKeyOf(c));
  const names = (zs: ExploreZone[]) => zs.map((z) => z.name).join(", ");
  const forageZ = zones.filter((z) => kind === "item" && z.forage[id]);
  if (forageZ.length) out.push({ kind: "tham-hiem", text: `Thám hiểm (Hái lượm): ${names(forageZ)}.` });
  if (kind === "item" && id === "sinh-co-diep") {
    out.push({ kind: "tham-hiem", text: "Thám hiểm: sự kiện Bụi cỏ sinh cơ." });
    out.push({ kind: "cay", text: "Nuôi Cửu Diệp Sinh Cơ Thảo: mọc 1 lá mỗi 4 giờ." });
  }
  if (kind === "item" && id === "hau-nhi-tuu") out.push({ kind: "tham-hiem", text: "Thám hiểm: sự kiện Rượu khỉ (chọn Trộm rượu)." });
  if (kind === "item" && id === "thit-thu") out.push({ kind: "tham-hiem", text: "Thám hiểm: thắng dã thú khi gặp sự kiện Gặp dã thú." });
  if (kind === "item" && (id.startsWith("chan-truyen-") || id.startsWith("mong-canh-"))) out.push({ kind: "nhiem-vu", text: "Phần thưởng bí cảnh (sắp mở)." });
  if (kind === "item" && id.startsWith("bi-phap-tron-")) out.push({ kind: "nhiem-vu", text: "Phần thưởng bí cảnh và nhiệm vụ khó (sắp mở)." });
  if (kind === "item" && id.startsWith("ct-")) out.push({ kind: "tham-hiem", text: "Thám hiểm: hiếm khi nhặt được trên thi thể Cổ Sư hoặc di vật trong hang tối (chiêu hợp cảnh giới)." });
  if (kind === "mat") {
    const gz = zones.filter((z) => z.gather[id]);
    if (gz.length) out.push({ kind: "tham-hiem", text: `Thám hiểm (Nhặt vật liệu): ${names(gz)}.` });
    const beasts = Object.entries(BEAST_LOOT).filter(([, d]) => d.some((x) => x.id === id)).map(([e]) => e);
    for (const e of beasts) {
      const bz = zones.filter((z) => z.beasts[e]);
      const en = ENEMIES.find((x) => x.id === e)?.name ?? e;
      out.push({ kind: "tham-hiem", text: `Thám hiểm: đánh bại ${en}${bz.length ? ` (${names(bz)})` : " (không có ở khu vực của ngươi)"}.` });
    }
  }
  if (kind === "mat" && id === "frenzy-needle-bee-hives") out.push({ kind: "tham-hiem", text: "Thám hiểm: sự kiện Tổ ong Cuồng Châm." });
  const guZ = zones.filter((z) => kind === "gu" && z.wildGu.includes(id));
  if (guZ.length) out.push({ kind: "tham-hiem", text: `Thám hiểm (Cổ hoang): ${names(guZ)}.` });
  if (kind === "recipe") {
    const vital = Object.entries(VITAL_UPGRADE).find(([, r]) => r === id)?.[0];
    if (vital) out.push({ kind: "hoc-duong", text: `Học đường trao khi ngươi đạt nhị chuyển, nếu bản mệnh Cổ là ${GU_GAME[vital].name}.` });
  }
  if (kind === "gu" && RECIPES.some((r) => r.result === id)) out.push({ kind: "hop-luyen", text: "Hợp luyện từ Cổ khác (cần Cổ phương)." });
  if (out.some((s) => ["cho", "cho-luan-phien", "thuong-doan", "dau-gia"].includes(s.kind)))
    out.push({ kind: "nhiem-vu", text: "Thiếu nguyên thạch? Làm nhiệm vụ ở bảng Nhiệm vụ để kiếm thêm." });
  return out;
}
