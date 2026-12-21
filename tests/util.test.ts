import { newProgress, resourceWeights } from "../src/game/progression";
import { journeySec, tickJourney } from "../src/game/journey";
import { GU_GAME, ITEMS } from "../src/data/guGame";
import { guUtil } from "../src/game/guUtil";
import { dieAndRevive, hpRegenOf } from "../src/game/vitality";
import { capacityOfHome } from "../src/game/home";
import { simulateBattle, ENEMIES, playerFighter } from "../src/combat/battle";
import { tickGu } from "../src/game/guSystem";
import { startDeduce } from "../src/game/killerMoves";
import { marketFixed, sellPrice, cityGu, CITY_ITEMS } from "../src/game/trade";
import { travelTo, travelBlock, pickEnemy } from "../src/game/explore";
import { zonesOf } from "../src/data/exploreZones";
import { GU } from "../src/data/gu";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };
const byName = (n: string) => Object.values(GU_GAME).find((g) => g.name === n)!;
const inst = (n: string) => ({ uid: n + Math.random(), defId: byName(n).id, source: "mua", refined: true, will: 0, willMax: 1, satiety: 80, durability: 100, vital: false });
const base = () => { const p: any = newProgress(c); p.rank = 3; p.stage = 1; p.body = { hp: 80, str: 10, def: 1, speed: 6 }; return p; };
// toàn vẹn dữ liệu
const tam = Object.values(GU_GAME).filter((g) => g.rank === 3);
ok(tam.length > 200, "Cổ tam chuyển chơi được: " + tam.length);
for (const g of tam) { ok(ITEMS[g.food.item], "thức ăn " + g.id); if (g.util?.brood) ok(ITEMS[g.util.brood.item], "quả " + g.id); }
ok(CITY_ITEMS.every((i) => ITEMS[i]), "hàng chợ thành có thật");
ok(!tam.some((g) => g.name === "Kim Tằm Cổ"), "Kim Tằm (trùng Kim Tàm) bị gộp");
// A
let p = base(); p.nguyenThach = 1000; p.gu = [inst("Nguyên Lão Cổ")];
let d = dieAndRevive(p, "test", () => 0.99);
ok(d.nguyenThach === 500 + Math.round(500 * 0.7) || d.nguyenThach > 800, "A: giữ 500 khi chết, còn " + d.nguyenThach);
// B
p = base(); p.home = { items: {}, materials: {}, stones: 0, house: 1, rent: null }; const cap0 = capacityOfHome(p); p.gu = [inst("Khí Nang Cổ")];
ok(capacityOfHome(p) === cap0 + 40, "B: +40 chỗ chứa");
// C
p = base(); p.activity = "tham-hiem"; const r0 = hpRegenOf(p); p.gu = [inst("Đại Tích Dịch Ốc Cổ")];
ok(r0 === 0 && hpRegenOf(p) > 0, "C: hồi máu khi thám hiểm");
// D
p = base(); p.rank = 2; p.areaKey = "thuong-doi"; p.exploreZone = "td-tuyet-loi-son";
const cnt = (pp: any) => { let n = 0; for (let i = 0; i < 4000; i++) if (pickEnemy(pp).rank > pp.rank) n++; return n / 4000; };
const s0 = cnt(p); p.gu = [inst("Liễm Tức Cổ")]; const s1 = cnt(p);
ok(s1 < s0, `D: gặp thú mạnh hơn ${s0.toFixed(2)} → ${s1.toFixed(2)}`);
// E + bomb
p = base(); p.gu = [inst("Quang Lan Cổ"), { ...inst("Tuyết Cầu Cổ") }]; p.items = { "tieu-loi-tho-dau": 1 }; p.chanNguyen = 99999;
const e = { ...ENEMIES.find((x) => x.id === "cuong-dien-lang")!, speed: 6 }; // cùng tốc độ: chỉ thử Cổ khống chế, không thử thanh tốc độ
const br = simulateBattle(c, p, e);
const txt = JSON.stringify(br.events);
ok(/Tiêu Lôi Thổ Đậu/.test(txt), "bom ném mở màn");
ok(/trói chân/.test(txt), "E: Quang Lan trói chân");
ok((br.itemsUsed?.["tieu-loi-tho-dau"] ?? 1) === 1, "bom tiêu 1");
// speed
p = base(); const sp0 = playerFighter(c, p).speed; p.gu = [inst(tam.find((g) => g.passive?.speed)!.name)];
ok(playerFighter(c, p).speed === sp0, "Cổ bị động (di chuyển) không cộng tốc độ trong trận");
// F
p = base(); p.nguyenThach = 999; const core = { ...inst("Tuyết Cầu Cổ") }; const lq = inst("Linh Quang Nhất Hiện Cổ"); p.gu = [core, lq];
const s = startDeduce(p, core.uid, []);
ok(s.moves.deduce?.bonus === 0.1 && !s.gu.some((g: any) => g.uid === lq.uid), "F: Linh Quang cộng 10% rồi mất");
// G
p = base(); const mom = inst("Tiêu Lôi Thổ Đậu Mẫu Cổ"); p.gu = [mom];
tickGu(p, 12 * 3600, { nurtureMax: 0, log: false });
ok(p.items["tieu-loi-tho-dau"] === 1, "G: 12 giờ kết 1 quả");
// chợ thành + đi lại
p = base(); ok(travelBlock(c, p, "thuong-doi") === null, "đi được khi tam chuyển");
p = travelTo(c, p, "thuong-doi");
tickJourney(c, p, journeySec(p.travel!), resourceWeights(c)); // đi đường tốn thời gian thật (2026-12-16): tua đủ giờ
const goods = marketFixed(c, Date.now(), p.areaKey);
ok(goods.filter((g) => g.kind === "gu" && GU_GAME[g.id].rank === 3).length === 12 && goods.some((g) => g.id === "heart-sound-gu"), "chợ thành 12 Cổ tam chuyển + Tâm Âm Cổ");
for (const g of goods.filter((g) => g.kind === "gu")) ok(sellPrice("gu", g.id) < g.price * 0.8, "không mua rẻ bán đắt: " + g.id);
ok(zonesOf("thuong-doi").find((z) => z.id === "td-tuyet-loi-son")!.wildGu.length > 0, "Tuyết Lôi sơn có Cổ hoang");
ok(cityGu().length === 12, "cityGu");
console.log(fail ? fail + " LỖI" : "TẤT CẢ OK"); process.exit(fail ? 1 : 0);
