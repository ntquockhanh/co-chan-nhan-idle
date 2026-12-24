/**
 * Bản đồ từng vực (ảnh 1536×1024, đã chèn nhãn địa danh — xem tools/map-labels/)
 * và vị trí thế lực trên đó (toạ độ pixel ảnh gốc).
 * Vị trí bám theo địa danh nguyên tác khi có (Thanh Mao Sơn, Thương Lương Sơn, Thiên Trì, Tử Đàn Vạn Tước Đảo…);
 * thế lực sagaofgu không ghi trụ sở thì đặt tạm (`placed: "tam"`).
 */
import trungChau from "../assets/art/maps/trung-chau.jpg";
import namCuong from "../assets/art/maps/nam-cuong.jpg";
import bacNguyen from "../assets/art/maps/bac-nguyen.jpg";
import dongHai from "../assets/art/maps/dong-hai.jpg";
import tayMac from "../assets/art/maps/tay-mac.jpg";
import type { RegionId } from "./regions";

export const REGION_MAP_W = 1536;
export const REGION_MAP_H = 1024;

export interface FactionPin {
  at: [number, number];
  /** địa danh trụ sở hiển thị kèm */
  seat?: string;
  /** "tam" = nguồn không ghi trụ sở, vị trí tạm đặt */
  placed?: "tam";
}

export interface RegionMap {
  img: string;
  pins: Record<string, FactionPin>;
  /** tranh tối 2:1 nằm giữa khung 3:2: [mép trên, chiều cao] phần có tranh (px ảnh gốc); tên địa danh đổi sang chữ sáng */
  dark?: [number, number];
}

export const REGION_MAPS: Record<RegionId, RegionMap> = {
  "trung-chau": {
    img: trungChau,
    pins: {
      "tien-hac": { at: [385, 232], seat: "Phi Hạc Sơn" },
      "thien-lien": { at: [1128, 410], seat: "Thiên Trì" },
      "linh-duyen": { at: [610, 245], placed: "tam" },
      "chien-tien": { at: [1225, 655], placed: "tam" },
      "phong-van": { at: [470, 470], placed: "tam" },
      "co-hon": { at: [520, 705], placed: "tam" },
      "thien-do": { at: [1185, 345], placed: "tam" },
      "son-xuyen": { at: [330, 410], placed: "tam" },
    },
  },
  "nam-cuong": {
    img: namCuong,
    dark: [129, 766],
    // tranh U Ám người chơi chọn 2026-12-22 (2:1, thu vào khung 1536×1024, dải mây trên dưới); chỗ thế lực theo ghi chú người chơi, dời theo tranh mới
    pins: {
      "co-nguyet": { at: [1371, 649], seat: "Thanh Mao Sơn" },
      "bach": { at: [1414, 679], seat: "Thanh Mao Sơn (sau núi)" },
      "hung": { at: [1334, 684], seat: "Thanh Mao Sơn (tiền sơn)" },
      "thuong": { at: [728, 540], seat: "Thương Lương Sơn" },
      "thiet": { at: [1243, 255], seat: "Vạn Thành Sơn (Thiết gia thành)" },
      "vo": { at: [185, 757], seat: "Vũ Di Sơn (Vũ gia tổng bộ)" },
      "kieu": { at: [458, 470], seat: "Giá Y Hồ" },
      "ha-nc": { at: [505, 403], seat: "Hạ gia" },
      "ba": { at: [120, 440], seat: "Ba gia" },
    },
  },
  "bac-nguyen": {
    img: bacNguyen,
    pins: {
      "hac": { at: [1030, 265], seat: "Hắc gia đại doanh" },
      "ma": { at: [400, 330], placed: "tam" },
      "cat": { at: [560, 420], placed: "tam" },
      "yen": { at: [235, 330], placed: "tam" },
      "dong-phuong": { at: [600, 640], placed: "tam" },
      "luu": { at: [1110, 620], placed: "tam" },
    },
  },
  "dong-hai": {
    img: dongHai,
    pins: {
      "tham": { at: [800, 330], seat: "Tử Đàn Vạn Tước Đảo" },
      "tong": { at: [755, 62], seat: "Song Cực Hải Hiệp" },
      "to": { at: [150, 515], seat: "gần Băng Hải Vực" },
      "nam-cung": { at: [610, 360], placed: "tam" },
      "hoa": { at: [1320, 800], placed: "tam" },
    },
  },
  "tay-mac": {
    img: tayMac,
    pins: {
      "hoang": { at: [1395, 420], seat: "Ốc đảo Sa Tỉnh" },
      "tich": { at: [840, 320], seat: "Thiên Nguyện Thụ" },
      "phuong": { at: [400, 262], seat: "cạnh Thanh Quỷ Sa Mạc" },
      "duong": { at: [1230, 110], seat: "nhánh Sông Thời Gian" },
      "dong": { at: [1290, 540], seat: "Ốc đảo Bảo Nguyệt" },
    },
  },
};
