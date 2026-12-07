/**
 * Đặc tính lưu phái (game tự đặt theo hình tượng trong truyện). Mọi con số ở đây là để chỉnh:
 * thêm lưu phái mới chỉ cần thêm một mục PATH_TRAITS; sửa khắc chế chỉ cần sửa COUNTERS.
 *
 * Nguyên tác: đạo ngân của các lưu phái khác nhau bài xích nhau → kiêm tu rất khó. Game phàm cấp chuyển thành:
 *  - "cảnh giới lưu phái": một nhân vật có thể có nhiều lưu phái (cách tăng sẽ bổ sung sau);
 *  - "trộn lưu phái" trong sát chiêu phải lĩnh ngộ bí pháp (trộn 2 / 3 / 4 lưu phái) từ nguồn khó (bí cảnh…).
 */
import type { PathId } from "./paths";

/** Hiệu ứng trạng thái dùng chung cho người chơi và quái thú */
export type StatusId = "stun" | "slow" | "freeze" | "burn" | "poison" | "bleed" | "defDown" | "regen" | "shield" | "soulShock";
export const STATUS_LABEL: Record<StatusId, string> = {
  stun: "Choáng", slow: "Trói chân", freeze: "Đóng băng", burn: "Bỏng", poison: "Trúng độc", bleed: "Chảy máu",
  defDown: "Phá giáp", regen: "Hồi phục", shield: "Hộ thể", soulShock: "Hồn chấn",
};
/**
 * Ý nghĩa `power` theo hiệu ứng:
 *  burn / poison / bleed: sát thương mỗi lượt = power × công của bên gây hiệu ứng (poison bỏ qua thủ)
 *  slow: bên bị trói gây ít sát thương hơn (power = % giảm) · freeze: như slow và mất thêm `power` né tránh
 *  defDown: giảm `power` phòng thủ · regen: hồi power × khí huyết tối đa mỗi lượt · shield: hộ thể power × khí huyết tối đa
 *  soulShock: hồn phách chấn động — thú nô dịch của bên trúng mất kiểm soát (không đánh, không che chắn)
 */
export interface OnHit { status: StatusId; chance: number; turns: number; power: number }

export interface PathTrait {
  role: "combat" | "support";
  strengths: string;
  weaknesses: string;
  /** hiệu ứng đặc trưng gắn vào đòn đánh bằng Cổ (hoặc đòn của thú) thuộc lưu phái này */
  onHit?: OnHit;
  /** cộng thẳng vào đòn dùng Cổ lưu phái này */
  crit?: number; pierce?: number; accuracy?: number;
  /** cộng cho người mang Cổ lưu phái này (chiến đấu hoặc bị động) */
  speed?: number; dodge?: number;
  /** ngoài chiến đấu (chưa nối vào hệ thống thì để mô tả) */
  utility?: string;
}

export const PATH_TRAITS: Partial<Record<PathId, PathTrait>> = {
  luc:   { role: "combat", strengths: "Đòn đơn nặng nhất, khí huyết dồi dào", weaknesses: "Chậm, tốn chân nguyên, ít biến hóa", onHit: { status: "stun", chance: 0.12, turns: 1, power: 0 } },
  thuy:  { role: "combat", strengths: "Tốn ít chân nguyên, bền bỉ, linh hoạt", weaknesses: "Sát thương trung bình", onHit: { status: "slow", chance: 0.25, turns: 2, power: 0.3 } },
  nguyet:{ role: "combat", strengths: "Nguyệt nhận tầm xa, cân bằng; Quang đạo khuếch đại", weaknesses: "Phòng thủ yếu", pierce: 0.15 },
  quang: { role: "combat", strengths: "Nhanh, khuếch đại Cổ khác (Tiểu Quang với nguyệt nhận)", weaknesses: "Tự đánh yếu", accuracy: 0.05 },
  loi:   { role: "combat", strengths: "Nhanh nhất, bạo phát", weaknesses: "Hao độ bền Cổ nhanh", onHit: { status: "stun", chance: 0.08, turns: 1, power: 0 }, speed: 1 },
  viem:  { role: "combat", strengths: "Sát thương cao, bỏng theo lượt", weaknesses: "Tốn chân nguyên, dễ tự tổn", onHit: { status: "burn", chance: 0.3, turns: 2, power: 0.25 } },
  bang:  { role: "combat", strengths: "Khống chế mạnh", weaknesses: "Sát thương thấp", onHit: { status: "freeze", chance: 0.25, turns: 2, power: 0.2 } },
  phong: { role: "combat", strengths: "Tốc độ cao: ra đòn trước, bỏ chạy dễ, chuỗi đòn nhẹ", weaknesses: "Khí huyết thấp, đòn nhẹ", speed: 3 },
  vu:    { role: "combat", strengths: "Né tránh cao nhờ xê dịch không gian", weaknesses: "Tốn chân nguyên, sát thương thấp", dodge: 0.1 },
  tho:   { role: "combat", strengths: "Phòng thủ cao nhất, hộ thể", weaknesses: "Rất chậm", onHit: { status: "shield", chance: 0.2, turns: 3, power: 0.1 } },
  kim:   { role: "combat", strengths: "Phá giáp, cứng cáp", weaknesses: "Nặng, chậm", onHit: { status: "defDown", chance: 0.3, turns: 3, power: 0.3 } },
  moc:   { role: "combat", strengths: "Hồi phục, sống dai", weaknesses: "Sát thương thấp", onHit: { status: "regen", chance: 0.3, turns: 3, power: 0.04 } },
  doc:   { role: "combat", strengths: "Độc theo lượt bỏ qua phòng thủ", weaknesses: "Đánh trực tiếp yếu", onHit: { status: "poison", chance: 0.4, turns: 3, power: 0.2 } },
  huyet: { role: "combat", strengths: "Chảy máu, càng mất máu càng mạnh", weaknesses: "Tự tổn khí huyết", onHit: { status: "bleed", chance: 0.3, turns: 3, power: 0.15 } },
  cot:   { role: "combat", strengths: "Bền bỉ, xuyên thủ", weaknesses: "Chậm, ít hiệu ứng", pierce: 0.1 },
  tinh:  { role: "combat", strengths: "Bạo kích cao, chính xác", weaknesses: "Khí huyết thấp", crit: 0.05, accuracy: 0.03 },
  am:    { role: "combat", strengths: "Sóng âm khó né, làm rối đối thủ", weaknesses: "Sát thương thấp", accuracy: 0.1 },
  anh:   { role: "combat", strengths: "Ẩn trong bóng, đánh lén", weaknesses: "Bị lộ thì yếu", crit: 0.08 },
  hon:   { role: "combat", strengths: "Đánh vào hồn phách, bỏ qua thân xác; làm thú nô dịch của đối thủ mất kiểm soát", weaknesses: "Thân thể yếu", pierce: 0.3, onHit: { status: "soulShock", chance: 0.3, turns: 2, power: 0 } },
  // ── phụ trợ ──
  no:    { role: "support", strengths: "Một mình cũng như một đạo quân: nô dịch dã thú cùng chiến đấu", weaknesses: "Thân thể yếu, dựa vào thú; sợ bị đánh thẳng vào chủ", utility: "Thu phục dã thú (Nô đạo Cổ)" },
  tri:   { role: "support", strengths: "Suy diễn", weaknesses: "Không trực tiếp chiến đấu", utility: "Tăng tỉ lệ suy diễn sát chiêu" },
  luyen: { role: "support", strengths: "Luyện Cổ", weaknesses: "Không trực tiếp chiến đấu", utility: "Tăng tỉ lệ hợp luyện" },
  thuc:  { role: "support", strengths: "Nuôi Cổ", weaknesses: "Không trực tiếp chiến đấu", utility: "Cổ ăn ít, no lâu" },
  vandao:{ role: "support", strengths: "Khí vận", weaknesses: "Không trực tiếp chiến đấu", utility: "Tăng đồ hiếm khi thám hiểm" },
  tin:   { role: "support", strengths: "Thông tin", weaknesses: "Không trực tiếp chiến đấu", utility: "Biết trước sự kiện, chỉ số thú" },
  bien:  { role: "support", strengths: "Biến hóa thân thể", weaknesses: "Phải thay đổi đạo ngân", utility: "Hóa thân thú (sau)" },
};

/** Tương khắc (game tự đặt): khóa khắc các lưu phái trong mảng. Sửa / thêm tự do. */
export const COUNTERS: Partial<Record<PathId, PathId[]>> = {
  thuy: ["viem"],
  viem: ["bang", "moc"],
  bang: ["phong", "thuy"],
  kim:  ["moc", "cot"],
  moc:  ["tho"],
  tho:  ["loi", "thuy"],
  loi:  ["thuy", "kim"],
  quang:["anh"],
  anh:  ["hon"],
  am:   ["hon"],
  doc:  ["moc", "huyet"],
};
export const COUNTER_BONUS = 0.15;   // khắc: +15% sát thương
export const COUNTERED_MALUS = 0.15; // bị khắc: −15%

/** Nhóm đồng nguyên: trộn trong một sát chiêu không tính là trộn lưu phái (vd Tiểu Quang với nguyệt nhận) */
export const SAME_ORIGIN: PathId[][] = [["nguyet", "quang"]];

/** Trộn lưu phái tương khắc trong một sát chiêu (khi đã có bí pháp): tốn thêm và dễ thất bại hơn */
export const MIX_COUNTER_COST = 0.2;
export const MIX_COUNTER_FAIL = 0.1;
/** Mỗi bậc cảnh giới lưu phái trên Bình thường: +uy lực Cổ lưu phái đó */
export const REALM_POWER = 0.05;
/** Bậc cảnh giới lưu phái theo nguyên tác (bậc 0 = Bình thường, mức đa số Cổ Sư đạt cả đời) */
export const REALM_NAMES = [
  "Bình thường", "Chuẩn đại sư", "Đại sư", "Chuẩn tông sư", "Tông sư",
  "Chuẩn đại tông sư", "Đại tông sư", "Chuẩn vô thượng đại tông sư", "Vô thượng đại tông sư",
];

// ── Lĩnh ngộ (điểm) — cách tăng cảnh giới lưu phái (game, dựa theo nguyên tác) ──
/** Đường thường (thực hành, suy diễn) chỉ đưa tới Chuẩn đại sư; đủ điểm thì lên bậc 1 */
export const XP_TO_QUASI_MASTER = 2000;
export const NORMAL_REALM_CAP = 1;
/** Trần phàm cấp qua chân truyền / mộng cảnh */
export const MORTAL_REALM_CAP = 3;
/** A · thực hành */
export const XP_GU_USE = 1;            // mỗi đòn đơn chiêu bằng Cổ lưu phái đó
export const XP_MOVE_CORE = 3;         // thi triển sát chiêu thành công (lưu phái Cổ hạch tâm)
export const XP_MOVE_SUPPORT = 1;      // … mỗi lưu phái Cổ phụ
export const XP_MOVE_FAIL = 1;         // thi triển thất bại (lưu phái hạch tâm)
export const XP_REFINE = 15;           // luyện hóa xong một Cổ
export const XP_FEED = 0.2;            // mỗi bữa cho Cổ ăn
export const XP_FUSION_OK = 40;        // hợp luyện thành công (lưu phái Cổ kết quả)
export const XP_FUSION_FAIL = 15;
/** B · sáng tạo sát chiêu */
export const XP_DEDUCE_OK = 150;       // suy diễn thành công (chiêu ẩn ×2)
export const XP_DEDUCE_NEAR = 30;      // trúng hướng nhưng thất bại
/** Kiêm tu khó: lưu phái không phải lưu phái chính lĩnh ngộ chậm một nửa */
export const XP_SIDE_PATH_MULT = 0.5;
/** E · ngộ đạo xuyên lưu phái: lưu phái liên quan có cảnh giới cao hơn → lĩnh ngộ nhanh hơn, mỗi bậc chênh +30% */
export const LINK_BONUS = 0.3;
export const PATH_LINKS: PathId[][] = [
  ["nguyet", "quang"], ["thuy", "bang"], ["luc", "bien"], ["no", "hon"], ["tri", "tin"], ["luyen", "thuc"],
  ["tho", "kim"], ["moc", "doc"], ["loi", "phong"], ["tinh", "tri"], ["cot", "luc"],
];
/** Lưu phái có chân truyền / mộng cảnh trong game (theo các Cổ đang có) — thêm vào đây khi có Cổ lưu phái mới */
export const INHERIT_PATHS: PathId[] = ["nguyet", "quang", "thuy", "luc", "cot", "tinh", "moc", "no"];
/** D · mộng cảnh: tỉ lệ thành, cái giá khi thất bại */
export const DREAM_SUCCESS = 0.5;
export const DREAM_FAIL_HP = 0.5;     // mất 50% khí huyết tối đa, trọng thương

export const pathTrait = (path: PathId | null | undefined) => (path ? PATH_TRAITS[path] : undefined);

/** Hệ số khắc chế khi lưu phái `atk` đánh lưu phái `def` */
export function counterMult(atk: PathId | null | undefined, def: PathId | null | undefined) {
  if (!atk || !def) return 1;
  if (COUNTERS[atk]?.includes(def)) return 1 + COUNTER_BONUS;
  if (COUNTERS[def]?.includes(atk)) return 1 - COUNTERED_MALUS;
  return 1;
}
export const isCounterPair = (a: PathId, b: PathId) => !!(COUNTERS[a]?.includes(b) || COUNTERS[b]?.includes(a));

/** Gom lưu phái theo nhóm đồng nguyên, bỏ Cổ không lưu phái → số lưu phái thật sự bị trộn */
export function distinctPaths(paths: (PathId | null | undefined)[]) {
  const keys = new Set<string>();
  for (const p of paths) {
    if (!p) continue;
    const g = SAME_ORIGIN.find((grp) => grp.includes(p));
    keys.add(g ? g[0] : p);
  }
  return keys.size;
}
