/** Phát tiếng của trận: tải các bản thu một lần khi vào trận, rồi ghép theo bản phối (skillScores.ts) */
import META from "../assets/audio/sfx/sfx.json";
import { COMMON, FILM_SOUND, chargeSound, foeSound, strikeSound, type Clip, type Layer, type SfxKind, type SoundOf } from "./skillScores";
import { endFightMusic } from "./fightMusic";
import { duckMusic, soundBus } from "./soundBus";

const urls = import.meta.glob<string>("../assets/audio/sfx/*.m4a", { eager: true, query: "?url", import: "default" });
const clips = new Map<Clip, AudioBuffer>(); let loading: Promise<unknown> | null = null, hall: { c: BaseAudioContext; node: AudioNode } | null = null;
/** Tải và giải mã sẵn mọi bản thu (khoảng 1,4 MB) */
export function warmBattleSfx() {
  const bus = soundBus(); if (!bus) return; loading ??= Promise.all((Object.keys(META) as Clip[]).map(async (k) => { try { const r = await fetch(urls[`../assets/audio/sfx/${k}.m4a`]); clips.set(k, await bus.c.decodeAudioData(await r.arrayBuffer())); } catch { /* thiếu bản nào thì bỏ lớp đó */ } })).then(() => { if (!clips.size) loading = null; }); // mất mạng thì lần sau thử lại
}
/** Vang nhẹ như giữa thung lũng, dùng chung cho mọi tiếng */
function hallOf(c: AudioContext, out: AudioNode) {
  if (hall?.c === c) return hall.node; const n = Math.round(c.sampleRate * 1.7), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const u = i / n; low += (Math.random() * 2 - 1 - low) * (0.6 - 0.5 * u); d[i] = low * (1 - u) ** 3 * Math.min(1, i / 900); } }
  const node = c.createConvolver(), g = c.createGain(); node.buffer = b; g.gain.value = 0.5; node.connect(g); g.connect(out); hall = { c, node }; return node;
}
interface Playing { gain: GainNode; src: AudioBufferSourceNode[] }
function play(layers: Layer[], pan = 0, wet = 0.3): Playing | null {
  const bus = soundBus(); if (!bus) return null; warmBattleSfx(); const { c, out } = bus, t0 = c.currentTime + 0.005, gain = c.createGain(), src: AudioBufferSourceNode[] = []; gain.connect(out); const send = c.createGain(); send.gain.value = wet; gain.connect(send); send.connect(hallOf(c, out));
  for (const l of layers) {
    const b = clips.get(l.c); if (!b) continue; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), r = l.r * (0.98 + Math.random() * 0.04), from = Math.min(l.from ?? 0, b.duration - 0.05), dur = Math.min(l.len ?? 99, (b.duration - from) / r), at = t0 + l.at, up = Math.min(l.up ?? 0.003, dur * 0.9); // lần nào cũng hơi khác, nghe không như máy
    s.buffer = b; s.playbackRate.value = r; p.pan.value = Math.max(-1, Math.min(1, (l.pan ?? 0) + pan * 0.6)); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(l.g, at + up); if (l.len) { const cut = Math.max(at + up, at + dur - Math.min(0.12, dur * 0.4)); g.gain.setValueAtTime(l.g, cut); g.gain.linearRampToValueAtTime(0.0001, at + dur); }
    let node: AudioNode = s; if (l.low) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = l.low; s.connect(f); node = f; } node.connect(g); g.connect(p); p.connect(gain); s.start(at, from, dur * r); src.push(s);
  }
  if (src.length) { let left = src.length; for (const s of src) s.onended = () => { if (!--left) setTimeout(() => { gain.disconnect(); send.disconnect(); }, 2000); }; } else { gain.disconnect(); send.disconnect(); } return { gain, src };
}
let holding: Playing | null = null; // tiếng tụ lực đang ngân
let striking: Playing | null = null, struckAt = -9; // tiếng ra đòn đang ngân, và lúc nó bắt đầu
/** Nhỏ dần rồi dừng, nhường chỗ cho tiếng mới */
function hush(p: Playing | null, fade: number) { const bus = p && soundBus(); if (!p || !bus) return; const t = bus.c.currentTime; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setTargetAtTime(0.0001, t, fade / 3); for (const s of p.src) try { s.stop(t + fade); } catch { /* đã dừng */ } }
/** `pan`: đích bên trái (-1) hay bên phải (1) */
export function playCharge(k: Parameters<typeof chargeSound>[0], pan = 0) { hush(holding, 0.15); holding = null; const p = play(chargeSound(k), pan); if (!k.self && !k.heal) holding = p; }
export function playStrike(k: SoundOf, pan = 0) { hush(holding, 0.12); holding = null; hush(striking, 0.22); striking = play(strikeSound(k), pan, k.big ? 0.5 : 0.3); struckAt = performance.now(); duckMusic(k.big ? 2.2 : 1.3); } // chiêu sau vang lên thì chiêu trước lặng đi
/** Tiếng của phim Vạn Ngã, chiếu nhanh `rate` lần thì dồn theo. Trả về hàm tắt tiếng khi phim xong hay bị bỏ qua */
export function playFilm(rate: number) { hush(holding, 0.3); holding = null; const p = play(FILM_SOUND.map((l) => ({ ...l, at: l.at / rate }))); return () => hush(p, 0.4); }
/** Thú hoang vồ: tiếng của loài mình. Người chơi vừa ra chiêu thì nhỏ bớt, khỏi át tiếng chiêu */
export function playFoe(id: string, hit: boolean, far: boolean) { const ls = foeSound(id, hit, far); play(performance.now() - struckAt < 500 ? ls.map((l) => ({ ...l, g: l.g * 0.6 })) : ls, 0, 0.25); duckMusic(0.8); }
export function playBattleSfx(kind: SfxKind) {
  const over = kind === "victory" || kind === "defeat"; if (over) { endFightMusic(); hush(holding, 0.2); hush(striking, 0.5); holding = striking = null; } const crowded = !over && performance.now() - struckAt < 500;
  play(crowded ? COMMON[kind].slice(-1).map((l) => ({ ...l, g: l.g * 0.55 })) : COMMON[kind], 0, 0.25); duckMusic(0.6); // trùng lúc chiêu đang nổ thì chỉ giữ một lớp nhỏ
}
