/**
 * Dáng nhân vật trong sân đấu: 10 bộ theo vực và giới tính, mỗi bộ 30 dáng trọn người, mặt quay phải (người chơi gửi 2026-12-25, tuổi 15–30).
 * Mọi ảnh cùng tỉ lệ: đế giày chạm đáy khung, trục thân ở giữa bề ngang → đổi dáng không bị nhảy chỗ. Sáu dáng đầu cùng khung cao 439, các dáng sau khung to nhỏ tuỳ thế.
 * Mười hai dáng `MORE` vẽ thêm 2026-12-30 cho khớp chiêu, mới có ở hai người Nam Cương; người khác mượn dáng cũ gần giống (STAND_IN).
 */
import type { Character } from "../game/types";
import BONES from "./fightBones.json";
import TIPS from "./fightTips.json";

const files = import.meta.glob<string>("../assets/art/fight/*/*.webp", { eager: true, import: "default" });

/**
 * thu: thủ thế · dam: đấm · chieu: đẩy chưởng · trung: trúng đòn · chay · thang; chem: tay đao quét ngang · nhay: nhảy bổ xuống ·
 * thuong: chỉ kiếm · troi: chỉ lên trời · dat: chống tay xuống đất · nem: vung ném · an: kết ấn · vuot: vuốt xé · da: đá ngang · moc: đấm móc · do: đỡ đòn · tu: tụ khí.
 * `s-…`: cùng thế, nhìn từ sau lưng, dùng khi đánh hay chạy về phía trên sân.
 */
type First = "thu" | "dam" | "chieu" | "trung" | "chay" | "thang" | "chem" | "nhay" | "thuong" | "troi" | "dat" | "nem" | "an" | "vuot" | "da" | "moc" | "do" | "tu"
  | "s-thu" | "s-chay" | "s-chem" | "s-nhay" | "s-thuong" | "s-troi" | "s-dat" | "s-nem" | "s-chieu" | "s-vuot" | "s-dam" | "s-an";
/**
 * Dáng vẽ thêm → dáng cũ mượn tạm khi bộ ấy chưa vẽ. lay: ngả ra sau lấy đà ném · rut: hai tay ở hông, sắp rút đao · bo: bổ hai tay xuống · om: ôm cầu khí bên hông · nang: hai tay nâng trời ·
 * gam: chồm tới gầm, tay hất ra sau · thoi: tay đưa lên miệng thổi · keo: ngả người giật dây về · giam: co gối sắp giậm chân · huc: chúi vai húc · cam: hai tay cầm binh khí dài · niem: hai ngón chạm thái dương.
 */
const STAND_IN = { lay: "troi", rut: "thu", bo: "chem", om: "tu", nang: "troi", gam: "tu", thoi: "an", keo: "vuot", giam: "troi", huc: "chay", cam: "thu", niem: "an" } as const satisfies Record<string, First>;
type More = keyof typeof STAND_IN;
export type FightPose = First | More | `s-${More}`;
export const FIGHT_POSES: FightPose[] = ["thu", "dam", "chieu", "trung", "chay", "thang", "chem", "nhay", "thuong", "troi", "dat", "nem", "an", "vuot", "da", "moc", "do", "tu",
  "s-thu", "s-chay", "s-chem", "s-nhay", "s-thuong", "s-troi", "s-dat", "s-nem", "s-chieu", "s-vuot", "s-dam", "s-an"];
export const MORE_POSES = Object.keys(STAND_IN).flatMap((p) => [p, `s-${p}`]) as FightPose[];

type FightSet = keyof typeof TIPS;
/** Dáng thật sự vẽ cho một bộ: bộ nào đã đo chỗ phát chiêu của dáng vẽ thêm (fightTips.json) thì có tranh, chưa có thì mượn dáng cũ */
export function drawnPose(set: string, pose: FightPose): FightPose { const back = pose.startsWith("s-"), like = STAND_IN[(back ? pose.slice(2) : pose) as More] as FightPose | undefined; return !like || pose in (TIPS[set as FightSet] ?? {}) ? pose : back ? FIGHT_BACK[like]! : like; }
let worn: FightSet = "nam-cuong-nam";
/** Chọn bộ dáng cho nhân vật đang chơi (MainScreen gọi) */
export function wearFight(c: Who) { worn = `${c.regionId}-${c.gender}`; }
/** Ảnh một dáng của nhân vật đang chơi. ngoi: ngồi xếp bằng nhìn thẳng, chỉ dùng ở màn tu luyện (khung riêng, xem SIT_HANDS) */
export const fightArt = (pose: FightPose | "ngoi") => files[`../assets/art/fight/${worn}/${pose === "ngoi" ? pose : drawnPose(worn, pose)}.webp`];
export type Who = Pick<Character, "regionId" | "gender">;
/** Ảnh một dáng của người bất kỳ (theo vực và giới tính) */
export const poseArt = (c: Who, pose: FightPose) => files[`../assets/art/fight/${c.regionId}-${c.gender}/${drawnPose(`${c.regionId}-${c.gender}`, pose)}.webp`];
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
  lay: "s-lay", rut: "s-rut", bo: "s-bo", om: "s-om", nang: "s-nang", gam: "s-gam", thoi: "s-thoi", keo: "s-keo", giam: "s-giam", huc: "s-huc", cam: "s-cam", niem: "s-niem",
};
/** Chỗ phát chiêu cho các dáng không vươn tay: dùng chung mọi bộ */
const TIP: Partial<Record<FightPose, [number, number]>> = {
  thu: [70, 296], an: [53, 342], do: [75, 329], tu: [0, 258], "s-thu": [90, 347], "s-chay": [100, 337], "s-chieu": [113, 355], "s-vuot": [0, 312], "s-an": [0, 299],
};
/** Đầu ngón tay / bàn chân phát chiêu, tính bằng điểm ảnh từ [trục thân, đế giày]: hiệu ứng bay ra từ đúng chỗ này. Dáng vươn tay đo riêng từng bộ (fightTips.json) */
export const fightTip = (pose: FightPose) => { const own = drawnPose(worn, pose); return ((TIPS[worn] as Partial<Record<FightPose, number[]>>)[own] ?? TIP[own] ?? [90, 280]) as [number, number]; };
/** Tay kia ở thế hai tay cách nhau (hai số sau trong fightTips.json); không có thì như fightTip */
export const fightRear = (pose: FightPose) => { const at = (TIPS[worn] as Partial<Record<FightPose, number[]>>)[drawnPose(worn, pose)]; return (at?.length === 4 ? at.slice(2) : fightTip(pose)) as [number, number]; };
/** Khớp xương đo sẵn của một dáng, hoặc của bản thể Vạn Ngã (16 khớp, thứ tự ở art/poseFlow.ts), để tay chân đi từ thế này sang thế kia. undefined: dáng chưa đo, đổi thế thì đổi thẳng */
export const fightBones = (pose: FightPose | "ban-the") => (BONES as Partial<Record<string, Partial<Record<string, number[]>>>>)[worn]?.[pose === "ban-the" ? pose : drawnPose(worn, pose)];
/** khung ảnh cao hơn người ở thế thủ bao nhiêu lần (439 / 396 px; viền trắng nhãn dán đã vẽ sẵn trong ảnh) → cao khung = chiều cao người × FIGHT_FRAME */
export const FIGHT_FRAME = 439 / 396;
