/**
 * Ảnh chướng ngại vật (kiểu 1 thủy mặc, nền trong suốt, webp) — cắt từ tờ art-jobs/CN-TO-*.
 * Chưa có ảnh thì màn lên đường hiện dấu hỏi. Khai báo ảnh mới ở đây, không import rải rác.
 */
const files = import.meta.glob<string>("../assets/art/obstacles/*.webp", { eager: true, import: "default" });
/** id chướng ngại → ảnh, lấy theo tên file `obstacles/<id>.webp` (cắt từ tờ CN-TO-*) */
export const OBSTACLE_ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([f, url]) => [f.split("/").pop()!.replace(".webp", ""), url]));

