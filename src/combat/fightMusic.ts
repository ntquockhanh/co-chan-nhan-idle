/** Nhạc riêng của sân đấu: vào sân thì thay nhạc nền, có tiếng đánh thì nhỏ lại, hết trận hoặc rời sân thì tắt dần.
 *  Phát bằng Web Audio để vòng lặp liền mạch. Chưa tải được thì nhạc nền thường vẫn chạy nhỏ như cũ. */
import url from "../assets/audio/tran.m4a?url";
import { audioContext, enterFight, fightShare, musicVol, trackOn } from "./soundBus";

const LOOP = [8, 72] as const; // giây; cắt ở tools/tieng/nhac.py
const IN = 0.5, OUT = 0.9; // nhạc to dần khi vào, nhỏ dần khi ra (giây), TỰ ĐẶT
let live: { c: AudioContext; gain: GainNode; src: AudioBufferSourceNode } | null = null, turn = 0;
const level = () => musicVol.get() * fightShare.get();
/** Theo mức nhạc hiện tại: xuống nhanh nhường tiếng đánh, lên lại từ từ */
function follow() { if (!live) return; const g = live.gain.gain, v = level(); g.setTargetAtTime(v, live.c.currentTime, v < g.value ? 0.05 : 0.45); }
musicVol.subscribe(follow); fightShare.subscribe(follow);
async function start(my: number) {
  const c = audioContext(); if (!c) return;
  try {
    const b = await c.decodeAudioData(await (await fetch(url)).arrayBuffer()); if (my !== turn) return; // đã rời sân trong lúc tải
    const src = c.createBufferSource(), gain = c.createGain(); src.buffer = b; src.loop = true; [src.loopStart, src.loopEnd] = LOOP; gain.gain.value = 0; gain.gain.setTargetAtTime(level(), c.currentTime, IN / 3); src.connect(gain); gain.connect(c.destination); src.start(); live = { c, gain, src }; trackOn(true);
  } catch { /* mất mạng: giữ nhạc nền thường */ }
}
/** Hết trận: tắt dần nhạc sân đấu, nhạc nền thường trở lại */
export function endFightMusic() { turn++; if (!live) return; const { c, gain, src } = live, t = c.currentTime; live = null; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, OUT / 3); src.stop(t + OUT * 1.6); src.onended = () => gain.disconnect(); trackOn(false); }
/** Vào sân. Trả về hàm rời sân */
export function enterArena(): () => void { const leave = enterFight(); endFightMusic(); void start(turn); const my = turn; return () => { if (my === turn) endFightMusic(); leave(); }; }
