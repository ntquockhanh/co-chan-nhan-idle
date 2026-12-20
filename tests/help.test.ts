const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { hasSeenHelp, markHelpSeen } from "../src/game/help";
import { FIRST_SCENES, HELP } from "../src/data/helpTexts";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };

// save mới / save cũ
const p0: any = newProgress(c);
ok(Array.isArray(p0.seenHelp) && p0.seenHelp.length === 0, "save mới: chưa xem hướng dẫn nào");
const old: any = { ...p0 }; delete old.seenHelp;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const loaded: any = loadSave();
ok(loaded && Array.isArray(loaded.progress.seenHelp) && loaded.progress.seenHelp.length === 0, "save cũ thiếu seenHelp → mặc định []");

// đánh dấu đã xem: bất biến, không trùng
const p1 = markHelpSeen(p0, "tam-vuong");
ok(hasSeenHelp(p1, "tam-vuong") && !hasSeenHelp(p0, "tam-vuong"), "đánh dấu: bản cũ không đổi");
ok(markHelpSeen(p1, "tam-vuong") === p1, "đánh dấu lại không tạo bản mới");
ok(markHelpSeen(p1, "tide").seenHelp.length === 2, "đánh dấu id khác thì thêm");

// chữ hướng dẫn
for (const [id, h] of Object.entries(HELP)) ok(h.title && h.body.length > 0 && h.body.every((t) => t.trim().length > 0), `${id}: có tiêu đề và nội dung`);
for (const [id, lines] of Object.entries(FIRST_SCENES)) {
  ok(lines.length >= 1 && lines.length <= 3, `${id}: cảnh 1–3 lời`);
  ok(lines.every((l) => l.text.length <= 80 && (l.text.match(/[.!?…]/g) ?? []).length <= 2), `${id}: mỗi lời ngắn, ≤ 2 câu`);
}
// đã bỏ tự hấp thu nguyên thạch (2026-12-20): nhân vật mới không còn trường useStones
ok("hap-thu" in HELP && !("tu-hap-thu" in HELP), "có hướng dẫn hấp thu nguyên thạch (đã bỏ tự hấp thu)");
ok(newProgress({ name: "Ất", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } } as any).useStones === undefined, "nhân vật mới: không còn tự hấp thu");
console.log(fail ? `${fail} LỖI` : "help: qua hết");
if (fail) process.exit(1);
