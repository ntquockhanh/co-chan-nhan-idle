/**
 * Hình ở sân đấu võ: nền võ đài và ba học viên cùng khóa, mỗi người sáu thế (cắt bằng tools/cat-nhan-vat.py).
 * Cùng quy ước với bộ dáng chuẩn (fightArt.ts): mặt quay phải, đế giày chạm đáy khung, trục thân ở giữa, cùng tỉ lệ.
 */
import san from "../assets/art/arena/san-dau.webp";
import { faceArt } from "./charArt";
import { poseArt, type Who } from "./fightArt";
import type { Rival, Stance } from "./arena";

export const ARENA_BG = san;
const files = import.meta.glob<string>("../assets/art/arena/*/*.webp", { eager: true, import: "default" });
/** Người đứng trên võ đài: học viên có hình riêng, hoặc người theo bộ dáng chuẩn của vực */
export interface Boxer { who: Who; look?: Rival }
/** Các thế dùng trên võ đài, ai cũng có. thu: thủ thế · dam: đấm · do: đỡ · chieu: đẩy · trung: trúng đòn · troi: thắng, chỉ tay lên trời */
export const BOXER_POSES = ["thu", "dam", "do", "chieu", "trung", "troi"] as const;
export type BoxerPose = (typeof BOXER_POSES)[number];
export const boxerArt = (b: Boxer, pose: BoxerPose) => (b.look ? files[`../assets/art/arena/${b.look}/${pose}.webp`] : poseArt(b.who, pose));
export const boxerFace = (b: Boxer) => (b.look ? files[`../assets/art/arena/${b.look}/mat.webp`] : faceArt(b.who));
export const STANCE_POSE: Record<Stance, BoxerPose> = { danh: "dam", do: "do", xo: "chieu" };
