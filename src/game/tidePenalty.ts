// Trạng thái tổ đội / thú triều trong save + hệ số hình phạt khi làng bị Lôi Quan Lang phá.
// Module nhỏ, không import logic khác (tu luyện, thể lực, vườn, chợ, thám hiểm đều gọi vào đây).
import type { PartyLocal, Progress, TideLocal } from "./types";
import { PENALTY_MULT, type PenaltyId } from "../data/tide";

export const newPartyLocal = (): PartyLocal => ({ id: null, hires: [] });
export const newTideLocal = (): TideLocal => ({ merit: 0, earned: 0, cycle: null, fights: {}, hiredWave: [], bossDmg: 0, applied: [], bought: {} });

export const activePenalties = (p: Progress, now = Date.now()): PenaltyId[] =>
  p.tide?.penalty && p.tide.penalty.until > now ? (p.tide.penalty.ids as PenaltyId[]) : [];
export const hasPenalty = (p: Progress, id: PenaltyId, now = Date.now()) => activePenalties(p, now).includes(id);

export const regenPenalty = (p: Progress) => (hasPenalty(p, "tu-luyen") ? PENALTY_MULT.regen : 1);
export const staminaPenalty = (p: Progress) => (hasPenalty(p, "the-luc") ? PENALTY_MULT.stamina : 1);
export const stipendPenalty = (p: Progress) => (hasPenalty(p, "tro-cap") ? PENALTY_MULT.stipend : 1);
/** Thời gian cây mọc nhân với hệ số này */
export const gardenPenalty = (p: Progress) => (hasPenalty(p, "trong-trot") ? 1 / PENALTY_MULT.garden : 1);
export const dangerPenalty = (p: Progress) => (hasPenalty(p, "nguy-hiem") ? 1 : 0);
/** Giá ở chợ: đồ ăn ×2 khi thiếu lương thực, mọi thứ ×1,3 khi chợ ít hàng */
export function marketPenalty(p: Progress, isFood: boolean) {
  let m = 1;
  if (isFood && hasPenalty(p, "luong-thuc")) m *= PENALTY_MULT.foodPrice;
  if (hasPenalty(p, "cho")) m *= PENALTY_MULT.market;
  return m;
}
