// Dược đường: trị thương có phí, trưng thu dược liệu lấy cống hiến. Hàm thuần. Số liệu: data/medicineHall.ts.
import { HEAL_FEE, HEAL_TIDE_MULT, HERB_TIDE_MULT } from "../data/medicineHall";
import { maxHpOf } from "./vitality";
import type { Progress } from "./types";

/** Phí trị thương hiện tại (0 = khí huyết đầy, không trọng thương); `tide` = đang có lang triều */
export function healCost(p: Progress, tide: boolean): number {
  const max = maxHpOf(p);
  const lost = Math.max(0, 1 - Math.min(p.hp, max) / max);
  if (lost <= 0 && !p.injured) return 0;
  const fee = HEAL_FEE[Math.min(p.rank, HEAL_FEE.length - 1)];
  return Math.max(1, Math.ceil(lost * fee * (tide ? HEAL_TIDE_MULT : 1)));
}
/** Hệ số trưng thu dược liệu */
export const herbMult = (tide: boolean) => (tide ? HERB_TIDE_MULT : 1);

/** Trị thương: hồi đầy khí huyết, hết trọng thương; trả bằng nguyên thạch hoặc cống hiến */
export function heal(p: Progress, pay: "stones" | "contrib", tide: boolean): Progress {
  const cost = healCost(p, tide);
  if (cost <= 0 || (pay === "stones" ? p.nguyenThach : p.clan.contrib) < cost) return p;
  const next: Progress = { ...p, hp: maxHpOf(p), injured: false };
  if (pay === "stones") next.nguyenThach -= cost; else next.clan = { ...p.clan, contrib: p.clan.contrib - cost };
  next.log = [`Dược đường trị thương: khí huyết hồi đầy (−${cost} ${pay === "stones" ? "nguyên thạch" : "cống hiến"}).`, ...p.log].slice(0, 40);
  return next;
}
