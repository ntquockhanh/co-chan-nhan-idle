// Cổ phương thăng cấp lên tứ chuyển có trong nguyên tác (Saga of Gu / truyện): Cổ gốc theo nguyên tác,
// vật liệu & tỉ lệ do game đặt (nguyên tác không ghi) — đánh dấu rõ ở `note`.
import type { RecipeDef } from "./guGame";
import { TU_RECIPE_STONES } from "./recipesTu";

export const RECIPES_TU_CANON: RecipeDef[] = [
  { id: "tu-kim-chung-thuan", name: "Kim Chung Thuẫn Cổ", result: "golden-bell-shield-gu", gu: ["golden-shield-gu"], items: {}, mats: { "tinh-thiet": 10, "chaotic-sky-copper": 6 },
    stones: TU_RECIPE_STONES, minRank: 4, rate: 0.15, src: "nguyen-tac",
    note: "Nguyên tác: Phương Nguyên định nâng Kim Thuẫn Cổ tam chuyển lên Kim Chung Thuẫn Cổ tứ chuyển. Vật liệu, tỉ lệ do game đặt." },
  { id: "tu-dau-suat-dang", name: "Đâu Suất Đăng Cổ", result: "tusita-lantern-gu", gu: ["tusita-flower"], items: {}, mats: { "jade-rock": 6, "vay-thuy-mang": 4 },
    stones: TU_RECIPE_STONES, minRank: 4, rate: 0.15, src: "nguyen-tac",
    note: "Nguyên tác: Đâu Suất Hoa (trữ vật tam chuyển) nâng được thành Đâu Suất Đăng Cổ tứ chuyển. Vật liệu, tỉ lệ do game đặt." },
];
