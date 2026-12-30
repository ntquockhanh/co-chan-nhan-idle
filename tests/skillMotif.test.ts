// Hình vẽ của chiêu: tờ hình đủ 20, khung nằm trong tờ, mọi chiêu trong bảng chọn được hình hợp lệ
import { readFileSync } from "node:fs";
import "./imageStub";
import { castMotif, gatherMotif, motifOf, stageOf, type MotifStage } from "../src/art/skillMotif";
import { FIGHT_BACK, FIGHT_POSES, MORE_POSES, type FightPose } from "../src/data/fightArt";
import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { GU_FORMS, MOVE_FORMS, guForm, moveForm } from "../src/data/skillForms";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } };
const meta = JSON.parse(readFileSync("src/assets/art/fx/spells2.json", "utf8")) as Record<string, number[]>, b = readFileSync("src/assets/art/fx/spells2.webp"), W = b.readUIntLE(24, 3) + 1, H = b.readUIntLE(27, 3) + 1;
ok(b.toString("ascii", 12, 16) === "VP8X" && Object.keys(meta).length === 20, "tờ hình đủ 20 và có nền trong");
for (const [n, [x, y, w, h, ax, ay]] of Object.entries(meta)) ok(x + w <= W && y + h <= H && ax >= 0 && ax <= w && ay >= 0 && ay <= h, `${n}: khung và điểm neo nằm trong tờ`);
const used = new Set<string>(); let none = 0;
for (const f of [...Object.values(GU_FORMS), ...Object.values(MOVE_FORMS)]) { const m = motifOf(f, null); if (m) { used.add(m); ok(m in meta || ["khidan", "chem", "nguyet", "vuot", "anhsang", "rong", "ran", "chim", "thu", "bay", "tay", "dan", "troi", "khi", "nuoc", "mau"].includes(m) /* vẽ bằng nét, hoặc ghép từ bộ phận rời */, `${m} có trong tờ`); } else none++; }
ok(motifOf(guForm("Nguyệt Quang Cổ", "nguyet"), "nguyet") === "nguyet" && motifOf(guForm("Hàn Băng Tiễn Cổ", "bang"), "bang") === "bay" && motifOf(guForm("Lôi Thương Cổ", "loi"), "loi") === "bay" && motifOf(guForm("Hùng Lực Cổ", "luc"), "luc") === "thu", "nguyệt, băng, lôi, lực đúng cảnh");
ok(motifOf(MOVE_FORMS["Thần Đạn Chỉ"], "luc") === "khidan", "Thần Đạn Chỉ là viên khí búng tay");
const OLD = new Set(["docvu", "bangtien", "cotthuong", "quyen", "xich", "daygai", "bangmoc", "baotuyet", "locgio", "songam", "loithuong", "haccau", "hoacau"]); // hình phẳng cũ: đã có cảnh mới thay, vài hình còn dùng làm mảnh trong skillFly, skillAir
for (const m of Object.keys(meta)) ok(used.has(m) || OLD.has(m), `${m}: có chiêu dùng`);
const all = [...Object.values(GU_GAME).filter((g) => g.combat).map((g) => ({ name: g.name, path: g.path ?? null, form: guForm(g.name, g.path ?? null), big: false })), ...KILLER_MOVES.map((m) => { const core = m.core ? GU_GAME[m.core] : undefined; return { name: m.name, path: core?.path ?? null, form: moveForm(m.name, core), big: true }; })];
// ── Hướng đánh: mọi chiêu, đủ 6 hướng lục giác và đứng sát, đòn chính phải rơi đúng vào đích, hạt văng không lùi ra sau lưng người ──
{ const U = 58, from = { x: 500, y: 300 }, dirs = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3); let casts = 0;
  for (const k of all) { const m = motifOf(k.form, k.path); if (!m) continue; for (const near of [true, false]) for (const a of dirs) {
    const far = near ? 1 : 3, to = { x: from.x + Math.cos(a) * U * far, y: from.y + Math.sin(a) * U * far * 0.74 }, hits: { x: number; y: number; strong: boolean }[] = [], xs: number[] = [], due: (() => void)[] = []; let draws = 0;
    const st: Omit<MotifStage, "more"> = { add: () => { draws++; }, body: () => {}, me: () => {}, shove: () => {}, pose: () => {}, foe: () => {}, soul: () => {}, bulk: () => ({ w: 70, h: 56 }), room: () => ({ w: 1000, h: 700 }), look: () => null, onBody: () => {}, palm: () => ({ x: from.x + (to.x < from.x ? -40 : 40), y: from.y - 60 }), reach: () => {}, bare: () => {}, stand: () => ({ tip: { x: from.x + (to.x < from.x ? -40 : 40), y: from.y - 60 }, rear: { x: from.x - 10, y: from.y - 40 }, face: to.x < from.x ? -1 : 1, back: false }), hit: (p, w, strong) => { hits.push({ ...p, strong }); xs.push(p.x, p.y, w); }, glow: () => {}, bit: (b) => { xs.push(b.x, b.y, b.vx ?? 0, b.vy ?? 0); }, at: (_, run) => { due.push(run); }, slice: (p, g, w) => { xs.push(p.x, p.y, g, w); }, dusk: () => {}, flash: () => {}, warp: (p, w, ms, o) => { xs.push(p.x, p.y, w, ms, o.from, o.to); }, quake: (p) => { xs.push(p.x, p.y); } };
    castMotif({ m, path: k.path ?? null, name: k.name, form: k.form, color: k.form.c, rgb: "200, 220, 255", hand: { x: from.x + Math.cos(a) * 40, y: from.y - 40 }, from, to, cells: [], near, big: k.big, line: false, lite: false, unit: U, squash: 0.74 }, st); for (let i = 0; i < due.length; i++) due[i]();
    casts++; const last = hits.filter((h) => h.strong).at(-1); ok(draws > 0 && last && Math.hypot(last.x - to.x, last.y + 20 - to.y) < U * 0.9, `${k.name} (${m}) hướng ${Math.round((a * 180) / Math.PI)}°${near ? " đứng sát" : ""}: trúng đích`); ok(xs.every(Number.isFinite), `${k.name}: toạ độ hợp lệ`);
  } } ok(casts > 2000, "đã thử đủ chiêu"); }
// tư thế: diễn thử từng chiêu trên sân giả, ghi lại người đứng thế nào theo thời gian
{ const ALL = [...FIGHT_POSES, ...MORE_POSES], used2 = new Set<string>(), still: string[] = [], lost: string[] = [], from = { x: 500, y: 300 }, to = { x: 674, y: 300 }, STILL = new Set(["Cổn Nhục", "Cổn Đao Nhục", "Hồn Âm", "Thần Hồn"]); // người ở trong cục thịt, hoặc hồn rời xác đánh thay
  for (const k of all) { const m = motifOf(k.form, k.path); if (!m) continue; const T = stageOf(k.form, k.path) ?? { gather: 520, land: 200, hold: 1100 };
    const act = (gather: boolean) => { const put: { t: number; end: number; p: FightPose }[] = [], none = () => {}, S = { add: none, body: none, me: none, shove: none, foe: none, soul: none, onBody: none, reach: none, bare: none, palm: () => from, hit: none, glow: none, bit: none, at: none, slice: none, dusk: none, flash: none, warp: none, quake: none, bulk: () => ({ w: 70, h: 56 }), room: () => ({ w: 1000, h: 700 }), look: () => null, stand: () => ({ tip: { x: 540, y: 240 }, rear: { x: 490, y: 260 }, face: 1, back: false }), pose: (t: number, ms: number, p: FightPose) => put.push({ t, end: t + ms, p }) } as unknown as Omit<MotifStage, "more">;
      const q = { m, path: k.path, name: k.name, form: k.form, color: k.form.c, rgb: "200, 220, 255", hand: { x: 540, y: 240 }, from, to, cells: [], near: false, big: k.big, line: false, lite: false, unit: 58, squash: 0.74 }; if (gather) gatherMotif(q, S, T.gather); else castMotif(q, S);
      return { at: (t: number) => put.filter((x) => t >= x.t && t < x.end).at(-1)?.p, put }; }, A = act(true), B = act(false), seen = new Set<string>();
    for (const x of [...A.put, ...B.put]) { ok(ALL.includes(x.p) && (!FIGHT_BACK[x.p] || ALL.includes(FIGHT_BACK[x.p]!)) && Number.isFinite(x.t) && x.end >= x.t, `${k.name}: thế ${x.p} có tranh, giờ giấc hợp lệ`); used2.add(x.p); }
    for (let t = 10; t < T.gather; t += 20) { const p = A.at(t); if (!p) lost.push(`${k.name} (tụ, ${t})`); else seen.add(p); } for (let t = 10; t < T.hold - 60; t += 20) { const p = B.at(t); if (!p) lost.push(`${k.name} (đánh, ${t})`); else if (p !== "thu") seen.add(p); }
    if (seen.size < 2 && !STILL.has(k.name.replace(/ Cổ$/, ""))) still.push(k.name);
  }
  ok(!lost.length, `lúc nào cũng phải có thế: ${lost.slice(0, 5).join(" · ")}`); ok(!still.length, `không chiêu nào đứng yên một thế từ đầu tới cuối: ${still.join(", ")}`);
  for (const p of MORE_POSES) if (!p.startsWith("s-")) ok(used2.has(p), `dáng ${p} có chiêu dùng`); }
console.log(fail ? `${fail} lỗi` : `skillMotif: ${used.size} hình đang dùng, ${none} chiêu chưa có hình riêng, qua hết`); if (fail) process.exit(1);
