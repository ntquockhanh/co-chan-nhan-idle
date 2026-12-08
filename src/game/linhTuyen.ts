// Suối linh (Tuyền Noãn Cổ) — logic thuần. Số liệu: data/linhTuyen.ts.
import type { Progress } from "./types";
import { LT_INTERVAL, LT_MIN_RANK, LT_STONES } from "../data/linhTuyen";

const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };

/** Lý do chưa dùng được Tuyền Noãn Cổ (null = dùng được). `cap` = dung lượng không khiếu. */
export function springBlock(p: Progress, uid: string, cap: number): string | null {
  const g = p.gu.find((x) => x.uid === uid);
  if (!g || g.defId !== "spring-egg-gu") return "Không có Tuyền Noãn Cổ.";
  if (!g.refined) return "Phải luyện hóa Tuyền Noãn Cổ trước.";
  if (p.linhTuyen) return "Đã có một suối linh — mỗi người chỉ giữ được một.";
  if (p.rank < LT_MIN_RANK) return `Cần tứ chuyển trở lên mới thúc nổi Tuyền Noãn Cổ.`;
  if (p.chanNguyen < cap - 1e-6) return "Chân nguyên phải đầy không khiếu — kích hoạt sẽ vét cạn.";
  return null;
}

/** Chôn Tuyền Noãn Cổ: mất Cổ, vét cạn chân nguyên, sinh suối linh */
export function plantSpringEgg(p: Progress, uid: string, cap: number, now = Date.now()): Progress {
  if (springBlock(p, uid, cap)) return p;
  const next: Progress = { ...p, gu: p.gu.filter((x) => x.uid !== uid), chanNguyen: 0, linhTuyen: { timer: 0, made: now }, log: [...p.log] };
  log(next, "Chôn Tuyền Noãn Cổ — chân nguyên vét cạn, một suối linh nhỏ phun lên. Cứ mỗi giờ suối linh cho nguyên thạch.");
  return next;
}

/** Bước thời gian (đột biến bản sao p trong vòng tick): mỗi chu kỳ cộng nguyên thạch. Trả số nguyên thạch nhận được. */
export function tickSpring(p: Progress, dt: number): number {
  const lt = p.linhTuyen;
  if (!lt) return 0;
  let timer = lt.timer + dt, got = 0;
  while (timer >= LT_INTERVAL) { timer -= LT_INTERVAL; got += LT_STONES; }
  p.linhTuyen = { ...lt, timer };
  p.nguyenThach += got;
  return got;
}
