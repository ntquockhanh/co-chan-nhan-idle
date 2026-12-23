/**
 * Tầm đánh của Cổ công kích trên bàn cờ lục giác, tính bằng ô. TỰ CHẾ, người chơi duyệt 2026-12-23:
 * nguồn tham khảo (Saga of Gu) không ghi tầm, nên xếp theo tên trước, không khớp tên thì theo lưu phái.
 */
import type { GuGameDef } from "./guGame";
import type { PathId } from "./paths";

export const NEAR = 1, MID = 3, FAR = 5;
export const RANGE_NAME: Record<number, string> = { [NEAR]: "Kề", [MID]: "Vừa", [FAR]: "Xa" };

/** Xét từ trên xuống, khớp dòng nào lấy dòng đó (tên Cổ, không kể chữ "Cổ") */
const BY_NAME: [RegExp, number][] = [
  [/Tiễn|Phiêu|Xạ|Mâu|Phi Đao|Lưu Tinh|Đạn/, FAR],                       // tên, phi tiêu, lao, đạn
  [/Mang|Đao Khí|Kiếm Khí|Đao Phong|Phong Nhận|Không Quyền|Lực Khí/, MID], // đao mang, kiếm khí: chém ra xa một quãng
  [/Trảo|Thủ Đao|Thủ Nhận|Thiết Thủ|Quyền|Trảm|Nha$|Vĩ$|Ngô$|Phần Thân|Thứ$/, NEAR], // tay, vuốt, nanh, gai
];
/** Lưu phái không ghi ở đây: tầm vừa */
const BY_PATH: Partial<Record<PathId, number>> = {
  luc: NEAR, bien: NEAR, binh: NEAR, dao: NEAR, thuc: NEAR, thau: NEAR, kim: NEAR,
  loi: FAR, quang: FAR, tinh: FAR, tin: FAR, am: FAR,
};
export function guRange(g: GuGameDef): number {
  const n = g.name.replace(/ Cổ$/, "");
  return BY_NAME.find(([re]) => re.test(n))?.[1] ?? (g.path ? BY_PATH[g.path] : NEAR) ?? MID;
}
