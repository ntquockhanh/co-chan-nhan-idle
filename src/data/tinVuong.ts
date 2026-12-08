// Truyền thừa Tín Vương (cột lam, Luyện đạo) trên Tam Xoa sơn.
// Nguyên tác (truyện ch. 324, 356–358; Saga of Gu): muốn vào phải có Chỉ Hạc Cổ; 100 vòng, độ khó tăng mỗi 10 vòng; mỗi vòng đấu luyện
// Cổ với "mao nhân" (người lông lá), càng về sau mao nhân càng to lớn, khôn ngoan; Cổ đem dùng phải thuộc Luyện đạo. Khoảng 20 vòng đầu
// Phương Nguyên nịnh nọt làm mao nhân phân tâm, luyện hỏng; từ vòng 30 chỉ còn cách đấu ngang tài. Vật liệu luyện Cổ của các vòng trước
// được giữ lại dùng cho vòng sau (mẹo Tín Vương để lại). Từ vòng 40 có thưởng tương ứng: Cổ Luyện đạo, cổ phương, nguyên thạch — rất hậu.
// Qua vòng 44 Phương Nguyên được cho cơ hội rời đi. Vòng 90–100 thường phải ngũ chuyển.
// Game: mọi con số dưới đây do game đặt (chờ người chơi chốt). Lịch mở chung với cột vàng (data/khuyenVuong.ts).

/** Sức luyện Cổ của người chơi = theo chuyển × theo cảnh giới Luyện đạo × vật liệu bỏ ra × cách luyện */
export const TV_RANK_POWER = 1.6;            // mỗi chuyển ×1,6 (chân nguyên chất hơn, luyện Cổ cao chuyển hơn)
export const TV_SKILL_BASE = 0.3;            // người không chuyên Luyện đạo
export const TV_SKILL_PER_REALM = 0.7;       // mỗi bậc cảnh giới Luyện đạo
/** Vật liệu luyện Cổ (tích lũy trong truyền thừa, giữ qua các lần vào): mỗi phần bỏ ra +5% sức luyện;
 *  mỗi vòng bỏ tối đa 10 phần + 4 phần mỗi bậc 10 vòng (Cổ chuyển cao ăn nhiều vật liệu hơn) */
export const TV_MAT_BONUS = 0.05;
export const TV_MAX_INVEST = 10;
export const TV_MAX_INVEST_PER_TIER = 4;
export const TV_START_MATS = 5;
/** Thắng vòng thuộc bậc t (0–9): nhận 1 + t phần vật liệu */
export const TV_MATS_PER_WIN = 1;

/** Sức mao nhân: vòng 1 = gốc; mỗi 10 vòng ×; trong bậc mỗi vòng +% */
export const TV_MAO_BASE = 0.8;
export const TV_TIER_MULT = 1.455;
export const TV_IN_TIER = 0.04;
/** Độ lệch ngẫu nhiên của mao nhân mỗi lần luyện */
export const TV_MAO_SPREAD = 0.15;

/** Cách luyện: hệ số trung bình / độ lệch */
export type TvApproach = "can-trong" | "binh-thuong" | "lieu";
export const TV_APPROACH: Record<TvApproach, { name: string; desc: string; mean: number; spread: number }> = {
  "can-trong":   { name: "Cẩn trọng", desc: "Chắc tay, ít khi hỏng nhưng khó vượt trội.", mean: 0.95, spread: 0.08 },
  "binh-thuong": { name: "Bình thường", desc: "Luyện như thường lệ.", mean: 1, spread: 0.15 },
  "lieu":        { name: "Liều", desc: "Dồn sức một lần: có thể vượt xa, cũng dễ hỏng.", mean: 1.12, spread: 0.3 },
};
/** Nịnh nọt làm mao nhân phân tâm (chỉ có tác dụng trước vòng 30): mao nhân luyện kém đi; có khi bị nhìn thấu, mao nhân lại cố hơn */
export const TV_FLATTER_UNTIL = 29;
export const TV_FLATTER_MULT = 0.75;
export const TV_FLATTER_CAUGHT = 0.25;
export const TV_FLATTER_CAUGHT_MULT = 1.15;

/** Chuyển của Cổ mỗi vòng phải luyện, theo bậc 10 vòng; không luyện nổi Cổ cao hơn chuyển mình (vòng 91–100 cần ngũ chuyển) */
export const TV_TASK_RANK = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5];

/** Thưởng: nguyên thạch mỗi vòng thắng = vòng × hệ số; từ vòng 40, mỗi mốc 10 vòng: một cổ phương tứ chuyển chưa biết + nguyên thạch lớn */
export const TV_STONES_PER_ROUND = 3;
export const TV_REWARD_FROM = 40;
export const TV_MILESTONE_STONES = 200;      // × số bậc
/** Qua vòng 100: chân truyền — Bách Chiến Bất Bại Cổ (nguyên tác: Phong Thiên Vũ nhận sau vòng 100, ch. 389) */
export const TV_TRUE_GU = "undefeated-hundred-battles-gu";
/** Lĩnh ngộ Luyện đạo mỗi vòng thắng */
export const TV_XP_PER_WIN = 4;
/** Vào: thể lực, số lần mỗi ngày (riêng cột lam) */
export const TV_STAMINA = 60;
export const TV_ENTRIES_PER_DAY = 1;
