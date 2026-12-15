/**
 * Dược đường gia tộc.
 * Nguyên tác: Dược đường do trưởng lão Dược Cơ quản, giữ các Cổ Sư trị thương của tộc, lập báo cáo thương vong;
 * thời lang triều Dược đường quá tải và ra lệnh mọi Cổ Sư có Cửu Diệp Sinh Cơ Thảo phải tạm giao cho tộc (ch. 148–159).
 * Game (người chơi chốt 2026-12-15): trả phí trị thương (nguyên thạch hoặc cống hiến), trưng thu dược liệu lấy cống hiến.
 * Mọi con số dưới đây là tự chế.
 */

/** Phí hồi đầy khí huyết từ 0 (trả theo phần đã mất), theo chuyển; chuyển cao hơn dùng mức cuối */
export const HEAL_FEE = [0, 10, 25, 60, 150];
/** Trong đợt lang triều Dược đường quá tải: phí trị thương nhân lên */
export const HEAL_TIDE_MULT = 2;
/** Trong đợt lang triều trưng thu dược liệu: cống hiến nhân lên */
export const HERB_TIDE_MULT = 1.5;
/** Dược liệu Dược đường trưng thu: vật liệu thảo dược, lá sinh cơ (vật phẩm), Cửu Diệp Sinh Cơ Thảo (Cổ) */
export const HERB_MATS = ["thao-duoc", "ginseng-roots", "young-autumn-grass", "intimate-grass"];
export const HERB_ITEMS = ["sinh-co-diep"];
export const HERB_GU = ["nine-leaf-vitality-grass"];
