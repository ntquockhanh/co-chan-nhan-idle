/**
 * Băng ảnh cảnh (kiểu 1 thủy mặc, 960×480 webp, nền trắng) cho thẻ Thú triều và Sào huyệt.
 * Ảnh Antigravity theo file việc art-jobs/TT-*, SH-*. Chưa có ảnh thì thẻ không hiện băng.
 */
import ttTrieu from "../assets/art/scenes/tt-trieu.webp";
import shThachHau from "../assets/art/scenes/sh-thach-hau.webp";
import shDaTru from "../assets/art/scenes/sh-da-tru.webp";
import shSoiGio from "../assets/art/scenes/sh-soi-gio.webp";
import ttBaoDong from "../assets/art/scenes/tt-bao-dong.webp";
import ttVuong from "../assets/art/scenes/tt-vuong.webp";
import shAnhBao from "../assets/art/scenes/sh-anh-bao.webp";
import shLoiQuan from "../assets/art/scenes/sh-loi-quan.webp";

/** Thú triều theo giai đoạn: bình yên / báo động, đợt sói, Lôi Quan Lang xuất hiện */
export const TIDE_ART: Partial<Record<"bao-dong" | "trieu" | "vuong", string>> = {
  "bao-dong": ttBaoDong,
  trieu: ttTrieu,
  vuong: ttVuong,
};

/** Sào huyệt theo id trong data/lairs.ts */
export const LAIR_ART: Record<string, string> = {
  "thach-hau-vuong": shThachHau,
  "da-tru-vuong": shDaTru,
  "soi-gio-vuong": shSoiGio,
  "anh-bao-vuong": shAnhBao,
  "loi-quan-lang": shLoiQuan,
};
