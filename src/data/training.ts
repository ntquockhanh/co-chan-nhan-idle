/**
 * Rèn luyện hằng ngày: bốn việc, mỗi việc một lần mỗi ngày, cộng vĩnh viễn vào một chỉ số thân thể tới trần của chuyển hiện tại.
 * Toàn bộ là game tự đặt (người chơi chốt 2026-12-27): nguyên tác không có việc rèn thân tăng chỉ số; trần giữ tạm, sẽ chỉnh sau.
 */

export type TrainStat = "hp" | "str" | "def" | "speed";

export interface TrainKind { id: string; stat: TrainStat; name: string; desc: string }

export const TRAIN_KINDS: TrainKind[] = [
  { id: "ganh-da", stat: "hp", name: "Gánh đá lên núi", desc: "Gánh đá vác lên dốc tới khi kiệt sức — khí huyết dày thêm." },
  { id: "danh-coc", stat: "str", name: "Đánh cọc đá", desc: "Đấm vào cọc đá tới rướm máu — công tăng." },
  { id: "dung-tan", stat: "def", name: "Đứng tấn dưới thác", desc: "Chịu nước thác dội lên người — thủ tăng." },
  { id: "chay-vach", stat: "speed", name: "Chạy vách núi", desc: "Chạy dọc vách đá, sẩy chân là ngã — tốc độ tăng." },
];
export const TRAIN_BY_ID: Record<string, TrainKind> = Object.fromEntries(TRAIN_KINDS.map((k) => [k.id, k]));

export const STAT_LABEL: Record<TrainStat, string> = { hp: "Khí huyết", str: "Công", def: "Thủ", speed: "Tốc độ" };

/** Thể lực mỗi buổi rèn */
export const TRAIN_STAMINA = 20;
/** Thời gian một buổi rèn (giây); đang rèn thì không làm việc khác */
export const TRAIN_SECONDS = 10 * 60;
/** Tổng chỉ số rèn được tối đa khi đang ở chuyển 1…5 */
export const TRAIN_CAP: Record<TrainStat, number[]> = {
  hp: [20, 40, 80, 160, 320],
  str: [5, 10, 15, 20, 25],
  def: [1, 2, 3, 4, 5],
  speed: [1, 1, 2, 2, 3],
};
/** Mỗi buổi cộng ngẫu nhiên trong khoảng này × phần tăng thêm của chuyển hiện tại (trung bình 10% → ~10 ngày chạm trần) */
export const TRAIN_GAIN_MIN = 0.05;
export const TRAIN_GAIN_MAX = 0.15;
