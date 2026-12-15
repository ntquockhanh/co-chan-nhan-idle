/**
 * Dáng nhân vật trên đường thám hiểm (art-jobs/NV-THAM-HIEM: 12 dáng trọn người nhìn sau lưng).
 * Mọi ảnh cùng khung: đế giày chạm đáy, dải buộc tóc ở giữa bề ngang → đổi dáng không nhảy chỗ.
 * Thay bộ mảnh ghép rig/back-* (người chơi không muốn cử động kiểu con rối, 2026-12-15).
 */
const files = import.meta.glob<string>("../assets/art/walk/*.webp", { eager: true, import: "default" });
const img = (name: string) => files[`../assets/art/walk/${name}.webp`];

export type WalkPose = "dung" | "di" | "thu" | "leo" | "loi" | "chong" | "do" | "nhat" | "thuong" | "nghi";
/** Mỗi dáng 1 khung; đi và leo có 2 khung thay phiên (CSS đổi khung theo nhịp bước) */
export const WALK_ART: Record<WalkPose, string[]> = {
  dung: [img("dung")], di: [img("di-a"), img("di-b")], thu: [img("thu")], leo: [img("leo-a"), img("leo-b")],
  loi: [img("loi")], chong: [img("chong")], do: [img("do")], nhat: [img("nhat")], thuong: [img("thuong")], nghi: [img("nghi")],
};
/** khung ảnh cao hơn người đứng bao nhiêu lần (444 / 410 px; viền trắng nhãn dán đã vẽ sẵn trong ảnh) → cao khung = chiều cao người × WALK_FRAME */
export const WALK_FRAME = 444 / 410;
