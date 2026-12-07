/**
 * Dã Cổ ký sinh trong thú vương (nguyên tác, ch. 114 / 167): thú vương nguy hiểm gấp nhiều lần thú thường vì trong
 * người có một hai con Cổ sống cộng sinh, bị tấn công thì chui ra trợ giúp; vạn thú vương (Lôi Quan Lang của lang triều)
 * mang cả đàn dã Cổ, chết thì dã Cổ bay tán loạn.
 * Số con theo nguyên tác ("một hai con"); mọi hệ số còn lại do game đặt.
 */
export const KING_WILD_GU: [number, number] = [1, 2];   // thú vương thường (và Lôi Quan Lang dẫn bầy)
export const LEADER_WILD_GU: [number, number] = [1, 1]; // đàn sói thú triều do Dũng Điện Lang dẫn
export const BOSS_WILD_GU: [number, number] = [3, 4];   // vạn thú vương thú triều
export const WILD_GU_POWER = 0.6;     // đòn dã Cổ (uy lực 5) = 60% cú vồ của thú chủ (dã Cổ không có Cổ Sư điều khiển)
export const WILD_GU_EVERY = 2;       // Cổ công kích ra tay mỗi 2 lượt của thú
export const WILD_GU_SHIELD = 2;      // Cổ phòng ngự: hộ thể đầu trận = sức đỡ × 2
export const WILD_GU_HEAL = 0.04;     // Cổ trị liệu: hồi 4% khí huyết mỗi lượt của thú
export const WILD_GU_HP = 1.5;        // Cổ tăng cường máu: hệ số cộng cho thú (so với người)
export const WILD_GU_CAPTURE = 0.3;   // thắng trận: 30% bắt được một con dã Cổ đang bay tán loạn
export const WILD_GU_PATH_WEIGHT = 4; // dã Cổ cùng lưu phái với thú dễ cộng sinh hơn
