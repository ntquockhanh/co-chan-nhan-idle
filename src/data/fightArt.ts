/**
 * Dáng nhân vật trong sân đấu (art-jobs/NV-DANH-TO: 6 dáng trọn người nhìn nghiêng, mặt quay phải).
 * Mọi ảnh cùng khung, cùng tỉ lệ: đế giày chạm đáy khung, đầu ở giữa bề ngang → đổi dáng không bị nhảy chỗ.
 * Thay bộ mảnh ghép rig/side-* (người chơi thấy tay chân rời rạc, 2026-12-15).
 */
const files = import.meta.glob<string>("../assets/art/fight/*.webp", { eager: true, import: "default" });
const img = (name: string) => files[`../assets/art/fight/${name}.webp`];

export type FightPose = "thu" | "dam" | "chieu" | "trung" | "chay" | "thang";
export const FIGHT_ART: Record<FightPose, string> = {
  thu: img("thu"), dam: img("dam"), chieu: img("chieu"), trung: img("trung"), chay: img("chay"), thang: img("thang"),
};
/** khung ảnh cao hơn người ở thế thủ bao nhiêu lần (439 / 396 px; viền trắng nhãn dán đã vẽ sẵn trong ảnh) → cao khung = chiều cao người × FIGHT_FRAME */
export const FIGHT_FRAME = 439 / 396;
