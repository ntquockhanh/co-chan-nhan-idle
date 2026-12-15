/**
 * Bí địa gia tộc (hang dưới lòng sơn trại).
 * Nguyên tác: tổ đời một tìm thấy nguyên tuyền trong hang rồi mới dựng trại; nguyên tuyền sinh nguyên thạch nuôi cả tộc;
 * Cổ Sư thường không được xuống, chỉ trưởng lão, tộc trưởng và Cổ Sư Ám đường canh giữ (ch. 156). Trong mật thất có Cổ phương:
 * Cổ Sư nhất, nhị chuyển phải trả nguyên thạch hoặc điểm mới được xem; trưởng lão tam chuyển cũng chưa được xem Cổ phương tứ,
 * ngũ chuyển (ch. 156). Hầm Cổ giữ Cổ tam, tứ chuyển, ai có Thưởng lệnh mới được xuống chọn một con (ch. 158).
 * Game (người chơi chốt 2026-12-15): ba khu Hầm Cổ / Tàng phương thất / Nguyên tuyền; mọi con số dưới đây là tự chế.
 */

/** Từ chuyển này là trưởng lão: vào Tàng phương miễn phí, tu luyện ở nguyên tuyền */
export const ELDER_RANK = 3;
/** Nhất, nhị chuyển: phí vào Tàng phương thất (cống hiến) và thời gian mỗi lượt */
export const SECRET_PASS_COST = 20;
export const SECRET_PASS_MS = 30 * 60_000;
/** Tàng phương: xem được Cổ phương tới chuyển max(mức này, chuyển hiện tại) */
export const RECIPE_VIEW_MIN = 2;
/** Cổ phương tứ chuyển trở lên: giá chép tối thiểu (giá chợ mặc định quá rẻ so với Cổ tứ chuyển) */
export const RECIPE_R4_MIN_PRICE = 2000;
/** Nguyên tuyền: tu luyện (ôn dưỡng và hồi chân nguyên) nhanh hơn, mỗi ngày tối đa chừng này giây */
export const SPRING_MULT = 1.5;
export const SPRING_DAILY_S = 3600;
/** Hầm Cổ: mỗi tuần bày Cổ tam chuyển; từ tam chuyển thêm suất Cổ tứ chuyển */
export const CAVE_PER_WEEK = 5;
export const CAVE_VALUE: [number, number] = [1400, 2200];
export const CAVE_R4_PER_WEEK = 1;
export const CAVE_R4_VALUE: [number, number] = [6000, 9000];
