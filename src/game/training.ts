/**
 * Rèn luyện hằng ngày (hoạt động "ren-luyen"): mỗi việc một buổi mỗi ngày, cộng vĩnh viễn vào chỉ số thân thể tới trần của chuyển.
 * Hàm thuần nhận `now` / `rand`; số liệu ở data/training.ts. Chỉ số rèn được cộng vào thân thể ở vitality.bodyOf.
 */
import { STAT_LABEL, TRAIN_BY_ID, TRAIN_CAP, TRAIN_GAIN_MAX, TRAIN_GAIN_MIN, TRAIN_SECONDS, TRAIN_STAMINA, type TrainStat } from "../data/training";
import { dailyEvent } from "./daily";
import type { Progress, TrainingState } from "./types";

export const newTrainingState = (): TrainingState => ({ gained: { hp: 0, str: 0, def: 0, speed: 0 }, day: "", done: [], job: null });
const dayKey = (now: number) => new Date(now).toDateString();
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

/** Trần tổng chỉ số rèn được ở chuyển `rank` */
export const trainCap = (stat: TrainStat, rank: number) => TRAIN_CAP[stat][Math.min(Math.max(rank, 1), TRAIN_CAP[stat].length) - 1];
/** Phần trần tăng thêm của chuyển `rank` so với chuyển trước (mỗi buổi rèn được một phần ngẫu nhiên của số này) */
export const trainStep = (stat: TrainStat, rank: number) => trainCap(stat, rank) - (rank > 1 ? trainCap(stat, rank - 1) : 0);

/** Trạng thái rèn hôm nay (qua ngày thì làm mới danh sách việc đã làm; buổi đang rèn dở vẫn giữ) */
export function trainingToday(p: Progress, now = Date.now()): TrainingState {
  const t = p.training ?? newTrainingState();
  return t.day === dayKey(now) ? t : { ...t, day: dayKey(now), done: [] };
}

/** Lý do chưa rèn được việc `id` (null = rèn được) */
export function trainBlock(p: Progress, id: string, now = Date.now()): string | null {
  const k = TRAIN_BY_ID[id];
  if (!k) return "Không có việc này";
  const t = trainingToday(p, now);
  if (t.job && p.activity === "ren-luyen") return t.job.kind === id ? "Đang rèn" : "Đang rèn việc khác"; // buổi bỏ dở (đã sang việc khác) thì không tính
  if (t.done.includes(id)) return "Hôm nay đã rèn";
  if (t.gained[k.stat] >= trainCap(k.stat, p.rank) || trainStep(k.stat, p.rank) <= 0) return "Đã chạm trần của chuyển này";
  if (p.travel) return "Đang đi đường";
  if (p.injured) return "Đang trọng thương";
  if (p.stamina < TRAIN_STAMINA) return `Cần ${TRAIN_STAMINA} thể lực`;
  return null;
}

/** Bắt đầu buổi rèn: p phải đã chuyển sang hoạt động "ren-luyen" (gọi setActivity trước). Trừ thể lực lúc bắt đầu. */
export function startTraining(p: Progress, id: string, now = Date.now()): Progress {
  if (p.activity !== "ren-luyen") return p;
  if (trainBlock({ ...p, activity: "nghi" }, id, now)) return { ...p, activity: "nghi" };
  const t = trainingToday(p, now);
  return { ...p, stamina: p.stamina - TRAIN_STAMINA, training: { ...t, job: { kind: id, left: TRAIN_SECONDS } } };
}

/** Đếm giờ buổi rèn (đột biến p — bản sao trong vòng tick); đủ giờ thì cộng chỉ số ngẫu nhiên trong khoảng, tới trần thì dừng */
export function tickTraining(p: Progress, dt: number, rand: () => number = Math.random, now = Date.now()) {
  const t = p.training;
  if (p.activity !== "ren-luyen") return;
  if (!t?.job) { p.activity = "nghi"; return; }
  const left = t.job.left - dt;
  if (left > 0) { p.training = { ...t, job: { ...t.job, left } }; return; }
  const k = TRAIN_BY_ID[t.job.kind];
  const today = trainingToday(p, now);
  const cap = trainCap(k.stat, p.rank);
  const add = trainStep(k.stat, p.rank) * (TRAIN_GAIN_MIN + rand() * (TRAIN_GAIN_MAX - TRAIN_GAIN_MIN));
  const before = t.gained[k.stat];
  const after = Math.min(cap, before + add);
  p.training = { ...today, gained: { ...t.gained, [k.stat]: after }, done: [...today.done, k.id], job: null };
  p.activity = "nghi";
  dailyEvent(p, { type: "train" }, now);
  log(p, `${k.name} xong: ${STAT_LABEL[k.stat].toLowerCase()} +${(after - before).toFixed(2)} (đã rèn ${after.toFixed(1)} / ${cap}).`);
}
