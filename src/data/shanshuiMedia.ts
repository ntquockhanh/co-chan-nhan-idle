/**
 * Tự động nhận diện các file video vòng lặp (.webm / .mp4) và ảnh poster (*-poster.jpg / .webp)
 * được lưu trong `src/assets/art/shanshui/`.
 * Khi có file video (ví dụ `s09.webm` + `s09-poster.jpg`), `ShanshuiCanvas` sẽ phát <video> giải mã
 * phần cứng thay cho WebGL2 → 60fps tuyệt đối, 0% giật lag, hiện poster ngay ở 0ms.
 */
import type { ShanshuiSceneKey } from "../art/shanshui/scenes/index.js";

const VIDEOS = import.meta.glob("../assets/art/shanshui/*.{webm,mp4}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

const POSTERS = import.meta.glob("../assets/art/shanshui/*-poster.{jpg,jpeg,webp,png}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

const VIDEO_BY_ID: Partial<Record<ShanshuiSceneKey, string>> = {};
for (const [path, url] of Object.entries(VIDEOS)) {
  const m = path.match(/\/(s\d\d)\.(webm|mp4)$/i);
  if (m) {
    const id = m[1].toLowerCase() as ShanshuiSceneKey;
    // Ưu tiên mp4 nếu có cả hai (hỗ trợ tốt trên Safari + Chrome)
    if (!VIDEO_BY_ID[id] || m[2].toLowerCase() === "mp4") {
      VIDEO_BY_ID[id] = url;
    }
  }
}

const POSTER_BY_ID: Partial<Record<ShanshuiSceneKey, string>> = {};
for (const [path, url] of Object.entries(POSTERS)) {
  const m = path.match(/\/(s\d\d)-poster\.(jpg|jpeg|webp|png)$/i);
  if (m) {
    POSTER_BY_ID[m[1].toLowerCase() as ShanshuiSceneKey] = url;
  }
}

export function shanshuiMediaOf(id: ShanshuiSceneKey): { video?: string; poster?: string } {
  return { video: VIDEO_BY_ID[id], poster: POSTER_BY_ID[id] };
}
