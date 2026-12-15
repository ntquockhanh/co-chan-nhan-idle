/**
 * Đại điện gia tộc: Từ đường (thắp hương), phong trưởng lão, bổng lộc trưởng lão.
 * Nguyên tác: Cổ sư tam chuyển trong tộc được phong trưởng lão, nhận bổng lộc và quyền hạn của tộc.
 * Game (người chơi chốt 2026-12-15): mọi con số là tự chế.
 */
/** Thắp hương mỗi ngày một lần */
export const INCENSE_CONTRIB = 3;
/** Thắp đủ chuỗi ngày liên tiếp thì thưởng thêm */
export const INCENSE_STREAK = 7;
export const INCENSE_STREAK_CONTRIB = 15;
/** Giữ nút bao lâu để thắp hương (ms) */
export const INCENSE_HOLD_MS = 1200;
/** Phong trưởng lão (một lần): nguyên thạch, lệnh bài đặc cách */
export const ELDER_GIFT_STONES = 200;
export const ELDER_GIFT_TOKENS = 1;
/** Bổng lộc trưởng lão mỗi tuần (nguyên thạch) */
export const ELDER_SALARY = 100;

/** Dữ kiện nguyên tác hiện ở Từ đường (tóm tắt bằng lời game, không chép văn truyện) */
export const LORE_CO_NGUYET = [
  "Cổ Nguyệt sơn trại dựng trên Thanh Mao sơn, cùng núi với Bạch gia trại và Hùng gia trại.",
  "Nguyệt Quang Cổ là Cổ đặc trưng của Cổ Nguyệt; học viên mới thức tỉnh được tộc ban.",
  "Nguyệt Quang Cổ ăn cánh hoa nguyệt lan trồng trong trại.",
  "Thiếu niên mười lăm tuổi dự lễ thức tỉnh, ai mở được khổ hải thì vào học đường.",
  "Tộc trưởng Cổ Nguyệt đời này là Cổ Nguyệt Bác.",
  "Phương Nguyên và Phương Chính là anh em song sinh mồ côi, do cậu mợ nuôi lớn.",
  "Lang triều tràn tới Thanh Mao sơn; tộc trưởng Cổ Nguyệt Bác chỉ huy cả trại chống giữ.",
];
export const LORE_GENERIC = [
  "Từ đường thờ các đời tộc trưởng; con cháu thắp hương để nhớ gốc gác.",
  "Cổ sư nhất, nhị chuyển là học viên và Cổ sư thường; tam chuyển trở lên mới được phong trưởng lão.",
  "Gia tộc ban thưởng theo cống hiến; ai làm nhiều cho tộc thì được vào kho, vào bí địa.",
];
