const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { claimMainStep, currentScene, markSceneSeen, questZone } from "../src/game/mainQuest";
import { MAIN_SCENES } from "../src/data/mainScenes";
import { MAIN_STEPS } from "../src/data/mainQuest";
import { ZONE_BY_ID } from "../src/data/exploreZones";
import { newGu } from "../src/game/guSystem";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };

// dữ liệu cảnh
for (const [id, sc] of Object.entries(MAIN_SCENES)) {
  ok(MAIN_STEPS.some((s) => s.id === id), `${id}: có bước chính tuyến`);
  ok(!!ZONE_BY_ID[sc.at], `${id}: vùng ${sc.at} có thật`);
  ok(sc.lines.length >= 1 && sc.lines.length <= 3, `${id}: 1–3 lời`);
  ok(sc.lines.some((l) => !l.tms), `${id}: phe ngoài Thanh Mao Sơn vẫn còn lời`);
  ok(sc.lines.every((l) => l.text.length <= 80 && (l.text.match(/[.!?…]/g) ?? []).length <= 2), `${id}: mỗi lời ngắn, ≤ 2 câu`);
}

// save mới: bước đầu có cảnh, chưa xem, dấu ở trại
const p0: any = newProgress(c);
ok(p0.mainQuest.seen === false && currentScene(p0)?.at === "tms-ven-trai", "save mới: cảnh khai khiếu chưa xem");
ok(questZone(p0) === "tms-ven-trai", "dấu chính tuyến ở Ven sơn trại");

// xem cảnh (bất biến)
const p1 = markSceneSeen(p0);
ok(p1.mainQuest.seen === true && p0.mainQuest.seen === false, "xem cảnh: bản cũ không đổi");
ok(markSceneSeen(p1) === p1, "xem lại không tạo bản mới");

// nhận thưởng → sang bước sau, cảnh mới chưa xem
const p2: any = { ...p1, gu: [{ ...newGu("moonlight-gu", "hoc-duong", 1), vital: true }] };
const p3 = claimMainStep(p2);
ok(p3.mainQuest.step === 1 && !p3.mainQuest.seen, "nhận thưởng: bước 2, cảnh chưa xem");
ok(currentScene(p3) === MAIN_SCENES["luyen-hoa"], "cảnh luyện hoá");

// khu không có vùng diễn cảnh → vùng đầu của khu
const away: any = { ...p0, areaKey: "tam-xoa" };
ok(questZone(away) === "tx-chan-nui", "khu khác: dấu ở vùng đầu khu");
// bước không có cảnh (chương II) → vẫn đặt dấu ở vùng đầu để nhận thưởng
const ch2: any = { ...p0, mainQuest: { step: MAIN_STEPS.findIndex((s) => s.chapter === 2), counts: [] } };
ok(!currentScene(ch2) && questZone(ch2) === "tms-ven-trai", "bước không cảnh: dấu ở vùng đầu");

// save cũ chưa có `seen`
const old: any = newProgress(c); delete old.mainQuest.seen;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, savedAt: Date.now() });
ok(loadSave()?.progress.mainQuest.seen === false, "save cũ: cảnh bước hiện tại tính là chưa xem");

console.log(fail ? `${fail} lỗi` : "scene: qua hết");
if (fail) process.exit(1);
