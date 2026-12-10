// Đoàn ngựa thương đoàn trên bản đồ sơn trại: đi qua từng trạm theo mốc thời gian thương đoàn ở lại.
// Hàm thuần (nhận `now`), để mọi người chơi thấy đoàn ngựa ở cùng một chỗ.
import { CARAVAN_STAY_MS, caravanState } from "./trade";

/** Game: mỗi lần tới mốc, đoàn ngựa đi hết một khúc đường trong 8 giây rồi đứng chờ ở trạm kế */
export const CARAVAN_MOVE_MS = 8_000;

/**
 * Đang ở khúc nào: leg = số thứ tự khúc (0..legs-1), k = đã đi được bao nhiêu phần khúc đó (0..1).
 * Thời gian `total` chia đều cho `legs` mốc; khúc thứ i được đi trong `moveMs` cuối của mốc thứ i,
 * nên lúc mới tới đoàn ngựa đứng ở trạm đầu, và tới cuối `total` thì đã đi hết khúc cuối.
 */
export function legAt(elapsed: number, total: number, legs: number, moveMs: number): { leg: number; k: number } {
  const slot = total / legs, move = Math.min(moveMs, slot);
  const done = Math.floor(Math.max(0, elapsed) / slot);
  if (done >= legs) return { leg: legs - 1, k: 1 };
  const local = elapsed - done * slot;
  // trước khúc đầu tiên đi xong thì đứng ở đầu khúc; đã xong khúc trước thì đứng ở cuối khúc trước
  const k = Math.max(0, (local - (slot - move)) / move);
  return k > 0 || done === 0 ? { leg: done, k } : { leg: done - 1, k: 1 };
}

/** Vị trí đoàn ngựa theo giờ thật (ra tới rìa đúng lúc thương đoàn rời đi), null khi không có thương đoàn. */
export function caravanTrip(now: number, legs: number): { leg: number; k: number } | null {
  const s = caravanState(now);
  if (!s.here) return null;
  return legAt(now - (s.leavesAt - CARAVAN_STAY_MS), CARAVAN_STAY_MS, legs, CARAVAN_MOVE_MS);
}

export type PathPoint = [x: number, y: number];

/**
 * Điểm trên đường gấp khúc tại tiến độ t (0..1), chia đều theo độ dài thật.
 * Toạ độ là % khung ảnh; sx, sy = tỉ lệ khung (ví dụ 16 và 9) để % ngang và % dọc đo cùng đơn vị.
 * dir = -1 khi đoạn đang đi sang trái, 1 khi sang phải (để quay hình đoàn ngựa).
 */
export function alongPath(pts: PathPoint[], t: number, sx: number, sy: number): { x: number; y: number; dir: 1 | -1 } {
  const seg = pts.slice(1).map((b, i) => Math.hypot((b[0] - pts[i][0]) * sx, (b[1] - pts[i][1]) * sy));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const dir = b[0] < a[0] ? -1 : 1;
    if (d <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, d / seg[i]) : 0;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dir };
    }
    d -= seg[i];
  }
  return { x: pts[0][0], y: pts[0][1], dir: 1 };
}
