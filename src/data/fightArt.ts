/**
 * Dáng nhân vật trong sân đấu: 10 bộ theo vực và giới tính, mỗi bộ 30 dáng trọn người, mặt quay phải (người chơi gửi 2026-12-25, tuổi 15–30).
 * Mọi ảnh cùng tỉ lệ: đế giày chạm đáy khung, trục thân ở giữa bề ngang → đổi dáng không bị nhảy chỗ. Sáu dáng đầu cùng khung cao 439, các dáng sau khung to nhỏ tuỳ thế.
 */
import type { Character } from "../game/types";
import TIPS from "./fightTips.json";

const files = import.meta.glob<string>("../assets/art/fight/*/*.webp", { eager: true, import: "default" });

/**
 * thu: thủ thế · dam: đấm · chieu: đẩy chưởng · trung: trúng đòn · chay · thang; chem: tay đao quét ngang · nhay: nhảy bổ xuống ·
 * thuong: chỉ kiếm · troi: chỉ lên trời · dat: chống tay xuống đất · nem: vung ném · an: kết ấn · vuot: vuốt xé · da: đá ngang · moc: đấm móc · do: đỡ đòn · tu: tụ khí.
 * `s-…`: cùng thế, nhìn từ sau lưng, dùng khi đánh hay chạy về phía trên sân.
 */
export type FightPose = "thu" | "dam" | "chieu" | "trung" | "chay" | "thang" | "chem" | "nhay" | "thuong" | "troi" | "dat" | "nem" | "an" | "vuot" | "da" | "moc" | "do" | "tu"
  | "s-thu" | "s-chay" | "s-chem" | "s-nhay" | "s-thuong" | "s-troi" | "s-dat" | "s-nem" | "s-chieu" | "s-vuot" | "s-dam" | "s-an";
export const FIGHT_POSES: FightPose[] = ["thu", "dam", "chieu", "trung", "chay", "thang", "chem", "nhay", "thuong", "troi", "dat", "nem", "an", "vuot", "da", "moc", "do", "tu",
  "s-thu", "s-chay", "s-chem", "s-nhay", "s-thuong", "s-troi", "s-dat", "s-nem", "s-chieu", "s-vuot", "s-dam", "s-an"];

type FightSet = keyof typeof TIPS;
let worn: FightSet = "nam-cuong-nam";
/** Chọn bộ dáng cho nhân vật đang chơi (MainScreen gọi) */
export function wearFight(c: Who) { worn = `${c.regionId}-${c.gender}`; }
/** Ảnh một dáng của nhân vật đang chơi. ngoi: ngồi xếp bằng nhìn thẳng, chỉ dùng ở màn tu luyện (khung riêng, xem SIT_HANDS) */
export const fightArt = (pose: FightPose | "ngoi") => files[`../assets/art/fight/${worn}/${pose}.webp`];
export type Who = Pick<Character, "regionId" | "gender">;
/** Ảnh một dáng của người bất kỳ (theo vực và giới tính) */
export const poseArt = (c: Who, pose: FightPose) => files[`../assets/art/fight/${c.regionId}-${c.gender}/${pose}.webp`];
/** Khung cao nhất của các dáng đứng (điểm ảnh). Ngoài trận vẽ mọi dáng theo tỉ lệ này thì đổi thế không bị to nhỏ (screens/main/PoseImg.tsx) */
export const POSE_TALL = 490;
/** Lòng bàn tay ở thế tụ khí, tính bằng điểm ảnh từ [trục thân, đế giày]; mười bộ lệch nhau không quá 15 điểm nên dùng chung */
export const BODY_AT = { tu: { palmL: [-140, 262], palmR: [140, 262] } } as const;
/** Khe giữa hai bàn tay ở dáng ngồi (% khung ảnh): chỗ của không khiếu. Cả mười bộ cắt về cùng một chỗ (tools/cat-nhan-vat.py) */
export const SIT_HANDS = { x: 50, y: 67.9 };
const films = import.meta.glob<string>("../assets/art/van-nga/*/*.webp", { eager: true, import: "default" });
/** Hình trong phim Vạn Ngã (người chơi gửi 2026-12-25, bộ 15–30 tuổi). ban-the: bản thể lơ lửng dang tay · lao-quyen: phân thân lao tới tung quyền */
export type FilmPose = "ban-the" | "lao-quyen";
export const filmArt = (pose: FilmPose) => films[`../assets/art/van-nga/${worn}/${pose}.webp`];
/** Thế nhìn nghiêng → thế nhìn từ sau lưng */
export const FIGHT_BACK: Partial<Record<FightPose, FightPose>> = {
  thu: "s-thu", chay: "s-chay", chem: "s-chem", nhay: "s-nhay", thuong: "s-thuong", troi: "s-troi", dat: "s-dat", nem: "s-nem",
  chieu: "s-chieu", vuot: "s-vuot", dam: "s-dam", moc: "s-dam", da: "s-dam", an: "s-an", tu: "s-an", do: "s-thu",
};
/** Chỗ phát chiêu cho các dáng không vươn tay: dùng chung mọi bộ */
const TIP: Partial<Record<FightPose, [number, number]>> = {
  an: [53, 342], do: [75, 329], tu: [0, 258], "s-thu": [90, 347], "s-chay": [100, 337], "s-chieu": [113, 355], "s-vuot": [0, 312], "s-an": [0, 299],
};
/** Đầu ngón tay / bàn chân phát chiêu, tính bằng điểm ảnh từ [trục thân, đế giày]: hiệu ứng bay ra từ đúng chỗ này. Dáng vươn tay đo riêng từng bộ (fightTips.json) */
export const fightTip = (pose: FightPose) => ((TIPS[worn] as Partial<Record<FightPose, number[]>>)[pose] ?? TIP[pose] ?? [90, 280]) as [number, number];
/** khung ảnh cao hơn người ở thế thủ bao nhiêu lần (439 / 396 px; viền trắng nhãn dán đã vẽ sẵn trong ảnh) → cao khung = chiều cao người × FIGHT_FRAME */
export const FIGHT_FRAME = 439 / 396;
