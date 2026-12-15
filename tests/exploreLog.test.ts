const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { exploreTurn, resolveEvent, EXPLORE_LOG_MAX } from "../src/game/explore";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
function mk() { const p: any = newProgress(c); p.rank = 2; p.stamina = 100; p.activity = "tham-hiem"; p.exploreZone = "tms-rung-truc"; p.zoneTurns = 4; return p; }

// save mới / save cũ
ok(Array.isArray(newProgress(c).exploreLog) && newProgress(c).exploreLog.length === 0, "save mới: nhật ký rỗng");
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.exploreLog;
LS["ccn-save-v1"] = JSON.stringify(old);
ok(Array.isArray(loadSave()!.progress.exploreLog), "save cũ: có nhật ký rỗng mặc định");

// sự kiện có kết quả → ghi một dòng có giờ, tên việc, kết quả
const p = mk();
exploreTurn(c, p, null, {} as any, true, "bui-sinh-co");
ok(p.exploreLog.length === 1 && p.exploreLog[0].title.length > 0 && /Lá sinh cơ/.test(p.exploreLog[0].text) && p.exploreLog[0].at > 0, "nhặt đồ: ghi dòng có giờ và kết quả");
// đường yên bình (kết quả rỗng) không ghi
exploreTurn(c, p, null, {} as any, true, "yen-binh");
ok(p.exploreLog.length === 1, "đường yên bình: không ghi nhật ký");
// chọn xong chướng ngại (tắt tự đi): ghi, không sửa bản cũ
const m = mk(); m.autoExplore = false;
exploreTurn(c, m, null, {} as any, true, "suoi-lu");
const before = m.exploreLog.length;
const res = resolveEvent(c, m, "vong", () => 0.5);
ok(res.progress.exploreLog.length === before + 1 && m.exploreLog.length === before, "chọn cách xử lý: thêm một dòng, bản cũ giữ nguyên");
// giữ tối đa EXPLORE_LOG_MAX dòng, mới nhất đứng đầu
const q = mk();
for (let i = 0; i < EXPLORE_LOG_MAX + 5; i++) exploreTurn(c, q, null, {} as any, true, "bui-sinh-co");
ok(q.exploreLog.length === EXPLORE_LOG_MAX, `giữ tối đa ${EXPLORE_LOG_MAX} dòng`);
ok(q.exploreLog[0].at >= q.exploreLog[q.exploreLog.length - 1].at, "dòng mới nhất đứng đầu");

console.log(fail ? `${fail} lỗi` : "exploreLog: qua hết");
if (fail) process.exit(1);
