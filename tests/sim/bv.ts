// Bot đo tỉ lệ Bạo Vương: theo từng chiến thuật cố định và theo cách chọn tốt nhất
import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { bvEnter, bvEnterBlock, bvRound, bvOdds, bvCanExit, bvExit, bvPower, eggPower } from "../../src/game/baoVuong";
import { KV_EPOCH } from "../../src/data/khuyenVuong";
import type { BvTactic } from "../../src/data/baoVuong";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
let ms = 1; const R = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
function mk(rank: number, viem = 0) {
  const p: any = newProgress(c); p.rank = rank; p.areaKey = "tam-xoa"; p.stamina = 999; p.activity = "nghi";
  p.gu = [{ ...newGu("exploding-egg-gu", "mua", 1), refined: true }];
  p.paths = { ...(p.paths ?? {}), realm: { ...(p.paths?.realm ?? {}), viem } };
  return p;
}
const TACS: BvTactic[] = ["xa", "giu", "du"];
/** Chọn chiến thuật: cố định, hoặc "tốt" = cửa thắng cao nhất mà khí huyết còn chịu được nếu thua */
function choose(p: any, mode: string) {
  const round = p.baoVuong.round + 1;
  if (mode !== "tot") { const o = bvOdds(p, round, mode as BvTactic); return { t: mode as BvTactic, odds: o.win, o }; }
  // vòng dễ: chọn chiến thuật tốn ít khí huyết nhất mà vẫn chắc thắng (≥ 90%); vòng khó: cửa thắng cao nhất mà thua không chết
  const all = TACS.map((t) => { const o = bvOdds(p, round, t); return { t, odds: o.win, o }; });
  const sure = all.filter((x) => x.odds >= 0.9).sort((a, b) => a.o.hpWin - b.o.hpWin)[0];
  if (sure) return sure;
  const alive = all.filter((x) => p.baoVuong.hp - x.o.hpLose > 0);
  let best: any = (alive.length ? alive : all).sort((a, b) => b.odds - a.odds)[0];
  return best;
}
function play(p: any, days: number, startDay: number, mode: string) {
  for (let d = 0; d < days; d++) {
    const now = KV_EPOCH + (startDay + d) * 86400000 + 3600000;
    p.stamina = 999;
    if (bvEnterBlock(p, now)) continue;
    p = bvEnter(p, now, R);
    for (let g = 0; g < 400 && p.baoVuong.inside; g++) {
      const ch = choose(p, mode);
      // ở mốc ra được: rút nếu cửa thắng thấp hoặc khí huyết không đủ chịu một lần thua
      if (bvCanExit(p.baoVuong, now) && (ch.odds < 0.75 || p.baoVuong.hp - ch.o.hpLose <= 0)) { p = bvExit(p); break; }
      p = bvRound(p, ch.t, R).progress;
      if (p.baoVuong.round >= 100) { p = bvExit(p); break; }
    }
  }
  return p;
}
const N = Number(process.argv[2] ?? 50);
const mode = process.argv[3] ?? "tot";
const profiles: [string, () => any][] = [
  ["tứ chuyển, Viêm đạo bình thường (không chuyên)", () => mk(4, 0)],
  ["tam chuyển, Viêm đạo chuẩn đại sư", () => mk(3, 1)],
  ["tứ chuyển, Viêm đạo chuẩn đại sư", () => mk(4, 1)],
  ["tứ chuyển, Viêm đạo chuẩn tông sư (trần phàm)", () => mk(4, 3)],
  ["(giả định) ngũ chuyển, Viêm đạo chuẩn tông sư", () => mk(5, 3)],
];
if (mode === "odds") {
  for (const [n, f] of profiles) {
    const p = f(); const rows: string[] = [];
    for (const r of [1, 12, 20, 30, 37, 45, 50, 60, 70, 80, 90, 99, 100]) rows.push(`v${r}: ` + TACS.map((t) => { const o = bvOdds(p, r, t); return `${t} ${Math.round(o.win * 100)}%/−${Math.round(o.hpWin)}|−${Math.round(o.hpLose)}`; }).join(" "));
    console.log(`== ${n} (sức ${bvPower(p).toFixed(2)})\n  ` + rows.join("\n  "));
  }
  process.exit(0);
}
const marks = [10, 20, 30, 50, 80, 90, 100];
for (const [name, f] of profiles) for (const windows of [1, 4]) {
  const reach = marks.map(() => 0); let sum = 0;
  for (let i = 0; i < N; i++) { let p = f(); for (let w = 0; w < windows; w++) p = play(p, 4, w * 7, mode); const b = p.baoVuong.best; sum += b; marks.forEach((m, k) => { if (b >= m) reach[k]++; }); }
  console.log(`[${mode}] ${name} · ${windows === 1 ? "đợt 1" : "cả mùa"}: TB ${(sum / N).toFixed(1)} · ` + marks.map((m, k) => `≥${m}: ${(reach[k] / N * 100).toFixed(0)}%`).join(" "));
}
void eggPower;
