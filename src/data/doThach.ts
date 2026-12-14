/**
 * Sòng đổ thạch (rock gambling) — nguyên tác ch. 40–43: lều xám của thương đoàn Giả gia ở làng Cổ Nguyệt, chủ quán Giả Kim Sinh.
 * Quầy 5 / 10 / 20 nguyên thạch; trong đá có thể là Cổ tự bọc đá khi đói, sống hoặc chết, hay chỉ là đá đặc —
 * "chín phần mười là đá đặc"; sòng mở đá miễn phí; Phương Nguyên tự mài đá bằng Nguyệt Quang Cổ (chân nguyên trung giai mở được năm lần),
 * mua sáu tử kim hóa thạch ở quầy 10, ra một Nê Bì Thiềm (nhị chuyển, 500 nguyên thạch), chủ quán mua lại đúng giá đó; mục đích thật là đống bột đá.
 * Game (đã chốt 2026-12-14): sòng chỉ mở khi thương đoàn ghé làng; Cổ chết bỏ đi; chủ quán trả giá mua lại Cổ sống khi nhờ sòng mở.
 * Mọi con số đánh dấu `tu-che` là game đặt; sòng luôn có lời (xem tests/dothach.test.ts).
 */

export type CounterId = "thuong" | "tu-kim" | "cao";

export interface DenCounter {
  id: CounterId;
  name: string;
  /** Giá một viên — nguyên tác */
  price: number;
  /** Cổ sống có thể nằm trong đá quầy này: [id GU_GAME, trọng số] — tu-che */
  pool: [string, number][];
  /** Tự mài viên đá quầy này được bột đá (vật liệu) không */
  powder?: string;
}

/** Cổ nhất chuyển thường gặp trong đá. Không có Cổ đặc trưng ba nhà (Nguyệt Quang, Hùng Lực, Khê Lưu và bản nâng), Cổ truyền thừa, Cổ độc nhất. */
const R1: [string, number][] = [
  ["little-light-gu", 1], ["beast-skin-gu", 1], ["star-dart-gu", 1], ["white-boar-gu", 1], ["black-boar-gu", 1], ["dog-enslave-gu", 1],
  ["bone-spear-gu", 1], ["liquor-worm", 1], ["boar-enslave-gu", 1], ["jade-skin-gu", 1], ["wolf-enslave-gu", 1],
];
const R2: [string, number][] = [
  ["harmony-gu", 1], ["nine-leaf-vitality-grass", 1], ["white-jade-gu", 1], ["water-drill-gu", 1], ["spiral-bone-spear-gu", 1], ["star-arrow-gu", 1],
];

export const DEN_COUNTERS: DenCounter[] = [
  { id: "thuong", name: "Đá thường", price: 5, pool: R1 },
  // nguyên tác: Nê Bì Thiềm nằm trong tử kim hóa thạch ở quầy 10 nguyên thạch
  { id: "tu-kim", name: "Tử kim hóa thạch", price: 10, pool: [...R1, ["mudskin-toad", 0.8]], powder: "purple-gold-rock" },
  { id: "cao", name: "Quầy cao giá", price: 20, pool: [...R1, ...R2.map(([id]) => [id, 10] as [string, number])] },
];
export const COUNTER_BY_ID = Object.fromEntries(DEN_COUNTERS.map((x) => [x.id, x])) as Record<CounterId, DenCounter>;

/** nguyên tác: "chín phần mười là đá đặc" */
export const DEN_EMPTY = 0.9;
/** tu-che: trong đá có Cổ, phần là Cổ chết (nguyên tác: "nhiều khi cũng là Cổ chết") → Cổ sống 4% mỗi viên */
export const DEN_DEAD_SHARE = 0.6;
/** tu-che: chủ quán mua lại Cổ sống bằng giá gốc (nguyên tác: Giả Kim Sinh mua Nê Bì Thiềm đúng 500) */
export const DEN_BUYBACK = 1;
/** tu-che: Cổ chui ra khỏi đá đang đói (nguyên tác: tự bọc đá khi đói) — độ no lúc ra */
export const DEN_FOUND_SATIETY = 15;
/** tu-che: tự mài một viên tốn phần này chân nguyên tối đa (nguyên tác: trung giai mở được năm lần) */
export const DEN_GRIND_COST = 0.18;
/** tu-che: tự mài tử kim hóa thạch thì có phần được một phần bột đá Tử Kim Thạch */
export const DEN_POWDER_CHANCE = 0.25;
/** tu-che: số viên chưa mở được mang theo cùng lúc */
export const DEN_MAX_ROCKS = 20;
