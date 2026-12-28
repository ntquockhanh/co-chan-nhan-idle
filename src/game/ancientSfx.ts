/**
 * Âm thanh cổ phong tổng hợp bằng Web Audio API (0 KB file ngoài):
 * - Cổ tranh (guzheng): dây gảy ngũ cung (D4, E4, G4, A4, B4, D5, E5) qua bộ lọc lowpass tắt dần tự nhiên.
 * - Chuông đồng (singing bowl): 2 sóng sin lệch nhẹ tạo độ ngân trầm ấm.
 * - Gió mây (cloud wind): nhiễu trắng lọc bandpass mềm cho chuyển cảnh mây phủ.
 * Tự động tôn trọng trạng thái tắt tiếng chung của nhạc nền (ccn-bgm-muted).
 */

export type AncientSfxKind = "cloud" | "breakthrough" | "awaken" | "loot";

let audioCtx: AudioContext | null = null;
let lastLootMs = 0;

function isMuted(): boolean {
  try {
    return localStorage.getItem("ccn-bgm-muted") === "1";
  } catch {
    return false;
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Mở bộ âm thanh có máy mất tới nửa giây đứng hình: mở sẵn sau cú chạm đầu tiên ngần này ms, đừng để dồn vào lúc chuyển cảnh */
const WARM_MS = 1000;
const warm = () => { if (!isMuted()) setTimeout(getCtx, WARM_MS); };
if (typeof window !== "undefined") window.addEventListener("pointerdown", warm, { once: true });

/** Gảy 1 dây cổ tranh (guzheng) tại tần số freq (Hz) ở thời điểm t */
function pluckGuzheng(c: AudioContext, freq: number, t: number, vol = 0.11, dur = 1.15) {
  const osc1 = c.createOscillator();
  const osc2 = c.createOscillator();
  const filt = c.createBiquadFilter();
  const gain = c.createGain();

  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, t);
  // Ẩn thanh bậc 2 nhẹ cho màu âm dây tơ cổ tranh
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, t);

  filt.type = "lowpass";
  filt.frequency.setValueAtTime(freq * 6, t);
  filt.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), t + dur);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

  const g2 = c.createGain();
  g2.gain.setValueAtTime(0.28, t);

  osc1.connect(filt);
  osc2.connect(g2);
  g2.connect(filt);
  filt.connect(gain);
  gain.connect(c.destination);

  osc1.start(t);
  osc2.start(t);
  osc1.stop(t + dur + 0.04);
  osc2.stop(t + dur + 0.04);
}

/** Tiếng chuông đồng / khánh ngọc ngân vang */
function ringBell(c: AudioContext, freq: number, t: number, vol = 0.09, dur = 2.0) {
  const freqs = [freq, freq * 1.004, freq * 2.756];
  const vols = [vol, vol * 0.65, vol * 0.18];
  freqs.forEach((f, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vols[i], t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur * (i === 2 ? 0.45 : 1));
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  });
}

/** Gió mây lướt nhẹ (dùng cho chuyển cảnh mây phủ) */
function softCloudWind(c: AudioContext, t: number, dur = 0.7, vol = 0.055) {
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = "bandpass";
  filt.frequency.setValueAtTime(420, t);
  filt.frequency.exponentialRampToValueAtTime(980, t + dur * 0.55);
  filt.frequency.exponentialRampToValueAtTime(340, t + dur);
  filt.Q.setValueAtTime(1.4, t);

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

  src.connect(filt);
  filt.connect(g);
  g.connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.03);
}

export function playAncientSfx(kind: AncientSfxKind) {
  if (isMuted()) return;
  if (!audioCtx) { warm(); return; } // chưa mở xong thì bỏ qua tiếng này
  try {
    const c = getCtx();
    if (!c || c.state !== "running") return;
    const now = c.currentTime;

    if (kind === "cloud") {
      // Mây phủ chuyển cảnh: gió mây dịu + 1 tiếng khánh nhẹ
      softCloudWind(c, now, 0.72, 0.05);
      pluckGuzheng(c, 587.33, now + 0.04, 0.065, 0.9); // D5
    } else if (kind === "breakthrough") {
      // Đột phá cảnh giới: rải ngũ cung cổ tranh + chuông đồng trầm ngân
      const notes = [293.66, 329.63, 392.0, 440.0, 587.33, 659.25]; // D4 E4 G4 A4 D5 E5
      notes.forEach((f, i) => pluckGuzheng(c, f, now + i * 0.065, 0.095, 1.35));
      ringBell(c, 293.66, now + 0.08, 0.09, 2.2);
    } else if (kind === "awaken") {
      // Luyện hóa thành công Cổ trùng: 3 nốt ngọc thanh thoát
      [440.0, 587.33, 659.25].forEach((f, i) => pluckGuzheng(c, f, now + i * 0.085, 0.09, 1.15));
      ringBell(c, 587.33, now + 0.14, 0.055, 1.4);
    } else if (kind === "loot") {
      // Nhặt đồ / nhận thưởng: 1 tiếng gảy cổ tranh cao êm tai (có cooldown tránh ồn)
      const ms = performance.now();
      if (ms - lastLootMs < 650) return;
      lastLootMs = ms;
      pluckGuzheng(c, 659.25, now, 0.06, 0.65); // E5
      pluckGuzheng(c, 880.0, now + 0.055, 0.045, 0.55); // A5
    }
  } catch {
    // Bỏ qua lỗi audio trên trình duyệt hạn chế
  }
}
