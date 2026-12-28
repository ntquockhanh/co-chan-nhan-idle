/**
 * Luật PvP, ma tâm và truy nã: hàm thuần nhận `now` / `rand`, để sau máy chủ chạy lại được.
 * Máy chủ (chưa nối) giữ vị trí người chơi, ai đang online, ai cầm lệnh truy nã, và phân xử kết quả trận.
 */
import { BOUNTY_PER_POINT, DEMON_HUNT_AREAS, MA_TAM_ATTACK, MA_TAM_EXPEL, MA_TAM_KILL, MA_TAM_WANTED, PVP_RANK_GAP, PVP_REVENGE_MS, PVP_SHIELD_MS, SAFE_AREAS } from "../data/pvp";
import { defaultZoneId } from "../data/exploreZones";
import { dieAndRevive } from "./vitality";
import type { Align, Character, Progress, PvpLocal } from "./types";

export const newPvpLocal = (): PvpLocal => ({ order: false, shieldUntil: 0, claimed: {}, revenge: {} });
const dayKey = (now: number) => new Date(now).toDateString();
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

export const alignOf = (p: Pick<Progress, "align">): Align => p.align ?? "chinh";
export const isWanted = (p: Pick<Progress, "maTam">) => (p.maTam ?? 0) >= MA_TAM_WANTED;
/** Tiền thưởng treo đầu (tạm): 0 dưới ngưỡng truy nã */
export const bountyOf = (maTam: number, rank: number) =>
  maTam < MA_TAM_WANTED ? 0 : (Math.min(maTam, MA_TAM_EXPEL) - MA_TAM_WANTED + 1) * BOUNTY_PER_POINT * rank;

/** Rời gia tộc (bị trục xuất → ma đạo; gia tộc bị diệt → tán tu): mất quyền gia tộc, đồ cất trong nhà mất hết (bất biến) */
export function leaveClan(p: Progress, to: Exclude<Align, "chinh">, why: string): Progress {
  if (alignOf(p) !== "chinh") return p;
  const lost = Object.values(p.home.items).reduce((s, n) => s + n, 0) + Object.values(p.home.materials).reduce((s, n) => s + n, 0);
  const next: Progress = { ...p, align: to, home: { ...p.home, items: {}, materials: {}, stones: 0, rest: false }, daily: null };
  log(next, `${why} Từ nay là ${to === "ma" ? "ma đạo" : "tán tu"}: mất quyền ở gia tộc${lost || p.home.stones ? `, đồ trong nhà (${lost} món, ${p.home.stones} ◆) mất hết` : ""}.`);
  return next;
}

/** Cộng điểm ma tâm (bất biến); qua ngưỡng thì bị truy nã, tới ngưỡng trục xuất thì thành ma đạo, không quay đầu */
export function addMaTam(p: Progress, n: number, why: string): Progress {
  if (n <= 0) return p;
  const before = p.maTam ?? 0, after = Math.min(MA_TAM_EXPEL, before + n);
  let next: Progress = { ...p, maTam: after };
  log(next, `Ma tâm +${after - before} (${why}): ${after} / ${MA_TAM_EXPEL}.`);
  if (before < MA_TAM_WANTED && after >= MA_TAM_WANTED) log(next, "Thiết gia treo lệnh truy nã. Không còn vào được Thiết gia thành.");
  if (after >= MA_TAM_EXPEL) next = leaveClan(next, "ma", "Gia tộc trục xuất.");
  return next;
}

/** Đứng ở vùng an toàn: sơn trại của gia tộc mình, hoặc trong thành (người bị truy nã không an toàn ở thành có tuần vệ Thiết gia) */
export function inSafeZone(t: Pick<PvpTarget, "areaKey" | "zone" | "homeArea" | "align" | "maTam">) {
  if (alignOf(t) === "chinh" && t.areaKey === t.homeArea && t.zone === defaultZoneId(t.homeArea)) return true;
  if (!SAFE_AREAS.includes(t.areaKey)) return false;
  return !(isWanted(t) && DEMON_HUNT_AREAS.includes(t.areaKey));
}

/** Người chơi khác như máy chủ báo về */
export interface PvpTarget {
  id: string; name: string; rank: number; factionId: string; align: Align; maTam: number;
  areaKey: string; zone: string; homeArea: string; online: boolean; shieldUntil: number;
}

export interface AttackCheck { ok: boolean; why?: string; /** ma tâm người tấn công nhận khi ra tay */ maTam: number }

/** Có tấn công được người này không, và ra tay thì mang bao nhiêu ma tâm */
export function canAttack(me: Progress, meAt: Pick<PvpTarget, "id" | "areaKey" | "zone" | "homeArea">, t: PvpTarget, now = Date.now()): AttackCheck {
  const no = (why: string): AttackCheck => ({ ok: false, why, maTam: 0 });
  if (t.id === meAt.id) return no("Không tự đánh mình.");
  if (!t.online) return no("Người này không online.");
  if (t.areaKey !== meAt.areaKey || t.zone !== meAt.zone) return no("Phải đứng cùng một vùng.");
  if (inSafeZone(t)) return no("Đang ở vùng an toàn.");
  if (t.shieldUntil > now) return no("Vừa thua trận, đang được miễn PvP.");
  if ((me.pvp?.shieldUntil ?? 0) > now) return no("Đang được miễn PvP; ra tay thì mất miễn trừ — chờ hết giờ.");
  if (Math.abs(me.rank - t.rank) >= PVP_RANK_GAP && !(t.rank < me.rank && isWanted(t))) return no(`Chênh từ ${PVP_RANK_GAP} chuyển trở lên.`);
  const targetWanted = isWanted(t);
  const revenge = (me.pvp?.revenge[t.id] ?? 0) > now;
  if (revenge) return { ok: true, maTam: 0 };                       // đánh trả kẻ vừa tấn công mình
  if (alignOf(me) === "chinh" && !isWanted(me) && targetWanted)   // chính đạo săn kẻ bị truy nã phải cầm lệnh
    return me.pvp?.order ? { ok: true, maTam: 0 } : no("Cần nhận lệnh truy nã ở Thiết gia thành.");
  return { ok: true, maTam: targetWanted ? 0 : MA_TAM_ATTACK };     // chủ động đánh người vô tội: mang ma tâm
}

/** Ghi nhận bị tấn công (người bị đánh được đánh trả kẻ đó trong PVP_REVENGE_MS, không mang ma tâm) */
export function markAttacked(p: Progress, byId: string, now = Date.now()): Progress {
  const pv = p.pvp ?? newPvpLocal();
  return { ...p, pvp: { ...pv, revenge: { ...pv.revenge, [byId]: now + PVP_REVENGE_MS } } };
}

/** Ra tay: cộng ma tâm theo kết quả canAttack (bất biến) */
export function commitAttack(p: Progress, t: PvpTarget, check: AttackCheck): Progress {
  return check.ok && check.maTam ? addMaTam(p, check.maTam, `tấn công ${t.name}`) : p;
}

export interface PvpOutcome {
  won: boolean;
  foe: PvpTarget;
  /** nguyên thạch người thua mất (máy chủ báo); người thắng nhận số này */
  stonesTaken?: number;
  /** đòn đầu là của mình (ra tay) — hạ người vô tội thì thêm ma tâm */
  attacker: boolean;
}

/** Kết thúc trận PvP cho một bên (bất biến). Thua = tử vong theo luật chết, được miễn PvP; thắng = nhận nguyên thạch, tiền thưởng nếu có.
 *  Hạ người vô tội mình ra tay trước thì thêm ma tâm; hạ người cùng gia tộc là việc không thể tha thứ (lên thẳng ngưỡng trục xuất). */
export function settlePvp(c: Pick<Character, "factionId">, p: Progress, o: PvpOutcome, now = Date.now(), rand: () => number = Math.random): Progress {
  const pv = p.pvp ?? newPvpLocal();
  if (!o.won) {
    const dead = dieAndRevive(p, `bị ${o.foe.name} hạ trong PvP`, rand);
    return { ...dead, pvp: { ...pv, shieldUntil: now + PVP_SHIELD_MS } };
  }
  let next: Progress = { ...p, nguyenThach: p.nguyenThach + (o.stonesTaken ?? 0), pvp: pv };
  const day = dayKey(now);
  if (isWanted(o.foe) && pv.order) {
    if (pv.claimed[o.foe.id] === day) log(next, `Hôm nay đã lĩnh thưởng truy nã ${o.foe.name} rồi.`);
    else {
      const b = bountyOf(o.foe.maTam, o.foe.rank);
      next = { ...next, nguyenThach: next.nguyenThach + b, pvp: { ...pv, claimed: { ...pv.claimed, [o.foe.id]: day } } };
      log(next, `Hạ kẻ bị truy nã ${o.foe.name}: lĩnh ${b} ◆ tiền thưởng.`);
    }
  }
  if (o.attacker && !isWanted(o.foe) && !((pv.revenge[o.foe.id] ?? 0) > now)) {
    const kin = alignOf(p) === "chinh" && alignOf(o.foe) === "chinh" && o.foe.factionId === c.factionId;
    next = addMaTam(next, kin ? MA_TAM_EXPEL : MA_TAM_KILL, kin ? `giết người cùng gia tộc ${o.foe.name}` : `hạ ${o.foe.name}`);
  }
  return next;
}

/** Nhận / trả lệnh truy nã ở Thiết gia thành (người đang bị truy nã hay ma đạo không nhận được) */
export function takeBountyOrder(p: Progress, areaKey: string, take = true): Progress {
  if (take && (!DEMON_HUNT_AREAS.includes(areaKey) || isWanted(p) || alignOf(p) !== "chinh")) return p;
  const pv = p.pvp ?? newPvpLocal();
  return pv.order === take ? p : { ...p, pvp: { ...pv, order: take } };
}

/** Người bị truy nã không vào được thành có tuần vệ Thiết gia */
export const demonHuntBlock = (p: Progress, areaKey: string) =>
  isWanted(p) && DEMON_HUNT_AREAS.includes(areaKey) ? "Đang bị truy nã: tuần vệ Thiết gia chặn ở cổng thành." : null;
