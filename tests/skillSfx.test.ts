// Tiếng trận: đủ file bản thu, có ghi nguồn; mọi chiêu ra đòn, tụ lực đều có tiếng, thông số hợp lệ, có lớp nhấn đúng lúc trúng; chiêu khác nhau nghe khác nhau; lưu mức tiếng
const LS: Record<string, string> = { "ccn-tieng-tran": "9" }; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; } };
import "./imageStub";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { cueOf, motifOf } from "../src/art/skillMotif";
import { playBattleSfx, playStrike } from "../src/combat/skillSfx";
import { ENEMIES } from "../src/combat/battle";
import { COMMON, FOE, chargeSound, foeSound, strikeSound, type Layer } from "../src/combat/skillScores";
import { SOUND_NAME, chooseSound, enterFight, fightShare, musicShare, soundBus, soundLevel, trackOn } from "../src/combat/soundBus";
import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { guForm, moveForm } from "../src/data/skillForms";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } };
const dir = "src/assets/audio/sfx/", META = JSON.parse(readFileSync(`${dir}sfx.json`, "utf8")) as Record<string, [number, number]>;
for (const k of Object.keys(META)) ok(existsSync(`${dir}${k}.m4a`), `${k}: có file`); ok(readdirSync(dir).filter((f) => f.endsWith(".m4a")).length === Object.keys(META).length, "không thừa file"); ok(readdirSync(dir).reduce((a, f) => a + statSync(dir + f).size, 0) < 1.6e6, "tổng dưới 1,6 MB");
ok(readFileSync("CREDITS.md", "utf8").includes("freesound.org"), "CREDITS có ghi nguồn bản thu"); ok(readFileSync("CREDITS.md", "utf8").includes("Mountain Emperor") && readFileSync("src/screens/FxSetting.tsx", "utf8").includes("Kevin MacLeod"), "ghi tên tác giả nhạc sân đấu, đúng giấy phép CC BY"); ok(statSync("src/assets/audio/tran.m4a").size < 1.3e6, "nhạc sân đấu dưới 1,3 MB");
const valid = (l: Layer) => l.c in META && l.at >= 0 && l.at < 4 && l.g > 0 && l.g <= 1.8 && l.r > 0.3 && l.r < 4 && (l.from ?? 0) >= 0 && (l.from ?? 0) < META[l.c][0] && [l.at, l.g, l.r, l.len ?? 0, l.low ?? 0, l.pan ?? 0, l.up ?? 0].every(Number.isFinite) && Math.abs(l.pan ?? 0) <= 1;
/** Những lúc có điểm nhấn, tính bằng giây */
const beats = (ls: Layer[]) => ls.map((l) => l.at + (META[l.c][1] - (l.from ?? 0)) / l.r);
const all = [...Object.values(GU_GAME).filter((g) => g.combat).map((g) => ({ name: g.name, path: g.path ?? null, form: guForm(g.name, g.path ?? null), big: false })), ...KILLER_MOVES.map((m) => { const core = m.core ? GU_GAME[m.core] : undefined; return { name: m.name, path: core?.path ?? null, form: moveForm(m.name, core), big: true }; })], seen = new Map<string, string[]>(), used = new Set<string>();
for (const k of all) for (const near of [false, true]) { const q = { ...k, motif: motifOf(k.form, k.path), cue: cueOf(k.form, k.path), near }, a = strikeSound(q), b = [...chargeSound(q), ...chargeSound({ ...q, motif: null, self: true })]; ok(a.length > 1 && a.length <= 14 && a.every(valid), `${k.name}: tiếng ra đòn hợp lệ`); ok(b.length && b.every(valid), `${k.name}: tiếng tụ lực hợp lệ`); for (const l of [...a, ...b]) used.add(l.c); if (!near) { const key = JSON.stringify(a); seen.set(key, [...(seen.get(key) ?? []), k.name]); } }
for (const e of ENEMIES) { ok(FOE[e.id], `${e.name}: có tiếng riêng`); for (const hit of [true, false]) for (const far of [true, false]) { const a = foeSound(e.id, hit, far); ok(a.length > 1 && a.every(valid), `${e.name}: tiếng vồ hợp lệ`); for (const l of a) used.add(l.c); } }
ok(new Set(ENEMIES.map((e) => JSON.stringify(foeSound(e.id, true, false)))).size === ENEMIES.length, "mỗi loài vồ nghe một khác");
for (const l of Object.values(COMMON).flat()) { ok(valid(l), `tiếng chung ${l.c} hợp lệ`); used.add(l.c); } for (const k of Object.keys(META)) ok(used.has(k), `${k}: có chỗ dùng`);
ok(seen.size > all.length * 0.75, `chiêu khác nhau nghe khác nhau (${seen.size} kiểu trên ${all.length} chiêu)`);
const HIT: Record<string, number[]> = { "Đan Đao": [0.17, 0.33], "Tạc Lôi": [0.07], "Lãng Tích": [0.76], "Băng Bạo": [0.26, 0.9], "Thần Đạn Chỉ": [0.105], "Thủy Lao": [0.21, 1.58], "Nguyệt Quang": [0.2] };
for (const [name, ts] of Object.entries(HIT)) { const k = all.find((q) => q.name.replace(/ Cổ$/, "") === name)!, b = beats(strikeSound({ ...k, motif: motifOf(k.form, k.path), cue: cueOf(k.form, k.path), near: false })); for (const t of ts) ok(b.some((x) => Math.abs(x - t) < 0.05), `${name}: nhấn đúng lúc trúng ${t}s`); }
// không chồng tiếng: cùng lúc không quá 6 lớp mới bật, cùng bản thu không phát hai lần sát nhau
for (const k of all) { const cue = cueOf(k.form, k.path); if (!cue) continue; for (const rate of [1, 2]) ok(beats(strikeSound({ ...k, motif: motifOf(k.form, k.path), cue, rate, near: false })).some((x) => Math.abs(x - cue.land / rate) < 0.05), `${k.name}: cảnh dài, tua ${rate}× vẫn nhấn đúng lúc chạm ${cue.land / rate}s`); }
for (const k of all) { const a = strikeSound({ ...k, motif: motifOf(k.form, k.path), cue: cueOf(k.form, k.path), near: false }); for (const l of a) { const live = a.filter((q) => q.at <= l.at + 0.05 && q.at + Math.min(q.len ?? 9, (META[q.c][0] - (q.from ?? 0)) / q.r, 0.9) > l.at + 0.05).length; ok(live <= 6, `${k.name}: ${live} lớp cùng lúc`); ok(!a.some((q) => q !== l && q.c === l.c && Math.abs(q.at - l.at) < 0.05), `${k.name}: ${l.c} không phát đôi`); } }
{ const leave = enterFight(); ok(musicShare.get() < 1, "vào sân thì nhạc nền nhỏ lại"); trackOn(true); ok(musicShare.get() === 0 && fightShare.get() > 0.5, "có nhạc sân đấu thì nhạc nền im"); trackOn(false); ok(musicShare.get() > 0 && musicShare.get() < 1, "hết nhạc sân đấu thì nhạc nền trở lại"); leave(); leave(); ok(musicShare.get() === 1, "rời sân thì nhạc trở lại, gọi thừa không sao"); }
ok(soundLevel.get() === 2, "giá trị lưu hỏng thì về mức Vừa"); for (const v of [0, 3] as const) { chooseSound(v); ok(soundLevel.get() === v && LS["ccn-tieng-tran"] === String(v), `lưu mức ${SOUND_NAME[v]}`); }
ok(soundBus() === null, "không có Web Audio thì im"); playBattleSfx("gu"); playStrike({ ...all[0], motif: null, near: false });
console.log(fail ? `${fail} lỗi` : `skillSfx: ${all.length} chiêu, ${seen.size} cách phối, ${ENEMIES.length} loài thú, ${Object.keys(META).length} bản thu, qua hết`); if (fail) process.exit(1);
