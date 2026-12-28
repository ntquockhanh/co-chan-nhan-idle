/**
 * Khí huyết, trọng thương, tử vong & hồi sinh.
 *
 * Luật (chốt với chủ dự án):
 *  - Khí huyết giữ lại giữa các trận, hồi dần khi nghỉ; ăn đồ ăn / lá sinh cơ / Cổ trị liệu để hồi nhanh.
 *  - Khí huyết xuống thấp → trọng thương: không thám hiểm, không chiến đấu, tu luyện chậm.
 *  - Khí huyết về 0 → tử vong, hồi sinh với hình phạt: mất 1 tiểu cảnh giới, mất một phần nguyên thạch,
 *    mất một số Cổ trùng.
 * Số liệu "game" chỉnh ở các hằng số dưới.
 */
import { debugFreeGu } from "../debug/debugState";
import { ITEMS } from "../data/guGame";
import { STAGES } from "../data/realms";
import { cloneGuState, defOf, guBonus } from "./guSystem";
import { staminaRentMult } from "./home";
import type { Body, DeathReport, Progress } from "./types";
import { staminaPenalty } from "./tidePenalty";
import { guUtil } from "./guUtil";

export const HP_BASE = 80;                 // khí huyết gốc ở chuyển 1 sơ giai
export const HP_REST_FULL_SECONDS = 600;   // nghỉ ngơi: hồi đầy trong ~10 phút
export const HP_BUSY_RATIO = 1 / 3;        // tu luyện / luyện hóa: hồi bằng 1/3 lúc nghỉ; thám hiểm: không hồi
export const INJURED_BELOW = 0.25;         // khí huyết ≤ 25% → trọng thương
export const INJURED_CLEAR_AT = 0.6;       // hồi tới 60% thì hết trọng thương
export const INJURED_REGEN_MULT = 0.5;     // đang trọng thương hồi chậm một nửa
export const INJURED_CULTIVATE_MULT = 0.5; // đang trọng thương tu luyện chậm một nửa
export const REVIVE_HP = 0.3;              // hồi sinh với 30% khí huyết (vẫn trọng thương)
export const DEATH_STONE_LOSS = 0.3;       // mất 30% nguyên thạch
export const DEATH_GU_LOSS = 0.25;         // mất 25% số Cổ không phải bản mệnh (tối thiểu 1 nếu có)
export const LEAF_ITEM = "sinh-co-diep";
const LOG_MAX = 40;

const log = (p: Progress, msg: string) => {
  p.log.unshift(msg);
  if (p.log.length > LOG_MAX) p.log.length = LOG_MAX;
};

// ── Thể lực (game): tiêu khi thám hiểm, hồi khi nghỉ ──
export const STAMINA_BASE = 100;
export const STAMINA_PER_RANK = 25;
export const STAMINA_REST_FULL_SECONDS = 300; // nghỉ ngơi: hồi đầy ~5 phút
export const STAMINA_BUSY_RATIO = 0.5;        // tu luyện / luyện hóa: hồi một nửa; thám hiểm, đi đường: không hồi
export const maxStaminaOf = (p: Progress) => STAMINA_BASE + STAMINA_PER_RANK * (p.rank - 1);
export function staminaRegenOf(p: Progress) {
  const act = p.activity === "nghi" ? 1 : p.activity === "tham-hiem" || p.activity === "di-duong" ? 0 : STAMINA_BUSY_RATIO;
  return (maxStaminaOf(p) / STAMINA_REST_FULL_SECONDS) * act * (p.injured ? INJURED_REGEN_MULT : 1) * staminaRentMult(p) * staminaPenalty(p);
}
export function tickStamina(p: Progress, dt: number, doLog = true) {
  const max = maxStaminaOf(p);
  if (p.home?.rest && p.activity !== "nghi") p.home = { ...p.home, rest: false }; // làm việc khác thì thôi nghỉ ở nhà
  p.stamina = Math.min(max, (p.stamina ?? max) + staminaRegenOf(p) * dt);
  // nghỉ vì cạn thể lực → hồi đầy thì tự lên đường tiếp
  if (p.resumeExplore && p.activity === "nghi" && p.stamina >= max - 1e-6) {
    p.resumeExplore = false;
    if (p.autoExplore && !p.injured && !p.pendingEvent && !p.lootDrop) {
      p.activity = "tham-hiem";
      p.exploreTimer = 0;
      if (doLog) log(p, "Thể lực hồi đầy — tiếp tục thám hiểm.");
    }
  }
}

/** Hệ số sức mạnh theo cảnh giới (dùng chung với chỉ số chiến đấu) */
/**
 * Phẩm chân nguyên: quyết định uy lực Cổ (nguyên tác: chân nguyên trung giai cho nguyệt nhận mạnh hơn sơ giai).
 * Chỉ dùng cho hiệu quả của Cổ — KHÔNG cho thân thể.
 */
export const powerOf = (p: Progress) => Math.pow(2, p.rank - 1) * (1 + p.stage * 0.25);

/** Chi phí chân nguyên của Cổ theo phẩm chân nguyên (nguyên tác: Nguyệt Quang Cổ cần 10% chân nguyên lục bích,
 *  5% lục nhạt, rồi mỗi tiểu cảnh giới giảm một nửa; Cổ cao chuyển hơn tốn lượng lớn chân nguyên chuyển thấp).
 *  Qua đại cảnh giới coi như tiếp chuỗi nhân đôi: chênh một chuyển = 4 tiểu cảnh giới = ×16. */
export const STAGE_COST_HALVING = 0.5;
export const RANK_COST_FACTOR = 16;
export const essenceCostMult = (p: Progress, guRank: number) =>
  Math.pow(RANK_COST_FACTOR, (debugFreeGu.get() ? Math.min(guRank, p.rank) : guRank) - p.rank) * Math.pow(STAGE_COST_HALVING, p.stage);

/** Chỉ số thân thể lúc tạo nhân vật: ngẫu nhiên đều trong khoảng (game) */
export const BODY_RANGES = { hp: [70, 90], str: [8, 12], def: [0, 2], speed: [5, 7] } as const;
export function rollBody(rand: () => number = Math.random): Body {
  const r = (k: keyof typeof BODY_RANGES) => Math.round(BODY_RANGES[k][0] + rand() * (BODY_RANGES[k][1] - BODY_RANGES[k][0]));
  return { hp: r("hp"), str: r("str"), def: r("def"), speed: r("speed") };
}
/** Thân thể đang dùng: thân thể gốc cộng phần rèn luyện hằng ngày (khí huyết, tốc độ lấy phần nguyên) */
export function bodyOf(p: Progress): Body {
  const b = p.body ?? { hp: HP_BASE, str: 10, def: 1, speed: 6 };
  const t = p.training?.gained;
  return t ? { hp: b.hp + Math.floor(t.hp), str: b.str + t.str, def: b.def + t.def, speed: b.speed + Math.floor(t.speed) } : b;
}

export const maxHpOf = (p: Progress) => Math.round(bodyOf(p).hp);

/** Tốc độ hồi khí huyết mỗi giây theo hoạt động hiện tại */
export function hpRegenOf(p: Progress) {
  // sào huyệt thú vương: giữa các trận trong cùng một tầng không có lúc nào ngơi tay (giữa hai tầng thì nghỉ được)
  if (p.lair?.run && p.lair.run.fight > 0) return 0;
  const base = maxHpOf(p) / HP_REST_FULL_SECONDS;
  // Cổ ốc mang theo (Đại Tích Dịch Ốc…): thám hiểm vẫn hồi một phần
  const act = p.activity === "nghi" ? 1 : p.activity === "tham-hiem" ? guUtil(p).houseRegen : HP_BUSY_RATIO;
  return base * act * (p.injured ? INJURED_REGEN_MULT : 1) * (1 + guBonus(p).healRegen);
}

/** Một bước mô phỏng khí huyết (đột biến `p`) */
export function tickVitality(p: Progress, dt: number, doLog = true) {
  const max = maxHpOf(p);
  p.hp = Math.min(max, (p.hp ?? max) + hpRegenOf(p) * dt);
  if (p.injured && p.hp >= max * INJURED_CLEAR_AT) {
    p.injured = false;
    if (doLog) log(p, "Thương thế đã lành.");
  }
  if (p.injured && p.activity === "tham-hiem") p.activity = "nghi";
  // Cổ trị liệu mọc lá sinh cơ
  const leaf = guBonus(p).leafPerHour;
  if (leaf > 0) {
    p.healTimer = (p.healTimer ?? 0) + (leaf * dt) / 3600;
    while (p.healTimer >= 1) {
      p.healTimer -= 1;
      p.items[LEAF_ITEM] = (p.items[LEAF_ITEM] ?? 0) + 1;
    }
  }
}

/** Ăn một món để hồi khí huyết (bất biến) */
export function eatToHeal(p: Progress, itemId: string): Progress {
  const def = ITEMS[itemId];
  const max = maxHpOf(p);
  if (!def?.heal || (p.items[itemId] ?? 0) < 1 || p.hp >= max) return p;
  const next = cloneGuState(p);
  next.items[itemId] -= 1;
  next.hp = Math.min(max, next.hp + def.heal * max);
  if (next.injured && next.hp >= max * INJURED_CLEAR_AT) {
    next.injured = false;
    log(next, `Dùng ${def.name}, thương thế đã lành.`);
  }
  return next;
}

/** Áp kết quả một trận lên khí huyết: thấp quá thì trọng thương */
export function applyBattleHp(p: Progress, hpAfter: number) {
  p.hp = Math.max(0, hpAfter);
  if (p.hp <= maxHpOf(p) * INJURED_BELOW && !p.injured) {
    p.injured = true;
    log(p, "Trọng thương! Phải nghỉ ngơi hoặc dùng thuốc trước khi thám hiểm, chiến đấu.");
  }
}

/** Tử vong → hồi sinh với hình phạt. `rand` truyền vào để test được. Trả về Progress mới. */
/** `exploring`: chết khi thám hiểm → mất sạch nguyên thạch, vật phẩm, vật liệu mang theo (đồ cất ở nhà không mất) */
export function dieAndRevive(p: Progress, cause: string, rand: () => number = Math.random, exploring = false): Progress {
  const next = cloneGuState(p);
  // 1. Mất 1 tiểu cảnh giới (không rơi đại cảnh giới: sơ giai thì chỉ mất tu vi)
  let stageLost: string | null = null;
  if (next.stage > 0) {
    stageLost = STAGES[next.stage];
    next.stage -= 1;
  }
  next.tuVi = 0;
  next.crack = 0;
  // 2. Mất nguyên thạch (thám hiểm: mất sạch đồ mang theo)
  //    Cổ chứa nguyên thạch (Nguyên Lão Cổ…) giữ an toàn một phần
  const exposed = Math.max(0, next.nguyenThach - guUtil(p).vault);
  const stonesLost = exploring ? Math.floor(exposed) : Math.floor(exposed * DEATH_STONE_LOSS);
  next.nguyenThach -= stonesLost;
  let carriedLost = 0;
  if (exploring) {
    carriedLost = Object.values(next.items).reduce((s, n) => s + n, 0) + Object.values(next.materials ?? {}).reduce((s, n) => s + n, 0);
    next.items = {};
    next.materials = {};
  }
  // 3. Mất Cổ (bản mệnh Cổ gắn với sinh mệnh nên đi theo khi hồi sinh)
  const pool = next.gu.filter((g) => !g.vital);
  const n = pool.length ? Math.max(1, Math.round(pool.length * DEATH_GU_LOSS)) : 0;
  const guLost: string[] = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(rand() * pool.length);
    const [g] = pool.splice(idx, 1);
    next.gu = next.gu.filter((x) => x.uid !== g.uid);
    if (next.refiningUid === g.uid) next.refiningUid = null;
    guLost.push(defOf(g)?.name ?? g.defId);
  }
  // 4. Hồi sinh
  next.hp = maxHpOf(next) * REVIVE_HP;
  next.injured = true;
  next.activity = "nghi";
  next.refiningUid = null;
  next.exploreTimer = 0;
  next.chanNguyen = 0;
  next.deathCount = (next.deathCount ?? 0) + 1;
  const report: DeathReport = { at: Date.now(), cause, stageLost, stonesLost, guLost, seen: false, carriedLost: exploring ? carriedLost : undefined };
  next.lastDeath = report;
  const parts = [stageLost ? `rơi khỏi ${stageLost}` : "tu vi tiêu tán", `mất ${stonesLost} nguyên thạch`];
  if (exploring) parts.push(`mất sạch ${carriedLost} món đồ mang theo`);
  if (guLost.length) parts.push(`thất lạc ${guLost.join(", ")}`);
  log(next, `Tử vong (${cause}). Hồi sinh: ${parts.join(", ")}.`);
  return next;
}

export const markDeathSeen = (p: Progress): Progress =>
  p.lastDeath ? { ...p, lastDeath: { ...p.lastDeath, seen: true } } : p;
