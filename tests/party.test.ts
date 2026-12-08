let ms = 3; Math.random = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
import { newProgress, capacityOf } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
import { simulateBattle, simulatePartyBattle, createPartyBattle, ENEMIES } from "../src/combat/battle";
import { lairEnemy } from "../src/game/lair";
import { LAIR_BY_ID } from "../src/data/lairs";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
let seed = 11; const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const mk = (name: string, rank: number) => { const c: any = { name, gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 }; const p: any = newProgress(c); p.rank = rank; p.stage = 1; p.body = { hp: 80, str: 10, def: 1, speed: 6 };
  p.strength = { "white-boar-gu": { gained: 6, day: "" } }; p.gu = ["moonglow-gu", "water-drill-gu", "white-jade-gu"].map((id) => ({ ...newGu(id, "mua", 2), refined: true }));
  p.hp = maxHpOf(p); p.chanNguyen = capacityOf(c, p); return { c, p }; };
const A = mk("Giáp", 2), B = mk("Ất", 2), C = mk("Bính", 2);
const king = lairEnemy(LAIR_BY_ID["thach-hau-vuong"], { id: "thach-hau-vuong", floor: 2, fight: 0, seed: 5 } as any);
const kingCopy = JSON.stringify(king);
const N = 300; let solo = 0, duo = 0, trio = 0, rewards = 0, deaths3 = 0;
for (let i = 0; i < N; i++) {
  if (simulateBattle(A.c, A.p, king, rand).outcome === "win") solo++;
  if (simulatePartyBattle([A, B], king, rand).outcome === "win") duo++;
  const r = simulatePartyBattle([A, B, C], king, rand);
  if (r.outcome === "win") { trio++; rewards += r.reward; }
  deaths3 += r.members.filter((m) => m.outcome === "death").length;
  ok(r.members.length === 3 && r.members.every((m) => m.reward === 0), i === 0 ? "phần thưởng chỉ tính một lần cho cả đội" : "") || 0;
  if (i > 0) continue;
}
console.log(`Thạch Hầu Vương (nhị chuyển cơ bản): 1 người ${solo}/${N} · 2 người ${duo}/${N} · 3 người ${trio}/${N} · chết TB (3 người) ${(deaths3 / N).toFixed(2)}`);
ok(JSON.stringify(king) === kingCopy, "chỉ số thú vương không đổi");
ok(trio >= duo && duo > solo, "đông người thắng dễ hơn");
ok(rewards / Math.max(1, trio) >= king.reward[0] && rewards / Math.max(1, trio) <= king.reward[1], "nguyên thạch trong khoảng của thú");
const k2 = lairEnemy(LAIR_BY_ID["da-tru-vuong"], { id: "da-tru-vuong", floor: 2, fight: 0, seed: 5 } as any);
const w = [1, 2, 3].map((n) => { let x = 0; for (let i = 0; i < N; i++) if (simulatePartyBattle([A, B, C].slice(0, n), k2, rand).outcome === "win") x++; return x; });
console.log(`${k2.name} (chuyển ${k2.rank}) với nhị chuyển: 1/2/3 người thắng ${w.join("/")} trên ${N}`);
// tự thao tác: địch chỉ ra tay khi mọi người xong lượt
const s = createPartyBattle([A, B, C], ENEMIES.find((e) => e.id === "gau-nui")!, rand, true);
ok([0, 1, 2].every((i) => s.waiting(i)), "cả ba chờ chọn hành động (đội nhanh hơn gấu)");
const n0 = s.result === undefined ? 0 : (s as any).view(0).events.length;
s.act(0, { type: "fist" }); s.endTurn(0); s.act(1, { type: "fist" }); s.endTurn(1);
ok(!s.waiting(0) && !s.waiting(1) && s.waiting(2), "người 1, 2 xong; còn người 3");
const ev = s.view(0).events;
ok(!ev.slice(n0).some((e: any) => e.type === "attack" && e.actor === "enemy"), "địch chưa ra tay");
s.act(2, { type: "fist" }); s.endTurn(2);
ok([0, 1, 2].every((i) => s.waiting(i) || s.done()) && s.view(0).events.some((e: any) => e.type === "attack" && e.actor === "enemy"), "đủ ba người → địch ra tay, sang lượt mới");
ok(s.view(0).events.filter((e: any) => e.type === "attack" && e.actor === "player").every((e: any) => e.who), "đòn đánh ghi tên người ra tay");
s.retreatAll();
const res = s.result();
ok(s.done() && res.outcome === "retreat" && res.reward === 0, "chủ phòng mất kết nối → cả đội rút lui");
ok(res.events.filter((e) => e.type === "end").length === 1, "một sự kiện kết thúc");
console.log(fail ? `${fail} FAIL` : "ALL OK");
