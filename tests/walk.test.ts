const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { commitWalk, pathStamina, planWalk, walkBlock, zonePath } from "../src/game/zoneWalk";
import { zoneLinks } from "../src/data/zoneLinks";
import { EXPLORE_ZONES } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const never = () => 0.999, always = () => 0;
function mk(rank = 2) { const p: any = newProgress(c); p.rank = rank; p.stamina = 100; p.activity = "nghi"; return p; }

// save mới
const p0 = mk();
ok(p0.areaKey === "thanh-mao-son" && p0.exploreZone === "tms-ven-trai", "Cổ Nguyệt bắt đầu ở Ven sơn trại");
ok(p0.visitedZones.length === 1 && p0.visitedZones[0] === "tms-ven-trai", "save mới: đã tới vùng đầu");

// đường đi qua vùng giữa
const path = zonePath("thanh-mao-son", "tms-ven-trai", "tms-dinh-nui", 2);
ok(path?.join(">") === "tms-ven-trai>tms-khe-da>tms-dinh-nui", "trại → đỉnh đi qua khe đá");
ok(zonePath("thanh-mao-son", "tms-ven-trai", "tms-dinh-nui", 1) === null, "đỉnh cần 2 chuyển: không có đường ở 1 chuyển");
ok(walkBlock(mk(1), "tms-dinh-nui") === "Cần đạt 2 chuyển.", "vùng khoá cảnh giới bị chặn");

// đi tới nơi, trừ thể lực, ghi vùng đã tới, không sửa bản cũ
const p1 = mk();
const plan = planWalk(p1, "tms-dinh-nui", never)!;
ok(plan && !plan.event && plan.stop === 2, "không gặp biến cố → đi tới đích");
const cost = pathStamina(plan.path);
const p2 = commitWalk(c, p1, plan);
ok(p2.exploreZone === "tms-dinh-nui" && p2.stamina === 100 - cost, `tới đỉnh, tốn ${cost} thể lực`);
ok(p2.visitedZones.includes("tms-khe-da") && p2.visitedZones.includes("tms-dinh-nui"), "ghi cả vùng đi ngang qua");
ok(p1.exploreZone === "tms-ven-trai" && p1.stamina === 100 && p1.visitedZones.length === 1, "bất biến: save cũ không đổi");

// biến cố giữa đường: dừng ở vùng đầu tiên, không mất thêm thể lực của lượt thám hiểm
const p3 = mk();
const ev = planWalk(p3, "tms-dinh-nui", always)!;
ok(ev.event && ev.stop === 1, "gặp biến cố ở đoạn đầu → dừng ở khe đá");
const p4 = commitWalk(c, p3, ev, always);
ok(p4.exploreZone === "tms-khe-da", "dừng ở khe đá");
ok(p4.totalExplores === p3.totalExplores + 1, "biến cố tính là một lượt thám hiểm");
ok(p4.stamina <= 100 - pathStamina(ev.path.slice(0, 2)), "không được lợi thể lực vì biến cố");

// thiếu thể lực, đang có sự kiện, trọng thương
const low = mk(); low.stamina = 1;
ok(walkBlock(low, "tms-lang-coc")?.startsWith("Cần ") && planWalk(low, "tms-lang-coc") === null, "thiếu thể lực không đi được");
const busy = mk(); busy.pendingEvent = { id: "da-thu", at: 0 };
ok(walkBlock(busy, "tms-rung-truc") !== null, "đang có sự kiện không đi được");
const hurt = mk(); hurt.injured = true;
ok(walkBlock(hurt, "tms-rung-truc") !== null, "trọng thương không đi được");
ok(walkBlock(mk(), "tms-ven-trai") !== null, "chạm vùng đang đứng: không đi");
// trạng thái đổi trong lúc chạy hoạt ảnh → huỷ chuyến
const mid = mk(); const pl = planWalk(mid, "tms-thac-nuoc", never)!; mid.stamina = 0;
ok(commitWalk(c, mid, pl) === mid, "hết thể lực giữa lúc đi → huỷ");

// mọi khu: mọi vùng đủ cảnh giới đều tới được
for (const [area, zs] of Object.entries(EXPLORE_ZONES)) {
  const ids = new Set(zs.map((z) => z.id));
  ok(zoneLinks(area).every(([a, b]) => ids.has(a) && ids.has(b)), `${area}: đường nối đúng id`);
  ok(zs.every((z) => zonePath(area, zs[0].id, z.id, 9) !== null), `${area}: tới được mọi vùng`);
}

// save cũ chưa có visitedZones
LS["ccn-save-v1"] = JSON.stringify({ character: c, progress: (() => { const o: any = mk(); delete o.visitedZones; o.exploreZone = "tms-thac-nuoc"; return o; })(), savedAt: Date.now(), version: 1 });
const old = loadSave();
ok(old?.progress.visitedZones?.join() === "tms-thac-nuoc", "save cũ: vùng đã tới = vùng đang đứng");

console.log(fail ? `${fail} lỗi` : "walk: qua hết");
if (fail) process.exit(1);
