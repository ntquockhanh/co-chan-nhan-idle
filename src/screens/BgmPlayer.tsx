import FxSetting from "./FxSetting";
import { useEffect, useRef, useState } from "react";
import bgmUrl from "../assets/audio/bgm.mp3";
import { musicShare, musicVol } from "../combat/soundBus";

const KEY_VOL = "ccn-bgm-vol";
const DOWN_MS = 80, UP_MS = 500; // nhạc nhỏ đi nhanh, to lại từ từ (TỰ ĐẶT)

/** Trình phát nhạc nền chung xuyên suốt toàn bộ game: luôn tự động phát và lặp lại */
export default function BgmPlayer() {
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(() => {
    const v = Number(localStorage.getItem(KEY_VOL));
    return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.35;
  });
  const [playing, setPlaying] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const volRef = useRef(vol);
  volRef.current = vol;
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = mutedRef.current ? 0 : vol * musicShare.get();

    const tryPlay = () => {
      if (mutedRef.current || !a.paused || !musicShare.get()) return; // nhạc sân đấu đang phát thì nhạc này nghỉ
      void a.play().then(() => {
        setPlaying(true);
      }).catch(() => {});
    };

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onVisible = () => { if (!document.hidden) tryPlay(); };

    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("canplay", tryPlay);
    document.addEventListener("visibilitychange", onVisible);

    // Thử phát ngay lập tức; nếu trình duyệt chặn autoplay thì tự phát ngay ở tương tác đầu tiên
    tryPlay();
    const events: (keyof WindowEventMap)[] = ["pointerdown", "touchstart", "click", "keydown", "wheel"];
    for (const ev of events) window.addEventListener(ev, tryPlay, { passive: true });

    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("canplay", tryPlay);
      document.removeEventListener("visibilitychange", onVisible);
      for (const ev of events) window.removeEventListener(ev, tryPlay);
    };
  }, []);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    localStorage.setItem(KEY_VOL, String(vol));
    a.volume = muted ? 0 : vol * musicShare.get();
    musicVol.set(muted ? 0 : vol);
    if (muted) {
      a.pause();
    } else if (a.paused && musicShare.get()) {
      void a.play().catch(() => {});
    }
  }, [muted, vol]);

  // vào sân đấu, có tiếng đánh thì nhạc nhỏ dần; xong lại to dần
  useEffect(() => {
    let timer = 0, now = -1, last = 0; // now: giữ riêng mức hiện tại, vì iPhone không cho đổi volume của thẻ audio
    const glide = () => { // theo thời gian thật, không theo khung hình: máy vẽ chậm nhạc vẫn tắt kịp
      timer = 0; const a = audioRef.current; if (!a) return; const t = performance.now(), dt = t - last, share = musicShare.get(), goal = mutedRef.current ? 0 : volRef.current * share; last = t;
      if (share && a.paused && !mutedRef.current) void a.play().catch(() => {});
      now += (goal - now) * (1 - Math.exp(-dt / (goal < now ? DOWN_MS : UP_MS)));
      if (Math.abs(goal - now) < 0.004) { a.volume = goal; now = -1; if (!share) a.pause(); return; }
      a.volume = now; timer = window.setTimeout(glide, 30);
    };
    const off = musicShare.subscribe(() => { if (now < 0) { const a = audioRef.current; now = !a || a.paused ? 0 : a.volume; } if (!timer) { last = performance.now(); timer = window.setTimeout(glide, 30); } }); return () => { off(); clearTimeout(timer); };
  }, []);

  return (
    <div className={`bgm-ctrl${muted ? " is-muted" : ""}${playing ? " is-playing" : ""}`}>
      <audio ref={audioRef} src={bgmUrl} autoPlay loop playsInline preload="auto" />
      <button
        type="button"
        className="bgm-btn"
        aria-pressed={!muted}
        aria-label={muted ? "Bật nhạc nền" : "Tắt nhạc nền"}
        title={muted ? "Bật nhạc nền" : "Tắt nhạc nền"}
        onClick={() => setMuted((m) => !m)}
      >
        <span className="bgm-ico" aria-hidden="true">{muted ? "✕" : "♪"}</span>
      </button>
      <FxSetting />
      <div className="bgm-vol-wrap">
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : vol}
          aria-label="Âm lượng nhạc nền"
          onChange={(e) => {
            const v = Number(e.target.value);
            setVol(v);
            if (v > 0 && muted) setMuted(false);
            if (v === 0 && !muted) setMuted(true);
          }}
        />
      </div>
    </div>
  );
}
