/**
 * Phạm vi trúng của chiêu Cổ và sát chiêu trên bàn cờ lục giác. TỰ CHẾ, người chơi duyệt bảng 5 kiểu 2026-12-23:
 * Đã duyệt quạt 80%, giăng đều 70%, nhưng đo bằng bot thì hai kiểu này yếu hẳn (chơi thường tụt tới 25 điểm) nên người chơi chốt lại tâm 100%.
 * nguồn nguyên tác trong repo không ghi phạm vi, nên xếp theo tên và mô tả. Tên không có ở đây: đơn (đúng một ô).
 */
import type { GuGameDef } from "./guGame";
import { NEAR, guRange } from "./guRange";

export type Shape = "don" | "xuyen" | "quat" | "no" | "giang" | "lon";
/** `r`: nổ / giăng lan ra mấy ô quanh ô nhắm · `mid`: phần sát thương ở tâm · `rim`: ở rìa */
export const SHAPES: Record<Shape, { name: string; r: number; mid: number; rim: number }> = {
  don: { name: "Đơn", r: 0, mid: 1, rim: 1 },
  xuyen: { name: "Xuyên", r: 0, mid: 1, rim: 1 },     // mọi ô trên đường thẳng tới hết tầm
  quat: { name: "Quạt", r: 0, mid: 1, rim: 1 },       // hình nón trước mặt, dài CONE_LEN
  no: { name: "Nổ", r: 1, mid: 1, rim: 0.6 },
  giang: { name: "Giăng", r: 1, mid: 1, rim: 0.7 },
  lon: { name: "Nổ lớn", r: 2, mid: 1, rim: 0.5 },    // sát chiêu diện rộng
};
export const CONE_LEN = 3;                            // quạt dài mấy ô

const list = (s: string) => new Set(s.split(", "));
/** Tên Cổ, không kể chữ "Cổ" */
export const GU_SHAPES: [Shape, Set<string>][] = [
  ["xuyen", list("Khê Lưu, Thủy Toản, Cốt Thương, Loa Toàn Cốt Thương, Cốt Mâu, Lôi Thương, Minh Thương, Kiếm Khí, Đao Khí, Lực Khí, Không Quyền, Kiếm Ảnh, Trùng Ảnh, Thiểm Kiếm, Tùy Kiếm, Hỏa Xà, Hỏa Long, Du Long, Viêm Trụ, Quang Mang, Tinh Mang, Cực Quang, Nhật Hạ Trường Hà, Tinh Hà")],
  ["quat", list("Nguyệt Quang, Nguyệt Mang, Kim Nguyệt, Hoàng Kim Nguyệt, Huyết Nguyệt, Sương Nguyệt, Sương Lâm Nguyệt, Nguyệt Hoa, Nguyệt Toàn, Nguyệt Luân, Nguyệt Lộ, Sương Tức, Hỏa Đồng, Toàn Phong, Long Quyển Phong, Liệt Phong, Phong Khí, Phong Nhận, Đao Phong, Kim Phong Tống Sảng, Cuồng Châm Phong, Tùng Châm, Đa Trọng Kiếm Ảnh, Lãng Tích, Quỷ Khốc, Quỷ Khiếu, Hổ Khiếu, Lôi Khiếu, Lang Hào, Cầm, Tiêu, Bi Ca, Hồn Âm, Ẩu Tâm Anh Khấp")],
  ["no", list("Băng Bạo, Dung Nham Bạo, Dung Nham Tạc Liệt, Bạo Nhiên, Tuyết Cầu, Khí Bạo, Bạo Khí, Tạc Lôi, Muộn Lôi Đậu, Phích Lịch Đậu, Hồn Bạo, Tinh Lạc, Tụ Quang, Huyết Cuồng, Bối Sơn Thiềm, Địa Chấn, Lôi Vân, Âm Dương Song Vân, Âm Dương Lưỡng Vân")],
  ["giang", list("Thủy Lao, Thủy Lung, Cốt Lao, Khí Lao, Kiếm Lao, Vân Lao, Điện Võng, Lôi Võng, Quang Lan, Nguyệt Độc, Độc Vân, Truy Yên, Quỷ Khí, Lưu Sa, Sương Thổ, Kinh Cức, Thảo Mộc Giai Binh, Thâm Uyên Nguyên Hải")],
];
/** Sát chiêu có phạm vi riêng; không có ở đây thì theo Cổ hạch tâm */
export const MOVE_SHAPES: [Shape, Set<string>][] = [
  ["lon", list("Tinh Vũ, Băng Nhận Phong Bạo, Hỏa Hải Song Long Sát, Băng Tinh Trần, Băng Toản Tinh Trần, Lục Cửu Tinh Trần, Vạn Ngã")],
  ["xuyen", list("Toàn Toản Tinh Thương, Kim Hồng Nhất Kích, Ngã Vinh Thương, Bôn Quang Lưu, Cực Quang Điểu, Long Đầu Toản")],
  ["quat", list("Đao Phong Cường Trảm")],
  ["no", list("Thái Cổ Quang Quyền, Lôi Điểu, Vân Toàn Qua, Ám Toàn Qua, Liệt Thổ Toái Sinh, Long Mã Tinh Hồn")],
  ["giang", list("Thử Ôn")],
];
const find = (table: [Shape, Set<string>][], name: string) => table.find(([, names]) => names.has(name))?.[0];
/** Đòn kề luôn là đơn */
export const guShape = (g: GuGameDef): Shape => (guRange(g) > NEAR && find(GU_SHAPES, g.name.replace(/ Cổ$/, ""))) || "don";
export const moveShape = (name: string, core: GuGameDef | undefined): Shape => find(MOVE_SHAPES, name) ?? (core?.combat ? guShape(core) : "don");
/** Tầm nhắm: quạt chỉ dài CONE_LEN ô */
export const shapeRange = (range: number, s: Shape) => (s === "quat" ? Math.min(range, CONE_LEN) : range);
