/**
 * Sát chiêu: phối hợp nhiều Cổ thành một chiêu có tên (nguyên tác: một Cổ hạch tâm + các Cổ phụ;
 * thiếu hạch tâm thì không thi triển được; tốn chân nguyên của mọi Cổ tham gia; học từ người khác hoặc tự suy diễn).
 *
 * canon = "nguyen-tac": TÊN chiêu có trong nguyên tác; Cổ cấu thành và chỉ số vẫn do game đặt (ghi trong `note`).
 * canon = "tu-che": game tự đặt hoàn toàn.
 * File này chỉ được import KIỂU từ guGame để tránh vòng import (guGame lấy KILLER_MOVES để sinh chiêu thư).
 */
import type { GuRole } from "./guGame";
import type { PathId } from "./paths";

/** Một Cổ phụ: đúng loại (`gu`), một trong vài loại (`anyOf`), hoặc điều kiện mềm theo lưu phái / vai trò */
export interface SupportReq {
  gu?: string;
  anyOf?: string[];
  path?: PathId;
  role?: GuRole;
  label: string;
}

/**
 * Hiệu quả (game). Sát thương mỗi đòn = công × uy lực Cổ hạch tâm × `power`.
 * shield / heal: tỉ lệ khí huyết tối đa · defPierce: bỏ qua % phòng thủ · stun: địch mất lượt
 * slow: địch yếu đi (−30% sát thương) N lượt · costCut: N sát chiêu kế tiếp giảm `ratio` chi phí
 */
export interface MoveEffect {
  hits: number;
  power: number;
  crit?: number;
  defPierce?: number;
  stun?: number;
  slow?: number;
  shield?: number;
  heal?: number;
  costCut?: { casts: number; ratio: number };
}

export interface KillerMoveDef {
  id: string;
  name: string;
  canon: "nguyen-tac" | "tu-che";
  desc: string;
  note?: string;
  core: string;                     // Cổ hạch tâm (id GU_GAME)
  supports: SupportReq[];
  items?: Record<string, number>;   // vật phẩm tiêu hao mỗi lần thi triển
  minRank: number;
  costMult: number;                 // chi phí = tổng chân nguyên các Cổ × hệ số
  cooldown: number;                 // số lượt của mình phải chờ
  wearMult?: number;                // hệ số hao độ bền (mặc định 1)
  effect: MoveEffect;
  /** Chỉ học được bằng tự suy diễn (không có chiêu thư) */
  deduceOnly?: boolean;
  /** Giá chiêu thư (nguyên thạch); không có = không bán */
  bookPrice?: number;
  /** Sát chiêu hợp kích nhiều người: chỉ dùng khi đánh tổ đội đủ `size` người; Cổ do cả nhóm cùng giữ (không mang theo một mình) */
  party?: { size: number };
}

// ── Tam Tâm Hợp Hồn (game tự đặt số) ──
export const TAM_TAM_ID = "tam-tam-hop-hon";
/** Mỗi người trả chừng này phần dung lượng chân nguyên của mình khi hợp hồn */
export const TAM_TAM_COST = 0.15;
/** Tách hồn mất 2 lượt (đã duyệt) */
export const TAM_TAM_LEAVE_TURNS = 2;
/** Một người ngã khi đang hợp hồn: hai người kia hồn chấn chừng này lượt (thú nô dịch mất kiểm soát) */
export const TAM_TAM_SHOCK_TURNS = 3;
/** Giá chiêu thư */
export const TAM_TAM_BOOK = 3000;

const ANY_PASSIVE: SupportReq = { role: "passive", label: "1 Cổ bị động bất kỳ" };
const BOAR: SupportReq = { anyOf: ["white-boar-gu", "black-boar-gu"], label: "Bạch Thỉ Cổ hoặc Hắc Thỉ Cổ" };

export const KILLER_MOVES: KillerMoveDef[] = [
  // ── Nhập môn (bản mệnh học đường nhất chuyển) ──
  { id: "nguyet-nhan-lien-tram", name: "Nguyệt Nhận Liên Trảm", canon: "tu-che", minRank: 1,
    desc: "Tiểu Quang Cổ dẫn ánh trăng, Nguyệt Quang Cổ chém liền hai nhát.",
    core: "moonlight-gu", supports: [{ gu: "little-light-gu", label: "Tiểu Quang Cổ" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 2, power: 1.15 }, bookPrice: 120 },
  { id: "khe-luu-trien-than", name: "Khê Lưu Triền Thân", canon: "tu-che", minRank: 1,
    desc: "Dòng nước quấn lấy thân địch, vừa đánh vừa trói chân.",
    core: "stream-gu", supports: [ANY_PASSIVE],
    costMult: 1.3, cooldown: 3, effect: { hits: 1, power: 1.6, slow: 2 }, bookPrice: 120 },
  { id: "song-thi-hung-quyen", name: "Song Thỉ Hùng Quyền", canon: "tu-che", minRank: 1,
    desc: "Sức heo dồn vào sức gấu, một quyền đánh choáng đối thủ.",
    core: "bear-strength-gu", supports: [BOAR],
    costMult: 1.4, cooldown: 3, effect: { hits: 1, power: 2.2, stun: 1 }, bookPrice: 140 },
  { id: "cot-thuong-lien-dot", name: "Cốt Thương Liên Đột", canon: "tu-che", minRank: 1,
    desc: "Da thú giữ thân, giáo xương đâm liền ba nhát mà ít tổn Cổ.",
    core: "bone-spear-gu", supports: [{ gu: "beast-skin-gu", label: "Thú Bì Cổ" }],
    costMult: 1.25, cooldown: 2, wearMult: 0.5, effect: { hits: 3, power: 0.8 }, bookPrice: 120 },
  { id: "tinh-vu", name: "Tinh Vũ", canon: "tu-che", minRank: 1,
    desc: "Hai Tinh Phiêu Cổ thay nhau bắn, phi tiêu sao rơi như mưa.",
    core: "star-dart-gu", supports: [{ gu: "star-dart-gu", label: "Tinh Phiêu Cổ thứ hai" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 4, power: 0.6, crit: 0.25 }, bookPrice: 120 },
  { id: "tuu-khi-tu-nguyen", name: "Tửu Khí Tụ Nguyên", canon: "tu-che", minRank: 1,
    desc: "Tửu Trùng tinh luyện chân nguyên giữa trận; hai sát chiêu kế tiếp đỡ tốn hơn.",
    core: "liquor-worm", supports: [{ label: "1 Cổ bất kỳ" }],
    costMult: 1, cooldown: 5, effect: { hits: 0, power: 0, costCut: { casts: 2, ratio: 0.4 } }, bookPrice: 160 },

  // ── Nhị chuyển (bản mệnh đã thăng luyện) ──
  { id: "man-nguyet-ho-the", name: "Mãn Nguyệt Hộ Thể", canon: "tu-che", minRank: 2,
    desc: "Trăng tròn vừa chém vừa kết thành màn sáng che thân.",
    core: "moonglow-gu", supports: [{ gu: "little-light-gu", label: "Tiểu Quang Cổ" }, ANY_PASSIVE],
    costMult: 1.4, cooldown: 3, effect: { hits: 1, power: 1.8, shield: 0.3 }, bookPrice: 320 },
  { id: "thuy-toan-xuyen-giap", name: "Thủy Toản Xuyên Giáp", canon: "tu-che", minRank: 2,
    desc: "Khê Lưu tiếp sức cho mũi khoan nước, xuyên qua giáp dày.",
    core: "water-drill-gu", supports: [{ gu: "stream-gu", label: "Khê Lưu Cổ" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 1, power: 1.7, defPierce: 0.6 }, bookPrice: 300 },
  { id: "tong-hung-bang-son", name: "Tông Hùng Băng Sơn", canon: "tu-che", minRank: 2,
    desc: "Sức gấu nâu cộng sức heo, một đòn như núi lở.",
    core: "brown-bear-strength-gu", supports: [BOAR, ANY_PASSIVE],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2.5, stun: 1 }, bookPrice: 340 },
  { id: "loa-toan-xuyen-tam", name: "Loa Toàn Xuyên Tâm", canon: "tu-che", minRank: 2,
    desc: "Giáo xương xoắn ốc nối đuôi giáo xương thường, đâm xuyên tim.",
    core: "spiral-bone-spear-gu", supports: [{ gu: "bone-spear-gu", label: "Cốt Thương Cổ" }],
    costMult: 1.3, cooldown: 2, wearMult: 0.6, effect: { hits: 2, power: 1.1, defPierce: 0.4 }, bookPrice: 300 },
  { id: "tinh-tien-lien-chau", name: "Tinh Tiễn Tề Phát", canon: "tu-che", minRank: 2,
    desc: "Tên sao và phi tiêu sao bắn liền như chuỗi ngọc.",
    core: "star-arrow-gu", supports: [{ gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 3, power: 0.75, crit: 0.3 }, bookPrice: 300 },
  { id: "cuu-diep-hoi-xuan", name: "Thanh Diệp Liệu Thương", canon: "tu-che", minRank: 2,
    desc: "Cửu Diệp Sinh Cơ Thảo thúc lá sinh cơ, chữa thương ngay giữa trận.",
    core: "nine-leaf-vitality-grass", supports: [], items: { "sinh-co-diep": 1 },
    costMult: 1.2, cooldown: 4, effect: { hits: 0, power: 0, heal: 0.35 }, bookPrice: 260 },

  // ── Tên theo nguyên tác (Cổ cấu thành + chỉ số do game đặt) ──
  { id: "toan-toan-tinh-thuong", name: "Toàn Toản Tinh Thương", canon: "nguyen-tac", minRank: 3,
    desc: "Thương sao xoắn khoan, xuyên thủng gần như mọi phòng ngự phàm cấp.",
    note: "Nguyên tác: sát chiêu phàm cấp thượng hạng được rao bán ở chợ của Cổ Tiên (spiral drill star spear). Game đặt Cổ cấu thành theo tên: tinh, khoan, xoắn.",
    core: "star-arrow-gu", supports: [{ gu: "spiral-bone-spear-gu", label: "Loa Toàn Cốt Thương Cổ" }, { gu: "water-drill-gu", label: "Thủy Toản Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 1, power: 3.2, defPierce: 0.5, crit: 0.2 }, bookPrice: 1200 },
  { id: "mao-giap", name: "Mao Giáp", canon: "nguyen-tac", minRank: 3,
    desc: "Lớp giáp lông bọc kín toàn thân, đỡ đòn rất dày.",
    note: "Nguyên tác: sát chiêu phòng ngự Phương Nguyên từng dùng, thuộc hàng đỉnh của sát chiêu phàm thường (hair armor). Game chưa có Cổ mao đạo nên tạm dùng Cổ da.",
    core: "jade-skin-gu", supports: [{ gu: "beast-skin-gu", label: "Thú Bì Cổ" }, ANY_PASSIVE],
    costMult: 1.4, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.55 }, bookPrice: 900 },
  { id: "tu-ty-dia-vuong", name: "Tứ Tý Địa Vương", canon: "nguyen-tac", minRank: 4, deduceOnly: true,
    desc: "Mọc thêm hai tay lực đạo, bốn tay cùng đánh.",
    note: "Nguyên tác: sát chiêu phàm cấp lực đạo + biến hóa đạo do Phương Nguyên tự sáng tạo ở Bắc Nguyên (Four Arm Earth King). Vì là chiêu tự sáng nên game chỉ cho học bằng suy diễn.",
    core: "brown-bear-strength-gu", supports: [{ gu: "white-boar-gu", label: "Bạch Thỉ Cổ" }, { gu: "black-boar-gu", label: "Hắc Thỉ Cổ" }, ANY_PASSIVE],
    costMult: 1.5, cooldown: 4, effect: { hits: 4, power: 1.05, shield: 0.15 } },
  // Bổ sung 2026-12 theo Saga of Gu (sát chiêu phàm cấp). Cổ thành phần thật chưa có trong game → tạm dùng Cổ gần nhất;
  // chỉ số do game đặt. Dữ kiện đầy đủ (người dùng, chương) ở Sát chiêu phổ (moveCodex.ts).
  { id: "tu-ty-phong-vuong", name: "Tứ Tý Phong Vương", canon: "nguyen-tac", minRank: 4, deduceOnly: true,
    desc: "Bản sửa của Tứ Tý Địa Vương: bốn tay lực đạo nương theo gió, đánh nhanh và hiểm.",
    note: "Nguyên tác: Phương Nguyên sửa từ Tứ Tý Địa Vương (Four Arm Wind King), lực đạo; Cổ thành phần Phong Bá Cổ + Bá Lực Cổ. Game chưa có hai Cổ này nên tạm dùng Cổ lực đạo.",
    core: "brown-bear-strength-gu", supports: [{ gu: "black-boar-gu", label: "Hắc Thỉ Cổ" }, { gu: "bear-strength-gu", label: "Hùng Lực Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 4, power: 1.0, crit: 0.15 } },
  { id: "su-mao-giap", name: "Sư Mao Giáp", canon: "nguyen-tac", minRank: 4, deduceOnly: true,
    desc: "Mao Giáp cải tiến: giáp lông sư tử vàng, ngực có đĩa đồng đầu sư tử.",
    note: "Nguyên tác: Phương Nguyên cải tiến từ Mao Giáp (Lion Fur Armor), Cổ thành phần Kim Sư Mao Cổ. Game chưa có Cổ mao đạo nên tạm dùng Cổ da / ngọc.",
    core: "jade-skin-gu", supports: [{ gu: "beast-skin-gu", label: "Thú Bì Cổ" }, { gu: "white-jade-gu", label: "Bạch Ngọc Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.7 } },
  { id: "that-tinh-quang", name: "Thất Tinh Quang", canon: "nguyen-tac", minRank: 3,
    desc: "Bảy luồng sao sáng quanh người, lần lượt bắn ra.",
    note: "Nguyên tác: sát chiêu của Đông Phương Dư Lượng (Seven Star Light), lấy Tinh Niệm Cổ làm gốc. Game chưa có Tinh Niệm Cổ nên tạm dùng Cổ tinh đạo.",
    core: "star-arrow-gu", supports: [{ gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }, { gu: "little-light-gu", label: "Tiểu Quang Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 7, power: 0.5, crit: 0.2 }, bookPrice: 1100 },
  { id: "kim-hong-nhat-kich", name: "Kim Hồng Nhất Kích", canon: "nguyen-tac", minRank: 4,
    desc: "Hóa thành cầu vồng vàng lao vào địch, một đòn cực nhanh.",
    note: "Nguyên tác: sát chiêu của Bùi Yến Phi (Golden Rainbow Strike), Cổ thành phần Kim Y Cổ + Yến Dực Cổ + Hồng Hóa Cổ (đều tứ chuyển). Game chưa có ba Cổ này nên tạm dùng Cổ quang / phòng ngự.",
    core: "moonglow-gu", supports: [{ gu: "jade-skin-gu", label: "Ngọc Bì Cổ" }, { gu: "little-light-gu", label: "Tiểu Quang Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 1, power: 3.6, crit: 0.25, defPierce: 0.2 }, bookPrice: 2000 },
  { id: "hoi-mong-nhan", name: "Hôi Mông Nhãn", canon: "nguyen-tac", minRank: 1,
    desc: "Khói tro phủ mắt, cướp thị lực của địch.",
    note: "Nguyên tác: Sa Khanh Cổ + Xuy Yên Cổ + Thanh Thủy Cổ, đều nhất chuyển (Blurred Grey Eyes); Phương Nguyên, Đạo Thiên Ma Tôn từng dùng. Game chưa có ba Cổ này nên tạm dùng Khê Lưu Cổ.",
    core: "stream-gu", supports: [ANY_PASSIVE, { label: "1 Cổ bất kỳ" }],
    costMult: 1.3, cooldown: 5, effect: { hits: 1, power: 0.5, slow: 3, stun: 1 }, bookPrice: 400 },
  { id: "kim-ngan-loi-long", name: "Kim Ngân Lôi Long", canon: "nguyen-tac", minRank: 3,
    desc: "Các ngọn thương sét hợp lại thành rồng vàng bạc.",
    note: "Nguyên tác: sát chiêu của Trịnh bộ (Gold and Silver Lightning Dragon), Cổ thành phần Lôi Thương Cổ. Game chưa có Cổ lôi đạo nên tạm dùng Cổ thương xương.",
    core: "spiral-bone-spear-gu", supports: [{ gu: "bone-spear-gu", label: "Cốt Thương Cổ" }, ANY_PASSIVE],
    costMult: 1.5, cooldown: 4, effect: { hits: 2, power: 1.6, stun: 1 }, bookPrice: 1300 },

  // ── Hợp kích nhiều người (đánh tổ đội) ──
  { id: TAM_TAM_ID, name: "Tam Tâm Hợp Hồn", canon: "nguyen-tac", minRank: 3, party: { size: 3 },
    desc: "Ba người hợp hồn làm một: cùng ra tay vào một mục tiêu, thú nô dịch của cả ba chung tâm lực thành một bầy, rút lui cùng nhau theo người nhanh nhất.",
    note: "Nguyên tác: sát chiêu hợp kích ba người nổi tiếng (Three Hearts Combination Soul, chương 506), Cổ thành phần Hợp Hồn Cổ (tứ chuyển), Hồn Tỏa Cổ, Phi Hồn Cổ, Tâm Âm Cổ. "
      + "Game: cần đúng ba người trong trận, cả ba đã học; cả ba phải cùng ra chiêu trong một lượt, mỗi người dùng Cổ thành phần của chính mình (bốn Cổ chia cho ba người) — thiếu người hay thiếu Cổ thì thất bại, ai đã ra chiêu mất nửa chân nguyên. "
      + "Mỗi trận hợp thành một lần, tách hồn mất 2 lượt; một người ngã thì hai người kia bị hồn chấn.",
    core: "soul-combination-gu", supports: [{ gu: "soul-chain-gu", label: "Hồn Tỏa Cổ" }, { gu: "flying-soul-gu", label: "Phi Hồn Cổ" }, { gu: "heart-sound-gu", label: "Tâm Âm Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: TAM_TAM_BOOK },

  // ── Chiêu ẩn: chỉ suy diễn ra (tự chế) ──
  { id: "nguyet-ha-khe-anh", name: "Nguyệt Hạ Khê Ảnh", canon: "tu-che", minRank: 1, deduceOnly: true,
    desc: "Dòng suối phản chiếu ánh trăng: nước trói chân, trăng chém theo.",
    core: "moonlight-gu", supports: [{ gu: "stream-gu", label: "Khê Lưu Cổ" }],
    costMult: 1.35, cooldown: 3, effect: { hits: 2, power: 1.0, slow: 2 } },
  { id: "cot-giap-tinh-phieu", name: "Cốt Giáp Tinh Phiêu", canon: "tu-che", minRank: 1, deduceOnly: true,
    desc: "Phi tiêu sao bọc xương, vừa sắc vừa nặng.",
    core: "star-dart-gu", supports: [{ gu: "bone-spear-gu", label: "Cốt Thương Cổ" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 2, power: 0.95, defPierce: 0.3, crit: 0.15 } },
];

export const MOVE_BY_ID: Record<string, KillerMoveDef> = Object.fromEntries(KILLER_MOVES.map((m) => [m.id, m]));

/** id vật phẩm chiêu thư của một sát chiêu */
export const bookId = (moveId: string) => `ct-${moveId}`;
export const moveOfBook = (itemId: string) => (itemId.startsWith("ct-") ? MOVE_BY_ID[itemId.slice(3)] : undefined);

/** Sát chiêu nhập môn ứng với bản mệnh Cổ (học đường truyền qua chính tuyến) */
export const VITAL_MOVE: Record<string, string> = {
  "moonlight-gu": "nguyet-nhan-lien-tram",
  "stream-gu": "khe-luu-trien-than",
  "bear-strength-gu": "song-thi-hung-quyen",
  "bone-spear-gu": "cot-thuong-lien-dot",
  "star-dart-gu": "tinh-vu",
  "liquor-worm": "tuu-khi-tu-nguyen",
  "moonglow-gu": "man-nguyet-ho-the",
  "water-drill-gu": "thuy-toan-xuyen-giap",
  "brown-bear-strength-gu": "tong-hung-bang-son",
  "spiral-bone-spear-gu": "loa-toan-xuyen-tam",
  "star-arrow-gu": "tinh-tien-lien-chau",
};

export type Tactic = "toan-luc" | "tiet-kiem" | "thu-vung";
export const TACTIC_LABEL: Record<Tactic, { name: string; desc: string }> = {
  "toan-luc": { name: "Toàn lực", desc: "Ra sát chiêu mạnh nhất mỗi khi đủ chân nguyên" },
  "tiet-kiem": { name: "Tiết kiệm", desc: "Đánh đơn chiêu; chỉ ra sát chiêu với thú cùng chuyển trở lên, hoặc để kết liễu" },
  "thu-vung": { name: "Thủ vững", desc: "Ưu tiên sát chiêu hộ thân / trị thương khi khí huyết dưới 60%" },
};

// ── Hằng số cân bằng (game) ──
export const MOVE_FAIL_MAX = 0.4;          // thuần thục 0: 40% thất bại
export const MOVE_FAIL_FREE_AT = 60;       // thuần thục từ 60 không còn thất bại
export const MOVE_FAIL_COST = 0.5;         // thất bại: tiêu tan một nửa chân nguyên của chiêu
export const MOVE_FAIL_HP_PCT = 0.08;      // thất bại: phản phệ mất 8% khí huyết tối đa (nguyên tác: sát chiêu hỏng tổn thương thân thể)
export const MOVE_PROF_COST_CUT = 0.2;     // thuần thục 100: giảm 20% chi phí
export const MOVE_PROF_POWER = 0.15;       // thuần thục 100: +15% uy lực
export const MOVE_PROF_GAIN = 3;           // thuần thục mỗi lần thi triển thành công (giảm dần khi đã cao)
export const MOVE_SUPPORT_COST = 0.03;     // chân nguyên của Cổ không chiến đấu khi tham gia sát chiêu (tỉ lệ dung lượng)
export const MOVE_SUPPORT_WEAR = 1;        // độ bền Cổ không chiến đấu mất mỗi lần
export const moveSlots = (rank: number) => (rank >= 3 ? 3 : rank >= 2 ? 2 : 1);

// suy diễn
export const DEDUCE_BASE: Record<number, number> = { 1: 0.3, 2: 0.2, 3: 0.1, 4: 0.05, 5: 0.02 };
export const DEDUCE_MAX = 0.9;
export const DEDUCE_INSIGHT = 0.1;         // mỗi lần suy diễn trúng hướng nhưng thất bại: +10% lần sau
export const DEDUCE_INSIGHT_MAX = 0.3;
export const DEDUCE_SECONDS = 300;         // thời gian gốc
export const DEDUCE_SECONDS_PER_GU = 150;  // thêm mỗi Cổ phụ
export const DEDUCE_STONES_PER_RANK = 20;  // nguyên thạch mỗi lần = 20 × chuyển
export const DEDUCE_MAX_SUPPORTS = 4;
