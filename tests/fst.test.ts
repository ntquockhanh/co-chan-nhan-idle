const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { loadSave } from "../src/game/save";
import { RECIPES, GU_GAME } from "../src/data/guGame";
import { fusionCommit, fsPurity, fsQuality, procStart, procAct, procTick, procDone, purityAt, fsStart, fsTick, fsAct, fsRate, fsTarget, recipeSteps, remnantGaps, settleFusion, soulWoundNow, throwCost, type FsState } from "../src/game/fusionSim";
import { FS_TICK, FS_SOUL_HEAL_PER_HOUR } from "../src/data/fusionSim";
import { maxHpOf } from "../src/game/vitality";
import { tvRound } from "../src/game/tinVuong";
import { buyGood, consign } from "../src/game/trade";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const moon = RECIPES.find((r) => r.id === "moonglow")!;
const tu = RECIPES.find((r) => r.minRank === 4 && r.gu.length === 1 && Object.keys(r.mats ?? {}).length >= 3)!;
function mk(r: typeof moon, realm = 0) {
  const p: any = newProgress(c); p.rank = r.minRank; p.chanNguyen = 1000; p.nguyenThach = 100000;
  p.paths = { ...p.paths, realm: { luyen: realm } };
  p.gu = r.gu.map((id) => ({ ...newGu(id, "mua", r.minRank), refined: true }));
  p.materials = Object.fromEntries(Object.entries(r.mats ?? {}).map(([k, n]) => [k, n * 2]));
  p.items = Object.fromEntries(Object.entries(r.items).map(([k, n]) => [k, n * 2]));
  return p;
}
/** Chơi giỏi (không trễ) tới khi xong */
function play(s: FsState, guessWrong = false) {
  let k = 0;
  while (s.status === "run" && s.t < 600) {
    if (k++ % 3 === 0) {
      const low = s.threads.indexOf(Math.min(...s.threads));
      if (s.waitSince != null) {
        const st = s.steps[s.stepIdx]; const f = guessWrong && st.mat ? (st.fire === "lua" ? "bang" : "lua") : st.fire;
        if (s.fire !== f) s = fsAct(s, { k: "hoa", fire: f });
        else if (st.mat && s.pushing !== st.mat && s.t - s.fireSince >= 1) s = fsAct(s, { k: "day", mat: st.mat, on: true });
        else { const low2 = s.threads.indexOf(Math.min(...s.threads)); if (s.threads[low2] < 50) s = fsAct(s, { k: "cung", i: low2 }); else if (s.light < 45) s = fsAct(s, { k: "nem" }); }
      }
      else if (s.threads[low] < 50) s = fsAct(s, { k: "cung", i: low });
      else if (s.light < 45) s = fsAct(s, { k: "nem" });
      else if (s.threads[low] < 80) s = fsAct(s, { k: "cung", i: low });
    }
    s = fsTick(s);
  }
  return s;
}

// trình tự bước cố định theo cổ phương
ok(JSON.stringify(recipeSteps(tu)) === JSON.stringify(recipeSteps(tu)), "trình tự bước cố định theo cổ phương");
ok(recipeSteps(tu).length >= 6 && recipeSteps(tu).length <= 8 && recipeSteps(moon).length === 3, "tứ chuyển 6–8 bước, nhị chuyển 3 bước");
ok(recipeSteps(tu).filter((x) => x.mat).length === Object.keys(tu.mats ?? {}).length + Object.keys(tu.items).length, "mỗi vật liệu một bước cho vào");
// cùng seed + cùng thao tác → cùng kết quả
const a = play(fsStart(mk(moon), moon, 1000, 7, 0)), b = play(fsStart(mk(moon), moon, 1000, 7, 0));
ok(a.status === "done" && JSON.stringify(a) === JSON.stringify(b), "tất định theo seed; chơi tốt thì dung hợp xong");
ok(Math.abs(fsRate(a) - fsTarget(2, 0) * fsPurity(a)) < 1e-9 && fsQuality(a) === 1, "chơi đúng hết: tỉ lệ = mục tiêu × phẩm vật liệu");
ok(Math.abs(fsPurity(a) - 0.8 ** Object.keys(a.purity).length) < 1e-9, "không xử lý vật liệu: mỗi vật liệu 80%");
const pure = fsStart(mk(moon), moon, 1000, 7, 0, Object.fromEntries(Object.keys(a.purity).map((k) => [k, 0.98])));
ok(Math.abs(fsPurity(pure) - 0.98 ** Object.keys(a.purity).length) < 1e-9, "phẩm vật liệu nhân vào tỉ lệ (càng nhiều vật liệu càng giảm)");
ok(fsTarget(4, 3) === 0.75 && fsTarget(4, 2) === 0.45 && fsTarget(4, 0) === 0.08 && Math.abs(fsTarget(4, 1) - 0.265) < 1e-9, "bảng tỉ lệ mục tiêu tứ chuyển");
const wrong = play({ ...fsStart(mk(tu, 3), tu, 1000, 7, 0), drain: 0 }, true); const right = play({ ...fsStart(mk(tu, 3), tu, 1000, 7, 0), drain: 0 });
ok(wrong.status === "done" && fsQuality(wrong) <= 1 - 0.5 / wrong.steps.length && right.status === "done" && fsRate(wrong) < fsRate(right) * 0.85, "sai hỏa hầu ở các bước bỏ vật liệu: tỉ lệ giảm");
// xử lý vật liệu
const m0 = { center: 60, half: 8 };
ok(purityAt(60, m0) === 1 && purityAt(56.1, m0) === 1 && purityAt(56, m0) === 0.98 && purityAt(52, m0) === 0.96 && purityAt(64, m0) === 0.96, "phẩm: tâm 100%, mỗi nấc −2%; vùng hiển thị (−nửa rộng … +nửa rộng/2) là phần ≥ 96%");
ok([0, 4, 8, 12, 16, 20].map((x) => purityAt(60 - x, m0)).join() === "1,0.98,0.96,0.94,0.92,0.9" && purityAt(20, m0) === 0.8, "non lửa: giảm dần từng 2%, thấp nhất 80%");
ok([0, 2, 4, 6, 8].map((x) => purityAt(60 + x, m0)).join() === "1,0.98,0.96,0.94,0.92" && purityAt(100, m0) === 0.6, "quá lửa: giảm dần từng 2% nhanh gấp đôi, cháy thấp nhất 60%");
let ps = procStart(tu, 0, 5);
ok(ps.mats.length === Object.keys(tu.mats ?? {}).length + Object.keys(tu.items).length, "mỗi vật liệu một lượt xử lý");
const c0 = ps.mats[0].center; ps = procAct(ps, { k: "nung", on: true }); while (ps.heat < c0 - 0.5) ps = procTick(ps); ps = procAct(ps, { k: "nung", on: false });
ok(ps.purity[ps.mats[0].id] === 1 && ps.idx === 1, "thả tay đúng tâm: 100%");
ps = procAct(ps, { k: "bo" }); ok(ps.purity[ps.mats[1].id] === 0.8, "bỏ qua: vật liệu thô 80%");
ps = procAct(ps, { k: "nung", on: true }); for (let i = 0; i < 100; i++) ps = procTick(ps);
ok(ps.purity[ps.mats[2].id] === 0.6 && !ps.holding, "giữ quá lâu: vật liệu cháy 60%");
ok(procStart(tu, 3, 5).mats[0].half > procStart(tu, 0, 5).mats[0].half, "Luyện đạo cao: vùng vừa độ rộng hơn");
// bỏ vật liệu vào lò
function toStep(s: FsState) { s = { ...s, threads: s.threads.map(() => 100), light: 55, drift: 0 }; while (s.waitSince == null && s.status === "run") { s = fsTick(s); s = { ...s, light: 55, threads: s.threads.map(() => 100) }; } return s; }
const stepMat = recipeSteps(tu).findIndex((x) => x.mat);
let w = toStep({ ...fsStart(mk(tu), tu, 1000, 3, 0), drain: 0 });
ok(w.stepIdx === 0 && w.waitSince != null, "tới bước thì dừng tiến độ chờ thao tác");
const st0 = w.steps[0];
const other = w.tray.find((m) => m !== st0.mat)!;
let wm = fsAct(fsAct(w, { k: "hoa", fire: st0.fire }), { k: "day", mat: other, on: true });
for (let i = 0; i < 30 && wm.stepIdx === 0; i++) wm = { ...fsTick(wm), light: 55 };
ok(st0.mat == null || (wm.loss >= 1 && !wm.tray.includes(other)), "bỏ nhầm vật liệu: hỏng trọn bước, vật liệu nhầm mất");
let wf = fsAct(w, { k: "hoa", fire: st0.fire });
for (let i = 0; i < 12; i++) wf = { ...fsTick(wf), light: 55 };
if (st0.mat) { wf = fsAct(wf, { k: "day", mat: st0.mat, on: true }); for (let i = 0; i < 30 && wf.stepIdx === 0; i++) wf = { ...fsTick(wf), light: 55 }; }
else for (let i = 0; i < 30 && wf.stepIdx === 0; i++) wf = { ...fsTick(wf), light: 55 };
ok(wf.stepIdx === 1 && wf.loss < 0.01, "đổi hỏa hầu, chờ ổn định, đẩy đúng vật liệu tới khi tan: không khuyết điểm");
let wu = fsAct(w, { k: "hoa", fire: st0.fire === "lua" ? "bang" : "lua" });
wu = fsAct(wu, { k: "hoa", fire: st0.fire });
if (st0.mat) { wu = fsAct(wu, { k: "day", mat: st0.mat, on: true }); for (let i = 0; i < 30 && wu.stepIdx === 0; i++) wu = { ...fsTick(wu), light: 55 }; ok(wu.loss > 0.2, "đẩy vào khi lửa chưa ổn định: có khuyết điểm"); }
let wl = w; for (let i = 0; i < 100 && wl.stepIdx === 0; i++) wl = { ...fsTick(wl), light: 55, threads: wl.threads.map(() => 100) };
ok(wl.loss === 1 && (st0.mat == null || !wl.tray.includes(st0.mat)), "lỡ bước: hỏng trọn bước, vật liệu thành phế");
ok(fsAct(fsStart(mk(tu), tu, 1000, 3, 0), { k: "day", mat: st0.mat ?? other, on: true }).pushing === null, "chưa tới bước thì không đẩy vật liệu được");
void stepMat;

// bỏ mặc: sợi ý niệm buông → thất bại
let idle = fsStart(mk(tu), tu, 1000, 3, 0); while (idle.status === "run") idle = fsTick(idle);
ok(idle.status === "fail" && idle.t < 20, "không củng cố ý niệm: ánh sáng tắt, thất bại");
// chân nguyên ít → cạn
let poor = fsStart({ ...mk(moon), chanNguyen: 5 }, moon, 1000, 3, 0); poor = play(poor);
ok(poor.status === "fail" && poor.reason.includes("Chân nguyên"), "chân nguyên không đủ: thất bại");
// hết nguyên thạch không ném được
const broke = fsStart({ ...mk(moon), nguyenThach: throwCost(moon) }, moon, 1000, 3, 0);
const b1 = fsAct(broke, { k: "nem" }), b2 = fsAct(b1, { k: "nem" });
ok(b1.thrown === 1 && b2.thrown === 1, "chỉ ném được trong số nguyên thạch có");

// settle: thành công
const p0 = mk(moon);
const sOk = settleFusion(p0, moon, a, () => 0, 0);
ok(sOk.success && sOk.progress.gu.some((g: any) => g.defId === moon.result) && !sOk.progress.gu.some((g: any) => g.defId === "little-light-gu"), "thành công: ra Cổ mới, mất Cổ thành phần");
ok(sOk.progress.nguyenThach === p0.nguyenThach - a.thrown * throwCost(moon) && sOk.progress.chanNguyen < p0.chanNguyen, "trừ nguyên thạch theo số lần ném, trừ chân nguyên đã dùng");
ok(p0.gu.length === moon.gu.length, "không sửa Progress cũ");
const pc = mk(tu); const cm = fusionCommit(pc, tu);
ok(Object.entries(tu.mats!).every(([k, n]) => cm.materials[k] === pc.materials[k] - n) && pc.materials[Object.keys(tu.mats!)[0]] === tu.mats![Object.keys(tu.mats!)[0]] * 2, "đặt lò: trừ vật liệu ngay lúc bắt đầu, không sửa bản cũ");
// thất bại tứ chuyển: phản phệ máu + hồn; vật liệu mất
const pt = mk(tu); pt.hp = maxHpOf(pt);
const sF = settleFusion(fusionCommit(pt, tu), tu, idle, () => 0.9, 1000);
ok(!sF.success && sF.progress.hp < pt.hp && sF.progress.hp >= 1, "thất bại: phản phệ mất khí huyết");
ok((sF.progress.soulWound?.v ?? 0) > 0, "tứ chuyển thất bại: hồn bị thương");
ok(Object.entries(tu.mats!).every(([k, n]) => sF.progress.materials[k] === pt.materials[k] - n), "thất bại: vật liệu mất hết");
const w1 = soulWoundNow(sF.progress, 1000), w2 = soulWoundNow(sF.progress, 1000 + 3600_000);
ok(Math.abs(w1 - w2 - FS_SOUL_HEAL_PER_HOUR) < 1e-9, "hồn thương tự lành theo giờ");
const sSoul = fsStart(sF.progress, tu, 1000, 3, 1000);
ok(sSoul.drift > fsStart(pt, tu, 1000, 3, 1000).drift, "hồn thương: lần sau ý niệm tụt nhanh hơn");
const pm = mk(moon); pm.hp = maxHpOf(pm);
let im = fsStart(pm, moon, 1000, 3, 0); while (im.status === "run") im = fsTick(im);
ok(!settleFusion(pm, moon, im, () => 0.9, 0).progress.soulWound, "nhị chuyển thất bại: không hồn thương");
// bản mệnh không chết
const pv = mk(moon); pv.gu = pv.gu.map((g: any, i: number) => ({ ...g, vital: i === 0 }));
const sv = settleFusion(pv, moon, im, () => 0.1, 0);
ok(sv.progress.gu.some((g: any) => g.vital), "thất bại: bản mệnh Cổ không mất");
// dừng giữa chừng: chuẩn tông sư giữ nửa vật liệu, không phản phệ
const p3 = mk(tu, 3); p3.hp = maxHpOf(p3);
const ab = fsAct(fsStart(p3, tu, 1000, 3, 0), { k: "dung" });
const sab = settleFusion(fusionCommit(p3, tu), tu, ab, () => 0.9, 0);
const [mk0, mn0] = Object.entries(tu.mats!)[0];
ok(sab.progress.materials[mk0] === p3.materials[mk0] - (mn0 - Math.floor(mn0 / 2)) && sab.progress.hp === p3.hp && sab.progress.gu.length === p3.gu.length, "chuẩn tông sư dừng: giữ nửa vật liệu, không phản phệ, Cổ nguyên vẹn");
const p0b = mk(tu, 0); p0b.hp = maxHpOf(p0b);
const sab0 = settleFusion(p0b, tu, fsAct(fsStart(p0b, tu, 1000, 3, 0), { k: "dung" }), () => 0.9, 0);
ok(sab0.progress.hp < p0b.hp && sab0.progress.hp > p0b.hp - maxHpOf(p0b) * 0.35, "không chuyên dừng: phản phệ một nửa");

// cổ phương tàn
const gaps = remnantGaps(tu, () => 0.3);
ok(gaps.length === Math.ceil(recipeSteps(tu).length / 2), "cổ phương tàn: ẩn nửa số bước");
const pg = { ...mk(tu), recipeGaps: { [tu.id]: gaps }, knownRecipes: [tu.id] };
const half: FsState = { ...fsStart(pg, tu, 1000, 3, 0), stepIdx: gaps[0] + 1, status: "fail" };
const sg = settleFusion(pg, tu, half, () => 0.9, 0);
ok(sg.progress.recipeGaps[tu.id]?.length === gaps.length - 1, "luyện tới đâu lộ bước tới đó (kể cả thất bại)");
ok(consign(pg, "recipe", tu.id, 1, 100, undefined, 0) === pg, "cổ phương tàn không ký gửi được");
const good: any = { key: "x", kind: "recipe", id: tu.id, qty: 1, price: 10, rarity: "hiem" };
const bought = buyGood(pg, good);
ok(bought !== pg && !bought.recipeGaps[tu.id], "mua bản đầy đủ thay bản tàn");
ok(buyGood({ ...pg, recipeGaps: {} }, good).nguyenThach === pg.nguyenThach, "đã có bản đầy đủ thì không mua lại");

// Tín Vương: thưởng cổ phương là cổ phương tàn
const ptv: any = mk(tu, 3); ptv.knownRecipes = [];
ptv.tinVuong = { ...ptv.tinVuong, inside: true, round: 39, mats: 50 };
const rtv = tvRound(ptv, 10, "binh-thuong", false, () => 0.01);
ok(!rtv.result.win || (rtv.result.recipe && rtv.progress.recipeGaps[rtv.result.recipe]?.length > 0), "Tín Vương: cổ phương thưởng là cổ phương tàn");

// save cũ
const old: any = { version: 1, character: c, progress: { ...newProgress(c), knownRecipes: [tu.id] } }; delete old.progress.recipeGaps; delete old.progress.soulWound;
LS["ccn-save-v1"] = JSON.stringify(old);
const ld = loadSave()!.progress;
ok(JSON.stringify(ld.recipeGaps) === "{}" && ld.soulWound === null, "save cũ: cổ phương đã biết coi là đầy đủ, không hồn thương");
ok(FS_TICK === 0.1 && GU_GAME[moon.result].rank === 2, "hằng số");
console.log(fail ? `${fail} LỖI` : "TẤT CẢ OK");
