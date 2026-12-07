/**
 * Công thức chiến đấu dùng chung (người chơi, quái thú, sau này người chơi với nhau). Hàm thuần.
 *
 * Áp chế cảnh giới: nguyên tác không cho con số; chỉ mô tả phẩm chân nguyên cao hơn thì Cổ mạnh hơn,
 * vượt chuyển là kỳ tích, chênh nhiều chuyển là vô vọng. Con số dưới đây do game đặt (đã chốt với người chơi).
 */

/** Áp chế khi bước từ chuyển r lên r+1 (key = r): 2 hơn 1 10%, 3 hơn 2 15%, 4 hơn 3 22%, 5 hơn 4 30% */
export const SUPPRESS_STEP: Record<number, number> = { 1: 0.10, 2: 0.15, 3: 0.22, 4: 0.30 };
/** Cổ thấp chuyển hơn cảnh giới Cổ Sư: phần áp chế có lợi chỉ tính một nửa */
export const LOW_GU_SUPPRESS = 0.5;

/** Hệ số tích lũy từ chuyển `lo` lên chuyển `hi` (hi > lo) */
export function suppressFactor(hi: number, lo: number) {
  let f = 1;
  for (let r = lo; r < hi; r++) f *= 1 + (SUPPRESS_STEP[r] ?? SUPPRESS_STEP[4]);
  return f;
}

/**
 * Nhân sát thương theo áp chế cảnh giới.
 * attackerRank > defenderRank: tăng (nếu đòn dùng Cổ thấp hơn cảnh giới người đánh thì phần tăng chỉ còn một nửa);
 * attackerRank < defenderRank: giảm theo đúng hệ số ngược.
 */
export function suppressMult(attackerRank: number, defenderRank: number, guRank?: number) {
  if (attackerRank > defenderRank) {
    const bonus = suppressFactor(attackerRank, defenderRank) - 1;
    const low = guRank != null && guRank < attackerRank;
    return 1 + bonus * (low ? LOW_GU_SUPPRESS : 1);
  }
  if (attackerRank < defenderRank) return 1 / suppressFactor(defenderRank, attackerRank);
  return 1;
}

/** Phòng ngự giảm sát thương theo %: thủ / (thủ + K × quy mô chuyển người đánh) */
export const DEF_K = 15;
export const DEF_MAX = 0.75;
export const rankScale = (rank: number) => Math.pow(2, rank - 1);
export const defReduction = (def: number, attackerRank: number) =>
  Math.min(DEF_MAX, Math.max(0, def) / (Math.max(0, def) + DEF_K * rankScale(attackerRank)));

/** Bạo kích */
export const CRIT_BASE = 0.05;
export const CRIT_MULT = 1.6;

/** Né tránh: 5% gốc + 1% mỗi điểm tốc độ hơn người đánh, trần 35% */
export const DODGE_BASE = 0.05;
export const DODGE_PER_SPEED = 0.01;
export const DODGE_MAX = 0.35;
export const dodgeChance = (defSpeed: number, atkSpeed: number, accuracy = 0) =>
  Math.max(0, Math.min(DODGE_MAX, DODGE_BASE + DODGE_PER_SPEED * (defSpeed - atkSpeed) - accuracy));

export interface HitInput {
  base: number;          // sát thương thô (công × uy lực…)
  def: number;
  pierce?: number;       // bỏ qua % phòng thủ
  attackerRank: number;
  defenderRank: number;
  guRank?: number;       // chuyển của Cổ ra đòn (người chơi)
  critChance: number;
  atkSpeed: number;
  defSpeed: number;
  accuracy?: number;
  dodgeAdd?: number;     // né cộng thêm của bên bị đánh (Vũ đạo +, đóng băng −)
  mult?: number;         // hệ số khác: khắc chế lưu phái, cảnh giới lưu phái, trói chân…
  attackerKing?: boolean;
  defenderKing?: boolean;
}

/** Thú vương: tính như cao hơn nửa chuyển */
export const kingStep = (rank: number) => 1 + (SUPPRESS_STEP[rank] ?? SUPPRESS_STEP[4]) / 2;
export interface HitOutcome { damage: number; crit: boolean; dodged: boolean }

/** Một đòn đánh: né → bạo kích → giảm thủ → áp chế → dao động ±10% */
export function resolveHit(h: HitInput, rand: () => number): HitOutcome {
  const dodge = Math.max(0, Math.min(DODGE_MAX, dodgeChance(h.defSpeed, h.atkSpeed, h.accuracy) + (h.dodgeAdd ?? 0)));
  if (rand() < dodge) return { damage: 0, crit: false, dodged: true };
  const crit = rand() < h.critChance;
  const red = defReduction(h.def * (1 - (h.pierce ?? 0)), h.attackerRank);
  const king = (h.attackerKing ? kingStep(h.attackerRank) : 1) / (h.defenderKing ? kingStep(h.defenderRank) : 1);
  const dmg = h.base * (1 - red) * suppressMult(h.attackerRank, h.defenderRank, h.guRank) * king * (h.mult ?? 1) * (crit ? CRIT_MULT : 1) * (0.9 + rand() * 0.2);
  return { damage: Math.max(1, Math.round(dmg)), crit, dodged: false };
}
