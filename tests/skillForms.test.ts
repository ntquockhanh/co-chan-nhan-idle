import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { AURA_FORMS, auraForm, GU_FORMS, guForm, MOVE_FORMS, moveForm } from "../src/data/skillForms";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.error("✗ " + what); } };
const gus = Object.values(GU_GAME), names = new Set(gus.map((g) => g.name.replace(/ Cổ$/, ""))), moves = new Set(KILLER_MOVES.map((m) => m.name)), hex = /^#[0-9a-f]{6}$/;

for (const n of Object.keys(GU_FORMS)) ok(names.has(n), `Bảng hình có Cổ lạ: ${n}`);
for (const n of Object.keys(MOVE_FORMS)) ok(moves.has(n), `Bảng hình có sát chiêu lạ: ${n}`);
for (const n of Object.keys(AURA_FORMS)) ok(moves.has(n) || names.has(n), `Bảng hình vận thân có tên lạ: ${n}`);
for (const g of gus.filter((x) => x.combat)) { const f = guForm(g.name, g.path ?? null); ok(!!f.f && f.f !== "danh" && hex.test(f.c), `${g.name}: chưa có hình`); ok(hex.test(auraForm(g.name, g.path ?? null).c), `${g.name}: màu vận thân`); }
for (const m of KILLER_MOVES) { const f = moveForm(m.name, m.core ? GU_GAME[m.core] : undefined); ok(!!f.f && hex.test(f.c), `${m.name}: chưa có hình`); }
// thứ bậc to nhỏ của lưỡi trăng theo truyện: bàn tay < khuôn mặt < gần nửa người
ok(GU_FORMS["Nguyệt Quang"].s! < GU_FORMS["Huyết Nguyệt"].s! && GU_FORMS["Huyết Nguyệt"].s! < GU_FORMS["Kim Nguyệt"].s!, "Cỡ lưỡi trăng sai thứ bậc");
if (bad) process.exit(1);
console.log("OK hình chiêu");
