// Feedback test 16–17/12 (người chơi chốt 2026-12-20): bỏ tự hấp thu, Cổ hoang hồi ý chí chậm, bản mệnh nửa ý chí.
// Người chơi chốt 2026-12-28: bỏ tu luyện offline — vắng mặt không tăng tu vi.
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { OFFLINE_CAP, clone, emptySummary, newProgress, setActivity, simulateOffline, tickMut } from "../src/game/progression";
import { VITAL_FIRST_WILL_MULT, WILD_WILL_REGEN_RATIO, WILL_REGEN_RATIO, claimVital, newGu, tickGu } from "../src/game/guSystem";
import { tollOf } from "../src/game/explore";
import { GU_GAME } from "../src/data/guGame";
import { loadSave } from "../src/game/save";
import { enterSpring, springLeft } from "../src/game/spring";
import { ELDER_RANK, SPRING_DAILY_S } from "../src/data/secretGround";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const base: any = { ...newProgress(c), nguyenThach: 100 };

// ── bỏ tự hấp thu ──
ok(!("useStones" in base) && !("stoneTimer" in base), "nhân vật mới không còn trường tự hấp thu");
{
  const p: any = { ...clone(base), activity: "tu-luyen", chanNguyen: 0 };
  tickMut(c, p, 1, emptySummary());
  ok(p.nguyenThach === 100 && p.activity === "tu-luyen" && p.tuVi > 0, "online cạn chân nguyên: không tự đốt nguyên thạch, ngồi tiếp bằng chân nguyên tự hồi");
}

// ── offline: không tăng tu vi, không nhận nguyên thạch ──
{
  const on: any = { ...clone(base), activity: "tu-luyen", chanNguyen: 200 };
  const off: any = clone(on);
  tickMut(c, on, 1, emptySummary());
  const so = emptySummary();
  tickMut(c, off, 1, so, false, true);
  ok(on.tuVi > 0 && off.tuVi === 0 && so.nurtured === 0, "offline: đang bế quan cũng không tăng tu vi");
  ok(off.chanNguyen > 200, "offline: chân nguyên vẫn tự hồi, không bị tiêu");
  const peak: any = { ...clone(base), activity: "tu-luyen", stage: 3, tuVi: 1e9, crack: 10, chanNguyen: 200 };
  const pOff = clone(peak);
  tickMut(c, pOff, 1, emptySummary(), false, true);
  ok(pOff.crack < 10 && pOff.rank === peak.rank, "offline ở đỉnh phong: không xung kích, vết nứt tự lành");
}
{
  const r = simulateOffline(c, { ...base, activity: "nghi" }, 2 * 3600);
  ok(r.progress.activity === "nghi", "vắng mặt khi đang nghỉ: vẫn nghỉ");
  const cul = simulateOffline(c, { ...base, activity: "tu-luyen" }, 2 * 3600);
  ok(cul.progress.activity === "tu-luyen" && cul.progress.tuVi === 0 && cul.progress.stage === 0 && cul.summary.stagesGained === 0, "vắng mặt khi đang bế quan: mở lại vẫn bế quan, tu vi không đổi");
  ok(r.progress.nguyenThach === 100 && r.summary.nguyenThach === 0, "offline: không nhận bổng lộc nguyên thạch");
  const sp = simulateOffline(c, { ...base, linhTuyen: { timer: 0, made: 0 } }, 2 * 3600);
  ok(sp.progress.nguyenThach > 100 && sp.summary.nguyenThach === sp.progress.nguyenThach - 100, "offline: suối linh vẫn cho nguyên thạch");
  ok(r.progress.tuVi === 0 && r.summary.nurtured === 0, "offline 2 giờ: không tiến độ ôn dưỡng");
  ok(r.progress.log[0].startsWith("Vắng mặt 2 giờ") && r.progress.log[0].includes("không tăng tu vi"), "nhật ký ghi rõ vắng mặt không tăng tu vi");
  ok(simulateOffline(c, base, 20 * 3600).seconds === OFFLINE_CAP, "tối đa 8 giờ");
  const ex = simulateOffline(c, { ...base, activity: "tham-hiem" }, 600);
  ok(ex.progress.activity === "nghi" && ex.summary.explores === 0, "đang thám hiểm: offline không thám hiểm, chuyển sang nghỉ");
}
{
  // vắng mặt không tu luyện nên cũng không bị tính như đang tu luyện: hồi sức như nghỉ, không hao giờ nguyên tuyền
  const tired: any = { ...base, rank: ELDER_RANK, activity: "nghi", hp: 10, stamina: 5, tamLuc: 1, injured: false }, cul: any = setActivity(tired, "tu-luyen"), seat: any = enterSpring(cul);
  const rest = simulateOffline(c, tired, 200).progress, back = simulateOffline(c, cul, 200).progress, sprung = simulateOffline(c, seat, 200).progress;
  ok(seat.secret.spring && back.activity === "tu-luyen" && back.tuVi === 0, "vắng mặt khi đang bế quan: mở lại vẫn ngồi đó");
  ok(rest.hp > tired.hp && [back, sprung].every((q) => Math.abs(q.hp - rest.hp) < 1e-6 && Math.abs(q.stamina - rest.stamina) < 1e-6 && Math.abs(q.tamLuc - rest.tamLuc) < 1e-6 && Math.abs(q.chanNguyen - rest.chanNguyen) < 1e-6), "vắng mặt khi đang bế quan: hồi khí huyết, thể lực, tâm lực, chân nguyên đúng như lúc nghỉ");
  ok(sprung.secret.spring && sprung.activity === "tu-luyen" && springLeft(sprung) === SPRING_DAILY_S, "vắng mặt khi ngồi nguyên tuyền: không hao giờ trong ngày, mở lại vẫn ngồi đó");
}
{
  // đang suy diễn: offline làm xong suy diễn (không mất 20◆ đã trả)
  const p: any = { ...clone(base), activity: "suy-dien", moves: { ...base.moves, deduce: { core: "x", supports: [], elapsed: 0, need: 120 } } };
  const r = simulateOffline(c, p, 60);
  ok(r.progress.activity === "suy-dien", "đang suy diễn: offline không cắt ngang");
}

// ── ý chí Cổ ──
{
  const wild: any = { ...newGu("moonlight-gu" in GU_GAME ? "moonlight-gu" : Object.keys(GU_GAME)[0], "hoang", 1), will: 0 };
  const tame: any = { ...newGu(wild.defId, "hoc-duong", 1), will: 0 };
  const p: any = { ...clone(base), gu: [wild, tame] };
  tickGu(p, 60, { nurtureMax: 0, log: false });
  ok(Math.abs(p.gu[0].will - wild.willMax * WILD_WILL_REGEN_RATIO * 60) < 1e-6, `Cổ hoang hồi ý chí ${WILD_WILL_REGEN_RATIO * 100}%/giây`);
  ok(Math.abs(p.gu[1].will - tame.willMax * WILL_REGEN_RATIO * 60) < 1e-6 && WILD_WILL_REGEN_RATIO < WILL_REGEN_RATIO, "Cổ thường vẫn hồi như cũ, Cổ hoang chậm hơn");
}
{
  const id = Object.keys(GU_GAME).find((k) => GU_GAME[k].rank === 1 && GU_GAME[k].will > 0)!;
  const v = claimVital({ ...base, gu: [] }, id, [id]).gu[0];
  ok(v.vital && v.willMax === Math.round(GU_GAME[id].will * VITAL_FIRST_WILL_MULT) && v.will === v.willMax, "bản mệnh Cổ nhận ở kho: nửa ý chí");
  // save cũ: bản mệnh chưa luyện hóa đầy ý chí → giảm một nửa, chỉ một lần; trường tự hấp thu bị bỏ
  const old: any = { ...newProgress(c), useStones: true, stoneTimer: 0.5, gu: [{ ...newGu(id, "hoc-duong", 1, true), will: 2000 }] };
  LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
  const l1: any = loadSave();
  const g1 = l1.progress.gu[0];
  ok(g1.willMax === Math.round(GU_GAME[id].will * VITAL_FIRST_WILL_MULT) && g1.will === Math.min(2000, g1.willMax), "save cũ: bản mệnh chưa luyện hóa giảm nửa ý chí");
  ok(!("useStones" in l1.progress) && !("stoneTimer" in l1.progress), "save cũ: bỏ trường tự hấp thu");
  LS["ccn-save-v1"] = JSON.stringify({ ...JSON.parse(LS["ccn-save-v1"]), progress: l1.progress });
  ok((loadSave() as any).progress.gu[0].willMax === g1.willMax, "nạp lại lần nữa không giảm thêm");
  const done: any = { ...newProgress(c), gu: [{ ...newGu(id, "hoc-duong", 1, true), will: 0, refined: true }] };
  LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: done, lastSaved: Date.now() });
  ok((loadSave() as any).progress.gu[0].willMax === GU_GAME[id].will, "bản mệnh đã luyện hóa: không đụng tới");
}

// ── lộ phí tán tu (dùng chung cho hộp xác nhận) ──
ok(tollOf({ ...base, nguyenThach: 100, rank: 1 } as any) === 20 && tollOf({ ...base, nguyenThach: 1000, rank: 1 } as any) === 30, "lộ phí: 20% nguyên thạch, tối đa 30 × chuyển");

console.log(fail ? `${fail} LỖI` : "offline: qua hết");
if (fail) process.exit(1);
