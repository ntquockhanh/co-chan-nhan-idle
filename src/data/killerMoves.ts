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
  /** Lạm dụng: từ lần thi triển thứ hai trong một trận, mất chừng này phần khí huyết tối đa (Lục Tý Thiên Cương Vương) */
  overuseHp?: number;
  /** Né hẳn N đòn kế tiếp của địch (Khí Cầu Trướng, Không Thăng Thiên) */
  evade?: number;
  /** Bỏ chạy chắc chắn thành công ngay lượt đó (Quang Huyễn Bức Dực) */
  flee?: boolean;
  /** Thú nô dịch đánh mạnh hơn: × mult trong `turns` lượt (Báo Xung) */
  petBuff?: { mult: number; turns: number };
  /** Cả người ra chiêu đánh mạnh hơn: × mult trong `turns` lượt (Tam Đầu Lục Tý — chiêu tổ đội: mọi người lần lượt ra chiêu) */
  teamBuff?: { mult: number; turns: number };
}

/** Tác dụng ngoài trận của sát chiêu (game, người chơi duyệt 2026-12-17) */
export interface FieldEffect {
  forkPeek?: number;     // thám hiểm: thấy trước ngã rẽ thêm N bước
  scoutFind?: number;    // thám hiểm: + tỉ lệ gặp vật liệu
  refineSpeed?: number;  // luyện hóa Cổ nhanh hơn
  meltMult?: number;     // hợp luyện: thời gian làm tan vật liệu × hệ số
  fuseRate?: number;     // hợp luyện: + tỉ lệ thành công
  deduce?: number;       // suy diễn sát chiêu: + tỉ lệ thành công
  /** mô tả ngắn hiện ở thẻ sát chiêu */
  text: string;
}

/** Uy lực dùng khi Cổ hạch tâm không phải Cổ công kích (tính sát thương sát chiêu), theo chuyển (game) */
export const MOVE_CORE_POWER = [0, 1.8, 3, 5, 10, 20];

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
  /** Sát chiêu ngoài trận (không dùng trong chiến đấu): đã học + đủ Cổ thành phần đã luyện hóa thì có tác dụng thường trực (game) */
  field?: FieldEffect;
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
/** Chiêu hợp kích (trừ Tam Tâm Hợp Hồn): mỗi người ra chiêu trả chừng này phần dung lượng chân nguyên × costMult; mỗi trận một lần (game) */
export const COMBO_COST = 0.12;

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

  // ── Tên và Cổ thành phần theo nguyên tác (Saga of Gu); chỉ số do game đặt ──
  // Sửa 2026-12-17 (người chơi duyệt): bỏ Cổ tạm, dùng đúng Cổ nguyên tác; chuyển = Cổ thành phần chuyển cao nhất.
  // Cổ chưa rõ tên Việt / chuyển: tên, chuyển do game đặt (xem gu.ts). Dữ kiện: docs/ref/sagaofgu/sat-chieu-tra-cuu.tsv
  { id: "toan-toan-tinh-thuong", name: "Toàn Toản Tinh Thương", canon: "nguyen-tac", minRank: 5,
    desc: "Thương sao xoắn khoan, xuyên thủng gần như mọi phòng ngự phàm cấp.",
    note: "Nguyên tác: sát chiêu phàm cấp thượng hạng rao bán ở chợ của Cổ Tiên (Spiral Drill Star Spear), Cổ thành phần Loa Toàn Cốt Thương Cổ, Tinh Hà Cổ, Tinh Phiêu Cổ, Lưu Tinh Cổ. Game lấy Tinh Hà Cổ (ngũ chuyển theo wiki Cổ Tiên Lộ) làm hạch tâm.",
    core: "ctl-tinh-ha-co", supports: [{ gu: "spiral-bone-spear-gu", label: "Loa Toàn Cốt Thương Cổ" }, { gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }, { gu: "ctl-luu-tinh-co", label: "Lưu Tinh Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 1, power: 3.2, defPierce: 0.5, crit: 0.2 }, bookPrice: 6000 },
  { id: "mao-giap", name: "Mao Giáp", canon: "nguyen-tac", minRank: 5,
    desc: "Lớp giáp lông bọc kín toàn thân, đỡ đòn rất dày; hàng trăm Cổ phụ mọc lông bổ sung liên tục.",
    note: "Nguyên tác: sát chiêu phòng ngự Phương Nguyên dùng (Hair Armor), Cổ thành phần Bất Hoại Cương Tông Cổ + Kim Sư Mao Cổ (ngũ chuyển).",
    core: "indestructible-steel-mane-gu", supports: [{ gu: "golden-lion-fur-gu", label: "Kim Sư Mao Cổ" }],
    costMult: 1.4, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.55 }, bookPrice: 5000 },
  { id: "tu-ty-dia-vuong", name: "Tứ Tý Địa Vương", canon: "nguyen-tac", minRank: 5, deduceOnly: true,
    desc: "Mọc thêm hai tay lực đạo, bốn tay cùng đánh; chạm đất thì sức và thủ tăng mạnh.",
    note: "Nguyên tác: sát chiêu phàm cấp Phương Nguyên tự sáng tạo ở Bắc Nguyên (Four Arm Earth King), Cổ thành phần Tăng Hiệu Cổ + Địa Bá Cổ (ngũ chuyển). Vì là chiêu tự sáng nên game chỉ cho học bằng suy diễn.",
    core: "earth-overlord-gu", supports: [{ gu: "amplify-effect-gu", label: "Tăng Hiệu Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 4, power: 1.05, shield: 0.15 } },
  { id: "tu-ty-phong-vuong", name: "Tứ Tý Phong Vương", canon: "nguyen-tac", minRank: 5, deduceOnly: true,
    desc: "Bản sửa của Tứ Tý Địa Vương: bốn tay lực đạo nương theo gió, đánh nhanh và hiểm.",
    note: "Nguyên tác: Phương Nguyên sửa từ Tứ Tý Địa Vương (Four Arm Wind King), lực đạo; Cổ thành phần Phong Bá Cổ + Bá Lực Cổ.",
    core: "wind-overlord-gu", supports: [{ gu: "tyrant-strength-gu", label: "Bá Lực Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 4, power: 1.0, crit: 0.15 } },
  { id: "su-mao-giap", name: "Sư Mao Giáp", canon: "nguyen-tac", minRank: 5, deduceOnly: true,
    desc: "Mao Giáp cải tiến: giáp lông sư tử vàng, ngực có đĩa đồng đầu sư tử.",
    note: "Nguyên tác: Phương Nguyên đưa Kim Sư Mao Cổ vào Mao Giáp (Lion Fur Armor); phòng ngự tăng mạnh, nhất là với kim đạo.",
    core: "golden-lion-fur-gu", supports: [{ gu: "indestructible-steel-mane-gu", label: "Bất Hoại Cương Tông Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.7 } },
  { id: "that-tinh-quang", name: "Thất Tinh Quang", canon: "nguyen-tac", minRank: 3,
    desc: "Mây tinh niệm bao quanh, bảy luồng sao từ mọi phía đánh vào tâm trí địch.",
    note: "Nguyên tác: sát chiêu của Đông Phương Dư Lượng (Seven Star Light), lấy Tinh Niệm Cổ làm gốc.",
    core: "star-thought-gu", supports: [],
    costMult: 1.5, cooldown: 3, effect: { hits: 7, power: 0.5, crit: 0.2 }, bookPrice: 1100 },
  { id: "kim-hong-nhat-kich", name: "Kim Hồng Nhất Kích", canon: "nguyen-tac", minRank: 4,
    desc: "Hóa thành sao băng vàng lao xuyên qua địch, một đòn cực nhanh.",
    note: "Nguyên tác: sát chiêu của Bùi Yến Phi (Golden Rainbow Strike), Cổ thành phần Kim Y Cổ + Yến Dực Cổ + Hồng Hóa Cổ (tứ chuyển).",
    core: "rainbow-transformation-gu", supports: [{ gu: "golden-coat-gu", label: "Kim Y Cổ" }, { gu: "swallow-wings-gu", label: "Yến Dực Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 1, power: 3.6, crit: 0.25, defPierce: 0.2 }, bookPrice: 2000 },
  { id: "hoi-mong-nhan", name: "Hôi Mông Nhãn", canon: "nguyen-tac", minRank: 1,
    desc: "Khói trắng phủ tro lên mắt, cướp thị lực của địch.",
    note: "Nguyên tác: Sa Khanh Cổ + Xuy Yên Cổ + Thanh Thủy Cổ, đều nhất chuyển (Blurred Grey Eyes); Phương Nguyên, Đạo Thiên Ma Tôn từng dùng.",
    core: "sandpit-gu", supports: [{ gu: "chimney-smoke-gu", label: "Xuy Yên Cổ" }, { gu: "clear-water-gu", label: "Thanh Thủy Cổ" }],
    costMult: 1.3, cooldown: 5, effect: { hits: 1, power: 0.5, slow: 3, stun: 1 }, bookPrice: 400 },
  { id: "kim-ngan-loi-long", name: "Kim Ngân Lôi Long", canon: "nguyen-tac", minRank: 3, party: { size: 3 },
    desc: "Thương sét của cả tổ hợp lại thành rồng có vuốt thép, sừng vàng, giáp vảy bạc.",
    note: "Nguyên tác: chiêu hợp kích của hàng trăm Cổ Sư Trịnh bộ (Gold and Silver Lightning Dragon), Cổ thành phần Lôi Thương Cổ, Ưng Trảo Cổ, Tê Giác Cổ, Ngân Lân Cổ. Game: chiêu tổ đội ba người, mỗi người góp Cổ của mình.",
    core: "lightning-spear-gu", supports: [{ gu: "eagle-claw-gu", label: "Ưng Trảo Cổ" }, { gu: "rhino-horn-gu", label: "Tê Giác Cổ" }, { gu: "silver-scales-gu", label: "Ngân Lân Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 2, power: 1.6, stun: 1 }, bookPrice: 1300 },

  // ── Sát chiêu nguyên tác thêm 2026-12-17 (Cổ thành phần theo nguyên tác; chỉ số game đặt) ──
  { id: "bang-nhan-phong-bao", name: "Băng Nhận Phong Bạo", canon: "nguyen-tac", minRank: 3,
    desc: "Lốc xoáy băng nhận cuốn lấy địch, vừa cắt vừa đóng băng.",
    note: "Nguyên tác: sát chiêu của Bạch Ngưng Băng tam chuyển (Ice Blade Storm, chương 134), tám Cổ thành phần.",
    core: "ice-edge-gu", supports: [{ gu: "ice-blade-gu", label: "Băng Nhận Cổ" }, { gu: "ice-crystal-gu", label: "Băng Tinh Cổ" }, { gu: "frost-breath-gu", label: "Sương Tức Cổ" },
      { gu: "tornado-gu", label: "Long Quyển Phong Cổ" }, { gu: "revolving-gu", label: "Hồi Chuyển Cổ" }, { gu: "ctl-toan-phong-co", label: "Toàn Phong Cổ" }, { gu: "swirl-gu", label: "Toàn Qua Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 3, power: 0.9, slow: 2 }, bookPrice: 1400 },
  { id: "con-dao-nhuc", name: "Cổn Đao Nhục", canon: "nguyen-tac", minRank: 3,
    desc: "Cuộn thân thành quả cầu thịt bọc đao mang, lăn càng nhanh càng nặng.",
    note: "Nguyên tác: sát chiêu của Chu Bá (Rolling Blade Meat, chương 300), Cổn Nhục Cổ + Đao Mang Cổ.",
    core: "rolling-meat-gu", supports: [{ gu: "blade-aura-gu", label: "Đao Mang Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2.6, stun: 1 }, bookPrice: 1100 },
  { id: "song-xa-kich", name: "Song Xà Kích", canon: "nguyen-tac", minRank: 4,
    desc: "Hai rắn lửa từ mũi phóng ra, kẹp lấy địch.",
    note: "Nguyên tác: sát chiêu của Viêm Đồ (Twin Snake Attack, chương 313), Hỏa Xà Cổ. Game thêm Hỏa Đạn Cổ làm Cổ phụ (nguyên tác: hỏa đạn tiếp lửa cho rắn).",
    core: "fiery-snake-gu", supports: [{ gu: "fire-pellet-gu", label: "Hỏa Đạn Cổ" }],
    costMult: 1.4, cooldown: 3, effect: { hits: 2, power: 1.3 }, bookPrice: 1800 },
  { id: "hoa-hai-song-long-sat", name: "Hỏa Hải Song Long Sát", canon: "nguyen-tac", minRank: 4,
    desc: "Biển dầu bốc cháy, hai rắn lửa mọc vuốt hóa rồng lửa.",
    note: "Nguyên tác: sát chiêu của Viêm Đồ (Fire Sea Twin Dragon Kill, chương 314), Nhiên Du Cổ + Hỏa Xà Cổ + Hỏa Trảo Cổ.",
    core: "fiery-snake-gu", supports: [{ gu: "fiery-claw-gu", label: "Hỏa Trảo Cổ" }, { gu: "fuel-oil-gu", label: "Nhiên Du Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 3, power: 1.2, slow: 1 }, bookPrice: 2200 },
  { id: "bat-thu-anh", name: "Bát Thú Ảnh", canon: "nguyen-tac", minRank: 3,
    desc: "Thả tám hư ảnh thú, lực khí làm chúng hóa thực rồi cùng xông vào.",
    note: "Nguyên tác: Phương Nguyên tam chuyển (Eight Beast Phantoms, chương 317), Toàn Lực Dĩ Phó Cổ + Lực Khí Cổ.",
    core: "all-out-effort-gu", supports: [{ gu: "strength-qi-gu", label: "Lực Khí Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 8, power: 0.4 }, bookPrice: 1200 },
  { id: "than-dang-bien", name: "Thần Đăng Biến", canon: "nguyen-tac", minRank: 4,
    desc: "Thân hình to lớn, sức và niệm tăng gấp ba trong chốc lát; tốn rất nhiều chân nguyên.",
    note: "Nguyên tác: Cự Khải Bi (Djinn Transformation, chương 319), Thần Đăng Tâm Cổ + Ma Thần Thể Cổ + Ma Thần Tâm Cổ.",
    core: "djinn-heart-gu", supports: [{ gu: "djinn-body-gu", label: "Ma Thần Thể Cổ" }, { gu: "djinn-mind-gu", label: "Ma Thần Tâm Cổ" }],
    costMult: 2, cooldown: 4, effect: { hits: 1, power: 3, shield: 0.2 }, bookPrice: 2400 },
  { id: "vo-cuc-suu-toa", name: "Vô Cực Sưu Tỏa", canon: "nguyen-tac", minRank: 5, party: { size: 4 },
    desc: "Xích kéo kẻ đã bị cài Định Tinh vào hư không, phong ấn Cổ và chân nguyên.",
    note: "Nguyên tác: bốn trưởng lão Thiết gia hợp sức (Infinite Search and Lock, chương 362), Sưu Tỏa Cổ + Định Tinh Cổ. Game: chiêu tổ đội bốn người.",
    core: "search-and-lock-gu", supports: [{ gu: "fixed-star-gu", label: "Định Tinh Cổ" }],
    costMult: 1.5, cooldown: 5, effect: { hits: 0, power: 0, stun: 2 }, bookPrice: 4000 },
  { id: "toc-chien-phong", name: "Tốc Chiến Phong", canon: "nguyen-tac", minRank: 3,
    desc: "Chồng năm Cổ thành một tràng chém như bão, phá khiên vàng, xé da đồng.",
    note: "Nguyên tác: Thiết Đao Khổ tam chuyển (Quick Battle Gale, chương 362), Tật Ảnh, Thủ Đao, Thiết Thủ, Liên Trảm, Đao Khí Cổ; tốn rất nhiều chân nguyên.",
    core: "hand-blade-gu", supports: [{ gu: "iron-hand-gu", label: "Thiết Thủ Cổ" }, { gu: "swift-shadow-gu", label: "Tật Ảnh Cổ" }, { gu: "consecutive-slash-gu", label: "Liên Trảm Cổ" }, { gu: "ctl-dao-khi-co", label: "Đao Khí Cổ" }],
    costMult: 1.8, cooldown: 3, effect: { hits: 5, power: 0.6, defPierce: 0.3 }, bookPrice: 1300 },
  { id: "thai-co-quang-quyen", name: "Thái Cổ Quang Quyền", canon: "nguyen-tac", minRank: 5,
    desc: "Ba Cổ hợp thành nắm đấm ánh sáng to như núi, phá cả kết giới.",
    note: "Nguyên tác: Tiêu Mang (Immemorial Light Fist, chương 389), Cực Quang Cổ + Thiên Ý Cổ + Không Quyền Cổ.",
    core: "extreme-light-gu", supports: [{ gu: "heaven-s-will-gu", label: "Thiên Ý Cổ" }, { gu: "empty-fist-gu", label: "Không Quyền Cổ" }],
    costMult: 1.7, cooldown: 4, effect: { hits: 1, power: 4, defPierce: 0.6 }, bookPrice: 6000 },
  { id: "nga-vinh-thuong", name: "Ngã Vinh Thương", canon: "nguyen-tac", minRank: 5,
    desc: "Giáo ánh sáng đặc xuyên sương, thiêu rụi địch; tốn hơn nửa chân nguyên.",
    note: "Nguyên tác: Tiêu Mang (My Glorious Spear, chương 393), Cực Quang Cổ + Ngã Ý Cổ + Minh Thương Cổ; một lần tốn 60% chân nguyên tử tinh. Game: hệ số chi phí rất cao.",
    core: "extreme-light-gu", supports: [{ gu: "my-will-gu", label: "Ngã Ý Cổ" }, { gu: "bright-spear-gu", label: "Minh Thương Cổ" }],
    costMult: 2.5, cooldown: 4, effect: { hits: 1, power: 3.5 }, bookPrice: 6000 },
  { id: "bon-quang-luu", name: "Bôn Quang Lưu", canon: "nguyen-tac", minRank: 5,
    desc: "Gom ánh mặt trời thành dòng lũ sáng cuốn qua địch.",
    note: "Nguyên tác: Tiêu Mang (Torrential Light Stream, chương 397), Tụ Quang Cổ + Cực Quang Cổ + Nhật Hạ Trường Hà Cổ.",
    core: "river-under-the-sun-gu", supports: [{ gu: "gather-light-gu", label: "Tụ Quang Cổ" }, { gu: "extreme-light-gu", label: "Cực Quang Cổ" }],
    costMult: 1.7, cooldown: 4, effect: { hits: 3, power: 1.3, defPierce: 0.4 }, bookPrice: 6000 },
  { id: "luc-ty-thien-cuong-vuong", name: "Lục Tý Thiên Cương Vương", canon: "nguyen-tac", minRank: 5,
    desc: "Tạm hóa thiên cương thi sáu tay: hồi phục, sức tăng, bớt đau mỏi. Dùng lần thứ hai trong trận thì thi khí hại thân.",
    note: "Nguyên tác: Mặc Dao, Phương Nguyên (Six Arm Heavenly Zombie King, chương 569), Tá Lực Cổ làm hạch tâm, Lục Phi Thi Cổ, Địa Thủ Thi Cổ; dùng quá lâu thành cương thi thật. Game: từ lần thứ hai trong trận mất 15% khí huyết.",
    core: "borrow-strength-gu", supports: [{ gu: "six-flying-zombie-gu", label: "Lục Phi Thi Cổ" }, { gu: "earth-chief-zombie-gu", label: "Địa Thủ Thi Cổ" }],
    costMult: 1.8, cooldown: 4, effect: { hits: 2, power: 1.2, heal: 0.25, shield: 0.4, overuseHp: 0.15 }, bookPrice: 6000 },
  { id: "van-nga", name: "Vạn Ngã", canon: "nguyen-tac", minRank: 4, deduceOnly: true,
    desc: "Gọi đại quân hư ảnh lực đạo cùng đánh.",
    note: "Nguyên tác: Phương Nguyên (Myriad Self, chương 649), bản đầu dùng Toàn Lực Dĩ Phó Cổ + Khổ Lực Cổ (bản sau thêm tiên Cổ, game không dùng). Chiêu tự sáng nên chỉ học bằng suy diễn.",
    core: "all-out-effort-gu", supports: [{ gu: "bitter-strength-gu", label: "Khổ Lực Cổ" }],
    costMult: 1.7, cooldown: 4, effect: { hits: 10, power: 0.45 } },
  { id: "huyen-tinh-giap", name: "Huyễn Tinh Giáp", canon: "nguyen-tac", minRank: 3,
    desc: "Ánh sao kết thành giáp phủ kín toàn thân.",
    note: "Nguyên tác: Tinh Quân Vạn Tượng, Phương Nguyên (Dazzling Star Armor, chương 667), dùng Tinh Quang Cổ số lượng lớn, kèm Tai Tinh Cổ, Tinh Thuẫn Cổ.",
    core: "starlight-gu", supports: [{ gu: "bane-star-gu", label: "Tai Tinh Cổ" }, { gu: "star-shield-gu", label: "Tinh Thuẫn Cổ" }],
    costMult: 1.4, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.5 }, bookPrice: 1200 },

  // ── Sát chiêu nguyên tác, Cổ thành phần do game chọn (nguyên tác không nêu; người chơi duyệt 2026-12-17) ──
  { id: "dao-phong-cuong-tram", name: "Đao Phong Cường Trảm", canon: "nguyen-tac", minRank: 2,
    desc: "Giơ hai tay phóng hai lưỡi gió trong suốt chém địch.",
    note: "Nguyên tác: Đan Ngọc (Blade Wind Strong Slash, chương 864). Cổ thành phần game chọn: Bích Phong Luân Cổ + Thanh Phong Luân Cổ.",
    core: "jade-wind-wheel-gu", supports: [{ gu: "clear-wind-wheel-gu", label: "Thanh Phong Luân Cổ" }],
    costMult: 1.3, cooldown: 2, effect: { hits: 2, power: 1 }, bookPrice: 400 },
  { id: "thu-anh-hoi-thu", name: "Thú Ảnh Hồi Thu", canon: "nguyen-tac", minRank: 3,
    desc: "Áp sát túm lấy địch, dồn hết sức lực xé toạc.",
    note: "Nguyên tác: Phương Nguyên (Beast Phantom Retract, chương 361), ngay sau khi thúc Toàn Lực Dĩ Phó Cổ và Lực Khí Cổ — game lấy hai Cổ này, thêm Quân Lực Cổ (sức áp sát) cho khác Bát Thú Ảnh.",
    core: "all-out-effort-gu", supports: [{ gu: "strength-qi-gu", label: "Lực Khí Cổ" }, { gu: "jun-strength-gu", label: "Quân Lực Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 1, power: 2.8 }, bookPrice: 1100 },
  { id: "long-dau-toan", name: "Long Đầu Toản", canon: "nguyen-tac", minRank: 3,
    desc: "Ba Cổ cùng thúc, mũi giáo đầu rồng gỗ xoắn tới phá khiên.",
    note: "Nguyên tác: thủ lĩnh bộ tộc Cát (Dragon Head Drill, chương 457), ba Cổ không nêu tên. Game chọn: Mộc Mị Cổ + Loa Toàn Cốt Thương Cổ + Thủy Toản Cổ.",
    core: "wood-charm-gu", supports: [{ gu: "spiral-bone-spear-gu", label: "Loa Toàn Cốt Thương Cổ" }, { gu: "water-drill-gu", label: "Thủy Toản Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2, defPierce: 0.6 }, bookPrice: 1100 },
  { id: "loi-dieu", name: "Lôi Điểu", canon: "nguyen-tac", minRank: 3,
    desc: "Gọi chim sấm khổng lồ sà xuống đè chặn địch.",
    note: "Nguyên tác: thủ lĩnh Trịnh bộ (Thunder Bird, chương 480). Game chọn: Lôi Dực Cổ + Lôi Phù Chỉ Hạc Cổ + Điện Nhãn Cổ.",
    core: "thunderwings-gu", supports: [{ gu: "lightning-symbol-paper-crane-gu", label: "Lôi Phù Chỉ Hạc Cổ" }, { gu: "lightning-eye-gu", label: "Điện Nhãn Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 1, power: 1, stun: 2 }, bookPrice: 1200 },
  { id: "thon-the-khi", name: "Thôn Thế Khí", canon: "nguyen-tac", minRank: 3,
    desc: "Nén khí thành vách ép nghiền địch từ mọi phía.",
    note: "Nguyên tác: Mạc Sư Cuồng tứ chuyển (World Devouring Qi, chương 533). Game chọn: Khí Nang Cổ + Lực Khí Cổ.",
    core: "airsac-gu", supports: [{ gu: "strength-qi-gu", label: "Lực Khí Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2.4, stun: 1 }, bookPrice: 1100 },
  { id: "bang-toan-tinh-tran", name: "Băng Toản Tinh Trần", canon: "nguyen-tac", minRank: 3,
    desc: "Ném khối sáng sao nổ thành bụi sao lạnh buốt.",
    note: "Nguyên tác: Phương Nguyên (Icy Drill Stardust, chương 670). Game chọn: Sương Nguyệt Cổ + Tinh Phiêu Cổ + Thủy Toản Cổ.",
    core: "frost-moon-gu", supports: [{ gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }, { gu: "water-drill-gu", label: "Thủy Toản Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 4, power: 0.8, slow: 1 }, bookPrice: 1100 },
  { id: "quang-huyen-buc-duc", name: "Quang Huyễn Bức Dực", canon: "nguyen-tac", minRank: 3,
    desc: "Mọc cánh dơi ánh sáng, phóng người đi rất nhanh — bỏ chạy chắc chắn thoát.",
    note: "Nguyên tác: Phương Nguyên (Light Illusion Bat Wings, chương 675). Game chọn: Đao Sí Huyết Bức Cổ + Hồng Quang Cổ.",
    core: "bladewing-blood-bat-gu", supports: [{ gu: "rainbow-light-gu", label: "Hồng Quang Cổ" }],
    costMult: 1.3, cooldown: 0, effect: { hits: 0, power: 0, flee: true }, bookPrice: 1000 },
  { id: "khong-thang-thien", name: "Không Thăng Thiên", canon: "nguyen-tac", minRank: 4,
    desc: "Mở lỗ chân lông phun khí, đổi hướng chớp nhoáng — né hẳn đòn kế tiếp.",
    note: "Nguyên tác: khí đạo (Kong Sheng Tian, chương 678). Game chọn: Khí Nang Cổ + Tiên Phong Cổ.",
    core: "airsac-gu", supports: [{ gu: "fairy-wind-gu", label: "Tiên Phong Cổ" }],
    costMult: 1.3, cooldown: 3, effect: { hits: 0, power: 0, evade: 1 }, bookPrice: 1800 },
  { id: "ban-thu-dang", name: "Bàn Thụ Đằng", canon: "nguyen-tac", minRank: 3,
    desc: "Chân mềm như dây leo quấn chặt eo địch.",
    note: "Nguyên tác: Vũ Phi (Coiling Tree Vines, chương 864). Game chọn: Mộc Mị Cổ + Đằng Tín Cổ.",
    core: "wood-charm-gu", supports: [{ gu: "vine-information-gu", label: "Đằng Tín Cổ" }],
    costMult: 1.3, cooldown: 3, effect: { hits: 0, power: 0, stun: 1, slow: 2 }, bookPrice: 1000 },
  { id: "hac-giao-canh", name: "Hạc Giao Cảnh", canon: "nguyen-tac", minRank: 3,
    desc: "Đầu hóa hạc, cổ quấn lấy cổ địch rồi mổ.",
    note: "Nguyên tác: Vũ Phi (Crane Crossing Neck, chương 864). Game chọn: Chỉ Hạc Cổ + Ưng Dực Cổ.",
    core: "paper-crane-gu", supports: [{ gu: "eagle-wings-gu", label: "Ưng Dực Cổ" }],
    costMult: 1.35, cooldown: 3, effect: { hits: 1, power: 1.8, stun: 1 }, bookPrice: 1000 },
  { id: "khi-cau-truong", name: "Khí Cầu Trướng", canon: "nguyen-tac", minRank: 3,
    desc: "Nuốt khí phồng người bay lên, co lại lách qua lưỡi gió — né hẳn đòn kế tiếp.",
    note: "Nguyên tác: Vũ Phi (Inflated Balloon, chương 864). Game chọn: Khí Nang Cổ.",
    core: "airsac-gu", supports: [],
    costMult: 1.2, cooldown: 3, effect: { hits: 0, power: 0, evade: 1 }, bookPrice: 900 },
  { id: "luc-cuu-dai-phong-xa", name: "Lục Cửu Đại Phong Xa", canon: "nguyen-tac", minRank: 3,
    desc: "Lùi lại rồi xoay người, quật đầu địch cắm xuống đất.",
    note: "Nguyên tác: Vũ Phi (Six-nine Great Windmill, chương 864). Game chọn: Quân Lực Cổ + Thanh Phong Luân Cổ.",
    core: "jun-strength-gu", supports: [{ gu: "clear-wind-wheel-gu", label: "Thanh Phong Luân Cổ" }],
    costMult: 1.4, cooldown: 3, effect: { hits: 1, power: 2.5, stun: 1 }, bookPrice: 1100 },
  { id: "than-dan-chi", name: "Thần Đạn Chỉ", canon: "nguyen-tac", minRank: 3,
    desc: "Búng viên khí bằng ngón cái, nhanh không kịp né.",
    note: "Nguyên tác: Khí Tể, Phương Nguyên (Divine Flick, chương 1040). Game chọn: Lực Khí Cổ + Mục Kích Cổ.",
    core: "strength-qi-gu", supports: [{ gu: "sight-blow-gu", label: "Mục Kích Cổ" }],
    costMult: 1.35, cooldown: 2, effect: { hits: 1, power: 2, crit: 0.3 }, bookPrice: 1100 },
  { id: "thiet-dien-trang", name: "Thiết Diện Trang", canon: "nguyen-tac", minRank: 3,
    desc: "Mặt nạ sắt đen mỏng phủ kín mặt và thân.",
    note: "Nguyên tác: Thiết Nhược Nam tam chuyển (Iron Mask Equipment, chương 1533). Game chọn: Lam Diện Cổ + Thiết Cốt Cổ.",
    core: "blue-face-gu", supports: [{ gu: "iron-bone-gu", label: "Thiết Cốt Cổ" }],
    costMult: 1.3, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.4 }, bookPrice: 1000 },
  { id: "u-quy-trao", name: "U Quỷ Trảo", canon: "nguyen-tac", minRank: 4,
    desc: "Bóng vuốt xanh u ám chộp xuống, để lại hố sâu.",
    note: "Nguyên tác: Quỷ Vương (Nether Ghost Claw, chương 446). Game chọn: Quỷ Diện Cổ + Quỷ Khốc Cổ.",
    core: "ghost-face-gu", supports: [{ gu: "ghost-cry-gu", label: "Quỷ Khốc Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2.2, slow: 2 }, bookPrice: 1900 },
  { id: "van-toan-qua", name: "Vân Toàn Qua", canon: "nguyen-tac", minRank: 4,
    desc: "Xoáy mây nuốt đòn của địch rồi nổ tung.",
    note: "Nguyên tác: Đông Phương Dư Lượng ngũ chuyển (Cloud Whirlpool, chương 511). Game chọn: Phi Vân Cổ + Âm Dương Song Vân Cổ.",
    core: "flying-cloud-gu", supports: [{ gu: "yin-yang-dual-cloud-gu", label: "Âm Dương Song Vân Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 1, power: 1.5, shield: 0.4 }, bookPrice: 2000 },
  { id: "am-toan-qua", name: "Ám Toàn Qua", canon: "nguyen-tac", minRank: 4,
    desc: "Gom dòng tối thành cầu đen nở to, nghiền mọi thứ bên dưới.",
    note: "Nguyên tác: Hắc Lâu Lan, Hắc Thành (Dark Vortex, chương 511), bốn Cổ và một Cổ không gian không nêu tên. Game chọn: Nguyệt Ảnh Cổ + Trùng Ảnh Cổ.",
    core: "moonshadow-gu", supports: [{ gu: "overlapping-shadow-gu", label: "Trùng Ảnh Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 1, power: 3, stun: 1 }, bookPrice: 2000 },
  { id: "thu-on", name: "Thử Ôn", canon: "nguyen-tac", minRank: 4,
    desc: "Bầy chuột tự nổ, khí độc vàng làm địch suy yếu lâu.",
    note: "Nguyên tác: Giang Bảo Nha ngũ chuyển (Rat Epidemic, chương 523). Game chọn: Thôn Độc Thiềm + Độc Thệ Cổ.",
    core: "poison-swallowing-toad", supports: [{ gu: "poison-vow-gu", label: "Độc Thệ Cổ" }],
    costMult: 1.45, cooldown: 4, effect: { hits: 1, power: 1.8, slow: 3 }, bookPrice: 1900 },
  { id: "luc-cuu-tinh-tran", name: "Lục Cửu Tinh Trần", canon: "nguyen-tac", minRank: 4,
    desc: "Nhiều Cổ tam, tứ chuyển cùng phát, bụi sao uy lực ngang Cổ ngũ chuyển.",
    note: "Nguyên tác: Tiểu Tiên Tinh La, Phương Nguyên (Six-Nine Stardust, chương 668): sáu Cổ tam chuyển + chín Cổ tứ chuyển. Game chọn: Tinh Tín Cổ + Tinh Xạ Cổ + Tinh Phiêu Cổ.",
    core: "star-letter-gu", supports: [{ gu: "star-shoot-gu", label: "Tinh Xạ Cổ" }, { gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 9, power: 0.45 }, bookPrice: 2000 },
  { id: "bang-tinh-tran", name: "Băng Tinh Trần", canon: "nguyen-tac", minRank: 4,
    desc: "Rải bụi sao lạnh rộng khắp: xuyên giáp, sương giá làm chậm.",
    note: "Nguyên tác: Tiểu Tiên Tinh La, Phương Nguyên (Icy Stardust, chương 667), dựa trên Băng Ti + Lục Cửu Tinh Trần. Game chọn: Sương Tiễn Cổ + Băng Bạo Cổ + Tinh Phiêu Cổ.",
    core: "frost-arrow-gu", supports: [{ gu: "ice-explosion-gu", label: "Băng Bạo Cổ" }, { gu: "star-dart-gu", label: "Tinh Phiêu Cổ" }],
    costMult: 1.55, cooldown: 4, effect: { hits: 6, power: 0.5, slow: 2 }, bookPrice: 2000 },
  { id: "cuc-quang-dieu", name: "Cực Quang Điểu", canon: "nguyen-tac", minRank: 4,
    desc: "Ánh cực quang hóa chim lao cực nhanh vào địch.",
    note: "Nguyên tác: Diệp Phàm ngũ chuyển (Aurora Bird, chương 1409). Game chọn: Kim Hà Cổ + Hồng Quang Cổ.",
    core: "golden-aurora-gu", supports: [{ gu: "rainbow-light-gu", label: "Hồng Quang Cổ" }],
    costMult: 1.45, cooldown: 3, effect: { hits: 1, power: 2.4, crit: 0.3 }, bookPrice: 1900 },
  { id: "kim-xich-giap", name: "Kim Xích Giáp", canon: "nguyen-tac", minRank: 4,
    desc: "Mảnh giáp bay ghép thành giáp vàng đỏ, kèm tên điện bắn từ lòng bàn tay.",
    note: "Nguyên tác: Mạc Ly tam chuyển (Golden-Red Armor, chương 2129). Game chọn: Kim Chung Thuẫn Cổ + Kim Thuẫn Cổ + Lôi Thuẫn Cổ.",
    core: "golden-bell-shield-gu", supports: [{ gu: "golden-shield-gu", label: "Kim Thuẫn Cổ" }, { gu: "thunder-shield-gu", label: "Lôi Thuẫn Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 1, power: 1.2, shield: 0.5 }, bookPrice: 2000 },
  { id: "liet-tho-toai-sinh", name: "Liệt Thổ Toái Sinh", canon: "nguyen-tac", minRank: 4,
    desc: "Đất nứt toác dưới chân địch, đánh bay lên thổ huyết.",
    note: "Nguyên tác: trưởng lão Đồ gia tứ chuyển (Cracked Soil Shattering Life, chương 2148). Game chọn: Địa Luyện Cổ + Thổ Tường Cổ + Thổ Khâu Cổ.",
    core: "earth-refinement-gu", supports: [{ gu: "earth-wall-gu", label: "Thổ Tường Cổ" }, { gu: "earth-mound-gu", label: "Thổ Khâu Cổ" }],
    costMult: 1.5, cooldown: 3, effect: { hits: 1, power: 2.6, stun: 1 }, bookPrice: 1900 },
  { id: "bao-xung", name: "Báo Xung", canon: "nguyen-tac", minRank: 5,
    desc: "Bầy thú nô dịch được tiếp sức, lao lên mạnh hơn hẳn.",
    note: "Nguyên tác: Nô Nhĩ Đồ ngũ chuyển (Leopard Dash, chương 523), tăng sức và tốc đàn báo. Game chọn: Thú Lực Thai Bàn Cổ + Bôn Mã Lực Cổ; thú nô dịch +50% sát thương 3 lượt.",
    core: "beast-strength-placenta-gu", supports: [{ gu: "galloping-horse-strength-gu", label: "Bôn Mã Lực Cổ" }],
    costMult: 1.4, cooldown: 4, effect: { hits: 0, power: 0, petBuff: { mult: 1.5, turns: 3 } }, bookPrice: 5000 },
  { id: "tu-la-bien", name: "Tu La Biến", canon: "nguyen-tac", minRank: 5,
    desc: "Hóa người khổng lồ nhiều tay, sức tăng vọt, mọc mắt thứ ba.",
    note: "Nguyên tác: Âu Dương Bích Tang (Asura Transformation, chương 526). Game chọn: Tu La Thi Cổ + Quán Lực Cổ.",
    core: "asura-zombie-gu", supports: [{ gu: "habitual-strength-gu", label: "Quán Lực Cổ" }],
    costMult: 1.7, cooldown: 4, effect: { hits: 2, power: 1.6, shield: 0.3 }, bookPrice: 5000 },
  { id: "long-ma-tinh-hon", name: "Long Mã Tinh Hồn", canon: "nguyen-tac", minRank: 5,
    desc: "Hồn ngựa biến dị xông trận rồi tự nổ.",
    note: "Nguyên tác: Tuyết Tùng Tử, Mã Anh Kiệt (Dragon Horse Spirit, chương 542). Game chọn: Hồn Bạo Cổ + Bôn Mã Lực Cổ.",
    core: "soul-explosion-gu", supports: [{ gu: "galloping-horse-strength-gu", label: "Bôn Mã Lực Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 3, power: 1.2 }, bookPrice: 5000 },
  { id: "thuy-linh-bien", name: "Thủy Linh Biến", canon: "nguyen-tac", minRank: 5,
    desc: "Hóa thân thành thủy linh: đòn đánh trôi qua, thương tích liền lại.",
    note: "Nguyên tác: Phương Nguyên ngũ chuyển (Water Spirit Transformation, chương 566), vài Cổ không nêu tên. Game chọn: Thủy Lưu Xung Cổ + Thủy Ảnh Cổ.",
    core: "current-charge-gu", supports: [{ gu: "water-image-gu", label: "Thủy Ảnh Cổ" }],
    costMult: 1.5, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.3, heal: 0.1 }, bookPrice: 5000 },
  { id: "viem-ma", name: "Viêm Ma", canon: "nguyen-tac", minRank: 5,
    desc: "Lửa trên thân hóa vượn lửa mười trượng, nhân thành sáu con.",
    note: "Nguyên tác: Gia Luật Tang ngũ chuyển (Flame Demon, chương 604). Game chọn: Hỏa Phi Phong Cổ + Cửu Xích Diễm Cổ.",
    core: "fire-cape-gu", supports: [{ gu: "nine-feet-flame-gu", label: "Cửu Xích Diễm Cổ" }],
    costMult: 1.7, cooldown: 4, effect: { hits: 6, power: 0.6 }, bookPrice: 5000 },
  { id: "cuu-van-hoan", name: "Cửu Vân Hoàn", canon: "nguyen-tac", minRank: 5,
    desc: "Tới chín vòng mây quấn quanh thân, hút đòn và tự hồi phục.",
    note: "Nguyên tác: Thái Bạch Vân Sinh ngũ chuyển (Nine Cloud Ring, chương 670). Game chọn: Ba Vân Quỷ Quyệt Cổ + Phi Vân Cổ + Tỉnh Vân Cổ.",
    core: "treacherous-cloud-wave-gu", supports: [{ gu: "flying-cloud-gu", label: "Phi Vân Cổ" }, { gu: "awaken-cloud-gu", label: "Tỉnh Vân Cổ" }],
    costMult: 1.6, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.6 }, bookPrice: 5000 },
  { id: "khi-phong-toa", name: "Khí Phong Tỏa", canon: "nguyen-tac", minRank: 5,
    desc: "Đông cứng khí quanh địch thành chiến trường, không cựa quậy được.",
    note: "Nguyên tác: Khí Tể (Qi Lockdown, chương 1041). Game chọn: Tiểu Gia Khí Cổ + Khí Nang Cổ.",
    core: "small-family-qi-gu", supports: [{ gu: "airsac-gu", label: "Khí Nang Cổ" }],
    costMult: 1.5, cooldown: 5, effect: { hits: 0, power: 0, stun: 2 }, bookPrice: 5000 },
  { id: "bang-ti", name: "Băng Ti", canon: "nguyen-tac", minRank: 3,
    desc: "Tơ băng giăng kín quanh người, chắn đòn diện rộng.",
    note: "Nguyên tác: Tiểu Tiên Tinh La, Phương Nguyên (Icy Yarn, chương 668), cần nhiều Cổ ngũ chuyển. Game chọn ba Cổ băng đạo tam chuyển nên khiên yếu hơn bản gốc.",
    core: "blue-bird-ice-coffin-gu", supports: [{ gu: "ice-crystal-gu", label: "Băng Tinh Cổ" }, { gu: "frost-demon-gu", label: "Sương Yêu Cổ" }],
    costMult: 1.4, cooldown: 4, effect: { hits: 0, power: 0, shield: 0.45 }, bookPrice: 1100 },

  // ── Sát chiêu ngoài trận (nguyên tác không dùng để đánh; tác dụng game đặt, người chơi duyệt 2026-12-17) ──
  { id: "bach-ly-nhan", name: "Bách Lý Nhãn", canon: "nguyen-tac", minRank: 3,
    desc: "Nhìn rõ trong vòng trăm dặm.",
    note: "Nguyên tác: Phương Nguyên (Hundred Li Eye, chương 732). Game chọn: Mục Kích Cổ + Điện Nhãn Cổ.",
    core: "sight-blow-gu", supports: [{ gu: "lightning-eye-gu", label: "Điện Nhãn Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: 1000,
    field: { forkPeek: 1, scoutFind: 0.1, text: "Thám hiểm: thấy trước ngã rẽ thêm 1 bước, +10% gặp vật liệu" } },
  { id: "toan-kim-chung", name: "Toàn Kim Chung", canon: "nguyen-tac", minRank: 4,
    desc: "Chuông vàng xoay tròn hút vật liệu vào lò, rút ngắn việc luyện Cổ.",
    note: "Nguyên tác: Trịnh Sơn Xuyên (Spinning Golden Bell, chương 834). Game chọn: Địa Luyện Cổ + Kim Chung Thuẫn Cổ.",
    core: "earth-refinement-gu", supports: [{ gu: "golden-bell-shield-gu", label: "Kim Chung Thuẫn Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: 1800,
    field: { meltMult: 0.5, text: "Hợp luyện: vật liệu tan nhanh gấp đôi" } },
  { id: "tieu-nhu-y-thu", name: "Tiểu Như Ý Thủ", canon: "nguyen-tac", minRank: 4,
    desc: "Hai bàn tay ý niệm đưa vật liệu vào lửa luyện đúng lúc.",
    note: "Nguyên tác: Phong Cẩm Hoàng (Small Wishful Hand, chương 853). Game chọn: Luyện Tinh Linh Cổ + Hỏa Nhãn Cổ.",
    core: "refine-essence-spirit-gu", supports: [{ gu: "fire-eye-gu", label: "Hỏa Nhãn Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: 1800,
    field: { fuseRate: 0.1, text: "Hợp luyện: +10% tỉ lệ thành công" } },
  { id: "huyet-ngan-hanh", name: "Huyết Ngân Hành", canon: "nguyen-tac", minRank: 3,
    desc: "Vết máu dẫn dòng huyết khí, luyện hóa Cổ nhanh hơn.",
    note: "Nguyên tác: Phương Nguyên (Blood Trace Travel, chương 861), huyết đạo dùng khi luyện. Game chọn tạm: Đao Sí Huyết Bức Cổ (huyết đạo) + Thiết Thứ Kế Cổ.",
    core: "bladewing-blood-bat-gu", supports: [{ gu: "iron-thorn-thistle-gu", label: "Thiết Thứ Kế Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: 1000,
    field: { refineSpeed: 0.3, text: "Luyện hóa Cổ nhanh hơn 30%" } },
  { id: "bao-tang-hoa-tam", name: "Bao Tàng Họa Tâm", canon: "nguyen-tac", minRank: 3,
    desc: "Biến tim thành ác tâm, tự sinh mưu tính — suy diễn sát chiêu dễ thành hơn.",
    note: "Nguyên tác: Phương Nguyên, trí đạo (Harboring Malicious Heart, chương 735). Game chọn: Chiến Niệm Cổ + Linh Quang Nhất Hiện Cổ.",
    core: "battle-thought-gu", supports: [{ gu: "flash-of-inspiration-gu", label: "Linh Quang Nhất Hiện Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: 1000,
    field: { deduce: 0.1, text: "Suy diễn sát chiêu: +10% tỉ lệ thành công" } },

  // ── Hợp kích nhiều người (đánh tổ đội) ──
  { id: TAM_TAM_ID, name: "Tam Tâm Hợp Hồn", canon: "nguyen-tac", minRank: 3, party: { size: 3 },
    desc: "Ba người hợp hồn làm một: cùng ra tay vào một mục tiêu, thú nô dịch của cả ba chung tâm lực thành một bầy, rút lui cùng nhau theo người nhanh nhất.",
    note: "Nguyên tác: sát chiêu hợp kích ba người nổi tiếng (Three Hearts Combination Soul, chương 506), Cổ thành phần Hợp Hồn Cổ (tứ chuyển), Hồn Tỏa Cổ, Phi Hồn Cổ, Tâm Âm Cổ. "
      + "Game: cần đúng ba người trong trận, cả ba đã học; mỗi người ra chiêu khi tới lượt mình rồi đứng vận chiêu, người thứ ba ra chiêu thì kích hoạt; mỗi người dùng Cổ thành phần của chính mình (bốn Cổ chia cho ba người) — thiếu Cổ, hay có người ngã xuống giữa lúc vận chiêu thì thất bại, ai đã ra chiêu bị phản phệ. "
      + "Mỗi trận hợp thành một lần, tách hồn mất 2 lượt; một người ngã thì hai người kia bị hồn chấn.",
    core: "soul-combination-gu", supports: [{ gu: "soul-chain-gu", label: "Hồn Tỏa Cổ" }, { gu: "flying-soul-gu", label: "Phi Hồn Cổ" }, { gu: "heart-sound-gu", label: "Tâm Âm Cổ" }],
    costMult: 1, cooldown: 0, effect: { hits: 0, power: 0 }, bookPrice: TAM_TAM_BOOK },
  { id: "tam-dau-luc-ty", name: "Tam Đầu Lục Tý", canon: "nguyen-tac", minRank: 4, party: { size: 3 },
    desc: "Ba người hợp thể thành người ba đầu sáu tay: cả ba đánh mạnh hơn trong ba lượt.",
    note: "Nguyên tác: ba anh em Lưu Văn Vũ, Âu Dương Bích Tang, Mạc Sư Cuồng (Three Head Six Arms, chương 534), tốn nhiều chân nguyên. Game chọn: Hợp Hồn Cổ + Long Tượng Cự Lực Cổ + Bôn Mã Lực Cổ; +40% sát thương 3 lượt.",
    core: "soul-combination-gu", supports: [{ gu: "dragon-elephant-huge-strength-gu", label: "Long Tượng Cự Lực Cổ" }, { gu: "galloping-horse-strength-gu", label: "Bôn Mã Lực Cổ" }],
    costMult: 1.5, cooldown: 0, effect: { hits: 0, power: 0, teamBuff: { mult: 1.4, turns: 3 } }, bookPrice: 2500 },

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
