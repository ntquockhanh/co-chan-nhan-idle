import { newProgress } from "../src/game/progression";
import { newGu, startRefining } from "../src/game/guSystem";
import { rfStart, rfTick, rfAct, rfBegin, rfCan, rfWill, rfWarning, settleRefine, type RfState } from "../src/game/refineSim";
import { RF_ATK_WARN, RF_CONSOLIDATE_T } from "../src/data/refineSim";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const CAP = 1000, NM = 25;
function mk(will = 500) { const p: any = newProgress(c); p.rank = 2; p.chanNguyen = CAP; p.nguyenThach = 100; const g = { ...newGu("moonlight-gu", "mua", 2), will, willMax: 800 }; p.gu = [g]; return { p, g }; }
const run = (s: RfState, sec: number) => { for (let i = 0; i < sec * 10; i++) s = rfTick(s); return s; };
{ const { p, g } = mk(); let s = rfStart(p, g.uid, CAP, NM, 1); s = { ...s, nextAtk: 99 };
  s = rfAct(s, { k: "rot", on: true }); s = run(s, 2);
  ok(s.tentative > 0 && s.locked === 500 && rfWill(s) < 500, "rót: ý chí giảm nhưng chưa chốt");
  const t0 = s.tentative; s = rfAct(rfAct(s, { k: "rot", on: false }), { k: "cung" }); s = run(s, RF_CONSOLIDATE_T + 0.05);
  ok(s.tentative === 0 && Math.abs(s.locked - (500 - t0)) < 1e-6, "củng cố: phần tạm thời thành phần đã chốt; lúc củng cố không rót");
  s = rfAct(s, { k: "rot", on: true }); s = run(s, 1); const lostT = s.tentative;
  s = { ...s, nextAtk: s.t + 0.05 }; const e0 = s.essence, hp0 = p.hp; s = run(s, 0.1);
  ok(s.tentative === 0 && s.essence < e0 - s.pour, `phản kích lúc đang rót: mất ${Math.round(lostT)} tạm thời và bị đẩy chân nguyên ra`);
  const pp = settleRefine(p, { ...s, status: "stop" }, CAP);
  ok(pp.hp === hp0, "phản kích không mất khí huyết");
  ok(pp.gu[0].will === s.locked && pp.chanNguyen === Math.round((CAP - s.used) * 1e6) / 1e6 || Math.abs(pp.chanNguyen - (CAP - s.used)) < 1e-6, "dừng: giữ phần đã chốt, trừ chân nguyên đã dùng");
  ok(p.gu[0].will === 500, "không sửa Progress cũ"); }
{ const { p, g } = mk(); let s = rfStart(p, g.uid, CAP, NM, 1); s = { ...s, nextAtk: 3 };
  ok(!rfWarning(s) && rfWarning({ ...s, t: 3 - RF_ATK_WARN + 0.01 }), "báo trước phản kích");
  s = rfAct(s, { k: "rot", on: true }); s = run(s, 2.5); const before = s.tentative; s = rfAct(s, { k: "rot", on: false }); s = run(s, 0.6);
  ok(before > 0 && s.tentative === 0 && s.hits === 1, "không củng cố kịp: phản kích xóa phần tạm thời"); }
{ const { p, g } = mk(60); let s = rfStart(p, g.uid, CAP, NM, 2); s = { ...s, nextAtk: 99 };
  s = rfAct(s, { k: "rot", on: true }); s = run(s, 2);
  ok(s.status === "done", "ý chí về 0 thì thành công");
  const pp = settleRefine(p, s, CAP); ok(pp.gu[0].refined && pp.gu[0].will === 0 && pp.gu[0].satiety === 100, "settle: Cổ đã luyện hóa"); }
{ const { p, g } = mk(); p.chanNguyen = 100; let s = rfStart(p, g.uid, CAP, NM, 3); s = { ...s, nextAtk: 99 };
  s = rfAct(s, { k: "rot", on: true }); s = run(s, 3);
  ok(s.essence === 0 && Math.abs(s.tentative - 100) < 1e-6, "chân nguyên cạn thì ngừng tiến");
  const s2 = rfAct(s, { k: "hut" }); ok(Math.abs(s2.essence - 300) < 1e-6 && s2.stonesUsed === 6, "hút nguyên thạch: +30% không khiếu (6 viên × 50)");
  const pp = settleRefine({ ...p }, { ...s2, status: "stop" }, CAP);
  ok(pp.nguyenThach === 94 && pp.gu[0].will === 500, "settle: trừ nguyên thạch; dừng thì phần chưa củng cố mất");
  ok(rfAct({ ...s2, stonesLeft: 2 }, { k: "hut" }).stonesUsed === 6, "không đủ nguyên thạch thì không hút"); }
{ const { p, g } = mk(); const p1 = startRefining(p, g.uid);
  const s = rfStart(p1, g.uid, CAP, NM, 4); const p2 = rfBegin(p1, g.uid);
  ok(s.resume && p2.activity === "nghi", "đang luyện hóa tự động: tạm dừng khi vào chủ động");
  const p3 = settleRefine(p2, { ...s, status: "stop" }, CAP);
  ok(p3.activity === "luyen-hoa" && p3.refiningUid === g.uid, "kết thúc: khôi phục luyện hóa tự động"); }
{ const { p, g } = mk(); p.rank = 1; const hi = { ...newGu("moonlight-gu", "mua", 1) }; hi.defId = "moonlight-gu"; p.gu = [{ ...g }];
  ok(rfCan(p, g.uid), "Cổ cao hơn 1 chuyển vẫn luyện được (như tự động)");
  const s0 = rfStart(p, g.uid, CAP, NM, 5); p.rank = 2; const s1 = rfStart(p, g.uid, CAP, NM, 5);
  ok(s0.atkGap < s1.atkGap, "Cổ cao chuyển hơn: phản kích dày hơn"); }
{ const { p, g } = mk(); const a = run(rfAct(rfStart(p, g.uid, CAP, NM, 9), { k: "rot", on: true }), 20); const b = run(rfAct(rfStart(p, g.uid, CAP, NM, 9), { k: "rot", on: true }), 20);
  ok(JSON.stringify(a) === JSON.stringify(b), "tất định theo seed"); }
console.log(fail ? `${fail} LỖI` : "TẤT CẢ OK");
