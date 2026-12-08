import { newProgress } from "../src/game/progression";
import { exploreTurn, encounterEnemy } from "../src/game/explore";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };
const W: any = {};
let route = { n: 0, mult: 0, king: 0, pack: 0, ab: 0 }, home = { n: 0, mult: 0, pack: 0 };
for (let i = 0; i < 4000; i++) {
  const p: any = newProgress(c); p.rank = 3; p.stamina = 999; p.areaKey = "thuong-doi"; p.exploreZone = "td-bach-cot-son";
  exploreTurn(c, p, null, W, false, "da-thu"); const pe = p.pendingEvent; if (!pe) continue;
  route.n++; if (pe.mult === 1.4) route.mult++; if (pe.king) route.king++; if (pe.pack) route.pack++; if (pe.enemyId === "anh-bao" && pe.pack === 1) route.ab++;
}
for (let i = 0; i < 3000; i++) {
  const p: any = newProgress(c); p.rank = 2; p.stamina = 999; p.exploreZone = "nc-lang-coc";
  exploreTurn(c, p, null, W, false, "da-thu"); const pe = p.pendingEvent; if (!pe) continue;
  home.n++; if (pe.mult) home.mult++; if (pe.pack) home.pack++;
}
ok(route.mult === route.n, "đường thương đội: mọi thú ×1.4");
ok(route.ab > 0 && route.pack > route.n * 0.4, `Ảnh Báo / Phi Hùng đi bầy (${route.pack}/${route.n})`);
const nonPack = route.n - route.pack; ok(Math.abs(route.king / nonPack - 0.1) < 0.03, `thú vương ~10% thú đi lẻ: ${(route.king / nonPack * 100).toFixed(1)}%`);
ok(home.mult === 0 && home.pack === 0, "vùng nhà không đổi (Lang Cốc không có bầy, không ×1.4)");
const e = encounterEnemy({ enemyId: "loi-quan-lang", pack: 6, mult: 1.4 }); ok(/Lôi Quan Lang và 6 Điện Lang/.test(e.name) && e.pack!.size === 6, "bầy Lôi Quan Lang 6 con: " + e.hp + "/" + e.atk);
console.log(fail ? fail + " LỖI" : "TẤT CẢ OK"); process.exit(fail ? 1 : 0);
