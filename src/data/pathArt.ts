/**
 * Ảnh nền dọc cho màn lên đường (kiểu 2 sơn thủy, ô dọc lặp liền mép trên–dưới, đường mòn giữa ảnh) theo loại vùng.
 * Cắt từ tờ art-jobs/DN-TO-* thành `paths/<kind>.webp`. Loại chưa có ảnh riêng mượn nền gần giống (SHARE);
 * không có gì thì dùng ô cảnh vẽ bằng code (art/pathTile.ts).
 */
import type { ZoneIconKind } from "./zoneLinks";

const files = import.meta.glob<string>("../assets/art/paths/*.webp", { eager: true, import: "default" });
const OWN: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([f, url]) => [f.split("/").pop()!.replace(".webp", ""), url]));

/** Loại vùng chưa có nền riêng → mượn nền địa hình gần nhất */
const SHARE: Partial<Record<ZoneIconKind, string>> = {
  trai: "duong", thanh: "duong", doc: "duong", leu: "co", ruong: "co", thach: "nui", thang: "nui", lua: "nui",
  loi: "tuyet", cot: "phe-tich", cua: "hang", ho: "nuoc", dao: "nuoc", dai: "nuoc", "oc-dao": "cat", thon: "cat", tuong: "cat",
};

export const PATH_ART: Partial<Record<ZoneIconKind, string>> = Object.fromEntries(
  [...Object.entries(SHARE).map(([k, v]) => [k, OWN[v]]), ...Object.entries(OWN)].filter(([, url]) => url));

/** Loại nền gốc (có ảnh riêng) của một loại vùng — dùng chọn cảnh ngã rẽ cùng địa hình */
export const pathKind = (k: ZoneIconKind): string => (OWN[k] ? k : SHARE[k] ?? "duong");
