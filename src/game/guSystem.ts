/**
 * Hệ thống Cổ: luyện hóa, nuôi (độ no), độ bền, chiến đấu, hợp luyện.
 *
 * Luật (chốt với chủ dự án):
 *  - Mỗi Cổ có thanh ĐỘ NO (0–100): tụt theo thời gian, về 0 → Cổ chết.
 *  - Mỗi Cổ có thanh ĐỘ BỀN (0–100): Cổ chiến đấu mỗi lần dùng mất độ bền; độ bền càng thấp hiệu quả càng thấp;
 *    về 0 → Cổ bị phá hủy.
 *  - Không khiếu không giới hạn số Cổ.
 *  - Hợp luyện bằng mini game, tỉ lệ thành công tối đa 90%.
 * Luật game tự thêm (chỉnh ở hằng số dưới): độ bền tự hồi chậm khi Cổ được ăn no; ý chí Cổ hồi lại khi ngừng luyện hóa;
 * bản mệnh Cổ chết → phản phệ.
 */
import { gainPathXp } from "./paths";
import { fieldBonus } from "./killerMoves";
import { takeForUse } from "./home";
import { XP_FEED, XP_REFINE } from "../data/pathTraits";
import { GU_GAME, ITEMS, RECIPES, VITAL_START_FOOD, VITAL_UPGRADE, type GuGameDef, type RecipeDef } from "../data/guGame";
import type { GuInstance, Progress } from "./types";
import { mainQuestEvent } from "./mainQuestEvents";

export const DAY = 86400;                 // độ no tính theo ngày thực
export const DURABILITY_REGEN_PER_HOUR = 10; // game: hồi 10 độ bền / giờ khi no ≥ 50
export const WILL_REGEN_RATIO = 0.001;    // game: ý chí hồi 0,1% / giây khi không bị luyện hóa
/** Game (người chơi chốt 2026-12-20): Cổ hoang hồi ý chí chậm hơn (¼ mức thường, đầy lại sau ~67 phút) để luyện hóa ngắt quãng không mất trắng */
export const WILD_WILL_REGEN_RATIO = 0.00025;
export const WILD_GU_CHANCE = 0.03;       // mỗi lượt thám hiểm
export const FORAGE_CHANCE = 0.4;         // mỗi lượt thám hiểm tìm được thức ăn
const SOURCE_WILL: Record<GuInstance["source"], number> = { "hoc-duong": 1, mua: 1.2, hoang: 2, "hop-luyen": 0 };
const LOG_MAX = 40;

const log = (p: Progress, msg: string) => {
  p.log.unshift(msg);
  if (p.log.length > LOG_MAX) p.log.length = LOG_MAX;
};

export const defOf = (g: GuInstance): GuGameDef => GU_GAME[g.defId];

/** Hiệu quả theo độ bền: 100 → 100%, 0 → 30% */
export const effectiveness = (g: GuInstance) => 0.3 + 0.7 * (g.durability / 100);

/** Có luyện hóa được Cổ này không (Cổ cao hơn mình từ 2 chuyển trở lên thì không) */
export const canRefine = (def: GuGameDef, playerRank: number) => def.rank <= playerRank + 1;

export function newGu(defId: string, source: GuInstance["source"], playerRank: number, vital = false): GuInstance {
  const def = GU_GAME[defId];
  const gap = Math.max(0, def.rank - playerRank);
  const willMax = Math.round(def.will * SOURCE_WILL[source] * Math.pow(4, gap));
  const refined = source === "hop-luyen";
  return {
    uid: `${defId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    defId, source, refined, vital,
    will: refined ? 0 : willMax, willMax,
    satiety: 100, durability: 100,
  };
}

export const hasVital = (p: Progress) => (p.gu ?? []).some((g) => g.vital);

/**
 * Game (người chơi chốt 2026-12-20, tự chế): bản mệnh Cổ đầu tiên chỉ mang một nửa ý chí.
 * Lý do: luyện hóa bản mệnh là cửa đầu tiên của mọi thứ (nuôi Cổ, thám hiểm có Cổ, sát chiêu, nhiệm vụ chính).
 * Ý chí đầy (2.500) gấp ~4,6 lần không khiếu lúc mới (~540 chân nguyên), người mới phải ngồi chờ ~12 phút, nhiều lần cạn chân nguyên
 * và ý chí hồi lại giữa chừng (bản test 16/12). Một nửa ≈ 2,3 lần không khiếu, xong trong ~5 phút, kịp ra núi thám hiểm ngay phiên đầu.
 */
export const VITAL_FIRST_WILL_MULT = 0.5;

/** Nhận bản mệnh Cổ ở Kho gia tộc (kèm thức ăn). Đã có bản mệnh hoặc Cổ không nằm trong danh sách kho thì giữ nguyên. */
export function claimVital(p: Progress, defId: string, choices: string[]): Progress {
  if (hasVital(p) || !choices.includes(defId)) return p;
  const def = GU_GAME[defId];
  const g = newGu(defId, "hoc-duong", p.rank, true);
  g.willMax = Math.round(g.willMax * VITAL_FIRST_WILL_MULT);
  g.will = g.willMax;
  return {
    ...p,
    gu: [...p.gu, g],
    items: { ...p.items, [def.food.item]: (p.items[def.food.item] ?? 0) + VITAL_START_FOOD },
    log: [`Nhận ${def.name} ở Kho gia tộc làm bản mệnh Cổ. Hãy luyện hóa nó ở Nhà → Cổ trùng.`, ...p.log].slice(0, 40),
  };
}

/** Cổ chết / bị phá hủy */
function killGu(p: Progress, g: GuInstance, reason: string) {
  p.gu = p.gu.filter((x) => x.uid !== g.uid);
  if (p.refiningUid === g.uid) p.refiningUid = null;
  const name = defOf(g).name;
  if (g.vital) {
    // phản phệ: chân nguyên cạn, ôn dưỡng tiểu cảnh giới hiện tại mất sạch
    p.chanNguyen = 0;
    p.tuVi = 0;
    p.crack = 0;
    p.hp = (p.hp ?? 0) * 0.3;
    p.injured = true;
    log(p, `Bản mệnh ${name} ${reason}! Phản phệ: chân nguyên cạn kiệt, tu vi tiểu cảnh giới tiêu tán, trọng thương.`);
  } else {
    log(p, `${name} ${reason}.`);
  }
}

/** Cho ăn một bữa; trả về true nếu ăn được */
function eat(p: Progress, g: GuInstance): boolean {
  const f = defOf(g).food;
  if (!takeForUse(p, f.item, f.amount)) return false; // H: ở trong làng thì lấy cả đồ cất ở nhà
  g.satiety = Math.min(100, g.satiety + f.restores);
  mainQuestEvent(p, { type: "feed" });
  gainPathXp(p, defOf(g).path, XP_FEED); // A: nuôi Cổ
  return true;
}

export interface GuTickCtx {
  nurtureMax: number;   // chân nguyên tối đa tiêu mỗi giây khi luyện hóa
  log: boolean;
}

/** Một bước mô phỏng hệ Cổ (đột biến `p`). */
export function tickGu(p: Progress, dt: number, ctx: GuTickCtx) {
  p.gu ??= [];
  p.items ??= {};
  // 1. Luyện hóa
  if (p.activity === "luyen-hoa") {
    const target = p.gu.find((g) => g.uid === p.refiningUid && !g.refined);
    if (!target) {
      p.activity = "nghi";
      p.refiningUid = null;
    } else {
      // sát chiêu ngoài trận (Huyết Ngân Hành): luyện hóa nhanh hơn
      const use = Math.min(ctx.nurtureMax * dt * (1 + fieldBonus(p).refineSpeed), p.chanNguyen, target.will);
      p.chanNguyen -= use;
      target.will -= use;
      if (target.will <= 0.0001) {
        target.will = 0;
        target.refined = true;
        gainPathXp(p, defOf(target).path, XP_REFINE); // A: luyện hóa
        target.satiety = 100;
        target.durability = 100;
        p.refiningUid = null;
        p.activity = "nghi";
        log(p, `Luyện hóa thành công ${defOf(target).name}${target.vital ? " — bản mệnh Cổ đã kết nối sinh mệnh" : ""}.`);
      }
    }
  }

  // 2. Từng con Cổ
  for (const g of [...p.gu]) {
    const def = defOf(g);
    if (!def) continue;
    // Cổ mẹ kết quả theo thời gian (nhóm G)
    if (g.refined && def.util?.brood && g.satiety > 0) {
      g.brood = (g.brood ?? 0) + dt;
      if (g.brood >= def.util.brood.hours * 3600) {
        g.brood = 0;
        p.items[def.util.brood.item] = (p.items[def.util.brood.item] ?? 0) + 1;
        if (ctx.log) log(p, `${def.name} kết được một ${ITEMS[def.util.brood.item].name}.`);
      }
    }
    if (!g.refined) {
      // Cổ chưa luyện hóa tự hút khí trời đất, không cần ăn; ý chí hồi lại khi không bị luyện hóa
      if (!(p.activity === "luyen-hoa" && p.refiningUid === g.uid)) g.will = Math.min(g.willMax, g.will + g.willMax * (g.source === "hoang" ? WILD_WILL_REGEN_RATIO : WILL_REGEN_RATIO) * dt);
      continue;
    }
    g.satiety -= (def.food.drainPerDay * dt) / DAY;
    if (p.autoFeed) while (g.satiety <= 100 - def.food.restores && eat(p, g)) { /* ăn tới khi no */ }
    if (g.satiety <= 0) { killGu(p, g, "chết đói"); continue; }
    if (g.satiety >= 50 && g.durability < 100) g.durability = Math.min(100, g.durability + (DURABILITY_REGEN_PER_HOUR * dt) / 3600);
  }
}

/**
 * Thời gian luyện hóa tự động còn lại (giây): rút `drain` chân nguyên/giây, chân nguyên tự hồi `regen`/giây, bể đang có `pool`.
 * Rút nhanh hơn hồi thì bể cạn sau pool / (drain − regen) giây, sau đó chỉ còn luyện bằng phần chân nguyên hồi lại.
 */
export function refineEtaSeconds(will: number, pool: number, drain: number, regen: number): number {
  if (will <= 0) return 0;
  if (drain <= 0) return Infinity;
  if (drain <= regen) return will / drain;
  const t1 = pool / (drain - regen);
  if (will <= drain * t1) return will / drain;
  return regen > 0 ? t1 + (will - drain * t1) / regen : Infinity;
}

/** Cho ăn thủ công một bữa (bất biến) */
export function feedGu(p: Progress, uid: string): Progress {
  const next = cloneGuState(p);
  const g = next.gu.find((x) => x.uid === uid);
  if (g && g.refined && g.satiety < 100) eat(next, g);
  return next;
}

export function cloneGuState(p: Progress): Progress {
  return { ...p, gu: (p.gu ?? []).map((g) => ({ ...g })), items: { ...(p.items ?? {}) }, log: [...p.log] };
}

/** Bắt đầu luyện hóa một Cổ */
export function startRefining(p: Progress, uid: string): Progress {
  const g = p.gu.find((x) => x.uid === uid);
  if (!g || g.refined) return p;
  const next = cloneGuState(p);
  next.activity = "luyen-hoa";
  next.refiningUid = uid;
  next.exploreTimer = 0;
  log(next, `Bắt đầu luyện hóa ${defOf(g).name}.`);
  return next;
}

// ── Chỉ số từ Cổ ──
export interface GuBonus { hp: number; atk: number; def: number; moonBoost: number; nurture: number; healRegen: number; leafPerHour: number; speed: number }
export function guBonus(p: Progress): GuBonus {
  const b: GuBonus = { hp: 0, atk: 0, def: 0, moonBoost: 0, nurture: 0, healRegen: 0, leafPerHour: 0, speed: 0 };
  // Cổ bị động cùng loại chỉ tính một con (con hiệu quả nhất): hai Bạch Thỉ Cổ không cho sức hai con heo
  const bestPassive = new Map<string, GuInstance>();
  for (const g of p.gu ?? []) {
    if (!g.refined || !defOf(g).passive) continue;
    const cur = bestPassive.get(g.defId);
    if (!cur || effectiveness(g) > effectiveness(cur)) bestPassive.set(g.defId, g);
  }
  for (const g of p.gu ?? []) {
    if (!g.refined) continue;
    const d = defOf(g); const e = effectiveness(g);
    if (d.passive && bestPassive.get(g.defId) === g) {
      b.hp += (d.passive.hp ?? 0) * e; b.atk += (d.passive.atk ?? 0) * e; b.def += (d.passive.def ?? 0) * e;
      b.moonBoost += (d.passive.moonBoost ?? 0) * e;
      b.speed = Math.max(b.speed, (d.passive.speed ?? 0) * e); // Cổ di chuyển không cộng dồn
    }
    if (d.cultivate) b.nurture = Math.max(b.nurture, d.cultivate.nurture * e); // không cộng dồn Tửu Trùng
    if (d.heal) { b.healRegen = Math.max(b.healRegen, d.heal.regen * e); b.leafPerHour += d.heal.leafPerHour * e; }
  }
  return b;
}

/** Cổ chiến đấu đã luyện hóa, mạnh nhất trước */
export function combatGu(p: Progress) {
  return (p.gu ?? []).filter((g) => g.refined && defOf(g).combat)
    .sort((a, b) => defOf(b).combat!.power * effectiveness(b) - defOf(a).combat!.power * effectiveness(a));
}

/** Trừ độ bền sau trận (uid → độ bền đã mất); Cổ về 0 bị phá hủy */
export function applyWear(p: Progress, wear: Record<string, number>): Progress {
  const next = cloneGuState(p);
  for (const [uid, w] of Object.entries(wear)) {
    const g = next.gu.find((x) => x.uid === uid);
    if (!g) continue;
    g.durability = Math.max(0, g.durability - w);
    if (g.durability <= 0) killGu(next, g, "bị phá hủy vì cạn độ bền");
  }
  return next;
}

// ── Chợ ──
export function buyItem(p: Progress, itemId: string, qty: number): Progress {
  const cost = ITEMS[itemId].price * qty;
  if (p.nguyenThach < cost) return p;
  const next = cloneGuState(p);
  next.nguyenThach -= cost;
  next.items[itemId] = (next.items[itemId] ?? 0) + qty;
  return next;
}

export function buyGu(p: Progress, defId: string, price: number): Progress {
  if (p.nguyenThach < price) return p;
  const next = cloneGuState(p);
  next.nguyenThach -= price;
  next.gu.push(newGu(defId, "mua", p.rank));
  log(next, `Mua ${GU_GAME[defId].name} — cần luyện hóa trước khi dùng.`);
  return next;
}

// ── Hợp luyện ──
/** Chọn các Cổ nguyên liệu khả dụng (đã luyện hóa); ưu tiên giữ bản mệnh nếu có thể */
export function recipeParts(p: Progress, r: RecipeDef): GuInstance[] | null {
  const pool = p.gu.filter((g) => g.refined).sort((a, b) => Number(a.vital) - Number(b.vital));
  const picked: GuInstance[] = [];
  for (const id of r.gu) {
    const g = pool.find((x) => x.defId === id && !picked.includes(x));
    if (!g) return null;
    picked.push(g);
  }
  return picked;
}

export function recipeReady(p: Progress, r: RecipeDef) {
  const parts = recipeParts(p, r);
  const items = Object.entries(r.items).every(([k, n]) => (p.items[k] ?? 0) >= n)
    && Object.entries(r.mats ?? {}).every(([k, n]) => (p.materials[k] ?? 0) >= n);
  return { parts, items, stones: p.nguyenThach >= r.stones, rank: p.rank >= r.minRank, known: (p.knownRecipes ?? []).includes(r.id) };
}

/** Hủy luyện hóa: dừng ngay, ý chí Cổ sẽ hồi dần như khi ngừng giữa chừng */
export function cancelRefining(p: Progress): Progress {
  if (p.activity !== "luyen-hoa" || !p.refiningUid) return p;
  const g = p.gu.find((x) => x.uid === p.refiningUid);
  const next = { ...p, activity: "nghi" as const, refiningUid: null, log: [...p.log] };
  if (g) log(next, `Hủy luyện hóa ${defOf(g).name} — ý chí của nó sẽ hồi lại dần.`);
  return next;
}

/** Học đường trao Cổ phương thăng luyện bản mệnh khi đạt nhị chuyển (bất biến: sửa trực tiếp p) */
export function grantVitalRecipe(p: Progress, doLog = true) {
  if (p.rank < 2) return;
  const v = (p.gu ?? []).find((g) => g.vital);
  const rid = v && VITAL_UPGRADE[v.defId];
  if (!rid || (p.knownRecipes ?? []).includes(rid)) return;
  p.knownRecipes = [...(p.knownRecipes ?? []), rid];
  if (doLog) log(p, `Học đường trao Cổ phương ${RECIPES.find((r) => r.id === rid)?.name ?? rid} để thăng luyện bản mệnh Cổ lên nhị chuyển.`);
}
