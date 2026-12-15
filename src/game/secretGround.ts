// Bí địa gia tộc: hầm Cổ (lệnh bài), Tàng phương thất (chép Cổ phương), lượt vào. Hàm thuần: nhận Progress / now, trả bản mới.
// Nguyên tuyền: game/spring.ts. Số liệu: data/secretGround.ts.
import { CAVE_PER_WEEK, CAVE_R4_PER_WEEK, CAVE_R4_VALUE, CAVE_VALUE, ELDER_RANK, RECIPE_R4_MIN_PRICE, RECIPE_VIEW_MIN, SECRET_PASS_COST, SECRET_PASS_MS } from "../data/secretGround";
import { GU_GAME, RECIPES, type RecipeDef } from "../data/guGame";
import { SIGNATURE_GU } from "../data/tide";
import { newGu } from "./guSystem";
import { basePrice, seeded } from "./trade";
import { weekKey } from "./clanVault";
import type { Character, Progress } from "./types";

const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };
export const isElder = (p: Progress) => p.rank >= ELDER_RANK;

// ── Hầm Cổ ──
/** Cổ nguyên tác (bỏ Cổ chỉ có ở wiki Cổ Tiên Lộ, chưa rõ công dụng) thuộc chuyển `rank`, giá trị trong khoảng */
function cavePool(rank: number, [lo, hi]: [number, number]) {
  return Object.keys(GU_GAME).filter((id) => {
    const v = basePrice("gu", id);
    return GU_GAME[id].rank === rank && v >= lo && v <= hi && !SIGNATURE_GU.includes(id) && !GU_GAME[id].desc.includes("Cổ Tiên Lộ");
  }).sort();
}
function pick(pool: string[], n: number, key: string) {
  const r = seeded(key);
  const out: string[] = [];
  while (out.length < Math.min(n, pool.length)) { const id = pool[Math.floor(r() * pool.length)]; if (!out.includes(id)) out.push(id); }
  return out;
}
/** Cổ bày trong hầm tuần này (cùng tuần thì như nhau): Cổ tam chuyển, thêm suất tứ chuyển cho trưởng lão */
export function caveGu(p: Progress | null, now = Date.now()): string[] {
  const w = weekKey(now);
  const r3 = pick(cavePool(3, CAVE_VALUE), CAVE_PER_WEEK, `ham-co:${w}`);
  return p && isElder(p) ? [...r3, ...pick(cavePool(4, CAVE_R4_VALUE), CAVE_R4_PER_WEEK, `ham-co-4:${w}`)] : r3;
}

/** Dùng một lệnh bài xuống hầm chọn một con Cổ */
export function takeFromCave(p: Progress, id: string, now = Date.now()): Progress {
  if (p.clan.tokens < 1 || !caveGu(p, now).includes(id)) return p;
  const next: Progress = { ...p, clan: { ...p.clan, tokens: p.clan.tokens - 1 }, gu: [...p.gu, newGu(id, "mua", p.rank)] };
  log(next, `Dùng lệnh bài đặc cách xuống hầm Cổ, chọn ${GU_GAME[id].name}. Cần luyện hóa trước khi dùng.`);
  return next;
}

// ── Tàng phương thất ──
/** Được vào Tàng phương: trưởng lão, hoặc còn lượt vào */
export const libraryOpen = (p: Progress, now = Date.now()) => isElder(p) || p.secret.passUntil > now;
/** Mua lượt vào Tàng phương (nhất, nhị chuyển) */
export function buyPass(p: Progress, now = Date.now()): Progress {
  if (libraryOpen(p, now) || p.clan.contrib < SECRET_PASS_COST) return p;
  const next: Progress = { ...p, clan: { ...p.clan, contrib: p.clan.contrib - SECRET_PASS_COST }, secret: { ...p.secret, passUntil: now + SECRET_PASS_MS } };
  log(next, `Nộp ${SECRET_PASS_COST} cống hiến, được vào Tàng phương thất ${SECRET_PASS_MS / 60_000} phút.`);
  return next;
}
/** Chuyển cao nhất của Cổ phương được xem */
export const viewRank = (p: Progress) => Math.max(RECIPE_VIEW_MIN, p.rank);
export const recipeKnown = (p: Progress, id: string) => p.knownRecipes.includes(id) && !p.recipeGaps?.[id]?.length;
/** Cổ phương bày trong Tàng phương cho người này (theo chuyển, theo phe: Nguyệt Mang chỉ phe Cổ Nguyệt) */
export const libraryRecipes = (c: Character, p: Progress): RecipeDef[] =>
  RECIPES.filter((r) => r.minRank <= viewRank(p) && (r.id !== "moonglow" || c.factionId === "co-nguyet"));
/** Giá chép một Cổ phương (nguyên thạch hoặc cống hiến) */
export const recipeCost = (r: RecipeDef) => (r.minRank >= 4 ? Math.max(basePrice("recipe", r.id), RECIPE_R4_MIN_PRICE) : basePrice("recipe", r.id));

/** Chép một Cổ phương, trả bằng nguyên thạch hoặc cống hiến */
export function copyRecipe(c: Character, p: Progress, id: string, pay: "stones" | "contrib", now = Date.now()): Progress {
  const r = libraryRecipes(c, p).find((x) => x.id === id);
  if (!r || !libraryOpen(p, now) || recipeKnown(p, id)) return p;
  const cost = recipeCost(r);
  if ((pay === "stones" ? p.nguyenThach : p.clan.contrib) < cost) return p;
  const next: Progress = { ...p, knownRecipes: [...p.knownRecipes.filter((x) => x !== id), id] };
  if (pay === "stones") next.nguyenThach -= cost; else next.clan = { ...p.clan, contrib: p.clan.contrib - cost };
  if (next.recipeGaps?.[id]) { next.recipeGaps = { ...next.recipeGaps }; delete next.recipeGaps[id]; }
  log(next, `Chép Cổ phương ${r.name} ở Tàng phương thất (−${cost} ${pay === "stones" ? "nguyên thạch" : "cống hiến"}).`);
  return next;
}
