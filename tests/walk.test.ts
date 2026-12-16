const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { crossLeft, pathStamina, planWalk, walkBlock, walkPath, zonePath } from "../src/game/zoneWalk";
import { exploreTurn } from "../src/game/explore";
import { clone } from "../src/game/progression";
import { zoneLinks } from "../src/data/zoneLinks";
import { EXPLORE_ZONES, SITE_AREA, ZONE_BY_ID } from "../src/data/exploreZones";
// đi đường tốn thời gian thật (2026-12-16): khởi hành rồi tua đủ giờ cho tới nơi
import { journeySec as __js, tickJourney as __tj } from "../src/game/journey";
import { clone as __cl, resourceWeights as __rw } from "../src/game/progression";
function __arrive(c: any, s: any, rand: () => number = Math.random) { if (!s.travel) return s; const q: any = __cl(s); __tj(c, q, __js(s.travel), __rw(c), true, rand); return q; }
import { startWalk } from "../src/game/worldTravel";
const commitWalk = (c: any, p: any, plan: any, rand: () => number = Math.random) => { const s = startWalk(p, plan); return s === p ? p : __arrive(c, s, rand); };
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const never = () => 0.999, always = () => 0;
function mk(rank = 2) { const p: any = newProgress(c); p.rank = rank; p.stamina = 100; p.activity = "nghi"; return p; }

// save mới
const p0 = mk();
ok(p0.areaKey === "thanh-mao-son" && p0.exploreZone === "tms-ven-trai", "Cổ Nguyệt bắt đầu ở cổng sơn trại");
ok(p0.visitedZones.length === 1 && p0.visitedZones[0] === "tms-ven-trai", "save mới: đã tới vùng đầu");

// tuyến: điểm lớn — đường farm — điểm lớn (người chơi chốt 2026-12-15)
const path = zonePath("thanh-mao-son", "tms-ven-trai", "tms-vach-hau", 2);
ok(path?.join(">") === "tms-ven-trai>tms-rung-truc>tms-vach-hau", "cổng trại → vách khỉ qua rừng trúc");
ok(zonePath("thanh-mao-son", "tms-ven-trai", "tms-dinh-nui", 1) === null, "đỉnh cần 2 chuyển: không có đường ở 1 chuyển");
ok(walkBlock(mk(1), "tms-dinh-nui") === "Cần đạt 2 chuyển.", "vùng khoá cảnh giới bị chặn");
ok(walkPath(mk(), "tms-vach-hau")?.join(">") === "tms-ven-trai>tms-rung-truc", "chạm điểm sau đường farm: dừng trong đường farm");

// đi vào đường farm, trừ thể lực, ghi vùng đã tới, không sửa bản cũ
const p1 = mk();
const plan = planWalk(p1, "tms-vach-hau", never)!;
ok(plan && !plan.event && plan.path.length === 2 && plan.stop === 1, "không gặp biến cố → vào rừng trúc");
const cost = pathStamina(plan.path);
const p2 = commitWalk(c, p1, plan);
ok(p2.exploreZone === "tms-rung-truc" && p2.stamina === 100 - cost, `vào rừng trúc, tốn ${cost} thể lực`);
ok(p2.zoneTurns === 0 && p2.zoneFrom === "tms-ven-trai", "đếm lượt từ 0, nhớ đi từ cổng trại");
ok(p1.exploreZone === "tms-ven-trai" && p1.stamina === 100 && p1.visitedZones.length === 1, "bất biến: save cũ không đổi");

// chưa đủ lượt: không ra đầu bên kia, quay về thì được
const cross = ZONE_BY_ID["tms-rung-truc"].cross!;
ok(cross >= 10 && cross <= 15, `rừng trúc phải đi ${cross} lượt (10–15)`);
ok(crossLeft(p2) === cross, "còn đủ số lượt");
ok(walkBlock(p2, "tms-vach-hau") === `Còn ${cross} lượt nữa mới ra khỏi Rừng trúc tiền sơn.`, "chưa vượt: chặn đầu bên kia");
ok(walkBlock(p2, "tms-ven-trai") === null, "quay về cổng trại thì được");
ok(walkBlock(p2, "tms-thac-nuoc") === null, "đi qua cổng trại sang đường khác thì được");
const p5: any = { ...p2, zoneTurns: cross - 1 };
ok(walkBlock(p5, "tms-vach-hau") === "Còn 1 lượt nữa mới ra khỏi Rừng trúc tiền sơn.", "thiếu 1 lượt vẫn chặn");
const p6: any = { ...p2, zoneTurns: cross };
ok(walkBlock(p6, "tms-vach-hau") === null && crossLeft(p6) === 0, "đủ lượt: sang được vách khỉ");
const p7 = commitWalk(c, p6, planWalk(p6, "tms-vach-hau", never)!);
ok(p7.exploreZone === "tms-vach-hau" && p7.zoneTurns === 0, "sang vách khỉ, đếm lại từ 0");
// lần nào cũng phải đi: quay lại rừng trúc từ vách khỉ thì phải vượt lại để về cổng trại
const p8 = commitWalk(c, p7, planWalk(p7, "tms-ven-trai", never)!);
ok(p8.exploreZone === "tms-rung-truc" && walkBlock(p8, "tms-ven-trai")?.startsWith("Còn ") === true, "vào lại đường farm: phải vượt lại");
ok(walkBlock(p8, "tms-vach-hau") === null, "quay về vách khỉ thì được");
// lượt thám hiểm đếm vào zoneTurns
const p9: any = clone(p2); p9.stamina = 100;
exploreTurn(c, p9, null, {} as any, true, "yen-binh");
ok(p9.zoneTurns === 1 && crossLeft(p9) === cross - 1, "mỗi lượt thám hiểm đếm 1");
// save cũ không rõ đi từ đâu: không kẹt
const legacy: any = { ...p2, zoneFrom: null };
ok(walkBlock(legacy, "tms-vach-hau") === null, "save cũ (zoneFrom null) không bị kẹt trong đường farm");
// điểm lớn ra vào tự do
ok(crossLeft(mk()) === 0, "điểm lớn: không cần vượt");

// biến cố giữa đường: dừng ở vùng đầu tiên, không mất thêm thể lực của lượt thám hiểm
const p3 = mk();
const ev = planWalk(p3, "tms-thac-nuoc", always)!;
ok(ev.event && ev.stop === 1, "gặp biến cố → dừng ở thác nước");
const p4 = commitWalk(c, p3, ev, always);
ok(p4.exploreZone === "tms-thac-nuoc", "dừng ở thác nước");
ok(p4.totalExplores === p3.totalExplores + 1, "biến cố tính là một lượt thám hiểm");
ok(p4.zoneTurns === 1, "biến cố dọc đường tính một lượt vượt");
ok(p4.stamina <= 100 - pathStamina(ev.path.slice(0, 2)), "không được lợi thể lực vì biến cố");

// thiếu thể lực, đang có sự kiện, trọng thương
const low = mk(); low.stamina = 1;
ok(walkBlock(low, "tms-thac-nuoc")?.startsWith("Cần ") && planWalk(low, "tms-thac-nuoc") === null, "thiếu thể lực không đi được");
const busy = mk(); busy.pendingEvent = { id: "da-thu", at: 0 };
ok(walkBlock(busy, "tms-rung-truc") !== null, "đang có sự kiện không đi được");
const hurt = mk(); hurt.injured = true;
ok(walkBlock(hurt, "tms-rung-truc") !== null, "trọng thương không đi được");
ok(walkBlock(mk(), "tms-ven-trai") !== null, "chạm vùng đang đứng: không đi");
// trạng thái đổi trong lúc chạy hoạt ảnh → huỷ chuyến
const mid = mk(); const pl = planWalk(mid, "tms-thac-nuoc", never)!; mid.stamina = 0;
ok(commitWalk(c, mid, pl) === mid, "hết thể lực giữa lúc đi → huỷ");

// mọi khu: mọi vùng đủ cảnh giới đều tới được
// địa danh trên bản đồ lớn không nối đường (đi thẳng bằng worldTravel), kiểm ở worldmap.test.ts
for (const [area, zs] of Object.entries(EXPLORE_ZONES).filter(([k]) => k !== SITE_AREA)) {
  const ids = new Set(zs.map((z) => z.id));
  ok(zoneLinks(area).every(([a, b]) => ids.has(a) && ids.has(b)), `${area}: đường nối đúng id`);
  ok(zs.every((z) => zonePath(area, zs[0].id, z.id, 9) !== null), `${area}: tới được mọi vùng`);
  ok(zs[0].kind === "diem", `${area}: chỗ vào khu là điểm lớn`);
  ok(zs.filter((z) => z.kind === "duong").every((z) => z.cross! >= 10 && z.cross! <= 15), `${area}: đường farm 10–15 lượt`);
  // đường farm nằm giữa hai điểm lớn (hoặc cụt), điểm lớn chỉ nối với đường farm
  ok(zoneLinks(area).every(([a, b]) => (ZONE_BY_ID[a].kind === "duong") !== (ZONE_BY_ID[b].kind === "duong")), `${area}: điểm lớn và đường farm xen kẽ`);
}

// save cũ chưa có visitedZones
LS["ccn-save-v1"] = JSON.stringify({ character: c, progress: (() => { const o: any = mk(); delete o.visitedZones; o.exploreZone = "tms-thac-nuoc"; return o; })(), savedAt: Date.now(), version: 1 });
const old = loadSave();
ok(old?.progress.visitedZones?.join() === "tms-thac-nuoc", "save cũ: vùng đã tới = vùng đang đứng");
LS["ccn-save-v1"] = JSON.stringify({ character: c, progress: (() => { const o: any = mk(); delete o.zoneTurns; delete o.zoneFrom; return o; })(), savedAt: Date.now(), version: 1 });
const old2 = loadSave();
ok(old2?.progress.zoneTurns === 0 && old2?.progress.zoneFrom === null, "save cũ: thêm zoneTurns 0, zoneFrom null");

console.log(fail ? `${fail} lỗi` : "walk: qua hết");
if (fail) process.exit(1);
