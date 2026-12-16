/**
 * Đi đường tốn thời gian thật (người chơi chốt 2026-12-16): mỗi đoạn đường mất số phút bằng số thể lực đi bộ
 * (TRAVEL_SEC_PER_STAMINA); bay bằng Cổ cánh nhanh hơn theo chuyển. Trong lúc đi chỉ đi, không làm việc khác.
 * Module nhẹ, không import progression / worldTravel (tránh vòng import): vòng tick gọi `tickJourney`,
 * còn việc lên kế hoạch và khởi hành nằm ở worldTravel.ts.
 */
import { EXPLORE_EVENTS } from "../data/exploreEvents";
import { currentZone, exploreTurn, log, zoneEventWeight } from "./explore";
import { weightedPick } from "./rng";
import type { Character, Journey, Progress } from "./types";

/** Tổng số giây của chuyến */
export const journeySec = (j: Journey) => j.legSec.reduce((a, b) => a + b, 0);
/** Số giây còn lại */
export const journeyLeft = (j: Journey) => Math.max(0, journeySec(j) - j.t);

/** Thời gian đi đường cho dễ đọc: dưới một giờ thì tính tròn phút */
export function tripTime(sec: number) {
  if (sec < 3600) return `${Math.max(1, Math.round(sec / 60))} phút`;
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
  const walked = j.path.slice(0, k + 1);
  p.travel = null;
  p.activity = j.back === "tham-hiem" ? "tham-hiem" : "nghi";
  if (k > 0) Object.assign(p, { // k = 0: quay lại chỗ xuất phát, giữ nguyên số lượt đã vượt
    areaKey: j.areas[k], exploreZone: j.path[k], exploreTimer: 0, zoneTurns: 0, zoneFrom: walked[k - 1],
    visitedZones: [...new Set([...p.visitedZones, ...walked])],
  });
  const zone = currentZone(p);
  if (!event) {
    const route = zone.kind === "duong" ? ` Phải đi ${zone.cross} lượt mới ra đầu bên kia.` : "";
    const partial = k < j.path.length - 1 || j.partial ? " Dừng chân nghỉ." : "";
    if (doLog) log(p, k === 0 ? `Dừng chân, quay lại ${zone.name}.` : `${j.mode === "bay" ? "Bay" : "Đi"} tới ${zone.name}.${route}${partial}`);
    return;
  }
  // biến cố dọc đường: một lượt thám hiểm ở chặng vừa tới (không trừ thêm thể lực của lượt)
  const ev = weightedPick(EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank && e.id !== "yen-binh"), (e) => zoneEventWeight(zone, e), rand);
  p.stamina += zone.stamina;
  exploreTurn(c, p, null, weights, doLog, ev.id);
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

/** Dừng chân (bất biến): dừng ở chặng vừa đi qua, không gặp biến cố; trả lại thể lực / chân nguyên của các đoạn chưa bước vào */
export function stopJourney(c: Character, p: Progress): Progress {
  const j = p.travel;
  if (!j) return p;
  const { i } = journeyLeg(j);
  const refund = j.legCost.slice(i + 1).reduce((a, b) => a + b, 0);
  const next: Progress = { ...p, log: [...p.log] };
  if (j.mode === "bo") next.stamina += refund; else next.chanNguyen += refund;
  arrive(c, next, j, i, false, {} as Parameters<typeof exploreTurn>[3], Math.random, true); // không có biến cố nên không dùng tới
  return next;
}
