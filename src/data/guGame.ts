/**
 * Dữ liệu Cổ dùng trong gameplay (luyện hóa, nuôi, chiến đấu, hợp luyện).
 * Cổ phổ (gu.ts) là bách khoa toàn bộ; file này chỉ giữ Cổ đã có cơ chế trong game.
 *
 * Nguồn nguyên tác (Saga of Gu): thức ăn Nguyệt Quang Cổ = 4 cánh nguyệt lan/ngày (2 bữa × 2 cánh);
 * Thỉ Cổ ≈ 1 con heo / 5 ngày cho hai Cổ; Tửu Trùng ăn rượu; Ngọc Bì Cổ ăn ngọc thạch; Cốt Thương Cổ ăn sữa.
 * Phần ghi "game" là luật / số liệu do game tự đặt.
 */
import type { PathId } from "./paths";
import { KILLER_MOVES, bookId } from "./killerMoves";
import type { Species } from "./beastTraits";
import { INHERIT_PATHS } from "./pathTraits";
import { PATHS } from "./paths";
import { buildTam } from "./guTam";
import { RECIPES_TU_CTL } from "./recipesTu";
import { RECIPES_TU_CANON } from "./recipesTuCanon";

// ── Thức ăn / vật phẩm ──
export interface ItemDef {
  id: string;
  name: string;
  price: number;          // giá mua ở chợ (nguyên thạch)
  desc: string;
  materialId?: string;    // id bên Vật liệu phổ (để xem hình / thông tin)
  heal?: number;          // game: ăn để hồi khí huyết (tỉ lệ khí huyết tối đa)
  /** game: ném trong trận — sát thương = đơn vị Cổ × phẩm chân nguyên × mult, choáng `stun` lượt */
  bomb?: { mult: number; stun: number; path: PathId };
}

export const ITEMS: Record<string, ItemDef> = {
  "nguyet-lan": { id: "nguyet-lan", name: "Cánh hoa nguyệt lan", price: 1, materialId: "moon-orchid", desc: "Hoa gia tộc trồng; thức ăn của Nguyệt Quang Cổ." },
  "ruou-gao": { id: "ruou-gao", name: "Rượu gạo", price: 2, materialId: "rice-wine", desc: "Rượu làng rẻ tiền; thức ăn của Tửu Trùng." },
  "hau-nhi-tuu": { id: "hau-nhi-tuu", name: "Hầu nhi tửu", price: 8, desc: "Rượu trái cây bầy khỉ ủ; nuôi Tửu Trùng cấp cao." },
  "thit-heo": { id: "thit-heo", name: "Heo (cả con)", price: 6, materialId: "pork", heal: 0.5, desc: "Nuôi dòng Thỉ Cổ: khoảng một con mỗi năm ngày cho hai Cổ." },
  "ngoc-thach": { id: "ngoc-thach", name: "Ngọc thạch", price: 10, materialId: "jade-rock", desc: "Đá đắt tiền; thức ăn của Ngọc Bì Cổ." },
  "sua": { id: "sua", name: "Hũ sữa", price: 2, materialId: "milk", heal: 0.1, desc: "Thức ăn của Cốt Thương Cổ." },
  "thit-thu": { id: "thit-thu", name: "Thịt thú", price: 2, heal: 0.15, desc: "Thịt dã thú tươi (game); thức ăn cho Cổ ăn thịt." },
  "tre-ten": { id: "tre-ten", name: "Nhựa tre tên", price: 1, materialId: "arrow-bamboo", desc: "Nhựa tre đen không lá; thức ăn của Tinh Phiêu Cổ." },
  "dat-vang": { id: "dat-vang", name: "Đất vàng", price: 1, desc: "Đất vàng (game); thức ăn của Nê Bì Thiềm." },
  "nuoc-suoi": { id: "nuoc-suoi", name: "Nước thác linh", price: 1, desc: "Nước thác sau núi Thanh Mao Sơn (game); thức ăn của Khê Lưu Cổ." },
  "sinh-co-diep": { id: "sinh-co-diep", name: "Lá sinh cơ", price: 6, heal: 0.4, desc: "Lá do Cửu Diệp Sinh Cơ Thảo mọc ra, dùng trị thương; game: hồi 40% khí huyết." },
  // đồ ăn hái lượm theo vùng thám hiểm (game)
  "ca-suoi": { id: "ca-suoi", name: "Cá suối", price: 2, heal: 0.12, desc: "Cá bắt ở suối, thác, hồ (game); ăn hồi 12% khí huyết." },
  "mat-ong": { id: "mat-ong", name: "Mật ong rừng", price: 3, heal: 0.1, desc: "Mật lấy từ tổ ong dại (game); ăn hồi 10% khí huyết." },
  "nam-rung": { id: "nam-rung", name: "Nấm rừng", price: 1, heal: 0.06, desc: "Nấm ăn được mọc dưới tán rừng ẩm (game)." },
  "qua-dai": { id: "qua-dai", name: "Quả dại", price: 1, heal: 0.05, desc: "Quả mọng hái ven đường (game)." },
  "hai-san": { id: "hai-san", name: "Hải sản", price: 2, heal: 0.12, desc: "Tôm cá, sò ốc nhặt ở bãi biển (game)." },
  "gao": { id: "gao", name: "Bao gạo 500g", price: 1, heal: 0.08, desc: "Gạo đổi bằng công trạng thời lang triều (nguyên tác: 5 điểm một bao)." },
  "mat-dien-lang": { id: "mat-dien-lang", name: "Mắt Điện Lang", price: 1, desc: "Nộp cho gia tộc đổi 10 điểm công trạng (nguyên tác)." },
  "mat-dung-dien-lang": { id: "mat-dung-dien-lang", name: "Mắt Dũng Điện Lang", price: 4, desc: "Mắt bách thú vương; nộp đổi 40 điểm công trạng (game)." },
  "tieu-loi-tho-dau": { id: "tieu-loi-tho-dau", name: "Tiêu Lôi Thổ Đậu", price: 30, bomb: { mult: 3, stun: 1, path: "loi" },
    desc: "Quả do Tiêu Lôi Thổ Đậu Mẫu Cổ kết ra (nguyên tác). Game: ném trong trận, nổ sét gây sát thương ×3, choáng 1 lượt." },
  "cha-la": { id: "cha-la", name: "Chà là ốc đảo", price: 2, heal: 0.1, desc: "Quả chà là ngọt của ốc đảo Tây Mạc (game)." },
  // vật liệu hợp luyện
  "kho-tuu": { id: "kho-tuu", name: "Khổ tửu", price: 15, materialId: "bitter-wine", desc: "Vị đắng trong bốn vị rượu." },
  "hong-mau-tuu": { id: "hong-mau-tuu", name: "Hồng Mẫu Tửu", price: 15, materialId: "redberry-wine", desc: "Vị chua trong bốn vị rượu." },
  "mat-tuu": { id: "mat-tuu", name: "Mật tửu", price: 20, materialId: "honey-wine", desc: "Vị ngọt trong bốn vị rượu." },
  "bach-coc-dich": { id: "bach-coc-dich", name: "Bạch Cốc Dịch", price: 15, materialId: "white-grains-liquid", desc: "Rượu cay của trại Bạch gia." },
  // bí pháp trộn lưu phái (nguồn: bí cảnh, nhiệm vụ khó — sẽ mở sau)
  "bi-phap-tron-2": { id: "bi-phap-tron-2", name: "Bí pháp trộn 2 lưu phái", price: 800, desc: "Lĩnh ngộ cách điều hòa đạo ngân của hai lưu phái trong một sát chiêu." },
  "bi-phap-tron-3": { id: "bi-phap-tron-3", name: "Bí pháp trộn 3 lưu phái", price: 2000, desc: "Lĩnh ngộ cách điều hòa đạo ngân của ba lưu phái trong một sát chiêu." },
  "bi-phap-tron-4": { id: "bi-phap-tron-4", name: "Bí pháp trộn 4 lưu phái", price: 5000, desc: "Lĩnh ngộ cách điều hòa đạo ngân của bốn lưu phái trong một sát chiêu." },
  // chân truyền / mộng cảnh theo lưu phái (nguồn: bí cảnh — sẽ mở sau)
  ...Object.fromEntries(INHERIT_PATHS.flatMap((x) => [
    [`chan-truyen-${x}`, { id: `chan-truyen-${x}`, name: `Chân truyền ${PATHS[x].name}`, price: 3000, desc: `Truyền thừa của tiền bối ${PATHS[x].name}. Đọc: cảnh giới ${PATHS[x].name} tăng một bậc (vượt trần Chuẩn đại sư).` }],
    [`mong-canh-${x}`, { id: `mong-canh-${x}`, name: `Mộng cảnh ${PATHS[x].name}`, price: 1500, desc: `Mảnh mộng cảnh chứa lĩnh ngộ ${PATHS[x].name}. Nhập mộng: 50% tăng một bậc cảnh giới; thất bại tổn hồn phách, trọng thương.` }],
  ])),
  // chiêu thư: đọc để học sát chiêu (game)
  ...Object.fromEntries(KILLER_MOVES.filter((m) => m.bookPrice).map((m) => [bookId(m.id), {
    id: bookId(m.id), name: `Chiêu thư: ${m.name}`, price: m.bookPrice!,
    desc: `Ghi cách thi triển sát chiêu ${m.name} (từ ${["", "nhất", "nhị", "tam", "tứ", "ngũ"][m.minRank]} chuyển). Đọc để học.`,
  }])),
};

// ── Cổ trong game ──
export type GuRole = "combat" | "passive" | "cultivate" | "heal" | "enslave";

export interface GuGameDef {
  id: string;             // trùng id Cổ phổ nếu có (để lấy hình)
  name: string;
  rank: number;
  path: PathId | null;
  role: GuRole;
  desc: string;
  /** Ý chí gốc: lượng chân nguyên cần để luyện hóa (Cổ học đường / Cổ mua) */
  will: number;
  /** Thức ăn: mỗi bữa ăn `amount` món, hồi `restores` điểm no; no tụt `drainPerDay` điểm / ngày */
  food: { item: string; amount: number; restores: number; drainPerDay: number };
  /** power: hệ số sát thương · costRatio: % chân nguyên mỗi lần dùng · wear: độ bền mất mỗi lần · crit: cộng tỉ lệ bạo kích */
  /** ctrl (game, Cổ khống chế): không gây sát thương; trói chân (slow) hoặc thêm né (dodge) trong `turns` lượt */
  combat?: { skill: string; power: number; costRatio: number; wear: number; crit?: number; trait: string; ctrl?: { slow?: number; dodge?: number; turns: number } };
  passive?: { hp?: number; atk?: number; def?: number; moonBoost?: number; speed?: number };
  /** Cổ phòng ngự (nguyên tác: kích hoạt mỗi lần đỡ đòn, tốn chân nguyên; Cổ chuyển cao hơn đánh vào thì bị xuyên thủng).
   *  block: lượng sát thương đỡ mỗi đòn (nhân hệ số tiểu cảnh giới) · costRatio: % chân nguyên mỗi lần đỡ · wear: độ bền mất mỗi lần */
  guard?: { block: number; costRatio: number; wear: number };
  cultivate?: { nurture: number };   // +% tốc độ ôn dưỡng khiếu bích
  /** regen: +% tốc độ hồi khí huyết · leafPerHour: số lá sinh cơ mọc ra mỗi giờ */
  heal?: { regen: number; leafPerHour: number };
  /** Nô đạo: loài nô dịch được; Cổ chuyển R nô dịch thú chuyển ≤ R, thú vương cần Cổ chuyển ≥ R+1 */
  enslave?: { species: Species[] };
  /** Giá gốc ở chợ (Cổ sinh theo khuôn — data/guTam.ts) */
  price?: number;
  /** Cổ tiện ích nhóm A–K (game): xem data/guTam.ts */
  util?: {
    vault?: number; storage?: number; houseRegen?: number; stealth?: number;
    deduce?: { speed: number; chance: number; oneUse?: boolean };
    brood?: { item: string; hours: number }; soulClue?: number; light?: boolean;
    scout?: { find: number; avoid: number };
  };
}

const W1 = 2500; // ý chí Cổ nhất chuyển (game): Bính 50% ≈ 10 phút luyện hóa

const GU_BASE: Record<string, GuGameDef> = {
  "moonlight-gu": {
    id: "moonlight-gu", name: "Nguyệt Quang Cổ", rank: 1, path: "nguyet", role: "combat",
    desc: "Phóng nguyệt nhận. Cổ đặc trưng của Cổ Nguyệt gia.", will: W1,
    food: { item: "nguyet-lan", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Nguyệt Nhận", power: 1.8, costRatio: 0.1, wear: 2, trait: "Cân bằng — nguyệt nhận tầm xa, ghép Tiểu Quang Cổ thành sát chiêu" },
  },
  "little-light-gu": {
    id: "little-light-gu", name: "Tiểu Quang Cổ", rank: 1, path: "quang", role: "passive",
    desc: "Nguyên tác: gần gấp đôi uy lực nguyệt nhận. Game: chỉ phát huy khi làm Cổ phụ trong sát chiêu, hoặc đem hợp luyện.", will: W1 * 0.6,
    food: { item: "nguyet-lan", amount: 1, restores: 50, drainPerDay: 100 },
    passive: { moonBoost: 0.8 },
  },
  "moonglow-gu": {
    id: "moonglow-gu", name: "Nguyệt Mang Cổ", rank: 2, path: "nguyet", role: "combat",
    desc: "Hợp luyện từ Nguyệt Quang Cổ và hai Tiểu Quang Cổ; nguyệt nhận mạnh hơn.", will: W1 * 4,
    food: { item: "nguyet-lan", amount: 3, restores: 50, drainPerDay: 100 },
    combat: { skill: "Nguyệt Mang", power: 3.2, costRatio: 0.12, wear: 1.5, trait: "Nguyệt nhận nhị chuyển" },
  },
  "stream-gu": {
    id: "stream-gu", name: "Khê Lưu Cổ", rank: 1, path: "thuy", role: "combat",
    desc: "Cổ đặc trưng của Bạch gia; bắn dòng nước chảy xiết.", will: W1,
    food: { item: "nuoc-suoi", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Khê Lưu", power: 1.6, costRatio: 0.06, wear: 2, trait: "Tiết kiệm — tốn ít chân nguyên, đánh được nhiều đòn" },
  },
  "bear-strength-gu": {
    id: "bear-strength-gu", name: "Hùng Lực Cổ", rank: 1, path: "luc", role: "combat",
    desc: "Cổ đặc trưng của Hùng gia; dồn sức gấu vào một đòn.", will: W1,
    food: { item: "thit-thu", amount: 1, restores: 50, drainPerDay: 100 },
    combat: { skill: "Hùng Lực", power: 2.4, costRatio: 0.14, wear: 3, trait: "Bạo lực — sát thương cao nhất, tốn chân nguyên và hao độ bền nhanh" },
  },
  "star-dart-gu": {
    id: "star-dart-gu", name: "Tinh Phiêu Cổ", rank: 1, path: "tinh", role: "combat",
    desc: "Tinh Cổ phổ biến, phóng phi tiêu sao.", will: W1 * 0.9,
    food: { item: "tre-ten", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Tinh Phiêu", power: 1.4, costRatio: 0.07, wear: 1.5, crit: 0.25, trait: "Chí mạng — sát thương thấp nhưng dễ bạo kích" },
  },
  "liquor-worm": {
    id: "liquor-worm", name: "Tửu Trùng", rank: 1, path: null, role: "cultivate",
    desc: "Tinh luyện chân nguyên; game: tăng 25% tốc độ ôn dưỡng khiếu bích.", will: W1 * 1.2,
    food: { item: "ruou-gao", amount: 1, restores: 50, drainPerDay: 100 },
    cultivate: { nurture: 0.25 },
  },
  "four-flavors-liquor-worm": {
    id: "four-flavors-liquor-worm", name: "Tứ Vị Tửu Trùng", rank: 2, path: null, role: "cultivate",
    desc: "Hợp luyện từ hai Tửu Trùng và bốn vị rượu; game: +50% ôn dưỡng.", will: W1 * 4,
    food: { item: "hau-nhi-tuu", amount: 1, restores: 50, drainPerDay: 100 },
    cultivate: { nurture: 0.5 },
  },
  "jade-skin-gu": {
    id: "jade-skin-gu", name: "Ngọc Bì Cổ", rank: 1, path: null, role: "passive",
    desc: "Phủ da thành ngọc xanh để chống đòn; mỗi lần đỡ tốn chân nguyên.", will: W1,
    food: { item: "ngoc-thach", amount: 1, restores: 100, drainPerDay: 34 },
    passive: {}, guard: { block: 5, costRatio: 0.03, wear: 0.5 },
  },
  "white-boar-gu": {
    id: "white-boar-gu", name: "Bạch Thỉ Cổ", rank: 1, path: "luc", role: "passive",
    desc: "Mỗi ngày dùng một lúc, sức lực tăng dần tới đúng sức một con heo rừng; sức ấy thuộc về thân thể, mất Cổ vẫn còn.", will: W1,
    food: { item: "thit-heo", amount: 1, restores: 100, drainPerDay: 10 },
    passive: {},
  },
  "black-boar-gu": {
    id: "black-boar-gu", name: "Hắc Thỉ Cổ", rank: 1, path: "luc", role: "passive",
    desc: "Như Bạch Thỉ Cổ, thêm sức một con heo nữa, cộng chồng lên sức Bạch Thỉ Cổ đã cho.", will: W1,
    food: { item: "thit-heo", amount: 1, restores: 100, drainPerDay: 10 },
    passive: {},
  },
  "beast-skin-gu": {
    id: "beast-skin-gu", name: "Thú Bì Cổ", rank: 1, path: null, role: "passive",
    desc: "Cổ phòng ngự dòng da phổ biến nhất; mỗi lần đỡ tốn chân nguyên.", will: W1 * 0.8,
    food: { item: "thit-thu", amount: 1, restores: 50, drainPerDay: 50 },
    passive: {}, guard: { block: 3.5, costRatio: 0.02, wear: 0.5 },
  },
  // Cổ phòng ngự cao chuyển (tên nguyên tác; chỉ số, thức ăn do game đặt)
  // ── Chìa mở cột lam truyền thừa Tam Vương (nguyên tác: Thương Tâm Từ mua Chỉ Hạc Cổ ở thành Thương gia để vào cột lam) ──
  "paper-crane-gu": {
    id: "paper-crane-gu", name: "Chỉ Hạc Cổ", rank: 2, path: "tin", role: "passive",
    desc: "Nguyên tác: Cổ đưa thư hình hạc giấy, rất phổ biến; muốn vào cột lam (Tín Vương) của truyền thừa Tam Vương phải có nó. Game: tạm chỉ dùng làm chìa vào cột lam.", will: W1 * 2,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 34 }, passive: {}, price: 400,
  },
  // ── Chìa mở cột đỏ truyền thừa Tam Vương (nguyên tác ch. 324: cột đỏ cần Bạo Đản Cổ; Bạo Vương là Cổ Sư Viêm đạo, ch. 347) ──
  "exploding-egg-gu": {
    id: "exploding-egg-gu", name: "Bạo Đản Cổ", rank: 1, path: "viem", role: "passive",
    desc: "Nguyên tác: chìa vào cột đỏ (Bạo Vương) của truyền thừa Tam Vương; bên trong dùng nó diệt Hồng Đản nhân. Game: tạm chỉ dùng làm chìa vào cột đỏ.", will: W1 * 2,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 34 }, passive: {}, price: 300,
  },
  // ── Chân truyền Tam Vương (nguyên tác ch. 389–391, 421; Saga of Gu) ──
  "spring-egg-gu": {
    id: "spring-egg-gu", name: "Tuyền Noãn Cổ", rank: 5, path: "thuy", role: "passive",
    desc: "Nguyên tác: Cổ dùng một lần, trông như trứng ngỗng trắng; kích hoạt tốn rất nhiều chân nguyên, chôn xuống đất mọc thành suối linh nhỏ, nguyên khí đặc lại; có được khi giết một số Đản nhân. Game: chân truyền cột đỏ (Bạo Vương) — dùng để sinh một suối linh, cứ mỗi khoảng thời gian cho nguyên thạch.", will: W1 * 80,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 0 }, passive: {}, price: 0,
  },
  "undefeated-hundred-battles-gu": {
    id: "undefeated-hundred-battles-gu", name: "Bách Chiến Bất Bại Cổ", rank: 5, path: "luyen", role: "passive",
    desc: "Nguyên tác: Cổ tiêu hao ngũ chuyển, dùng khi luyện Cổ thì bảo đảm thành công; tinh túy truyền thừa Tín Vương, Phong Thiên Vũ nhận sau vòng 100. Game: chân truyền cột lam — dùng một lần khi hợp luyện, dung hợp xong là chắc thành.", will: W1 * 80,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 0 }, passive: {}, price: 0,
  },
  // ── Cổ của sát chiêu hợp kích Tam Tâm Hợp Hồn (data/killerMoves.ts) — chỉ có tác dụng khi đánh tổ đội ──
  "heart-sound-gu": {
    id: "heart-sound-gu", name: "Tâm Âm Cổ", rank: 2, path: "am", role: "passive",
    desc: "Nguyên tác: cặp Cổ cho hai người mật đàm trong vòng trăm bước; một trong bốn Cổ của Tam Tâm Hợp Hồn. Game: chỉ dùng trong sát chiêu đó.", will: W1 * 4,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 34 }, passive: {}, price: 300,
  },
  // ── Cổ điều tra nhị chuyển (nguyên tác ch. 128–228; Saga of Gu) — người chơi chốt 2026-12-14: bán ở chợ làng ──
  "earth-communication-ear-grass": {
    id: "earth-communication-ear-grass", name: "Địa Thính Nhĩ Thảo", rank: 2, path: null, role: "passive",
    desc: "Nguyên tác: Cổ cỏ nhị chuyển hình tai người nhỏ, ăn rễ nhân sâm; cắt tai phải đắp vào, rễ bám đất thì nghe được tiếng bước chân trong khoảng ba trăm bước, sương khói không cản. Phương Nguyên có được trong động đá ở Thanh Mao Sơn (ch. 128). Game: Cổ điều tra — thấy trước 1 bước ở ngã rẽ thám hiểm.", will: W1 * 4,
    food: { item: "ginseng-roots", amount: 1, restores: 100, drainPerDay: 34 }, passive: {}, util: { scout: { find: 0, avoid: 0 } }, price: 450,
  },
  "mudskin-toad": {
    id: "mudskin-toad", name: "Nê Bì Thiềm", rank: 2, path: "tho", role: "passive",
    desc: "Nguyên tác: Cổ nhị chuyển hiếm, ăn đất vàng; nền để luyện Bảo Đồng Thiềm. Phương Nguyên mở được trong tử kim hóa thạch ở sòng đổ thạch, Giả Kim Sinh mua lại 500 nguyên thạch (ch. 40–42). Game: chưa có tác dụng.", will: W1 * 4,
    food: { item: "dat-vang", amount: 1, restores: 100, drainPerDay: 34 }, passive: {}, price: 500,
  },
  "harmony-gu": {
    id: "harmony-gu", name: "Hòa Âm Cổ", rank: 2, path: "am", role: "passive",
    desc: "Nguyên tác: hòa hợp tâm và tiếng, một trong sáu Cổ của Tam Tâm Hợp Hồn. Game: chưa có tác dụng (bản game của sát chiêu dùng bốn Cổ chính).", will: W1 * 4,
    food: { item: "thit-thu", amount: 1, restores: 100, drainPerDay: 34 }, passive: {},
  },
  "soul-combination-gu": {
    id: "soul-combination-gu", name: "Hợp Hồn Cổ", rank: 4, path: "hon", role: "passive",
    desc: "Nguyên tác: liên kết và hợp ba hồn làm một — Cổ hạch tâm của Tam Tâm Hợp Hồn. Game: chỉ dùng trong sát chiêu đó.", will: W1 * 40,
    food: { item: "thit-thu", amount: 3, restores: 100, drainPerDay: 34 }, passive: {},
  },
  "djinn-heart-gu": {
    id: "djinn-heart-gu", name: "Thần Đăng Tâm Cổ", rank: 4, path: null, role: "passive",
    desc: "Nguyên tác: Cổ Hoàng đình Bắc Nguyên dùng, có bản tứ và tam chuyển. Game: chưa có tác dụng.", will: W1 * 40,
    food: { item: "thit-thu", amount: 3, restores: 100, drainPerDay: 34 }, passive: {},
  },
  "white-jade-gu": {
    id: "white-jade-gu", name: "Bạch Ngọc Cổ", rank: 2, path: null, role: "passive",
    desc: "Nguyên tác: hợp luyện từ Bạch Thỉ Cổ và Ngọc Bì Cổ; lớp sáng bạch ngọc mỏng hơn Ngọc Bì Cổ nhưng phòng ngự gấp đôi, liên tục hút chân nguyên.", will: W1 * 4,
    food: { item: "ngoc-thach", amount: 1, restores: 100, drainPerDay: 34 },
    passive: {}, guard: { block: 10, costRatio: 0.04, wear: 0.4 },
  },
  "sky-canopy-gu": {
    id: "sky-canopy-gu", name: "Thiên Bồng Cổ", rank: 3, path: null, role: "passive",
    desc: "Nguyên tác: Cổ tam chuyển, rót chân nguyên vào thì tạo bộ giáp trắng hộ thân.", will: W1 * 12,
    food: { item: "ngoc-thach", amount: 2, restores: 100, drainPerDay: 34 },
    passive: {}, guard: { block: 24, costRatio: 0.05, wear: 0.3 },
  },
  "nine-leaf-vitality-grass": {
    id: "nine-leaf-vitality-grass", name: "Cửu Diệp Sinh Cơ Thảo", rank: 2, path: "moc", role: "heal",
    desc: "Cổ trị liệu dạng cỏ, mọc lá sinh cơ dùng chữa thương. Game: +100% hồi khí huyết, 1 lá sinh cơ mỗi 4 giờ.", will: W1 * 4,
    food: { item: "nuoc-suoi", amount: 1, restores: 50, drainPerDay: 50 },
    heal: { regen: 1, leafPerHour: 0.25 },
  },
  // ── Cổ nhị chuyển kế tiếp của các Cổ học đường (tên theo Saga of Gu / Cổ Tiên Lộ; quan hệ "thăng luyện" do game đặt,
  //    trừ Loa Toàn Cốt Thương — nguyên tác ghi là Cốt Thương Cổ tiến hóa) ──
  "water-drill-gu": {
    id: "water-drill-gu", name: "Thủy Toản Cổ", rank: 2, path: "thuy", role: "combat",
    desc: "Mũi khoan nước xoáy trên nắm tay, xuyên đá thép. Game: thăng luyện từ Khê Lưu Cổ.", will: W1 * 4,
    food: { item: "nuoc-suoi", amount: 3, restores: 50, drainPerDay: 100 },
    combat: { skill: "Thủy Toản", power: 2.8, costRatio: 0.08, wear: 1.5, trait: "Tiết kiệm nhị chuyển — khoan nước xuyên giáp, tốn ít chân nguyên" },
  },
  "brown-bear-strength-gu": {
    id: "brown-bear-strength-gu", name: "Tông Hùng Bản Lực Cổ", rank: 2, path: "luc", role: "combat",
    desc: "Sức mạnh bản năng của gấu nâu dồn vào một đòn. Game: thăng luyện từ Hùng Lực Cổ.", will: W1 * 4,
    food: { item: "thit-thu", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Tông Hùng Bản Lực", power: 3.8, costRatio: 0.16, wear: 2.5, trait: "Bạo lực nhị chuyển — đòn nặng nhất, hao chân nguyên và độ bền" },
  },
  "spiral-bone-spear-gu": {
    id: "spiral-bone-spear-gu", name: "Loa Toàn Cốt Thương Cổ", rank: 2, path: "cot", role: "combat",
    desc: "Cốt Thương Cổ tiến hóa, giáo xương xoắn ốc xuyên thấu mạnh hơn.", will: W1 * 4,
    food: { item: "sua", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Loa Toàn Cốt Thương", power: 3.0, costRatio: 0.11, wear: 0.7, trait: "Bền bỉ nhị chuyển — độ bền hao rất chậm" },
  },
  "star-arrow-gu": {
    id: "star-arrow-gu", name: "Tinh Tiễn Cổ", rank: 2, path: "tinh", role: "combat",
    desc: "Bắn mũi tên ánh sao. Game: thăng luyện từ Tinh Phiêu Cổ.", will: W1 * 4,
    food: { item: "tre-ten", amount: 3, restores: 50, drainPerDay: 100 },
    combat: { skill: "Tinh Tiễn", power: 2.4, costRatio: 0.08, wear: 1.2, crit: 0.35, trait: "Chí mạng nhị chuyển — dễ bạo kích" },
  },
  // ── Nô đạo: mỗi con Cổ trói buộc với một con thú (nguyên tác: Phương Nguyên chỉ có một Nô Lang Cổ tam chuyển,
  //    một nhị chuyển nên phải dùng dè sẻn; Nô Lang Cổ tam chuyển nô dịch được thiên lang vương). Nô Lang / Nô Khuyển
  //    là tên nguyên tác; bản nhất chuyển, Nô Trư Cổ và chỉ số do game đặt. ──
  "dog-enslave-gu": {
    id: "dog-enslave-gu", name: "Nô Khuyển Cổ", rank: 1, path: "no", role: "enslave",
    desc: "Nô dịch một con chó. Cổ trói buộc với con thú: thú chết thì Cổ chết theo.", will: W1 * 0.8,
    food: { item: "thit-thu", amount: 1, restores: 50, drainPerDay: 50 },
    enslave: { species: ["khuyen"] },
  },
  "wolf-enslave-gu": {
    id: "wolf-enslave-gu", name: "Nô Lang Cổ", rank: 1, path: "no", role: "enslave",
    desc: "Nô dịch một con sói nhất chuyển. Game: bản nhất chuyển.", will: W1,
    food: { item: "thit-thu", amount: 1, restores: 50, drainPerDay: 50 },
    enslave: { species: ["lang"] },
  },
  "wolf-enslave-gu-2": {
    id: "wolf-enslave-gu-2", name: "Nô Lang Cổ (nhị chuyển)", rank: 2, path: "no", role: "enslave",
    desc: "Nô dịch sói đến nhị chuyển, hoặc lang vương nhất chuyển.", will: W1 * 4,
    food: { item: "thit-thu", amount: 2, restores: 50, drainPerDay: 50 },
    enslave: { species: ["lang"] },
  },
  "wolf-enslave-gu-3": {
    id: "wolf-enslave-gu-3", name: "Nô Lang Cổ (tam chuyển)", rank: 3, path: "no", role: "enslave",
    desc: "Nguyên tác: nô dịch được thiên lang vương. Game: sói đến tam chuyển, hoặc lang vương nhị chuyển.", will: W1 * 12,
    food: { item: "thit-thu", amount: 3, restores: 50, drainPerDay: 50 },
    enslave: { species: ["lang"] },
  },
  "boar-enslave-gu": {
    id: "boar-enslave-gu", name: "Nô Trư Cổ", rank: 1, path: "no", role: "enslave",
    desc: "Nô dịch một con heo rừng (game).", will: W1,
    food: { item: "thit-heo", amount: 1, restores: 100, drainPerDay: 20 },
    enslave: { species: ["tru"] },
  },
  "bone-spear-gu": {
    id: "bone-spear-gu", name: "Cốt Thương Cổ", rank: 1, path: "cot", role: "combat",
    desc: "Phóng mũi giáo xương.", will: W1,
    food: { item: "sua", amount: 1, restores: 50, drainPerDay: 100 },
    combat: { skill: "Cốt Thương", power: 1.7, costRatio: 0.1, wear: 1, trait: "Bền bỉ — độ bền hao chậm gấp đôi" },
  },
};

/** Cổ thành phần sát chiêu: id Cổ → tên các sát chiêu (để sinh cả Cổ nhất / nhị / ngũ chuyển theo khuôn) */
const MOVE_PARTS = (() => {
  const m = new Map<string, string[]>();
  const add = (id: string | undefined, name: string) => { if (id) m.set(id, [...(m.get(id) ?? []), name].filter((x, i, a) => a.indexOf(x) === i)); };
  for (const k of KILLER_MOVES) { add(k.core, k.name); for (const r of k.supports) { add(r.gu, k.name); for (const x of r.anyOf ?? []) add(x, k.name); } }
  return m;
})();

/** Cổ trong game: định nghĩa riêng ở trên + Cổ tam, tứ chuyển và Cổ thành phần sát chiêu sinh theo khuôn (data/guTam.ts) */
export const GU_GAME: Record<string, GuGameDef> = {
  ...GU_BASE,
  ...buildTam(new Set(Object.keys(GU_BASE)), new Set(Object.values(GU_BASE).map((g) => g.name)), MOVE_PARTS),
};
export const guGame = (id: string) => GU_GAME[id];

/**
 * Tăng sức vĩnh viễn (nguyên tác, Saga of Gu ch. 62–111): Thỉ Cổ tăng sức dần qua mỗi ngày dùng, an toàn khoảng
 * 15 phút / ngày, quá giờ thì đau đớn, cố nữa có thể chết; trần = sức một con heo; cùng loài dùng thêm không cộng,
 * Hắc Thỉ cộng chồng lên Bạch Thỉ; sức thuộc về thân thể (Cổ chết / đem dung luyện vẫn giữ). Cổ không mất khi dùng.
 * Số liệu dưới đây do game đặt (người chơi đã chốt 2026-12-06).
 */
export const PERMA_STRENGTH: Record<string, number> = { "white-boar-gu": 6, "black-boar-gu": 6 }; // sức một con heo
export const STRENGTH_SESSIONS = 10;      // số buổi (ngày) để đạt trần
export const STRENGTH_STAMINA = 15;       // thể lực mỗi buổi (~15 phút)
export const OVERTRAIN_MULT = 2;          // tập quá giờ: tăng gấp đôi…
export const OVERTRAIN_HP = 0.4;          // …mất 40% khí huyết tối đa
export const OVERTRAIN_INJURE = 0.1;      // …10% bị trọng thương
export const OLD_SAVE_STRENGTH = 0.5;     // save cũ đã có Thỉ Cổ luyện hóa: tính sẵn 50% tiến độ

/**
 * Cổ chiến đấu học đường trao sau lễ khai khiếu (thành bản mệnh Cổ):
 * Cổ đặc trưng của phe đứng đầu + Cổ chiến đấu phổ thông, mỗi con một sở trường.
 */
const ACADEMY_BY_FACTION: Record<string, string[]> = {
  "co-nguyet": ["moonlight-gu"],
  "bach": ["stream-gu"],
  "hung": ["bear-strength-gu"],
};
const ACADEMY_COMMON = ["bone-spear-gu", "star-dart-gu"];
/** Phe chưa có Cổ đặc trưng: chọn trong cả bộ Cổ chiến đấu nhất chuyển */
const ACADEMY_FALLBACK = ["moonlight-gu", "stream-gu", "bear-strength-gu"];
export const academyChoices = (factionId: string) =>
  ACADEMY_BY_FACTION[factionId] ? [...ACADEMY_BY_FACTION[factionId], ...ACADEMY_COMMON] : [...ACADEMY_FALLBACK, ...ACADEMY_COMMON];
export const isFactionSpecial = (factionId: string, guId: string) => (ACADEMY_BY_FACTION[factionId] ?? []).includes(guId);
/** Nguyên thạch học đường tặng sau lễ khai khiếu (nhận ngay khi vào game) */
export const ACADEMY_GIFT_STONES = 10;
/** Game: thức ăn kèm theo khi nhận bản mệnh Cổ ở Kho gia tộc */
export const VITAL_START_FOOD = 12;

// ── Hợp luyện ──
export interface RecipeDef {
  id: string;
  name: string;
  result: string;
  gu: string[];                       // Cổ nguyên liệu (của mình, đã luyện hóa)
  items: Record<string, number>;      // vật phẩm (túi đồ)
  mats?: Record<string, number>;      // vật liệu (thu từ thám hiểm)
  stones: number;
  minRank: number;
  note: string;
  /** Tỉ lệ ghi trong nguồn cổ phương (tham khảo; hợp luyện mô phỏng dùng bảng FS_TARGET trong data/fusionSim.ts) */
  rate?: number;
  src?: "nguyen-tac" | "ctl" | "tu-che";
}

export const RECIPES: RecipeDef[] = [
  {
    id: "moonglow", name: "Nguyệt Mang Cổ", result: "moonglow-gu",
    gu: ["moonlight-gu", "little-light-gu", "little-light-gu"], items: {}, stones: 40, minRank: 2,
    note: "Nguyên tác: lần hợp luyện thất bại làm mất một Tiểu Quang Cổ, Nguyệt Quang Cổ bị thương.",
  },
  {
    id: "water-drill", name: "Thủy Toản Cổ", result: "water-drill-gu",
    gu: ["stream-gu"], items: {}, mats: { "upstream-grass": 4, "ordinary-mucus": 3 }, stones: 60, minRank: 2,
    note: "Game: dòng Khê Lưu được tôi luyện qua Nghịch Lưu Thảo, hóa thành mũi khoan nước.",
  },
  {
    id: "brown-bear", name: "Tông Hùng Bản Lực Cổ", result: "brown-bear-strength-gu",
    gu: ["bear-strength-gu", "white-boar-gu"], items: {}, mats: { "fresh-beast-skins": 3, "fresh-blood": 3 }, stones: 60, minRank: 2,
    note: "Game: hợp sức gấu với sức heo, nuôi bằng máu thịt dã thú.",
  },
  {
    id: "spiral-bone", name: "Loa Toàn Cốt Thương Cổ", result: "spiral-bone-spear-gu",
    gu: ["bone-spear-gu"], items: {}, mats: { "xuong-thu-cu": 6, "skull-stones": 1 }, stones: 60, minRank: 2,
    note: "Nguyên tác: Cốt Thương Cổ tiến hóa thành Loa Toàn Cốt Thương Cổ. Vật liệu do game đặt.",
  },
  {
    id: "star-arrow", name: "Tinh Tiễn Cổ", result: "star-arrow-gu",
    gu: ["star-dart-gu", "star-dart-gu"], items: {}, mats: { "arrow-bamboo": 4, "star-stones": 1 }, stones: 60, minRank: 2,
    note: "Game: hai Tinh Phiêu Cổ hợp làm một, ngưng tụ thành tên sao.",
  },
  {
    id: "white-jade", name: "Bạch Ngọc Cổ", result: "white-jade-gu",
    gu: ["white-boar-gu", "jade-skin-gu"], items: {}, stones: 50, minRank: 2,
    note: "Nguyên tác: Cổ phương hợp Bạch Thỉ Cổ với Ngọc Bì Cổ thành Bạch Ngọc Cổ lưu truyền hơn nghìn năm.",
  },
  {
    id: "four-flavors", name: "Tứ Vị Tửu Trùng", result: "four-flavors-liquor-worm",
    gu: ["liquor-worm", "liquor-worm"], items: { "kho-tuu": 1, "hong-mau-tuu": 1, "mat-tuu": 1, "bach-coc-dich": 1 }, stones: 400, minRank: 2,
    note: "Nguyên tác: hai Tửu Trùng qua bốn vị rượu chua, ngọt, đắng, cay; tốn hơn bốn trăm nguyên thạch.",
  },
];

RECIPES.push(...RECIPES_TU_CTL, ...RECIPES_TU_CANON);

/** Cổ phương thăng luyện bản mệnh nhị chuyển cho từng Cổ học đường — học đường trao khi đạt nhị chuyển */
export const VITAL_UPGRADE: Record<string, string> = {
  "moonlight-gu": "moonglow",
  "stream-gu": "water-drill",
  "bear-strength-gu": "brown-bear",
  "bone-spear-gu": "spiral-bone",
  "star-dart-gu": "star-arrow",
  "liquor-worm": "four-flavors",
};

