import "./imageStub";
import { MAP_AIR, DAY_MS, nightOf } from "../src/data/mapFx";
import { HELP } from "../src/data/helpTexts";
import { FX_SLOW_FPS, FX_SLOW_RUNS, fxJudge, fxResolve, lowerFx, parseLevel } from "../src/game/fxLevel";
import { mapHomes } from "../src/game/mapHomes";
import { moveIcons } from "../src/art/moveIcons";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { newProgress } from "../src/game/progression";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };

// ── mức hiệu ứng ──
ok(fxResolve(null, "nhe") === "nhe" && fxResolve("day-du", "nhe") === "day-du", "tự tay chọn thì thắng mức tự chỉnh");
ok(parseLevel("nhe") === "nhe" && parseLevel("abc") === null && parseLevel(null) === null, "lựa chọn lưu hỏng thì coi như chưa chọn");
let slow = 0, lowered = 0;
for (let i = 0; i < FX_SLOW_RUNS; i++) { const r = fxJudge(slow, FX_SLOW_FPS - 1); slow = r.slow; if (r.lower) lowered++; }
ok(lowered === 1 && slow === 0, `chậm ${FX_SLOW_RUNS} lần đo liên tiếp mới hạ một mức`);
ok(!fxJudge(fxJudge(0, 1).slow, 60).lower && fxJudge(1, 60).slow === 0, "nhanh lại giữa chừng thì đếm lại từ đầu");
ok(lowerFx("day-du") === "nhe" && lowerFx("nhe") === "tat" && lowerFx("tat") === "tat", "hạ từng mức, không quá Tắt");

// ── ngày đêm ──
const at = (k: number) => nightOf(5 * DAY_MS + k * DAY_MS);
ok(at(0.25) === 0 && at(0.75) === 1, "giữa ngày sáng hẳn, giữa đêm tối hẳn");
ok([...Array(400)].every((_, i) => Math.abs(at(i / 400) - at((i + 1) / 400)) < 0.06), "sáng tối chuyển dần, không nhảy (kể cả lúc sang chu kỳ mới)");

// ── không khí từng nơi ──
ok(MAP_AIR["nam-cuong"]!.every((a) => a.at[0] > 0 && a.at[0] < 1536 && a.at[1] > 128 && a.at[1] < 896 && a.note && a.src), "nơi có hiệu ứng nằm trong tranh, có nguồn");

// ── đèn làng ──
ok(mapHomes().length === 3 && mapHomes().every((q) => q.every(Number.isFinite)), "đủ chỗ ba làng để thắp đèn");

// ── sát chiêu ──
const p = newProgress({ name: "A", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } } as any);
ok(KILLER_MOVES.every((m) => moveIcons(p, m.name).length >= 1), "chiêu nào cũng có Cổ để diễn, kể cả khi không còn đủ Cổ");
ok(moveIcons(p, "không có") .length === 0, "tên lạ thì không diễn");
ok(HELP["hieu-ung"].body.length > 0, "có hướng dẫn mức hiệu ứng");
if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("fx: qua hết");
