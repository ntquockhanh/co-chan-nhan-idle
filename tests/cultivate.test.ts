// Tu luyện ở mọi nơi (người chơi chốt 2026-12-28): không phải về nhà, đứng đâu cũng nhanh như nhau.
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { cultivateBlock, cultivateRateOf, newProgress, setActivity, tick } from "../src/game/progression";
import { canOpen } from "../src/game/activityPlace";
import { atVillage } from "../src/game/home";
import { hexGrid } from "../src/game/hexMap";
import { hexStep } from "../src/game/hexWalk";
import { hexHere, soloView } from "../src/game/worldTravel";
import { NAV_PLACES } from "../src/data/navMap";
import { wallRequired } from "../src/data/realms";
import { INJURED_CULTIVATE_MULT } from "../src/game/vitality";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const home: any = { ...newProgress(c), stamina: 100, activity: "nghi" };
/** Đi bộ ra xa trại vài ô (thú đứng yên, không gặp chuyện) */
const wild: any = (() => { let p: any = home, seen = new Set<number>(); const g = hexGrid(c.regionId)!;
  for (let i = 0; i < 6; i++) { const at = hexHere(c, p); seen.add(at); for (const n of g.next[at]) { if (seen.has(n)) continue; const r = hexStep(c, p, n, { rand: () => 0.999 }); if (r.moved && !r.progress.pendingEvent) { p = { ...r.progress, stamina: 100 }; break; } } }
  return p; })();
const sit = (p: any, secs = 10) => { let q: any = setActivity(p, "tu-luyen"); for (let i = 0; i < secs; i++) q = tick(c, q, 1); return q; };

ok(atVillage(c, home) && !atVillage(c, wild) && hexHere(c, wild) !== hexHere(c, home), "có chỗ đứng ngoài trại để thử");
{
  const a = sit(home), b = sit(wild), xa = sit({ ...home, areaKey: "trung-chau", exploreZone: "khong-co" });
  ok(b.activity === "tu-luyen" && b.tuVi > 0, "ngoài bản đồ: bế quan được, tu vi tăng");
  ok(Math.abs(a.tuVi - b.tuVi) < 1e-9 && Math.abs(a.tuVi - xa.tuVi) < 1e-9, `trong trại, ngoài rừng, vực khác: nhanh như nhau (${a.tuVi.toFixed(1)})`);
  ok(sit({ ...wild, align: "ma" }).tuVi > 0, "đã rời gia tộc, không còn sơn trại: vẫn tu luyện được");
}
{ // ngồi yên thì thú không bước tới, không tự gặp chuyện
  const now = Date.now(), before = JSON.stringify(soloView(c, wild, now).filter((s) => s.kind === "thu").map((s) => [s.id, s.at])), q = sit(wild, 60);
  ok(!q.pendingEvent && JSON.stringify(soloView(c, q, now).filter((s) => s.kind === "thu").map((s) => [s.id, s.at])) === before, "ngồi một phút ngoài bản đồ: thú không nhúc nhích, không bị chạm trán");
  const g = hexGrid(c.regionId)!, to = g.next[hexHere(c, wild)][0], cul: any = setActivity(wild, "tu-luyen");
  ok(!hexStep(c, cul, to).moved && hexStep(c, setActivity(cul, "nghi"), to, { rand: () => 0.999 }).moved, "đang bế quan thì chưa bước được; xuất quan rồi đi tiếp được");
}
{ // lúc nào chưa ngồi xuống được, và vì sao
  const ev: any = { ...wild, activity: "tham-hiem", pendingEvent: { id: "da-thu", at: Date.now(), enemyId: "tho-nui" } }, frozen = JSON.stringify(ev);
  ok(!!cultivateBlock(ev) && setActivity(ev, "tu-luyen") === ev && JSON.stringify(ev) === frozen, "đang gặp chuyện: phải xử lý xong, không bế quan để né thú");
  const go: any = { ...wild, activity: "di-duong", travel: { mode: "bo", path: ["a", "b"], areas: ["a", "a"], legSec: [10], legCost: [1], t: 0, back: "nghi" } };
  ok(!!cultivateBlock(go) && setActivity(go, "tu-luyen") === go, "đang đi đường: dừng chân đã");
  ok(cultivateBlock(wild) === null && cultivateBlock({ ...wild, activity: "tham-hiem" }) === null, "rảnh, hoặc đang thám hiểm mà chưa gặp gì: ngồi xuống được");
  ok(!!cultivateBlock({ ...wild, chanNguyen: 0 }), "cạn chân nguyên: chờ hồi rồi mới bắt đầu");
  ok(!!cultivateBlock({ ...wild, rank: 5, stage: 3, tuVi: wallRequired(5, 3) }), "đã tới cực hạn phàm nhân: hết chỗ tu luyện");
  const hurt: any = { ...wild, injured: true, hp: 1 };
  ok(cultivateBlock(hurt) === null && Math.abs(cultivateRateOf(c, hurt) - cultivateRateOf(c, wild) * INJURED_CULTIVATE_MULT) < 1e-9, "trọng thương ngoài đường: vẫn ngồi được, chậm một nửa như ở nhà");
}
{ // nút dẫn tới trang khác: ngoài trại chỉ mở được bản đồ và Tu luyện
  const tabs = NAV_PLACES.flatMap((s) => s.tabs.map((x) => x.tab));
  ok(tabs.filter((t) => canOpen(c, wild, t)).sort().join() === "tham-hiem,tu-luyen", "ngoài trại: chỉ bản đồ và Tu luyện mở được");
  ok(tabs.every((t) => canOpen(c, home, t)), "trong trại: trang nào cũng mở được");
}
console.log(fail ? `${fail} LỖI` : "cultivate: qua hết"); if (fail) process.exit(1);
