// Truyền thừa / bí cảnh.
// Nguyên tác: Cổ Sư trước khi chết để lại truyền thừa — đất thử thách chia nhiều ải, ải trước cho đồ để qua ải sau
// (Hoa Tửu Hành Giả: Bạch Thỉ Cổ tăng sức → đẩy tảng đá chặn đường), phần thưởng nhận dần qua nhiều lần vào;
// có truyền thừa ma đạo cực kỳ tàn độc; ai phá hết trước thì lấy, truyền thừa đóng lại.
// Game không dùng truyền thừa Hoa Tửu Hành Giả (cơ duyên của Phương Nguyên) — chỉ truyền thừa Cổ Sư vô danh.
// Mọi con số dưới đây là số liệu game (đã chốt với người chơi, độ khó vừa → cao).

export type StageKind = "suc" | "chien" | "bay" | "khoa";
export const STAGE_NAME: Record<StageKind, string> = { suc: "Ải sức", chien: "Ải thủ vệ", bay: "Ải bẫy", khoa: "Ải chìa khóa" };

/** Xác suất gặp manh mối mỗi lượt thám hiểm, theo độ nguy hiểm vùng */
export const CLUE_CHANCE: Record<1 | 2 | 3, number> = { 1: 0.0003, 2: 0.001, 3: 0.002 };
export const MAX_CLUES = 3;                 // giữ tối đa 3 truyền thừa chưa phá xong
export const CLUE_OVERFLOW_STONES = 30;     // manh mối thừa đổi thành nguyên thạch × chuyển
export const ENTER_STAMINA = 30;            // thể lực mỗi lần vào
export const PRIVATE_COOLDOWN_MS = 30 * 60_000; // phá / thử xong một ải phải ra, 30 phút sau mới vào lại
export const DEMONIC_CHANCE = 0.25;         // truyền thừa ma đạo (bẫy) — bên ngoài không phân biệt
export const DEMONIC_REWARD_MULT = 1.5;

export const stageCount = (ownerRank: number) => (ownerRank <= 2 ? 3 : ownerRank === 3 ? 4 : 5);

// Ải sức: tổng sức (thân thể + Cổ) cần đạt
export const STRENGTH_BASE = 12;
export const STRENGTH_PER_RANK = 2;
export const strengthNeed = (ownerRank: number) => STRENGTH_BASE + STRENGTH_PER_RANK * ownerRank;

// Ải thủ vệ: số dã thú đánh liên tiếp (khí huyết không hồi giữa các trận)
export const GUARDS_MID = 2;
export const GUARDS_FINAL = 2;              // + 1 thú vương ở ải cuối
export const GUARD_SCALE_PER_RANK = 1.6;    // chủ nhân chuyển cao hơn dã thú sẵn có → nhân chỉ số

// Ải bẫy: chọn 1 trong 3 cửa
export const TRAP_HURT = 0.45;              // mất 45% khí huyết tối đa
export const TRAP_POISON = 0.25;            // trúng độc: mất 25% và bị thương
export const TRAP_DEATH: [number, number] = [0.8, 1.05]; // cửa tử của truyền thừa ma đạo

// Phần thưởng
export const STONES_PER_STAGE: [number, number] = [40, 120]; // × chuyển chủ nhân
export const MID_GU_CHANCE = 0.5;
export const MID_BOOK_CHANCE = 0.25;
/** Ải cuối: luôn có 1 Cổ lưu phái truyền thừa; thêm một món hiếm (cực hiếm) */
export const FINAL_SPECIAL = { chanTruyen: 0.08, mongCanh: 0.015, biPhap: 0.005 };
export const biPhapFor = (ownerRank: number) => (ownerRank >= 5 ? "bi-phap-tron-4" : ownerRank === 4 ? "bi-phap-tron-3" : ownerRank >= 2 ? "bi-phap-tron-2" : null);

// ── Truyền thừa chung (nhiều người chơi) ──
export const SHARED_SLOTS_UTC = [1, 13];    // 08:00 và 20:00 giờ Việt Nam
export const SHARED_OPEN_MS = 2 * 3600_000; // mỗi đợt mở 2 giờ
export const SHARED_STAGES = 5;
export const SHARED_LATE_RATIO = 0.3;       // phá ải sau người khác: chỉ nhận 30% nguyên thạch
export interface SharedTier { id: string; name: string; ownerRank: number; minRank: number; maxRank: number }
export const SHARED_TIERS: SharedTier[] = [
  { id: "t2", name: "Truyền thừa nhị chuyển", ownerRank: 2, minRank: 1, maxRank: 2 },
  { id: "t3", name: "Truyền thừa tam chuyển", ownerRank: 3, minRank: 2, maxRank: 3 },
  { id: "t4", name: "Truyền thừa tứ chuyển", ownerRank: 4, minRank: 3, maxRank: 4 },
];
/** Đối thủ máy (Cổ Sư các gia tộc khác trên núi — Bạch gia, Hùng gia là hai sơn trại cùng Thanh Mao sơn trong nguyên tác) */
export const RIVALS = ["Cổ Sư Bạch gia", "Cổ Sư Hùng gia", "Cổ Sư Bạch gia (2)", "Tán tu"];
export const RIVAL_STAGE_MIN: [number, number] = [12, 30]; // phút mỗi ải
export const RIVAL_GIVE_UP = 0.12;          // mỗi ải có 12% bỏ cuộc / bị thương rút lui
