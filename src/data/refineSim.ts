// Luyện hóa chủ động (song song với luyện hóa tự động).
// Nguyên tác (ch. 10): rót chân nguyên vào thì Cổ kháng cự, đẩy chân nguyên ra; phải luyện liên tục, bổ sung không khiếu và
// củng cố từng phần đã chiếm được thì tiến độ mới giữ được; kỹ năng điều chân nguyên và sự kiên nhẫn quyết định.
// Game: mọi con số dưới đây do game đặt (người chơi chốt 2026-12-08: giữ cả hai chế độ, chơi tốt nhanh ~×2,5, phản kích không mất máu).

/** Nhịp mô phỏng (giây) */
export const RF_TICK = 0.1;
/** Tốc độ rót khi giữ nút = ôn dưỡng tối đa × hệ số này (trừ hao do củng cố và phản kích, chơi tốt còn ~×2,5) */
export const RF_POUR_MULT = 4.4;
/** Củng cố: mất chừng này giây, trong lúc đó không rót được; xong thì phần tạm thời thành phần đã chốt */
export const RF_CONSOLIDATE_T = 0.6;
/** Cổ phản kích: khoảng cách ngẫu nhiên (giây); báo trước RF_ATK_WARN giây */
export const RF_ATK_INTERVAL: [number, number] = [3.5, 7];
export const RF_ATK_WARN = 1;
/** Cổ cao chuyển hơn mình: phản kích dày hơn ×0,75 mỗi chuyển; thấp chuyển hơn thì thưa hơn ×1,25 mỗi chuyển */
export const RF_ATK_GAP_UP = 0.75;
export const RF_ATK_GAP_DOWN = 1.25;
/** Đang rót mà trúng phản kích: chân nguyên bị đẩy ra = số giây rót này (không mất khí huyết) */
export const RF_PUSH_OUT = 1.5;
/** Hút nguyên thạch: mỗi lần bấm nạp lại phần này dung lượng không khiếu (giá theo STONE_ESSENCE) */
export const RF_REFILL_FRAC = 0.3;
