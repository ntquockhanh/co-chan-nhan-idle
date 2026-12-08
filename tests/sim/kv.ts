import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { kvEnter, kvEnterBlock, kvFight, kvOffers, kvCanExit, kvExit, dogCount, dogCap, kvMorale } from "../../src/game/khuyenVuong";
import { KV_EPOCH } from "../../src/data/khuyenVuong";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
let ms = 1; const R = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
function mk(rank: number, no = 0, mind = 0) {
  const p: any = newProgress(c); p.rank = rank; p.areaKey = "tam-xoa"; p.stamina = 999; p.activity = "nghi";
  p.gu = [{ ...newGu("dog-enslave-gu", "mua", 1), refined: true }];
  p.paths = { ...(p.paths ?? {}), realm: { ...(p.paths?.realm ?? {}), hon: mind, tri: 0, no } };
  return p;
}
const FORMS = ["xong", "giu", "vay"] as const;
/** người chơi khéo: thử trước từng bầy × đội hình vài lần (giả như đoán được), chọn cửa thắng cao nhất */
function choose(p: any) {
  const round = p.khuyenVuong.round + 1; const offers = kvOffers(p.khuyenVuong, round);
  let best = { pick: 0, form: "giu" as any, win: -1, score: -1 };
  offers.forEach((o, pick) => { for (const form of FORMS) {
    let w = 0, keep = 0; for (let k = 0; k < 6; k++) { let s2 = 7 + k * 13; const rr = () => { s2 = (s2 * 1103515245 + 12345) % 2147483648; return s2 / 2147483648; };
      const r = kvFight(p, pick, form, rr); if (r.fight.win) { w++; keep += dogCount(r.progress.khuyenVuong); } }
    const win = w / 6; const score = win * 1000 + keep / 1000 + (o.reward.kind === "no-khuyen" ? 0.5 : o.reward.kind === "cau-dam" ? 0.7 : 0);
    if (score > best.score) best = { pick, form, win, score };
  } });
  return best;
}
function play(p: any, days: number, startDay: number) {
  for (let d = 0; d < days; d++) {
    const now = KV_EPOCH + (startDay + d) * 86400000 + 3600000;
    p.stamina = 999;
    if (kvEnterBlock(p, now)) continue;
    p = kvEnter(p, now, R);
    for (let guard = 0; guard < 200 && p.khuyenVuong.inside; guard++) {
      const ch = choose(p);
      if (kvCanExit(p.khuyenVuong, now) && ch.win < 0.67) { p = kvExit(p); break; }
      p = kvFight(p, ch.pick, ch.form, R).progress;
      if (p.khuyenVuong.round >= 100) { p = kvExit(p); break; }
    }
  }
  return p;
}
const N = Number(process.argv[2] ?? 200);
const profiles: [string, () => any][] = [
  ["tứ chuyển, Nô đạo bình thường (không chuyên)", () => mk(4, 0)],
  ["tam chuyển, Nô đạo chuẩn đại sư", () => mk(3, 1)],
  ["tứ chuyển, Nô đạo chuẩn đại sư", () => mk(4, 1)],
  ["tứ chuyển, Nô đạo chuẩn tông sư (trần phàm)", () => mk(4, 3)],
  ["(giả định) ngũ chuyển, Nô đạo chuẩn tông sư", () => mk(5, 3)],
];
const marks = [10, 20, 30, 50, 80, 90, 100];
for (const [name, f] of profiles) {
  for (const windows of [1, 4]) {
    const reach: number[] = marks.map(() => 0); let sum = 0;
    for (let i = 0; i < N; i++) {
      let p = f();
      for (let w = 0; w < windows; w++) p = play(p, 4, w * 7);
      const b = p.khuyenVuong.best; sum += b; marks.forEach((m, k) => { if (b >= m) reach[k]++; });
    }
    console.log(`${name} · ${windows === 1 ? "đợt 1 (4 ngày)" : "cả mùa (4 đợt × 4 ngày)"}: vòng cao nhất TB ${(sum / N).toFixed(1)} · ` + marks.map((m, k) => `≥${m}: ${(reach[k] / N * 100).toFixed(0)}%`).join(" "));
  }
}
