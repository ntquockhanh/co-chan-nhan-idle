/**
 * Giảng đường học đường: nghe giảng, vấn đáp, đọc Cổ kinh để tăng lĩnh ngộ lưu phái.
 * Nguyên tác: học đường trưởng lão giảng cho học viên ngồi nghe (ch. 7); cảnh giới lưu phái là nhận thức cô đọng từ kinh nghiệm.
 * Game (người chơi chốt 2026-12-15): ba cách thêm lĩnh ngộ, vẫn chỉ tới trần đường thường (Chuẩn đại sư). Mọi con số là tự chế.
 */

/** Nghe giảng: thời gian một buổi (giây) và lĩnh ngộ nhận khi nghe xong; mỗi ngày một buổi */
export const LECTURE_S = 600;
export const LECTURE_XP = 60;
/** Lưu phái chính của người chơi được giảng nhiều hơn (trọng số so với lưu phái khác) */
export const LECTURE_MAIN_WEIGHT = 3;
/** Vấn đáp sau buổi giảng: số câu, lĩnh ngộ mỗi câu đúng, thưởng thêm khi đúng hết */
export const QUIZ_N = 3;
export const QUIZ_XP = 30;
export const QUIZ_ALL_BONUS = 30;
/** Cổ kinh: giá (cống hiến), lĩnh ngộ mỗi lần đọc, số lần mỗi tuần */
export const BOOK_COST = 50;
export const BOOK_XP = 100;
export const BOOK_PER_WEEK = 3;
