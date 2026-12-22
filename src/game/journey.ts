/**
 * Đi đường tốn thời gian thật (người chơi chốt 2026-12-16): mỗi đoạn đường mất số phút bằng số thể lực đi bộ
 * (TRAVEL_SEC_PER_STAMINA); bay bằng Cổ cánh nhanh hơn theo chuyển. Trong lúc đi chỉ đi, không làm việc khác.
 * Module nhẹ, không import progression / worldTravel (tránh vòng import): vòng tick gọi `tickJourney`,
 * còn việc lên kế hoạch và khởi hành nằm ở worldTravel.ts.
 */
import { EXPLORE_EVENTS } from "../data/exploreEvents";
import { defaultZoneId } from "../data/exploreZones";
import { currentZone, exploreTurn, log, zoneEventWeight } from "./explore";
import { weightedPick } from "./rng";
import type { Character, Journey, PendingEvent, Progress } from "./types";

/** Chặng đặc biệt đại diện cho huy hiệu Sơn trại trên bản đồ (chỉ dùng trong Journey, không lưu vào exploreZone) */
export const VILLAGE_NODE = "__village__";

/** Tổng số giây của chuyến */
export const journeySec = (j: Journey) => j.legSec.reduce((a, b) => a + b, 0);
/** Số giây còn lại */
export const journeyLeft = (j: Journey) => Math.max(0, journeySec(j) - j.t);

/** Thời gian đi đường cho dễ đọc: dưới một phút tính giây, dưới một giờ tính phút */
export function tripTime(sec: number) {
  if (sec < 60) return `${Math.max(1, Math.round(sec))} giây`;
  if (sec < 3600) {
    const m = Math.floor(sec / 60), s = Math.round(sec % 60);
    return s && m < 10 ? `${m} phút ${s} giây` : `${Math.max(1, Math.round(sec / 60))} phút`;
  }
  const m = Math.round(sec / 60);
  return `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}

/** Đang ở đoạn thứ mấy (0 = đoạn đầu) và đã đi được bao nhiêu phần đoạn đó */
export function journeyLeg(j: Journey): { i: number; f: number } {
  let t = j.t;
  for (let i = 0; i < j.legSec.length; i++) {
    if (t < j.legSec[i]) return { i, f: t / j.legSec[i] };
    t -= j.legSec[i];
  }
  return { i: j.legSec.length - 1, f: 1 };
}

/** Tới chặng k của chuyến (đột biến p): đổi chỗ, ghi đã tới, có biến cố thì chạy một lượt thám hiểm ở đó */
function arrive(c: Character, p: Progress, j: Journey, k: number, event: boolean, weights: Parameters<typeof exploreTurn>[3], rand: () => number, doLog: boolean) {
  const isVillage = j.path[k] === VILLAGE_NODE;
  const walked = j.path.slice(0, k + 1).filter((id) => id !== VILLAGE_NODE);
  const targetZone = isVillage ? defaultZoneId(j.areas[k]) : j.path[k];
  p.travel = null;
  p.activity = j.back === "tham-hiem" && !isVillage ? "tham-hiem" : "nghi";
  // bản đồ riêng: tới chặng cuối của chuyến tới hình thú / vật phẩm thì đứng ngay chỗ hình, còn lại đứng ở chặng
  if (k > 0) p.soloAt = k === j.path.length - 1 && j.to ? j.to : null;
  if (k > 0) Object.assign(p, { // k = 0: quay lại chỗ xuất phát, giữ nguyên số lượt đã vượt
    areaKey: j.areas[k], exploreZone: targetZone, exploreTimer: 0, zoneTurns: 0, zoneFrom: walked.length > 1 ? walked[walked.length - 2] : p.zoneFrom,
    visitedZones: [...new Set([...p.visitedZones, ...walked])],
  });
  const zone = currentZone(p);
  if (!event || isVillage) {
    if (isVillage) {
      p.villageArrived = true;
      if (doLog) log(p, "Đã về tới sơn trại.");
      return;
    }
    const route = zone.kind === "duong" ? ` Phải đi ${zone.cross} lượt mới ra đầu bên kia.` : "";
    const partial = k < j.path.length - 1 || j.partial ? " Dừng chân nghỉ." : "";
    if (doLog) log(p, k === 0 ? `Dừng chân, quay lại ${zone.name}.` : `${j.mode === "bay" ? "Bay" : "Đi"} tới ${zone.name}.${route}${partial}`);
    return;
  }
  roadEvent(c, p, weights, rand, doLog);
}

/** Biến cố dọc đường (đột biến p): một lượt thám hiểm ở chỗ đang đứng (không trừ thêm thể lực của lượt) */
export function roadEvent(c: Character, p: Progress, weights: Parameters<typeof exploreTurn>[3], rand: () => number, doLog = true, hint: PendingEvent["hint"] | null = null) {
  const zone = currentZone(p);
  const ev = weightedPick(EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank && e.id !== "yen-binh"), (e) => (e.hint && hint ? e.weight : zoneEventWeight(zone, e)), rand);
  p.stamina += zone.stamina;
  exploreTurn(c, p, null, weights, doLog, ev.id);
  if (ev.hint && hint && p.pendingEvent) p.pendingEvent.hint = hint;
}

/** Một bước của vòng tick (đột biến bản sao p): cộng thời gian, đủ giờ thì tới nơi */
export function tickJourney(c: Character, p: Progress, dt: number, weights: Parameters<typeof exploreTurn>[3], doLog = true, rand: () => number = Math.random) {
  const j = p.travel;
  if (!j) return;
  if (p.activity !== "di-duong") p.activity = "di-duong";
  const t = j.t + dt;
  if (t < journeySec(j)) { p.travel = { ...j, t }; return; }
  arrive(c, p, j, j.path.length - 1, j.event, weights, rand, doLog);
}

/**
 * Dừng chân (bất biến) ở chặng gần nhất trên đường, không gặp biến cố; trả lại thể lực / chân nguyên của các đoạn chưa bước vào.
 * Đã quá nửa đoạn: đi nốt tới chặng kế rồi dừng (vẫn mất đủ thời gian đoạn đó); chưa quá nửa: quay lại chặng vừa qua.
 */
export function stopJourney(c: Character, p: Progress): Progress {
  const j = p.travel;
  if (!j) return p;
  const { i, f } = journeyLeg(j);
  if (f >= 0.5) {
    const end = i + 1;
    if (end >= j.path.length - 1) return p; // chặng gần nhất là đích: cứ đi tiếp
    const refund = j.legCost.slice(end).reduce((a, b) => a + b, 0);
    return {
      ...p,
      stamina: j.mode === "bo" ? p.stamina + refund : p.stamina,
      chanNguyen: j.mode === "bay" ? p.chanNguyen + refund : p.chanNguyen,
      travel: { ...j, path: j.path.slice(0, end + 1), areas: j.areas.slice(0, end + 1), legSec: j.legSec.slice(0, end), legCost: j.legCost.slice(0, end), partial: true, event: false },
    };
  }
  const refund = j.legCost.slice(i + 1).reduce((a, b) => a + b, 0);
  const next: Progress = { ...p, log: [...p.log] };
  if (j.mode === "bo") next.stamina += refund; else next.chanNguyen += refund;
  arrive(c, next, j, i, false, {} as Parameters<typeof exploreTurn>[3], Math.random, true); // không có biến cố nên không dùng tới
  return next;
}
