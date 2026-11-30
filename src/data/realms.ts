// Cảnh giới Cổ Sư phàm nhân (chuyển 1–5). Cổ Tiên (chuyển 6+) sẽ thêm sau.
export const MAX_MORTAL_RANK = 5;

export const STAGES = ["Sơ giai", "Trung giai", "Cao giai", "Đỉnh phong"] as const;

/**
 * Khiếu bích theo tiểu cảnh giới (Saga of Gu — Aperture: sơ giai light membrane, trung giai water
 * membrane, cao giai stone membrane, đỉnh phong crystal membrane). Lên đại cảnh giới mới → khiếu bích
 * trở lại quang bích.
 */
export const WALLS = ["Quang bích", "Thủy bích", "Thạch bích", "Tinh bích"] as const;

export const ESSENCE_NAMES = ["Thanh Đồng", "Xích Thiết", "Bạch Ngân", "Hoàng Kim", "Tử Tinh"];
export const ESSENCE_COLORS = ["#2b8a80", "#b23a2c", "#b9c3cc", "#d4a62a", "#8a55c8"];

/**
 * Ánh kim của chân nguyên (dùng cho gợn sóng, đốm sáng):
 * nguyên tác: chuyển 1 "thanh đồng" — xanh lam lục đậm, có ánh đồng; chuyển 2 "xích thiết";
 * chuyển 3 "bạch ngân"; chuyển 4 "hoàng kim"; chuyển 5 "tử tinh".
 */
export const ESSENCE_LUSTER = ["#d0915a", "#7a2a1f", "#ffffff", "#fff1b8", "#e6d4ff"];

function mix(hex: string, toward: string, t: number) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(toward.slice(1), 16);
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}
/**
 * Sắc chân nguyên theo tiểu cảnh giới. Chuyển 1–4: nguyên tác chỉ nói màu đổi theo độ tinh thuần
 * → game cho đậm dần từ sơ giai tới đỉnh phong. Chuyển 5: Saga of Gu (Primeval Essence) ghi rõ
 * tím nhạt → tím violet → tím đậm → tử tinh (tím pha lê).
 */
export const RANK5_SHADES = ["#b9a2dc", "#9a6fd0", "#6a3fa6", "#8a55c8"];
export const essenceShade = (rank: number, stage: number) => {
  if (rank === 5) return RANK5_SHADES[stage] ?? RANK5_SHADES[0];
  const base = ESSENCE_COLORS[rank - 1] ?? ESSENCE_COLORS[0];
  return rank === 3 ? mix(base, "#8a96a2", stage * 0.12) : mix(base, "#ffffff", (3 - stage) * 0.1);
};

/** Lượng chân nguyên cần ôn dưỡng để khiếu bích của tiểu cảnh giới này vỡ */
export function wallRequired(rank: number, stage: number): number {
  return Math.round(750 * Math.pow(2.2, rank - 1) * (1 + stage * 0.4));
}

/** Đột phá đại cảnh giới: lượng chân nguyên xung kích cần dồn vào khiếu bích tinh bích */
export function crackRequired(rank: number): number {
  return Math.round(3000 * Math.pow(2.2, rank - 1));
}

/**
 * Mốc dung lượng KHÔNG KHIẾU tối đa theo từng chuyển (toàn bộ không khiếu).
 * Nguyên tác: tư chất = % không khiếu chứa được chân nguyên → biển chân nguyên
 * không bao giờ đầy không khiếu (Bính 44% thì tối đa chỉ ngập 44%).
 */
export const APERTURE_CAPACITY = [1000, 2000, 4000, 8000, 16000];
export const apertureCapacity = (rank: number) => APERTURE_CAPACITY[rank - 1] ?? APERTURE_CAPACITY[APERTURE_CAPACITY.length - 1];

/** Chân nguyên tối đa = mốc không khiếu của chuyển × % tư chất */
export function essenceCapacity(percent: number, rank: number): number {
  return Math.round((apertureCapacity(rank) * percent) / 100);
}

export const rankLabel = (rank: number, stage: number) =>
  `Chuyển ${rank} · ${STAGES[stage]}`;

/** Màu chữ đọc được trên nền giấy cho tên chân nguyên (bạch ngân quá sáng nên làm đậm) */
export const essenceInk = (rank: number) => mix(ESSENCE_COLORS[rank - 1] ?? ESSENCE_COLORS[0], "#1c1a17", rank === 3 ? 0.55 : 0.25);
