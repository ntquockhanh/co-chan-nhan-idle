/**
 * Hình nhân vật ngoài trận. Nhân vật trong trận bàn cờ (bộ dáng ở fightArt.ts: năm vực × nam, nữ) là chuẩn của cả game (người chơi chốt 2026-12-28).
 * Chân dung và dáng đi dưới đây cắt từ bộ đó bằng tools/cat-nhan-vat.py; cần thế khác thì lấy thẳng `poseArt`, không thêm bộ hình riêng.
 */
import type { Gender } from "../game/types";
import type { Who } from "./fightArt";

const faces = import.meta.glob<string>("../assets/art/char/mat-*.webp", { eager: true, import: "default" });
const walks = import.meta.glob<string>("../assets/art/char/di-*-[1-8].webp", { eager: true, import: "default" });

/** Chân dung vuông: đầu và cổ áo, mặt quay phải */
export const faceArt = (c: Who) => faces[`../assets/art/char/mat-${c.regionId}-${c.gender}.webp`];

const steps = (g: Gender) => Array.from({ length: 8 }, (_, i) => walks[`../assets/art/char/di-${g}-${i + 1}.webp`]);
/** Lễ khai khiếu: chắp tay bước vào biển hoa, nhìn từ sau lưng (người mới luôn ở Nam Cương). 8 khung một chu kỳ 2 bước, chung một khung hình nên chồng khít */
export const WALK_IN_ART: Record<Gender, string[]> = { nam: steps("nam"), nu: steps("nu") };
