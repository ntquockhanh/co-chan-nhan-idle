/**
 * Huy hiệu địa điểm trên bản đồ vùng (art-jobs/DD-TO-1…4: tranh sơn thủy tròn, cắt 256×256, ngoài vòng trong suốt).
 * Khoá = id vùng trong exploreZones.ts. Vùng chưa có ảnh dùng ký hiệu nét vẽ (art/zoneIcons.ts).
 */
const files = import.meta.glob<string>("../assets/art/places/*.{webp,png}", { eager: true, import: "default" });
export const PLACE_ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([f, url]) => [f.split("/").pop()!.replace(/\.(webp|png)$/, ""), url]));
