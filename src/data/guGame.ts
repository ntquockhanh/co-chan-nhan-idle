/**
 * Dữ liệu Cổ dùng trong gameplay (luyện hóa, nuôi, chiến đấu, hợp luyện).
 * Cổ phổ (gu.ts) là bách khoa toàn bộ; file này chỉ giữ Cổ đã có cơ chế trong game.
 *
 * Nguồn nguyên tác (Saga of Gu): thức ăn Nguyệt Quang Cổ = 4 cánh nguyệt lan/ngày (2 bữa × 2 cánh);
 * Thỉ Cổ ≈ 1 con heo / 5 ngày cho hai Cổ; Tửu Trùng ăn rượu; Ngọc Bì Cổ ăn ngọc thạch; Cốt Thương Cổ ăn sữa.
 * Phần ghi "game" là luật / số liệu do game tự đặt.
 */
import type { PathId } from "./paths";

// ── Thức ăn / vật phẩm ──
export interface ItemDef {
  id: string;
  name: string;
  price: number;          // giá mua ở chợ (nguyên thạch)
  desc: string;
  materialId?: string;    // id bên Vật liệu phổ (để xem hình / thông tin)
  heal?: number;          // game: ăn để hồi khí huyết (tỉ lệ khí huyết tối đa)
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
  "nuoc-suoi": { id: "nuoc-suoi", name: "Nước thác linh", price: 1, desc: "Nước thác sau núi Thanh Mao Sơn (game); thức ăn của Khê Lưu Cổ." },
  "sinh-co-diep": { id: "sinh-co-diep", name: "Lá sinh cơ", price: 6, heal: 0.4, desc: "Lá do Cửu Diệp Sinh Cơ Thảo mọc ra, dùng trị thương; game: hồi 40% khí huyết." },
  // đồ ăn hái lượm theo vùng thám hiểm (game)
  "ca-suoi": { id: "ca-suoi", name: "Cá suối", price: 2, heal: 0.12, desc: "Cá bắt ở suối, thác, hồ (game); ăn hồi 12% khí huyết." },
  "mat-ong": { id: "mat-ong", name: "Mật ong rừng", price: 3, heal: 0.1, desc: "Mật lấy từ tổ ong dại (game); ăn hồi 10% khí huyết." },
  "nam-rung": { id: "nam-rung", name: "Nấm rừng", price: 1, heal: 0.06, desc: "Nấm ăn được mọc dưới tán rừng ẩm (game)." },
  "qua-dai": { id: "qua-dai", name: "Quả dại", price: 1, heal: 0.05, desc: "Quả mọng hái ven đường (game)." },
  "hai-san": { id: "hai-san", name: "Hải sản", price: 2, heal: 0.12, desc: "Tôm cá, sò ốc nhặt ở bãi biển (game)." },
  "cha-la": { id: "cha-la", name: "Chà là ốc đảo", price: 2, heal: 0.1, desc: "Quả chà là ngọt của ốc đảo Tây Mạc (game)." },
  // vật liệu hợp luyện
  "kho-tuu": { id: "kho-tuu", name: "Khổ tửu", price: 15, materialId: "bitter-wine", desc: "Vị đắng trong bốn vị rượu." },
  "hong-mau-tuu": { id: "hong-mau-tuu", name: "Hồng Mẫu Tửu", price: 15, materialId: "redberry-wine", desc: "Vị chua trong bốn vị rượu." },
  "mat-tuu": { id: "mat-tuu", name: "Mật tửu", price: 20, materialId: "honey-wine", desc: "Vị ngọt trong bốn vị rượu." },
  "bach-coc-dich": { id: "bach-coc-dich", name: "Bạch Cốc Dịch", price: 15, materialId: "white-grains-liquid", desc: "Rượu cay của trại Bạch gia." },
};

// ── Cổ trong game ──
export type GuRole = "combat" | "passive" | "cultivate" | "heal";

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
  combat?: { skill: string; power: number; costRatio: number; wear: number; crit?: number; trait: string };
  passive?: { hp?: number; atk?: number; def?: number; moonBoost?: number };
  cultivate?: { nurture: number };   // +% tốc độ ôn dưỡng khiếu bích
  /** regen: +% tốc độ hồi khí huyết · leafPerHour: số lá sinh cơ mọc ra mỗi giờ */
  heal?: { regen: number; leafPerHour: number };
}

const W1 = 2500; // ý chí Cổ nhất chuyển (game): Bính 50% ≈ 10 phút luyện hóa

export const GU_GAME: Record<string, GuGameDef> = {
  "moonlight-gu": {
    id: "moonlight-gu", name: "Nguyệt Quang Cổ", rank: 1, path: "nguyet", role: "combat",
    desc: "Phóng nguyệt nhận. Cổ đặc trưng của Cổ Nguyệt gia.", will: W1,
    food: { item: "nguyet-lan", amount: 2, restores: 50, drainPerDay: 100 },
    combat: { skill: "Nguyệt Nhận", power: 1.8, costRatio: 0.1, wear: 2, trait: "Cân bằng — nguyệt nhận tầm xa, mạnh lên nhờ Tiểu Quang Cổ" },
  },
  "little-light-gu": {
    id: "little-light-gu", name: "Tiểu Quang Cổ", rank: 1, path: "quang", role: "passive",
    desc: "Gần gấp đôi uy lực nguyệt nhận.", will: W1 * 0.6,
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
    desc: "Màng ngọc bảo vệ thân.", will: W1,
    food: { item: "ngoc-thach", amount: 1, restores: 100, drainPerDay: 34 },
    passive: { def: 4, hp: 20 },
  },
  "white-boar-gu": {
    id: "white-boar-gu", name: "Bạch Thỉ Cổ", rank: 1, path: "luc", role: "passive",
    desc: "Vĩnh viễn tăng sức lực ngang một con heo rừng.", will: W1,
    food: { item: "thit-heo", amount: 1, restores: 100, drainPerDay: 10 },
    passive: { atk: 4, hp: 15 },
  },
  "black-boar-gu": {
    id: "black-boar-gu", name: "Hắc Thỉ Cổ", rank: 1, path: "luc", role: "passive",
    desc: "Tăng sức lực, cộng dồn với Bạch Thỉ Cổ.", will: W1,
    food: { item: "thit-heo", amount: 1, restores: 100, drainPerDay: 10 },
    passive: { atk: 4, hp: 15 },
  },
  "beast-skin-gu": {
    id: "beast-skin-gu", name: "Thú Bì Cổ", rank: 1, path: null, role: "passive",
    desc: "Cổ phòng ngự dòng da phổ biến nhất.", will: W1 * 0.8,
    food: { item: "thit-thu", amount: 1, restores: 50, drainPerDay: 50 },
    passive: { def: 3 },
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
  "bone-spear-gu": {
    id: "bone-spear-gu", name: "Cốt Thương Cổ", rank: 1, path: "cot", role: "combat",
    desc: "Phóng mũi giáo xương.", will: W1,
    food: { item: "sua", amount: 1, restores: 50, drainPerDay: 100 },
    combat: { skill: "Cốt Thương", power: 1.7, costRatio: 0.1, wear: 1, trait: "Bền bỉ — độ bền hao chậm gấp đôi" },
  },
};

export const guGame = (id: string) => GU_GAME[id];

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
/** Nguyên thạch học đường tặng khi nhận Cổ */
export const ACADEMY_GIFT_STONES = 10;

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
    id: "four-flavors", name: "Tứ Vị Tửu Trùng", result: "four-flavors-liquor-worm",
    gu: ["liquor-worm", "liquor-worm"], items: { "kho-tuu": 1, "hong-mau-tuu": 1, "mat-tuu": 1, "bach-coc-dich": 1 }, stones: 400, minRank: 2,
    note: "Nguyên tác: hai Tửu Trùng qua bốn vị rượu chua, ngọt, đắng, cay; tốn hơn bốn trăm nguyên thạch.",
  },
];

/** Cổ phương thăng luyện bản mệnh nhị chuyển cho từng Cổ học đường — học đường trao khi đạt nhị chuyển */
export const VITAL_UPGRADE: Record<string, string> = {
  "moonlight-gu": "moonglow",
  "stream-gu": "water-drill",
  "bear-strength-gu": "brown-bear",
  "bone-spear-gu": "spiral-bone",
  "star-dart-gu": "star-arrow",
  "liquor-worm": "four-flavors",
};

/** Tỉ lệ thành công gốc theo chuyển của Cổ kết quả — trần luôn 90% */
export const FUSION_BASE: Record<number, number> = { 1: 0.9, 2: 0.85, 3: 0.6, 4: 0.25, 5: 0.1 };
export const FUSION_MAX = 0.9;
