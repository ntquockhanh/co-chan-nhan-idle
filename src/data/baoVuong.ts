// Truyền thừa Bạo Vương (cột đỏ, Viêm đạo) trên Tam Xoa sơn.
// Nguyên tác (Saga of Gu; truyện ch. 324, 346–347, 352, 356, 376–377, 391–392): chìa khóa là Bạo Đản Cổ; Bạo Vương là Cổ Sư Viêm đạo,
// truyền thừa chọn người kế thừa Viêm đạo; mới vào chỉ dùng được Cổ chìa khóa nhất chuyển. Bên trong: Hồng Đản thôn — Hồng Đản nhân
// cỡ trẻ sơ sinh, trứng đỏ trên ngực, nhà đá núi lửa, đánh theo bầy; mục tiêu mỗi vòng là dùng Bạo Đản Cổ diệt sạch chúng.
// Phương Nguyên để chúng ùa tới đánh trọng thương gần chết rồi mới ra tay (có tính toán). Bạo Vương có tám Đản Hậu sinh ra Đản nhân.
// Cuối cùng có cửa đá cao — phá nổ được thì lấy truyền thừa cuối; phải có sức phá kiểu hỏa.
// Game: 100 vòng như hai cột kia (người chơi chốt); ba chiến thuật, khí huyết trong truyền thừa, 8 vòng Đản Hậu, cửa đá vòng 100 —
// cách chơi và mọi con số dưới đây do game đặt (chờ người chơi chốt). Lịch mở chung với cột vàng (data/khuyenVuong.ts).

/** Sức phá của người chơi = theo chuyển × theo cảnh giới Viêm đạo */
export const BV_RANK_POWER = 1.6;
export const BV_SKILL_BASE = 0.3;
export const BV_SKILL_PER_REALM = 0.7;

/** Sức bầy Hồng Đản nhân: vòng 1 = gốc; mỗi 10 vòng ×; trong bậc mỗi vòng +%; độ lệch mỗi trận */
export const BV_EGG_BASE = 0.8;
export const BV_TIER_MULT = 1.365;
export const BV_IN_TIER = 0.04;
export const BV_EGG_SPREAD = 0.15;

/** Tám vòng Đản Hậu (nguyên tác: tám Đản Hậu) — bầy được Đản Hậu che chở, mạnh gấp bội */
export const BV_EMPRESS_ROUNDS = [11, 22, 33, 44, 55, 66, 77, 88];
export const BV_EMPRESS_MULT = 1.4;
/** Vòng 100 — cửa đá: phải phá nổ trong một đòn; cửa không đánh lại nhưng mỗi lần dồn sức hụt vẫn hao khí huyết */
export const BV_DOOR_ROUND = 100;
export const BV_DOOR_MULT = 1.3;

/** Khí huyết trong truyền thừa (đầy khi mới vào mỗi lần); mốc 10 vòng hồi thêm; về 0 là bị đẩy ra, làm lại từ vòng 1 */
export const BV_HP = 100;
export const BV_CHECKPOINT_HEAL = 30;

/** Chiến thuật: hệ số sức / độ lệch / khí huyết mất khi thắng / khi thua (nhân theo độ chênh sức bầy ÷ sức mình, kẹp 0,5–2) */
export type BvTactic = "xa" | "giu" | "du";
export const BV_TACTICS: Record<BvTactic, { name: string; desc: string; mult: number; spread: number; hpWin: number; hpLose: number }> = {
  xa:  { name: "Đánh từ xa", desc: "Ném Bạo Đản đốt từng bầy. Ít bị thương nhưng dễ không diệt kịp.", mult: 0.9, spread: 0.12, hpWin: 2, hpLose: 12 },
  giu: { name: "Giữ thế", desc: "Vừa đánh vừa lùi, cân bằng.", mult: 1.1, spread: 0.18, hpWin: 5, hpLose: 22 },
  du:  { name: "Dụ vào nổ dây chuyền", desc: "Để bầy ùa tới rồi nổ — trứng đỏ nổ lan diệt cả đàn. Bị thương nặng, quá tay thì chết.", mult: 1.45, spread: 0.3, hpWin: 10, hpLose: 38 },
};
export const BV_HP_PRESSURE: [number, number] = [0.5, 2];

/** Thưởng: nguyên thạch mỗi vòng = vòng × hệ số; hạ Đản Hậu: Cổ Viêm đạo (tam chuyển; từ vòng 50 tứ chuyển) + nguyên thạch lớn */
export const BV_STONES_PER_ROUND = 3;
export const BV_EMPRESS_STONES = 200;        // × số bậc
export const BV_EMPRESS_GU_RANK4_FROM = 50;
/** Phá cửa đá (vòng 100): chân truyền — Tuyền Noãn Cổ (nguyên tác: có được khi giết một số Đản nhân; công dụng game: data/linhTuyen.ts) */
export const BV_TRUE_GU = "spring-egg-gu";
/** Lĩnh ngộ Viêm đạo mỗi vòng thắng */
export const BV_XP_PER_WIN = 4;
/** Vào: thể lực, số lần mỗi ngày (riêng cột đỏ) */
export const BV_STAMINA = 60;
export const BV_ENTRIES_PER_DAY = 1;
