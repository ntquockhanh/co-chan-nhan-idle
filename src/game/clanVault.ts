// Kho gia tộc: đổi cống hiến, hầm Cổ (lệnh bài đặc cách), nộp đồ lấy cống hiến. Hàm thuần: nhận Progress / now, trả bản mới.
import { CAVE_PER_WEEK, CAVE_VALUE, DONATE_DAILY_CAP, DONATE_RATIO, R2_PER_WEEK, TIDE_TOKEN_TOP, VAULT_GOODS, WEEK_MS, type VaultGood } from "../data/clanVault";
import { GU_GAME, ITEMS, RECIPES } from "../data/guGame";
import { LOOT_BY_ID } from "../data/exploreLoot";
import { SIGNATURE_GU } from "../data/tide";
import { addContrib } from "./contrib";
import { hasVital, newGu } from "./guSystem";
import { basePrice, guValue, seeded } from "./trade";
import type { Character, Progress } from "./types";

const LOG_MAX = 40;
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, LOG_MAX); };
export const weekKey = (now = Date.now()) => Math.floor(now / WEEK_MS);
const dayKey = (now: number) => new Date(now).toDateString();
const clone = (p: Progress): Progress => ({ ...p, clan: { ...p.clan, bought: { ...p.clan.bought }, donated: { ...p.clan.donated } } });

export const goodName = (g: VaultGood) =>
  g.kind === "gu" ? GU_GAME[g.id].name : g.kind === "recipe" ? `Cổ phương ${RECIPES.find((r) => r.id === g.id)?.name ?? g.id}` : ITEMS[g.id].name;

/** Hàng quầy cống hiến người này đổi được (theo phe) */
export const vaultGoods = (c: Character) => VAULT_GOODS.filter((g) => !g.faction || g.faction === c.factionId);

/** Còn đổi được bao nhiêu lần (Infinity = không giới hạn) */
export function goodLeft(p: Progress, g: VaultGood, now = Date.now()): number {
  if (g.kind === "recipe" && p.knownRecipes.includes(g.id) && !p.recipeGaps?.[g.id]?.length) return 0;
  if (g.limit === "once") return p.clan.bought[`once:${g.kind}:${g.id}`] ? 0 : 1;
  if (g.limit === "r2") return Math.max(0, R2_PER_WEEK - (p.clan.bought[`r2:${weekKey(now)}`] ?? 0));
  return Infinity;
}

/** Món rẻ nhất còn đổi được (để biết kho mở hay còn thiếu bao nhiêu) */
export function cheapestCost(c: Character, p: Progress, now = Date.now()) {
  const costs = vaultGoods(c).filter((g) => goodLeft(p, g, now) > 0).map((g) => g.cost);
  return costs.length ? Math.min(...costs) : Infinity;
}

/** Lý do được vào kho: chọn Cổ thưởng (chưa có bản mệnh), có lệnh bài, đủ cống hiến đổi một món; null = kho khoá */
export type VaultAccess = "thuong" | "lenh-bai" | "cong-hien" | null;
export function vaultAccess(c: Character, p: Progress, now = Date.now()): VaultAccess {
  if (!hasVital(p)) return "thuong";
  if (p.clan.tokens > 0) return "lenh-bai";
  if (p.clan.contrib >= cheapestCost(c, p, now)) return "cong-hien";
  return null;
}

/** Đổi một món ở quầy cống hiến */
export function exchangeGood(c: Character, p: Progress, g: VaultGood, now = Date.now()): Progress {
  if (!vaultGoods(c).includes(g) || SIGNATURE_GU.includes(g.id) || p.clan.contrib < g.cost || goodLeft(p, g, now) < 1) return p;
  const next = clone(p);
  next.clan.contrib -= g.cost;
  if (g.limit === "once") next.clan.bought[`once:${g.kind}:${g.id}`] = 1;
  if (g.limit === "r2") {
    const k = `r2:${weekKey(now)}`;
    for (const x of Object.keys(next.clan.bought)) if (x.startsWith("r2:") && x !== k) delete next.clan.bought[x];
    next.clan.bought[k] = (next.clan.bought[k] ?? 0) + 1;
  }
  if (g.kind === "gu") next.gu = [...next.gu, newGu(g.id, "mua", next.rank)];
  else if (g.kind === "item") next.items = { ...next.items, [g.id]: (next.items[g.id] ?? 0) + 1 };
  else {
    next.knownRecipes = [...next.knownRecipes.filter((x) => x !== g.id), g.id];
    if (next.recipeGaps?.[g.id]) { next.recipeGaps = { ...next.recipeGaps }; delete next.recipeGaps[g.id]; }
  }
  log(next, `Kho gia tộc: đổi ${goodName(g)}, −${g.cost} cống hiến.${g.kind === "gu" ? " Cần luyện hóa trước khi dùng." : ""}`);
  return next;
}

// ── Hầm Cổ (lệnh bài đặc cách) ──
/** Cổ tam chuyển bày trong hầm tuần này (cùng tuần thì như nhau) */
export function caveGu(now = Date.now()): string[] {
  const pool = Object.keys(GU_GAME).filter((id) => {
    const v = basePrice("gu", id);
    // bỏ Cổ chỉ có ở wiki Cổ Tiên Lộ (chưa rõ trong nguyên tác)
    return GU_GAME[id].rank === 3 && v >= CAVE_VALUE[0] && v <= CAVE_VALUE[1] && !SIGNATURE_GU.includes(id) && !GU_GAME[id].desc.includes("Cổ Tiên Lộ");
  }).sort();
  const r = seeded(`ham-co:${weekKey(now)}`);
  const out: string[] = [];
  while (out.length < Math.min(CAVE_PER_WEEK, pool.length)) {
    const id = pool[Math.floor(r() * pool.length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** Dùng một lệnh bài xuống hầm chọn một con Cổ */
export function takeFromCave(p: Progress, id: string, now = Date.now()): Progress {
  if (p.clan.tokens < 1 || !caveGu(now).includes(id)) return p;
  const next = clone(p);
  next.clan.tokens -= 1;
  next.gu = [...next.gu, newGu(id, "mua", next.rank)];
  log(next, `Dùng lệnh bài đặc cách xuống hầm Cổ, chọn ${GU_GAME[id].name}. Cần luyện hóa trước khi dùng.`);
  return next;
}

// ── Nộp cho tộc lấy cống hiến ──
const donatedKey = (kind: "gu" | "mat", id: string, now: number) => `${dayKey(now)}|${kind}|${id}`;
export const donateLeftToday = (p: Progress, kind: "gu" | "mat", id: string, now = Date.now()) =>
  Math.max(0, DONATE_DAILY_CAP[kind] - (p.clan.donated[donatedKey(kind, id, now)] ?? 0));

/** Cống hiến nhận được khi nộp: một con Cổ cụ thể (theo độ bền) hoặc một đơn vị vật liệu */
export function donateValue(kind: "gu" | "mat", id: string, p?: Progress, uid?: string) {
  if (kind === "gu") { const g = p?.gu.find((x) => x.uid === uid); return g ? Math.floor(guValue(g) * DONATE_RATIO) : 0; }
  return Math.floor(basePrice("mat", id) * DONATE_RATIO);
}

/** Cổ nộp được: không phải bản mệnh, không đang luyện hóa */
export const guDonatable = (p: Progress, uid: string) => {
  const g = p.gu.find((x) => x.uid === uid);
  return !!g && !g.vital && !(p.activity === "luyen-hoa" && p.refiningUid === uid);
};

/** Nộp vật liệu (qty) hoặc một con Cổ (uid) cho tộc */
export function donate(p: Progress, kind: "gu" | "mat", id: string, qty = 1, uid?: string, now = Date.now()): Progress {
  const n = kind === "gu" ? 1 : Math.min(qty, p.materials[id] ?? 0, donateLeftToday(p, kind, id, now));
  if (n < 1 || donateLeftToday(p, kind, id, now) < 1) return p;
  if (kind === "gu" && (!uid || !guDonatable(p, uid) || p.gu.find((g) => g.uid === uid)!.defId !== id)) return p;
  const each = donateValue(kind, id, p, uid);
  if (each <= 0) return p;
  const next = clone(p);
  const today = `${dayKey(now)}|`;
  for (const k of Object.keys(next.clan.donated)) if (!k.startsWith(today)) delete next.clan.donated[k];
  next.clan.donated[donatedKey(kind, id, now)] = (next.clan.donated[donatedKey(kind, id, now)] ?? 0) + n;
  if (kind === "gu") next.gu = next.gu.filter((g) => g.uid !== uid);
  else next.materials = { ...next.materials, [id]: next.materials[id] - n };
  const got = addContrib(next, each * n);
  const name = kind === "gu" ? GU_GAME[id].name : LOOT_BY_ID[id]?.name ?? id;
  log(next, `Nộp ${name}${n > 1 ? ` ×${n}` : ""} cho tộc: +${each * n} cống hiến.${got ? ` Gia tộc ban ${got} lệnh bài đặc cách.` : ""}`);
  return next;
}

// ── Lệnh bài từ bảng công trạng Lang triều ──
/** Tổ đứng hạng `rank` (0 = nhất) của đợt `cycleId` nhận lệnh bài; mỗi đợt một lần */
export function claimTideToken(p: Progress, cycleId: string, rank: number): Progress {
  const key = `token:${cycleId}`;
  if (rank < 0 || rank >= TIDE_TOKEN_TOP || p.tide.applied.includes(key)) return p;
  const next = clone(p);
  next.clan.tokens += 1;
  next.tide = { ...next.tide, applied: [...next.tide.applied, key] };
  log(next, `Tổ đứng hạng ${rank + 1} bảng công trạng lang triều: gia tộc ban một lệnh bài đặc cách.`);
  return next;
}
