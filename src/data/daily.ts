/**
 * Nhiệm vụ hằng ngày (phát thưởng): mỗi ngày chấp sự gia tộc giao DAILY_COUNT việc ngẫu nhiên, đủ cả thì thêm một rương.
 * Toàn bộ là game tự đặt (người chơi chốt 2026-12-27). Tách riêng khỏi rèn luyện hằng ngày.
 */

export type DailyKind = "kill" | "explore" | "feed" | "family" | "train" | "cultivate";

/** Mẫu việc: khoảng số lượng [thấp, cao] và lời giao */
export const DAILY_KINDS: Record<DailyKind, { n: [number, number]; label: (n: number) => string }> = {
  kill: { n: [2, 4], label: (n) => `Săn ${n} dã thú` },
  explore: { n: [6, 12], label: (n) => `Thám hiểm ${n} lượt` },
  feed: { n: [2, 3], label: (n) => `Cho Cổ ăn ${n} lần` },
  family: { n: [1, 2], label: (n) => `Trả ${n} nhiệm vụ gia tộc` },
  train: { n: [2, 2], label: (n) => `Rèn luyện ${n} buổi` },
  cultivate: { n: [10, 20], label: (n) => `Bế quan tu luyện ${n} phút` },
};

export const DAILY_COUNT = 4;
/** Thưởng mỗi việc: nguyên thạch × chuyển, cống hiến */
export const DAILY_TASK_STONES = 6;
export const DAILY_TASK_CONTRIB = 5;
/** Rương khi xong đủ việc: nguyên thạch × chuyển, cống hiến, số vật liệu vùng quanh nhà */
export const DAILY_CHEST_STONES = 15;
export const DAILY_CHEST_CONTRIB = 10;
export const DAILY_CHEST_MATS = 2;
/** Tỉ lệ rương có thêm một vật liệu quý (giá trị từ DAILY_RARE_VALUE trở lên) */
export const DAILY_RARE_CHANCE = 0.05;
export const DAILY_RARE_VALUE = 6;
