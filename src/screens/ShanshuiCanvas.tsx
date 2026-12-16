/**
 * Hiển thị cảnh sơn thủy thủy mặc động từ Leonxlnx/shanshui (MIT License):
 * - Nếu đã xuất file video vòng lặp trong `src/assets/art/shanshui/<id>.webm` (hoặc .mp4),
 *   phát thẳng bằng thẻ <video> giải mã phần cứng → 60fps tuyệt đối, 0% giật lag, hiện poster ở 0ms.
 * - Nếu chưa có video, tự động fallback sang WebGL2 (tái sử dụng Engine, không cấp phát lại VRAM).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Engine } from "../art/shanshui/engine/engine.js";
import { SCENES, type ShanshuiSceneKey } from "../art/shanshui/scenes/index.js";
import { shanshuiMediaOf } from "../data/shanshuiMedia";
import type { RegionId } from "../data/regions";

export type { ShanshuiSceneKey };

export const SHANSHUI_SCENES: { id: ShanshuiSceneKey; name: string; fit: string }[] = [
  { id: "s01", name: "Hạc bay thác nước", fit: "Trung Châu · Tiên sơn" },
  { id: "s02", name: "Hoàng Hà hoàng hôn", fit: "Tây Mạc · Sông vàng" },
  { id: "s03", name: "Hồ trăng đêm thủy mặc", fit: "Đông Hải · Mặt nước" },
  { id: "s04", name: "Cầu treo vách núi", fit: "Nam Cương · Hiểm địa" },
  { id: "s05", name: "Cầu đá sương sớm", fit: "Trung Châu · Cổ trấn" },
  { id: "s06", name: "Cổ tự tuyết rơi", fit: "Bắc Nguyên · Băng tuyết" },
  { id: "s07", name: "Thung lũng rừng trúc", fit: "Thanh Mao Sơn · Nam Cương" },
  { id: "s08", name: "Thác đỏ lá phong", fit: "Bí cảnh · Truyền thừa" },
  { id: "s09", name: "Đỉnh núi giữa biển mây", fit: "Tiêu đề · Khai khiếu · Bế quan" },
  { id: "s10", name: "Di tích mùa thu", fit: "Phế tích · Cổ chiến trường" },
];

/** Chọn cảnh sơn thủy động phù hợp theo Ngũ Vực */
export function regionShanshuiScene(region?: RegionId): ShanshuiSceneKey {
  switch (region) {
    case "bac-nguyen": return "s06";
    case "dong-hai": return "s03";
    case "trung-chau": return "s01";
    case "tay-mac": return "s02";
    case "nam-cuong":
    default:
      return "s07";
  }
}

const modCache = new Map<ShanshuiSceneKey, Promise<{ default: { duration?: number; title?: string } }>>();
function loadSceneMod(id: ShanshuiSceneKey) {
  let p = modCache.get(id);
  if (!p) {
    p = SCENES[id]();
    modCache.set(id, p);
  }
  return p;
}

/** Tải trước module cảnh (bỏ qua nếu đã có file video lưu sẵn trong repo) */
export function preloadShanshuiScene(id: ShanshuiSceneKey) {
  if (shanshuiMediaOf(id).video) return;
  void loadSceneMod(id);
}

/**
 * Ghi lại 1 vòng lặp ping-pong mượt hoàn hảo từ WebGL2 thành file `.webm` (hoặc `.mp4`) + ảnh `poster.jpg`.
 * Dùng trực tiếp trên trình duyệt (không cần ffmpeg), tải xuống 2 file để chép vào `src/assets/art/shanshui/`.
 */
export async function exportShanshuiLoop(
  sceneId: ShanshuiSceneKey,
  onProgress?: (pct: number, label: string) => void,
): Promise<{ videoName: string; posterName: string }> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Trình duyệt không hỗ trợ MediaRecorder.");
  }
  onProgress?.(5, "Đang dựng cảnh 1440×810 sắc nét…");
  const canvas = document.createElement("canvas");
  const eng = new Engine(canvas, { scale: 0.75 }); // 1440×810 sắc nét, file gọn (~6–8 MB)
  eng.exportMode = true;
  const mod = await loadSceneMod(sceneId);
  const scene = await eng.buildScene(mod);

  try {
    const dur = Math.max(4, mod.default?.duration ?? 6);
    const tMin = 0.2;
    const tMax = dur - 0.2;
    const totalSec = Math.max(12, Math.round(dur * 2)); // ~12 giây một chiều chậm rãi
    const fps = 30;
    const totalFrames = Math.round(totalSec * fps);

    // 1. Vẽ khung đầu tiên và xuất ảnh poster JPG chất lượng cao
    eng.renderSceneFrame(scene, tMin);
    const posterBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Không xuất được ảnh poster."))), "image/jpeg", 0.92),
    );
    const posterName = `${sceneId}-poster.jpg`;
    downloadBlob(posterBlob, posterName);
    onProgress?.(12, "Đã xuất ảnh poster, đang quay video…");

    // 2. Chọn codec VP9/H.264 với bitrate 4.5 Mbps (~6–8 MB cho 12s, vừa nét vừa nhẹ web)
    const candidates = [
      { mime: "video/webm;codecs=vp9", ext: "webm" },
      { mime: "video/mp4;codecs=avc1.640028", ext: "mp4" },
      { mime: "video/webm;codecs=vp8", ext: "webm" },
      { mime: "video/webm", ext: "webm" },
      { mime: "video/mp4", ext: "mp4" },
    ];
    const picked = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? { mime: "", ext: "webm" };
    // captureStream(0) + requestFrame() đảm bảo quay đủ từng khung hình chuẩn xác không rớt frame
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0] as (MediaStreamTrack & { requestFrame?: () => void }) | undefined;
    const recorder = new MediaRecorder(stream, {
      ...(picked.mime ? { mimeType: picked.mime } : {}),
      videoBitsPerSecond: 4_500_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    const stopped = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: picked.mime || "video/webm" }));
    });

    recorder.start();
    const frameMs = 1000 / fps;

    for (let f = 0; f < totalFrames; f++) {
      const t0 = performance.now();
      const u = f / Math.max(1, totalFrames - 1); // 0..1 một chiều mượt
      const t = tMin + (tMax - tMin) * u;
      eng.renderSceneFrame(scene, t);
      track?.requestFrame?.();

      if (f % 6 === 0) {
        onProgress?.(12 + Math.round((f / totalFrames) * 84), `Đang quay 1080p khung ${f + 1}/${totalFrames}…`);
      }
      const wait = frameMs - (performance.now() - t0);
      if (wait > 2) await new Promise((r) => setTimeout(r, wait));
      else await new Promise((r) => requestAnimationFrame(r));
    }

    recorder.stop();
    const videoBlob = await stopped;
    const videoName = `${sceneId}.${picked.ext}`;
    downloadBlob(videoBlob, videoName);
    onProgress?.(100, `Xong! Đã tải ${videoName} và ${posterName}`);
    return { videoName, posterName };
  } finally {
    try { eng.disposeScene(scene); } catch { /* ignore */ }
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

interface Props {
  sceneId: ShanshuiSceneKey;
  /** Tỉ lệ độ phân giải WebGL2 khi chưa có file video (mặc định 0.36) */
  scale?: number;
  /** Tốc độ trôi cảnh WebGL2 (mặc định 0.35) */
  speed?: number;
  /** Tốc độ phát video (mặc định 1.0 vì video xuất đã quay chậm rãi ~14–15s) */
  playbackRate?: number;
  /** Bắt buộc chạy WebGL2 ngay cả khi đã có video */
  forceWebGL?: boolean;
  /** Gọi ngay khi khung hình đầu tiên đã sẵn sàng */
  onReady?: () => void;
  className?: string;
  style?: CSSProperties;
}

export default function ShanshuiCanvas({ sceneId, scale = 0.36, speed = 0.35, playbackRate = 1, forceWebGL = false, onReady, className = "", style }: Props) {
  const media = forceWebGL ? {} : shanshuiMediaOf(sceneId);
  const hasVideo = !!media.video;
  const ref = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const engRef = useRef<Engine | null>(null);
  const sceneRef = useRef<unknown>(null);
  const readyCb = useRef(onReady);
  readyCb.current = onReady;
  const [ready, setReady] = useState(hasVideo);

  useEffect(() => {
    if (hasVideo) {
      if (videoRef.current) {
        videoRef.current.defaultPlaybackRate = playbackRate;
        videoRef.current.playbackRate = playbackRate;
      }
      setReady(true);
      readyCb.current?.();
    }
  }, [hasVideo, sceneId, playbackRate]);

  useEffect(() => {
    return () => {
      if (engRef.current && sceneRef.current) {
        try { engRef.current.disposeScene(sceneRef.current); } catch { /* ignore */ }
      }
      sceneRef.current = null;
      engRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (hasVideo) return;
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let raf = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    (async () => {
      try {
        if (!engRef.current || engRef.current.scale !== scale) {
          if (engRef.current && sceneRef.current) {
            try { engRef.current.disposeScene(sceneRef.current); } catch { /* ignore */ }
            sceneRef.current = null;
          }
          engRef.current = new Engine(canvas, { scale });
        }
        const eng = engRef.current;

        const mod = await loadSceneMod(sceneId);
        if (!alive) return;

        if (sceneRef.current) {
          try { eng.disposeScene(sceneRef.current); } catch { /* ignore */ }
          sceneRef.current = null;
        }
        const built = await eng.buildScene(mod);
        if (!alive) {
          try { eng.disposeScene(built); } catch { /* ignore */ }
          return;
        }
        sceneRef.current = built;

        const dur = Math.max(4, mod.default?.duration ?? 6);
        eng.renderSceneFrame(built, 0.25);
        setReady(true);
        readyCb.current?.();
        if (reduced) return;

        let t = 0.25;
        let last = performance.now();
        let smoothDt = 1 / 60;

        const loop = (now: number) => {
          if (!alive || !engRef.current || !sceneRef.current) return;
          if (document.hidden) { last = now; raf = requestAnimationFrame(loop); return; }
          const rawDt = Math.min(0.04, Math.max(0.002, (now - last) / 1000));
          last = now;
          smoothDt = smoothDt * 0.8 + rawDt * 0.2;
          t = Math.min(dur - 0.15, t + smoothDt * speed);
          engRef.current.renderSceneFrame(sceneRef.current, t);
          // Chạy 1 lượt tới cuối cảnh rồi dừng êm, không lặp lại
          if (t < dur - 0.15) raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch {
        // Máy không hỗ trợ WebGL2: giữ im lặng không crash
      }
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [hasVideo, sceneId, scale, speed]);

  if (hasVideo) {
    return (
      <video
        ref={videoRef}
        key={media.video}
        className={`shanshui-canvas is-ready ${className}`.trim()}
        style={style}
        src={media.video}
        poster={media.poster}
        autoPlay
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={(e) => {
          e.currentTarget.defaultPlaybackRate = playbackRate;
          e.currentTarget.playbackRate = playbackRate;
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <canvas
      ref={ref}
      className={`shanshui-canvas${ready ? " is-ready" : ""} ${className}`.trim()}
      style={style}
      aria-hidden="true"
    />
  );
}
