/** Đường tiếng chung của trận: mọi tiếng đánh đi qua đây rồi mới ra loa. Mức to nhỏ là lựa chọn theo máy, không vào save */
import { createStore } from "../game/store";

export type SoundLevel = 0 | 1 | 2 | 3;
export const SOUND_NAME = ["Tắt", "Nhỏ", "Vừa", "To"] as const;
const KEY = "ccn-tieng-tran", GAIN = [0, 0.3, 0.6, 1]; // độ lớn từng mức, TỰ ĐẶT
const stored = (): SoundLevel => { try { const v = localStorage.getItem(KEY); return v && /^[0-3]$/.test(v) ? (Number(v) as SoundLevel) : 2; } catch { return 2; } };
export const soundLevel = createStore<SoundLevel>(stored());
let c: AudioContext | null = null, master: GainNode | null = null;
/** Máy phát dùng chung cho tiếng đánh và nhạc sân đấu; null: trình duyệt không có Web Audio */
export function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!c) { const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!Ctor) return null; c = new Ctor(); }
  if (c.state === "suspended") c.resume().catch(() => {});
  return c;
}
/** Chỗ nối tiếng vào; null: đang tắt, hoặc trình duyệt không có Web Audio */
export function soundBus(): { c: AudioContext; out: AudioNode } | null {
  const c = soundLevel.get() ? audioContext() : null; if (!c) return null;
  if (!master) {
    master = c.createGain(); master.gain.value = GAIN[soundLevel.get()];
    const press = c.createDynamicsCompressor(); press.threshold.value = -12; press.ratio.value = 6; press.attack.value = 0.002; press.release.value = 0.18; master.connect(press); press.connect(c.destination); // nhiều chiêu chồng nhau không bị vỡ tiếng
  }
  return { c, out: master };
}
/** Nhạc nền nhường tiếng đánh: phần âm lượng nhạc còn lại, 1 là như thường. Số TỰ ĐẶT */
const MUSIC = { fight: 0.5, strike: 0.2 }, TRACK = { fight: 0.9, strike: 0.4 }; // MUSIC: nhạc nền thường (khi chưa có nhạc sân đấu) · TRACK: nhạc sân đấu
/** Người chơi chỉnh nhạc to nhỏ ở nút nhạc nền; 0 là đang tắt nhạc */
export const musicVol = createStore(0);
export const musicShare = createStore(1), fightShare = createStore(TRACK.fight);
let fights = 0, busy = 0, track = false; const settle = () => { const k = performance.now() < busy ? "strike" : "fight"; fightShare.set(TRACK[k]); musicShare.set(track ? 0 : fights ? MUSIC[k] : 1); };
/** Nhạc sân đấu đang phát thì nhạc nền thường im hẳn */
export function trackOn(on: boolean) { track = on; settle(); }
/** Vào sân thì nhạc nhỏ lại, rời sân thì trở về. Trả về hàm rời sân */
export function enterFight(): () => void { fights++; settle(); let left = false; return () => { if (left) return; left = true; fights--; settle(); }; }
/** Đang có tiếng đánh trong `sec` giây tới */
export function duckMusic(sec: number) { if (!fights || !soundLevel.get()) return; busy = Math.max(busy, performance.now() + sec * 1000); settle(); setTimeout(settle, sec * 1000 + 30); }
export function chooseSound(v: SoundLevel) {
  soundLevel.set(v); try { localStorage.setItem(KEY, String(v)); } catch { /* chặn lưu trữ: chỉ giữ trong phiên */ }
  if (c && master) master.gain.setTargetAtTime(GAIN[v], c.currentTime, 0.02);
}
