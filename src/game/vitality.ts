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
import { ITEMS } from "../data/guGame";
import { STAGES } from "../data/realms";
import { cloneGuState, defOf, guBonus } from "./guSystem";
import type { DeathReport, Progress } from "./types";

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
export const STAMINA_BUSY_RATIO = 0.5;        // tu luyện / luyện hóa: hồi một nửa; thám hiểm: không hồi
export const maxStaminaOf = (p: Progress) => STAMINA_BASE + STAMINA_PER_RANK * (p.rank - 1);
export function staminaRegenOf(p: Progress) {
  const act = p.activity === "nghi" ? 1 : p.activity === "tham-hiem" ? 0 : STAMINA_BUSY_RATIO;
  return (maxStaminaOf(p) / STAMINA_REST_FULL_SECONDS) * act * (p.injured ? INJURED_REGEN_MULT : 1);
}
export function tickStamina(p: Progress, dt: number, doLog = true) {
  const max = maxStaminaOf(p);
  p.stamina = Math.min(max, (p.stamina ?? max) + staminaRegenOf(p) * dt);
  // nghỉ vì cạn thể lực → hồi đầy thì tự lên đường tiếp
  if (p.resumeExplore && p.activity === "nghi" && p.stamina >= max - 1e-6) {
    p.resumeExplore = false;
    if (p.autoExplore && !p.injured && !p.pendingEvent) {
      p.activity = "tham-hiem";
      p.exploreTimer = 0;
      if (doLog) log(p, "Thể lực hồi đầy — tiếp tục thám hiểm.");
    }
  }
}

/** Hệ số sức mạnh theo cảnh giới (dùng chung với chỉ số chiến đấu) */
export const powerOf = (p: Progress) => Math.pow(2, p.rank - 1) * (1 + p.stage * 0.25);

export const maxHpOf = (p: Progress) => Math.round(HP_BASE * powerOf(p) + guBonus(p).hp * powerOf(p));

/** Tốc độ hồi khí huyết mỗi giây theo hoạt động hiện tại */
export function hpRegenOf(p: Progress) {
  const base = maxHpOf(p) / HP_REST_FULL_SECONDS;
  const act = p.activity === "nghi" ? 1 : p.activity === "tham-hiem" ? 0 : HP_BUSY_RATIO;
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
export function dieAndRevive(p: Progress, cause: string, rand: () => number = Math.random): Progress {
  const next = cloneGuState(p);
  // 1. Mất 1 tiểu cảnh giới (không rơi đại cảnh giới: sơ giai thì chỉ mất tu vi)
  let stageLost: string | null = null;
  if (next.stage > 0) {
    stageLost = STAGES[next.stage];
    next.stage -= 1;
  }
  next.tuVi = 0;
  next.crack = 0;
  // 2. Mất nguyên thạch
  const stonesLost = Math.floor(next.nguyenThach * DEATH_STONE_LOSS);
  next.nguyenThach -= stonesLost;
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
  const report: DeathReport = { at: Date.now(), cause, stageLost, stonesLost, guLost, seen: false };
  next.lastDeath = report;
  const parts = [stageLost ? `rơi khỏi ${stageLost}` : "tu vi tiêu tán", `mất ${stonesLost} nguyên thạch`];
  if (guLost.length) parts.push(`thất lạc ${guLost.join(", ")}`);
  log(next, `Tử vong (${cause}). Hồi sinh: ${parts.join(", ")}.`);
  return next;
}

export const markDeathSeen = (p: Progress): Progress =>
  p.lastDeath ? { ...p, lastDeath: { ...p.lastDeath, seen: true } } : p;
