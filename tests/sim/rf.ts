import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { rfStart, rfTick, rfAct, rfWarning, type RfState } from "../../src/game/refineSim";
import { RF_TICK } from "../../src/data/refineSim";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const CAP = 1000, NM = CAP / 40;
const bots = [{ n: "giỏi", delay: 0.25, aps: 4, miss: 0.05 }, { n: "trung bình", delay: 0.45, aps: 2.5, miss: 0.15 }, { n: "kém", delay: 0.7, aps: 1.5, miss: 0.35 }];
for (const gap of [0, 1, -1]) for (const b of bots) {
  let eff = 0; const N = 100;
  for (let i = 0; i < N; i++) {
    const p: any = newProgress(c); p.rank = 2; p.chanNguyen = CAP; p.nguyenThach = 1e6;
    const g = { ...newGu("moonlight-gu", "mua", 2), willMax: 1e9, will: 1e9 }; p.gu = [g];
    let s: RfState = rfStart(p, g.uid, CAP, NM, i + 1); s.atkGap = gap >= 0 ? 0.75 ** gap : 1.25 ** -gap;
    let R = i * 7 + 3; const rnd = () => (R = (R * 1103515245 + 12345) % 2147483648) / 2147483648;
    const hist: RfState[] = []; let nextAct = 0; let ignoring = false;
    while (s.t < 60) {
      hist.push(s);
      if (s.t >= nextAct) {
        nextAct = s.t + 1 / b.aps;
        const v = hist[Math.max(0, hist.length - 1 - Math.round(b.delay / RF_TICK))];
        if (rfWarning(v) && !ignoring) { ignoring = rnd() < b.miss; if (!ignoring) { s = rfAct(s, { k: "rot", on: false }); s = rfAct(s, { k: "cung" }); } }
        else if (!rfWarning(v)) { ignoring = false;
          if (s.essence < CAP * 0.2) s = rfAct(s, { k: "hut" });
          else if (s.consolidUntil == null && v.tentative >= s.pour * 2) { s = rfAct(s, { k: "rot", on: false }); s = rfAct(s, { k: "cung" }); }
          else if (s.consolidUntil == null) s = rfAct(s, { k: "rot", on: true });
        }
      }
      s = rfTick(s);
    }
    eff += (1e9 - s.locked) / 60 / NM;
  }
  console.log(`chênh chuyển ${gap} · ${b.n}: hiệu suất ×${(eff / N).toFixed(2)} so với tự động`);
}
