// Tổ đội + thú triều (lang triều).
// Nguyên tác (Thanh Mao sơn, ch.123–171): ba sơn trại Cổ Nguyệt, Bạch, Hùng tạm gác thù hận cùng chống lang triều; bảng chiến công
// lấy tiểu tổ làm đơn vị, xếp hạng tổ của cả ba nhà; một mắt Điện Lang = 10 điểm công trạng; 5 điểm = một bao gạo 500g;
// 25 điểm = một viên nguyên thạch; Cổ đặc trưng (Nguyệt Quang, Hùng Lực, Khê Lưu) không đổi được; Cổ sư nhất chuyển ở tổ hậu cần
// trong làng; Phương Nguyên tính bán lá sinh cơ lấy công trạng; sói tràn vào làng; Lôi Quan Lang (vạn thú vương) phải đánh trước;
// sau lang triều thiếu lương thực. Số liệu còn lại là game (đã chốt với người chơi).

// ── Tổ đội ──
export const PARTY_MAX = 5;
export const HIRE_MAX_PER_PARTY = 2;
export const HIRE_PRICE_PER_RANK_DAY = 20;     // nguyên thạch × chuyển / ngày
export const HIRE_POWER = 0.7;                 // sức chiến đấu so với người chơi cùng chuyển
export const HIRE_MERIT_CUT = 0.3;             // phần công trạng người thuê giữ lại (trả công)
export const HIRE_DEATH_PER_WAVE = 0.05;       // mỗi đợt sói có thể tử trận
export const HIRE_FIRST = ["Cổ Nguyệt", "Bạch", "Hùng"];
export const HIRE_GIVEN = ["Lâm", "Sơn", "Hà", "Phong", "Thạch", "Vân", "Hải", "Mộc", "Tùng", "Liễu", "Nham", "Khê"];

// ── Lịch thú triều (cả làng chung một đợt) ──
const H = 3600_000, D = 24 * H, M = 60_000;
export interface TideTiming { cycle: number; alarm: number; tide: number; wave: number; boss: number }
export const TIDE_REAL: TideTiming = { cycle: 18 * D, alarm: 1 * D, tide: 3 * D, wave: 6 * H, boss: 12 * H }; // ~2,5 tuần một đợt
export const TIDE_TEST: TideTiming = { cycle: 3 * H, alarm: 10 * M, tide: 60 * M, wave: 15 * M, boss: 15 * M };
export const TIDE_ANCHOR = Date.UTC(2026, 11, 7, 1, 0, 0); // mốc đợt đầu: 08:00 giờ VN 07/12/2026 bắt đầu báo động

/** Làng: ba nhà Thanh Mao sơn chung một lang triều (nguyên tác); phe khác mỗi phe một thú triều riêng (game) */
export const THANH_MAO = ["co-nguyet", "bach", "hung"];
export const villageOf = (factionId: string) => (THANH_MAO.includes(factionId) ? "thanh-mao" : factionId);

// ── Công trạng ──
export const MERIT_EYE = 10;                    // mắt Điện Lang (nguyên tác)
export const MERIT_EYE_BOLD = 40;               // mắt Dũng Điện Lang (bách thú vương)
export const MERIT_LEAF = 15;                   // nộp lá sinh cơ (hậu cần)
export const MERIT_BOSS_PER_100 = 5;            // đánh Lôi Quan Lang: mỗi 100 sát thương
export const EYE_ITEM = "mat-dien-lang";
export const EYE_BOLD_ITEM = "mat-dung-dien-lang";
export const SIGNATURE_GU = ["moonlight-gu", "bear-strength-gu", "stream-gu"]; // không đổi được
export interface ExchangeDef { id: string; kind: "item" | "stones" | "gu"; ref: string; qty: number; cost: number; limit?: number }
export const EXCHANGE: ExchangeDef[] = [
  { id: "gao", kind: "item", ref: "gao", qty: 1, cost: 5 },                 // nguyên tác
  { id: "nguyen-thach", kind: "stones", ref: "", qty: 1, cost: 25 },       // nguyên tác
  { id: "la-sinh-co", kind: "item", ref: "sinh-co-diep", qty: 1, cost: 40 },
  { id: "thit-thu", kind: "item", ref: "thit-thu", qty: 1, cost: 15 },
  { id: "co-thi-trang", kind: "gu", ref: "white-boar-gu", qty: 1, cost: 1500, limit: 1 },
  { id: "co-bach-ngoc", kind: "gu", ref: "white-jade-gu", qty: 1, cost: 4000, limit: 1 },
];

// ── Thám hiểm lúc báo động / lang triều: gặp dã thú thì phần lớn là Điện Lang, giết được khoét mắt ──
export const TIDE_WOLF_CHANCE = 0.6;

// ── Đợt sói công làng ──
export const WAVE_STAMINA = 10;                 // mỗi trận với một con sói
export const WAVE_MAX_FIGHTS = 6;               // tối đa mỗi người mỗi đợt
export const WAVE_MIN_RANK = 2;                 // nhất chuyển ở tổ hậu cần (nguyên tác)
export const WAVE_BOLD_CHANCE = 0.15;           // đàn do Dũng Điện Lang dẫn
export const WAVE_PACK = 3;                     // mỗi trận là một đàn 3 con (sói tràn như thủy triều)
export const WAVE_PACK_HP = 2.6;                // chỉ số cả đàn so với một con
export const WAVE_PACK_ATK = 1.5;
export const WAVE_THRESHOLD_MULT = 1.05;        // ngưỡng giữ làng = sói tổ máy diệt (kỳ vọng) × 1,05
export const WAVE_FAIL_HOME_LOSS = 0.2;         // thủ làng thất bại: mất 20% đồ cất ngoài mật thất (hàng rào giảm); nhà không rào mất vườn

// ── Tổ máy (Cổ Sư cấp cao ít, cấp thấp nhiều) ──
export interface NpcRank { rank: number; groups: number; killsPerWave: number; dieChance: number; bossDmg: number }
export const NPC_ROSTER: NpcRank[] = [
  { rank: 1, groups: 0, killsPerWave: 0, dieChance: 0, bossDmg: 0 },        // hậu cần, không ra tuyến đầu
  { rank: 2, groups: 14, killsPerWave: 5, dieChance: 0.06, bossDmg: 600 },
  { rank: 3, groups: 4, killsPerWave: 14, dieChance: 0.03, bossDmg: 3000 },
  { rank: 4, groups: 1, killsPerWave: 35, dieChance: 0.01, bossDmg: 12000 }, // trưởng lão / tộc trưởng
];
export const NPC_MERIT_PER_KILL = MERIT_EYE;

// ── Lôi Quan Lang ──
export const BOSS_ID = "loi-quan-lang";
export const BOSS_RANK = 3;                     // vạn thú vương: áp chế cảnh giới người chơi nhị chuyển
export const BOSS_ATK_MULT = 1.15;               // chỉ số so với Lôi Quan Lang thường
export const BOSS_DEF_MULT = 2;
export const BOSS_FIGHT_HP = 8000;              // mỗi trận chỉ đánh một phần (không thể giết trong một trận)
export const BOSS_POOL_MULT = 1.15;             // máu chung = sát thương tổ máy còn sống sau các đợt sói × 1,15 — phải có người chơi góp mới hạ được
export const BOSS_STAMINA = 20;
export const BOSS_MIN_RANK = 3;               // nguyên tác: chỉ tộc trưởng, trưởng lão mới xông lên đánh Lôi Quan Lang

// ── Hình phạt khi Lôi Quan Lang tràn vào làng (3 ngày): cố định + ngẫu nhiên 2 trong 5 ──
export const PENALTY_MS = 3 * D;
export const PENALTY_TEST_MS = 30 * M;
export type PenaltyId = "luong-thuc" | "tro-cap" | "mat-vuon" | "tu-luyen" | "trong-trot" | "the-luc" | "cho" | "nguy-hiem";
export const PENALTY_FIXED: PenaltyId[] = ["luong-thuc", "tro-cap", "mat-vuon"];
export const PENALTY_RANDOM: PenaltyId[] = ["tu-luyen", "trong-trot", "the-luc", "cho", "nguy-hiem"];
export const PENALTY_RANDOM_PICK = 2;
export const PENALTY_TEXT: Record<PenaltyId, string> = {
  "luong-thuc": "Thiếu lương thực: đồ ăn ở chợ giá ×2",
  "tro-cap": "Trợ cấp gia tộc −50%",
  "mat-vuon": "Nhà không có hàng rào: vườn bị phá sạch",
  "tu-luyen": "Linh tuyền nhiễu loạn: chân nguyên hồi −30%",
  "trong-trot": "Đất vườn bị giày xéo: cây mọc chậm ×0,5",
  "the-luc": "Nhà cửa hư hại, khách điếm đóng cửa: thể lực hồi −30%",
  "cho": "Chợ, thương đội ít hàng: giá mọi thứ ×1,3",
  "nguy-hiem": "Sói tàn quân lảng vảng: vùng quanh làng nguy hiểm +1",
};
export const PENALTY_MULT = { foodPrice: 2, stipend: 0.5, regen: 0.7, garden: 0.5, stamina: 0.7, market: 1.3 };
