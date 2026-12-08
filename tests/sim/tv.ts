import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { tvMaxInvest, tvEnter, tvEnterBlock, tvRound, tvOdds, tvCanExit, tvExit, tvPower, maoPower } from "../../src/game/tinVuong";
import { KV_EPOCH } from "../../src/data/khuyenVuong";
import { TV_MAX_INVEST } from "../../src/data/tinVuong";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
let ms = 1; const R = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
function mk(rank: number, luyen = 0) {
  const p: any = newProgress(c); p.rank = rank; p.areaKey = "tam-xoa"; p.stamina = 999; p.activity = "nghi";
  p.gu = [{ ...newGu("paper-crane-gu", "mua", 2), refined: true }];
  p.paths = { ...(p.paths ?? {}), realm: { ...(p.paths?.realm ?? {}), luyen } };
  return p;
}
const APP = ["can-trong", "binh-thuong", "lieu"] as const;
function choose(p: any) {
  const round = p.tinVuong.round + 1; const mats = Math.min(tvMaxInvest(round), p.tinVuong.mats);
  let best = { invest: mats, app: "binh-thuong" as any, fl: round <= 29, odds: -1 };
  for (const inv of [0, Math.ceil(mats / 4), Math.ceil(mats / 2), mats]) for (const app of APP) for (const fl of round <= 29 ? [true, false] : [false]) {
    const o = tvOdds(p, round, inv, app, fl) - inv * 0.004; // tiếc vật liệu chút
    if (o > best.odds) best = { invest: inv, app, fl, odds: o };
  }
  return best;
}
function play(p: any, days: number, startDay: number) {
  for (let d = 0; d < days; d++) {
    const now = KV_EPOCH + (startDay + d) * 86400000 + 3600000;
    p.stamina = 999;
    if (tvEnterBlock(p, now)) continue;
    p = tvEnter(p, now, R);
    for (let g = 0; g < 200 && p.tinVuong.inside; g++) {
      const ch = choose(p);
      if (tvCanExit(p.tinVuong, now) && ch.odds < 0.8) { p = tvExit(p); break; }
      p = tvRound(p, ch.invest, ch.app, ch.fl, R).progress;
      if (p.tinVuong.round >= 100) { p = tvExit(p); break; }
    }
  }
  return p;
}
const N = Number(process.argv[2] ?? 50);
const profiles: [string, () => any][] = [
  ["tứ chuyển, Luyện đạo bình thường (không chuyên)", () => mk(4, 0)],
  ["tam chuyển, Luyện đạo chuẩn đại sư", () => mk(3, 1)],
  ["tứ chuyển, Luyện đạo chuẩn đại sư", () => mk(4, 1)],
  ["tứ chuyển, Luyện đạo chuẩn tông sư (trần phàm)", () => mk(4, 3)],
  ["(giả định) ngũ chuyển, Luyện đạo chuẩn tông sư", () => mk(5, 3)],
];
if (process.argv[3] === "curve") { for (const r of [1,10,20,30,40,50,60,70,80,90,100]) console.log(r, maoPower(r).toFixed(2)); for (const [n,f] of profiles) console.log(n, tvPower(f()).toFixed(2)); process.exit(0); }
const marks = [10, 20, 30, 50, 80, 90, 100];
for (const [name, f] of profiles) for (const windows of [1, 4]) {
  const reach = marks.map(() => 0); let sum = 0;
  for (let i = 0; i < N; i++) { let p = f(); for (let w = 0; w < windows; w++) p = play(p, 4, w * 7); const b = p.tinVuong.best; sum += b; marks.forEach((m, k) => { if (b >= m) reach[k]++; }); }
  console.log(`${name} · ${windows === 1 ? "đợt 1 (4 ngày)" : "cả mùa (4 đợt × 4 ngày)"}: TB ${(sum / N).toFixed(1)} · ` + marks.map((m, k) => `≥${m}: ${(reach[k] / N * 100).toFixed(0)}%`).join(" "));
}
