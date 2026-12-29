/**
 * Sân đấu võ gia tộc.
 * Nguyên tác: học viên luyện quyền cước, đấu võ trên sân trước khi có Cổ chiến đấu; khảo hạch học đường
 * đấu loại, giữa các vòng được chữa lành (ch. 60–62). Phương Chính, Mạc Bắc, Xích Thành là học viên cùng khóa (Cổ Nguyệt).
 * Game (người chơi chốt 2026-12-15): Giờ võ (đẩy ra khỏi vòng tròn) và Khảo hạch tuần. Mọi con số là tự chế.
 */

// ── Giờ võ: quyền cước, không dùng Cổ ──
export type Stance = "danh" | "do" | "xo";
export const STANCE_NAME: Record<Stance, string> = { danh: "Đánh", do: "Đỡ", xo: "Xô" };
/** Thế khắc: khóa thắng giá trị (Đánh thắng Xô, Xô thắng Đỡ, Đỡ thắng Đánh) */
export const BEATS: Record<Stance, Stance> = { danh: "xo", xo: "do", do: "danh" };
/** Bên thua thế bị đẩy lùi bao nhiêu bước (theo thế của bên thua) */
export const PUSH_LOSE: Record<Stance, number> = { danh: 1, do: 2, xo: 1 };
/** Cùng thế: mỗi bên lùi bao nhiêu (Đỡ–Đỡ đứng yên) */
export const PUSH_SAME: Record<Stance, number> = { danh: 1, do: 0, xo: 1 };
/** Khởi đầu cách mép vòng; về 0 là ra khỏi vòng */
export const RING_START = 3;
/** Tối đa số hiệp; hết hiệp ai xa mép hơn thì thắng */
export const RING_ROUNDS = 10;
export const SPAR_PER_DAY = 5;
export const SPAR_WIN_CONTRIB = 2;
/** Cứ mỗi chuỗi thắng liên tiếp đủ số này thì thưởng thêm */
export const SPAR_STREAK = 10;
export const SPAR_STREAK_CONTRIB = 20;
/** Giờ võ chỉ dành cho Cổ sư nhất, nhị chuyển (học viên) */
export const SPAR_MAX_RANK = 2;
/** Đối thủ có lúc đoán thế: chọn thế khắc thế người chơi vừa ra */
export const SPAR_READ_CHANCE = 0.3;

/** Học viên có hình riêng (data/arenaArt.ts). Gia tộc khác dùng lại ba hình này theo tính nết */
export type Rival = "mac-bac" | "xich-thanh" | "phuong-chinh";
export interface SparFoe { name: string; weights: Record<Stance, number>; note: string; look: Rival }
/** Đối thủ Cổ Nguyệt (tên nguyên tác; tính nết quyền cước là tự chế) */
export const SPAR_FOES_CO_NGUYET: SparFoe[] = [
  { name: "Cổ Nguyệt Mạc Bắc", weights: { danh: 0.55, do: 0.2, xo: 0.25 }, note: "Hung hăng, thích ra đòn", look: "mac-bac" },
  { name: "Cổ Nguyệt Xích Thành", weights: { danh: 0.2, do: 0.4, xo: 0.4 }, note: "Lì lợm, hay đỡ rồi xô", look: "xich-thanh" },
  { name: "Phương Chính", weights: { danh: 0.34, do: 0.33, xo: 0.33 }, note: "Cân bằng, khó đoán", look: "phuong-chinh" },
];
/** Gia tộc khác: tên chung */
export const SPAR_FOES_GENERIC: SparFoe[] = [
  { name: "Đồng môn họ Lý", weights: { danh: 0.55, do: 0.2, xo: 0.25 }, note: "Hung hăng, thích ra đòn", look: "mac-bac" },
  { name: "Đồng môn họ Trần", weights: { danh: 0.2, do: 0.4, xo: 0.4 }, note: "Lì lợm, hay đỡ rồi xô", look: "xich-thanh" },
  { name: "Đồng môn họ Vương", weights: { danh: 0.34, do: 0.33, xo: 0.33 }, note: "Cân bằng, khó đoán", look: "phuong-chinh" },
];
/** Tên → hình riêng, dùng cho cả khảo hạch; học viên không có ở đây thì theo bộ dáng chuẩn của vực */
export const RIVAL_OF: Record<string, Rival | undefined> = Object.fromEntries([...SPAR_FOES_CO_NGUYET, ...SPAR_FOES_GENERIC].map((f) => [f.name, f.look]));

// ── Khảo hạch tuần: đấu loại 8 người, dùng Cổ ──
export const EXAM_SIZE = 8;
export const EXAM_ROUNDS = 3;
/** Chỉ số đối thủ mỗi vòng = trung bình thú cùng chuyển (không tính thú vương, bầy, thú độc nhất) × hệ số */
export const EXAM_MULT = [0.8, 0.95, 1.1];
/** Dao động chỉ số mỗi đối thủ (±) */
export const EXAM_JITTER = 0.06;
export const EXAM_MAX_RANK = 4;
/** Giải: [nguyên thạch, cống hiến] theo hạng 1, 2, 3–4 */
export const EXAM_PRIZE: Record<1 | 2 | 3, [number, number]> = { 1: [150, 30], 2: [80, 15], 3: [40, 8] };
/** Tên đối thủ khảo hạch (Cổ Nguyệt: ba người đầu là nguyên tác) */
export const EXAM_NAMES_CO_NGUYET = ["Phương Chính", "Cổ Nguyệt Mạc Bắc", "Cổ Nguyệt Xích Thành", "Học viên họ Bạch", "Học viên họ Hùng", "Học viên họ Mạc", "Học viên họ Xích", "Học viên họ Phương"];
export const EXAM_NAMES_GENERIC = ["Đồng môn họ Lý", "Đồng môn họ Trần", "Đồng môn họ Vương", "Đồng môn họ Triệu", "Đồng môn họ Tôn", "Đồng môn họ Chu", "Đồng môn họ Ngô", "Đồng môn họ Trịnh"];
