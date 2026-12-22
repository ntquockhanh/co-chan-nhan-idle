/**
 * Dáng nhân vật trong sân đấu (art-jobs/NV-DANH-TO: 6 dáng trọn người nhìn nghiêng, mặt quay phải).
 * Mọi ảnh cùng tỉ lệ: đế giày chạm đáy khung, trục thân ở giữa bề ngang → đổi dáng không bị nhảy chỗ. Sáu dáng đầu cùng khung 462 × 439, các dáng sau khung to nhỏ tuỳ thế.
 * Thay bộ mảnh ghép rig/side-* (người chơi thấy tay chân rời rạc, 2026-12-15).
 */
const files = import.meta.glob<string>("../assets/art/fight/*.webp", { eager: true, import: "default" });
const img = (name: string) => files[`../assets/art/fight/${name}.webp`];

/**
 * thu: thủ thế · dam: đấm · chieu: đẩy chưởng · trung: trúng đòn · chay · thang; NV-DANH-TO-2 thêm chem: tay đao quét ngang · nhay: nhảy bổ xuống ·
 * thuong: chỉ kiếm · troi: chỉ lên trời · dat: chống tay xuống đất · nem: vung ném · an: kết ấn · vuot: vuốt xé · da: đá ngang · moc: đấm móc · do: đỡ đòn · tu: tụ khí.
 * `s-…` (NV-DANH-TO-3): cùng thế, nhìn từ sau lưng, dùng khi đánh hay chạy về phía trên sân.
 */
export type FightPose = "thu" | "dam" | "chieu" | "trung" | "chay" | "thang" | "chem" | "nhay" | "thuong" | "troi" | "dat" | "nem" | "an" | "vuot" | "da" | "moc" | "do" | "tu"
  | "s-thu" | "s-chay" | "s-chem" | "s-nhay" | "s-thuong" | "s-troi" | "s-dat" | "s-nem" | "s-chieu" | "s-vuot" | "s-dam" | "s-an";
export const FIGHT_ART: Record<FightPose, string> = {
  thu: img("thu"), dam: img("dam"), chieu: img("chieu"), trung: img("trung"), chay: img("chay"), thang: img("thang"), chem: img("chem"), nhay: img("nhay"), thuong: img("thuong"),
  troi: img("troi"), dat: img("dat"), nem: img("nem"), an: img("an"), vuot: img("vuot"), da: img("da"), moc: img("moc"), do: img("do"), tu: img("tu"),
  "s-thu": img("s-thu"), "s-chay": img("s-chay"), "s-chem": img("s-chem"), "s-nhay": img("s-nhay"), "s-thuong": img("s-thuong"), "s-troi": img("s-troi"), "s-dat": img("s-dat"), "s-nem": img("s-nem"), "s-chieu": img("s-chieu"), "s-vuot": img("s-vuot"), "s-dam": img("s-dam"), "s-an": img("s-an"),
};
/** Thế nhìn nghiêng → thế nhìn từ sau lưng */
export const FIGHT_BACK: Partial<Record<FightPose, FightPose>> = {
  thu: "s-thu", chay: "s-chay", chem: "s-chem", nhay: "s-nhay", thuong: "s-thuong", troi: "s-troi", dat: "s-dat", nem: "s-nem",
  chieu: "s-chieu", vuot: "s-vuot", dam: "s-dam", moc: "s-dam", da: "s-dam", an: "s-an", tu: "s-an", do: "s-thu",
};
/** Đầu ngón tay / bàn chân phát chiêu, tính bằng điểm ảnh từ [trục thân, đế giày]: hiệu ứng bay ra từ đúng chỗ này */
export const FIGHT_TIP: Partial<Record<FightPose, [number, number]>> = {
  dam: [187, 294], chieu: [170, 314], chem: [194, 349], nhay: [70, 291], thuong: [209, 297], troi: [159, 445], dat: [50, 19],
  nem: [156, 216], an: [53, 342], vuot: [154, 311], da: [246, 339], moc: [75, 431], do: [75, 329], tu: [0, 258],
  "s-thu": [90, 347], "s-chay": [100, 337], "s-chem": [206, 378], "s-nhay": [0, 375], "s-thuong": [203, 338], "s-troi": [108, 468], "s-dat": [100, 40],
  "s-nem": [204, 384], "s-chieu": [113, 355], "s-vuot": [0, 312], "s-dam": [188, 315], "s-an": [0, 299],
};
/** khung ảnh cao hơn người ở thế thủ bao nhiêu lần (439 / 396 px; viền trắng nhãn dán đã vẽ sẵn trong ảnh) → cao khung = chiều cao người × FIGHT_FRAME */
export const FIGHT_FRAME = 439 / 396;
