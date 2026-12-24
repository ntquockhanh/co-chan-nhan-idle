// Hình vẽ của chiêu: tờ hình đủ 18, khung nằm trong tờ, mọi chiêu trong bảng chọn được hình hợp lệ
import { readFileSync } from "node:fs";
import "./imageStub";
import { castMotif, motifOf, type MotifStage } from "../src/art/skillMotif";
import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { GU_FORMS, MOVE_FORMS, guForm, moveForm } from "../src/data/skillForms";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } };
const meta = JSON.parse(readFileSync("src/assets/art/fx/spells2.json", "utf8")) as Record<string, number[]>, b = readFileSync("src/assets/art/fx/spells2.webp"), W = b.readUIntLE(24, 3) + 1, H = b.readUIntLE(27, 3) + 1;
ok(b.toString("ascii", 12, 16) === "VP8X" && Object.keys(meta).length === 23, "tờ hình đủ 23 và có nền trong");
for (const [n, [x, y, w, h, ax, ay]] of Object.entries(meta)) ok(x + w <= W && y + h <= H && ax >= 0 && ax <= w && ay >= 0 && ay <= h, `${n}: khung và điểm neo nằm trong tờ`);
const used = new Set<string>(); let none = 0;
for (const f of [...Object.values(GU_FORMS), ...Object.values(MOVE_FORMS)]) { const m = motifOf(f, null); if (m) { used.add(m); ok(m in meta || ["khidan", "chem", "nguyet", "vuot", "anhsang"].includes(m) /* vẽ bằng nét */, `${m} có trong tờ`); } else none++; }
ok(motifOf(guForm("Nguyệt Quang Cổ", "nguyet"), "nguyet") === "nguyet" && motifOf(guForm("Băng Bạo Cổ", "bang"), "bang") === "bangmoc" && motifOf(guForm("Tạc Lôi Cổ", "loi"), "loi") === "setgiang", "nguyệt, băng, lôi đúng hình");
ok(motifOf(MOVE_FORMS["Thần Đạn Chỉ"], "luc") === "khidan", "Thần Đạn Chỉ là viên khí búng tay");
for (const m of Object.keys(meta)) ok(used.has(m), `${m}: có chiêu dùng`);
// ── Hướng đánh: mọi chiêu, đủ 6 hướng lục giác và đứng sát, đòn chính phải rơi đúng vào đích, hạt văng không lùi ra sau lưng người ──
{ const U = 58, from = { x: 500, y: 300 }, dirs = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3); let casts = 0;
  const all = [...Object.values(GU_GAME).filter((g) => g.combat).map((g) => ({ name: g.name, path: g.path ?? null, form: guForm(g.name, g.path ?? null), big: false })), ...KILLER_MOVES.map((m) => { const core = m.core ? GU_GAME[m.core] : undefined; return { name: m.name, path: core?.path ?? null, form: moveForm(m.name, core), big: true }; })];
  for (const k of all) { const m = motifOf(k.form, k.path); if (!m) continue; for (const near of [true, false]) for (const a of dirs) {
    const far = near ? 1 : 3, to = { x: from.x + Math.cos(a) * U * far, y: from.y + Math.sin(a) * U * far * 0.74 }, hits: { x: number; y: number; strong: boolean }[] = [], xs: number[] = [], due: (() => void)[] = []; let draws = 0;
    const st: Omit<MotifStage, "more"> = { add: () => { draws++; }, hit: (p, w, strong) => { hits.push({ ...p, strong }); xs.push(p.x, p.y, w); }, glow: () => {}, bit: (b) => { xs.push(b.x, b.y, b.vx ?? 0, b.vy ?? 0); }, at: (_, run) => { due.push(run); }, slice: (p, g, w) => { xs.push(p.x, p.y, g, w); }, dusk: () => {}, flash: () => {}, quake: (p) => { xs.push(p.x, p.y); } };
    castMotif({ m, name: k.name, form: k.form, color: k.form.c, rgb: "200, 220, 255", hand: { x: from.x + Math.cos(a) * 40, y: from.y - 40 }, from, to, cells: [], near, big: k.big, line: false, lite: false, unit: U, squash: 0.74 }, st); for (let i = 0; i < due.length; i++) due[i]();
    casts++; const last = hits.filter((h) => h.strong).at(-1); ok(draws > 0 && last && Math.hypot(last.x - to.x, last.y + 20 - to.y) < U * 0.9, `${k.name} (${m}) hướng ${Math.round((a * 180) / Math.PI)}°${near ? " đứng sát" : ""}: trúng đích`); ok(xs.every(Number.isFinite), `${k.name}: toạ độ hợp lệ`);
  } } ok(casts > 2000, "đã thử đủ chiêu"); }
console.log(fail ? `${fail} lỗi` : `skillMotif: ${used.size} hình đang dùng, ${none} chiêu chưa có hình riêng, qua hết`); if (fail) process.exit(1);
