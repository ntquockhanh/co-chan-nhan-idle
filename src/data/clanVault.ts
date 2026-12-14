/**
 * Kho gia tộc: cống hiến gia tộc (thời bình) và lệnh bài đặc cách.
 * Nguyên tác (Thanh Mao sơn): Cổ Sư nộp Cổ, vật phẩm cho tộc để lấy điểm, dùng điểm đổi Cổ, nguyên thạch, lương thực (ch. 127, 132);
 * Cổ đặc trưng (Nguyệt Quang, Hùng Lực, Khê Lưu) không đổi được (ch. 123); xem Cổ phương phải trả nguyên thạch hoặc điểm (ch. 156);
 * gia tộc giữ Cổ quý tam, tứ chuyển dưới hầm, ai có Thưởng lệnh mới được xuống chọn một con; lệnh chỉ ban cho người có đại công (ch. 158).
 * Game (người chơi chốt 2026-12-14): cống hiến tách riêng với công trạng Lang triều; 1 cống hiến ≈ 1 nguyên thạch;
 * kho khoá, chỉ vào khi có lượt chọn Cổ thưởng, đủ cống hiến đổi một món, hoặc có lệnh bài. Mọi con số dưới đây là tự chế.
 */

/** Nhiệm vụ gia tộc: thưởng thêm cống hiến = tỉ lệ này × nguyên thạch thưởng */
export const QUEST_CONTRIB_RATIO = 0.5;
/** Nộp Cổ / vật liệu cho tộc: cống hiến = tỉ lệ này × giá gốc (bằng tỉ lệ chợ thu mua, luôn thấp hơn giá mua) */
export const DONATE_RATIO = 0.4;
/** Mỗi ngày tộc chỉ nhận một số lượng mỗi loại (như chợ thu mua) */
export const DONATE_DAILY_CAP = { gu: 3, mat: 20 } as const;
/** Cứ tích luỹ đủ chừng này cống hiến (tính tổng từng kiếm được) thì gia tộc ban một lệnh bài đặc cách */
export const TOKEN_PER_CONTRIB = 2000;
/** Tổ đứng trong top này của bảng công trạng một đợt Lang triều được ban một lệnh bài */
export const TIDE_TOKEN_TOP = 3;
/** Hầm Cổ: mỗi tuần bày chừng này Cổ tam chuyển, giá trị trong khoảng sau */
export const CAVE_PER_WEEK = 5;
export const CAVE_VALUE: [number, number] = [1400, 2200];
/** Một tuần (tính giới hạn đổi và hàng hầm Cổ) */
export const WEEK_MS = 7 * 24 * 3600_000;

/** giới hạn: "r2" = chung mọi Cổ nhị chuyển, 1 con mỗi tuần; "once" = đổi một lần */
export type VaultLimit = "r2" | "once";
export interface VaultGood { kind: "gu" | "recipe" | "item"; id: string; cost: number; limit?: VaultLimit; faction?: string }
export const R2_PER_WEEK = 1;

/** Quầy cống hiến (giá = giá chợ gốc) */
export const VAULT_GOODS: VaultGood[] = [
  // Cổ chiến đấu nhất chuyển (Cổ đặc trưng không đổi được)
  { kind: "gu", id: "bone-spear-gu", cost: 60 },
  { kind: "gu", id: "star-dart-gu", cost: 50 },
  // Cổ chiến đấu nhị chuyển: chung 1 con mỗi tuần
  { kind: "gu", id: "water-drill-gu", cost: 380, limit: "r2" },
  { kind: "gu", id: "spiral-bone-spear-gu", cost: 380, limit: "r2" },
  { kind: "gu", id: "star-arrow-gu", cost: 380, limit: "r2" },
  { kind: "gu", id: "brown-bear-strength-gu", cost: 420, limit: "r2" },
  { kind: "gu", id: "moonglow-gu", cost: 400, limit: "r2", faction: "co-nguyet" },
  // Cổ phụ
  { kind: "gu", id: "little-light-gu", cost: 30 },
  { kind: "gu", id: "jade-skin-gu", cost: 90 },
  { kind: "gu", id: "white-boar-gu", cost: 60 },
  { kind: "gu", id: "black-boar-gu", cost: 60 },
  { kind: "gu", id: "nine-leaf-vitality-grass", cost: 150, limit: "r2" },
  // Cổ phương nhị chuyển: mỗi loại một lần
  { kind: "recipe", id: "white-jade", cost: 100, limit: "once" },
  { kind: "recipe", id: "moonglow", cost: 120, limit: "once", faction: "co-nguyet" },
  { kind: "recipe", id: "water-drill", cost: 140, limit: "once" },
  { kind: "recipe", id: "spiral-bone", cost: 140, limit: "once" },
  { kind: "recipe", id: "star-arrow", cost: 140, limit: "once" },
  { kind: "recipe", id: "brown-bear", cost: 150, limit: "once" },
  { kind: "recipe", id: "four-flavors", cost: 600, limit: "once" },
  // Vật liệu, thức ăn
  { kind: "item", id: "sinh-co-diep", cost: 6 },
  { kind: "item", id: "gao", cost: 1 },
  { kind: "item", id: "ruou-gao", cost: 2 },
  { kind: "item", id: "nguyet-lan", cost: 1 },
  { kind: "item", id: "sua", cost: 2 },
  { kind: "item", id: "tre-ten", cost: 1 },
  { kind: "item", id: "thit-thu", cost: 2 },
];
