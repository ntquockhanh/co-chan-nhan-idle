// Bot đo tỉ lệ hợp luyện mô phỏng
import { newProgress } from "../../src/game/progression";
import { GU_GAME, RECIPES, type RecipeDef } from "../../src/data/guGame";
import { fsStart, fsTick, fsAct, fsRate, fsQuality, fsPurity, procStart, procAct, procTick, procDone, type FsState } from "../../src/game/fusionSim";
import { FS_LIGHT_BAND, FS_TICK } from "../../src/data/fusionSim";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const N = +(process.argv[2] ?? 300);
const CAP = 1000;
const byRank = (rk: number) => Object.values(GU_GAME).find((g: any) => g.rank === rk)!.id;
function fake(rk: number, nGu: number, nMat: number): RecipeDef {
  const real = RECIPES.find((r) => GU_GAME[r.result].rank === rk && r.gu.length === nGu);
  if (real) return real;
  return { id: `fake-${rk}-${nGu}`, name: "x", result: byRank(rk), gu: Array(nGu).fill(byRank(Math.max(1, rk - 1))), items: {},
    mats: Object.fromEntries(Array.from({ length: nMat }, (_, i) => [`m${i}`, 1])), stones: [0, 20, 40, 300, 1000, 5000][rk], minRank: rk, note: "" };
}
interface Bot { name: string; aps: number; delay: number; err: number }
const BOTS: Bot[] = [
  { name: "giỏi", aps: 4, delay: 0.25, err: 0.02 },
  { name: "trung bình", aps: 2.5, delay: 0.45, err: 0.08 },
  { name: "kém", aps: 1.8, delay: 0.6, err: 0.12 },
];
function run(r: RecipeDef, realm: number, bot: Bot, seed: number) {
  const p: any = newProgress(c); p.rank = r.minRank; p.chanNguyen = CAP; p.nguyenThach = 1e6;
  p.paths = { ...p.paths, realm: { luyen: realm } };
  // xử lý vật liệu: thả tay quanh tâm vùng, lệch theo phản xạ
  let pr = procStart(r, realm, seed * 31);
  let RR = seed * 7 + 1; const R2 = () => (RR = (RR * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (!procDone(pr)) {
    const m = pr.mats[pr.idx];
    const aim = m.center + (R2() * 2 - 1) * bot.delay * pr.speed * 0.5;
    pr = procAct(pr, { k: "nung", on: true });
    while (pr.holding && pr.heat < aim && !procDone(pr)) pr = procTick(pr);
    pr = procAct(pr, { k: "nung", on: false });
  }
  let s: FsState = fsStart(p, r, CAP, seed, 0, pr.purity);
  let rng = seed * 9301 + 49297; const R = () => { rng = (rng * 1103515245 + 12345) % 2147483648; return rng / 2147483648; };
  const hist: FsState[] = []; const guess: Record<number, { fire: any; mat: string | null }> = {};
  let nextAct = 0;
  while (s.status === "run" && s.t < 600) {
    hist.push(s);
    if (s.t >= nextAct) {
      const view = hist[Math.max(0, hist.length - 1 - Math.round(bot.delay / FS_TICK))]; // thấy trạng thái trễ
      nextAct = s.t + 1 / (bot.aps * (s.pushing ? 0.6 : 1)); // đang giữ đẩy vật liệu thì rảnh tay ít hơn
      const lowI = view.threads.indexOf(Math.min(...view.threads));
      const lowV = view.threads[lowI];
      if (R() < bot.err) { /* lỡ tay: bỏ một nhịp */ }
      else if (view.waitSince != null && s.waitSince != null) {
        const st = s.steps[s.stepIdx];
        const hid = s.hidden.includes(s.stepIdx);
        if (!guess[s.stepIdx]) guess[s.stepIdx] = { fire: hid ? (["lua", "khoi", "bang"] as const)[Math.floor(R() * 3)] : st.fire, mat: hid && st.mat ? s.tray[Math.floor(R() * s.tray.length)] : st.mat };
        const gs = guess[s.stepIdx];
        if (s.fire !== gs.fire) s = fsAct(s, { k: "hoa", fire: gs.fire });
        else if (gs.mat && s.pushing !== gs.mat && s.t - s.fireSince >= 1) s = fsAct(s, { k: "day", mat: gs.mat, on: true });
        else { const lowI2 = s.threads.indexOf(Math.min(...s.threads)); if (s.threads[lowI2] < 45) s = fsAct(s, { k: "cung", i: lowI2 }); else if (s.light < 42) s = fsAct(s, { k: "nem" }); }
      } else if (realm >= 2 && s.steps[s.stepIdx] && s.fire !== s.steps[s.stepIdx].fire && !s.hidden.includes(s.stepIdx)) s = fsAct(s, { k: "hoa", fire: s.steps[s.stepIdx].fire }); // đại sư thấy trước bước kế
      else if (lowV < 35) s = fsAct(s, { k: "cung", i: lowI });
      else if (view.light < FS_LIGHT_BAND[0] + 8) s = fsAct(s, { k: "nem" });
      else if (lowV < 75) s = fsAct(s, { k: "cung", i: lowI });
    }
    s = fsTick(s);
  }
  return s;
}
const realmName = ["không chuyên", "chuẩn đại sư", "đại sư", "chuẩn tông sư"];
for (const rk of [1, 2, 3, 4]) {
  const r = rk === 2 ? RECIPES.find((x) => x.id === "moonglow")! : fake(rk, rk === 4 ? 1 : rk === 1 ? 1 : 2, rk === 1 ? 1 : 3);
  for (const realm of [0, 2, 3]) for (const bot of BOTS) {
    let ok = 0, mid = 0, q = 0, t = 0, thr = 0, ess = 0, pu = 0;
    for (let i = 0; i < N; i++) {
      const s = run(r, realm, bot, i + 1);
      if (s.status === "done") { q += fsQuality(s); ok += fsRate(s); pu += fsPurity(s); } else mid++;
      t += s.t; thr += s.thrown; ess += s.essenceUsed;
    }
    console.log(`chuyển ${rk} (${r.gu.length} Cổ, ${s0(r)} bước) · ${realmName[realm]} · bot ${bot.name}: thành công ${(ok / N * 100).toFixed(1)}% · hỏng giữa chừng ${(mid / N * 100).toFixed(0)}% · hoàn thiện ${(q / Math.max(1, N - mid) * 100).toFixed(0)}% · phẩm VL ${(pu / Math.max(1, N - mid) * 100).toFixed(0)}% · ${(t / N).toFixed(0)}s · ném ${(thr / N).toFixed(0)} · chân nguyên ${(ess / N / CAP * 100).toFixed(0)}%`);
  }
}
function s0(r: RecipeDef) { const p: any = newProgress(c); p.chanNguyen = 1; p.nguyenThach = 0; return fsStart(p, r, 1, 1).steps.length; }
