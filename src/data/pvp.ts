/**
 * PvP, ma tâm và truy nã (người chơi chốt 2026-12-27): ma tâm từ 30 thì bị Thiết gia truy nã, tiền thưởng tăng dần tới 100;
 * tới 100 thì bị trục xuất, thành ma đạo, không quay đầu; đồ trong nhà chưa lấy ra mất hết.
 * Các số còn lại là game tự đặt, chờ người chơi chốt (đánh dấu "chờ chốt").
 */

/** Ngưỡng bị truy nã / bị trục xuất (đã chốt) */
export const MA_TAM_WANTED = 30;
export const MA_TAM_EXPEL = 100;

/** Ma tâm cộng thêm khi ra tay trong PvP (chờ chốt) */
export const MA_TAM_ATTACK = 10;            // chủ động tấn công người không bị truy nã
export const MA_TAM_KILL = 20;              // hạ người không bị truy nã (cộng thêm vào lúc ra tay)

/** Chênh từ chừng này chuyển trở lên thì không tấn công được, trừ khi người thấp hơn đang bị truy nã (chờ chốt) */
export const PVP_RANK_GAP = 2;
/** Vừa thua PvP thì được miễn PvP chừng này (chờ chốt) */
export const PVP_SHIELD_MS = 30 * 60 * 1000;
/** Bị ai tấn công trước thì được đánh trả người đó trong chừng này mà không mang ma tâm (chờ chốt) */
export const PVP_REVENGE_MS = 10 * 60 * 1000;

/** Tiền thưởng truy nã (TẠM, cách tăng người chơi chốt sau): mỗi điểm ma tâm từ ngưỡng truy nã × chuyển */
export const BOUNTY_PER_POINT = 2;

/** Thành có tuần vệ Thiết gia: người bị truy nã không vào được */
export const DEMON_HUNT_AREAS = ["thiet-gia-thanh"];
/** Khu trong thành: an toàn cho người không bị truy nã (cùng với sơn trại của mỗi gia tộc) */
export const SAFE_AREAS = ["thuong-gia-thanh", "thiet-gia-thanh"];
