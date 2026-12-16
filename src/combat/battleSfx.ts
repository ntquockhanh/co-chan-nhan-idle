/**
 * Âm thanh chiến đấu tổng hợp bằng Web Audio API (nhẹ, không cần file audio ngoài).
 */
import { createStore } from "../game/store";

export const battleSound = createStore(false);

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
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

export type SfxKind = "gu" | "shield" | "impact" | "move" | "heal" | "victory" | "defeat";

export function playBattleSfx(kind: SfxKind, force = false) {
  if (!force && !battleSound.get()) return;
  try {
    const c = ctx();
    if (!c) return;
    const now = c.currentTime;

    if (kind === "gu") {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.24);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(g); g.connect(c.destination);
      osc.start(now); osc.stop(now + 0.27);
    } else if (kind === "shield") {
      [523.25, 659.25, 1046.5].forEach((freq, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.09, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42 + i * 0.05);
        osc.connect(g); g.connect(c.destination);
        osc.start(now + i * 0.05); osc.stop(now + 0.46 + i * 0.05);
      });
    } else if (kind === "impact") {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g); g.connect(c.destination);
      osc.start(now); osc.stop(now + 0.24);
    } else if (kind === "move") {
      [220, 440, 660].forEach((freq, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = i === 0 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.32 + i * 0.04);
        g.gain.setValueAtTime(0.08, now + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38 + i * 0.04);
        osc.connect(g); g.connect(c.destination);
        osc.start(now + i * 0.04); osc.stop(now + 0.4 + i * 0.04);
      });
    } else if (kind === "heal") {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.34);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g); g.connect(c.destination);
      osc.start(now); osc.stop(now + 0.36);
    } else if (kind === "victory") {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.11, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.48);
        osc.connect(g); g.connect(c.destination);
        osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.5);
      });
    } else if (kind === "defeat") {
      [320, 260, 200].forEach((f, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.16);
        g.gain.setValueAtTime(0.12, now + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.52);
        osc.connect(g); g.connect(c.destination);
        osc.start(now + i * 0.16); osc.stop(now + i * 0.16 + 0.55);
      });
    }
  } catch {
    // bỏ qua nếu trình duyệt chặn audio
  }
}
