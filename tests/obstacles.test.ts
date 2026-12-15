// Chướng ngại vật trên đường thám hiểm (người chơi chốt 2026-12-15)
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { applyObstacle, autoObstacleChoice, canUseObstacle, exploreTurn, resolveEvent, rollEventId } from "../src/game/explore";
import { OBSTACLES, OBSTACLE_BY_ID, OBSTACLE_STR, obstaclesOf } from "../src/data/obstacles";
import { EVENT_BY_ID } from "../src/data/exploreEvents";
import { EXPLORE_ZONES } from "../src/data/exploreZones";
import { ZONE_ICON } from "../src/data/zoneLinks";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const hit = () => 0, safe = () => 0.999;
function mk() { const p: any = newProgress(c); p.rank = 2; p.stamina = 100; p.activity = "tham-hiem"; p.hp = 100; p.body = { hp: 100, str: 10, def: 1, speed: 6 }; return p; }

// dữ liệu
ok(OBSTACLES.every((o) => EVENT_BY_ID[o.id]?.obstacle && EVENT_BY_ID[o.id].kind === "choice"), "mọi chướng ngại là sự kiện lựa chọn");
ok(OBSTACLES.every((o) => o.choices.length >= 2), "mọi chướng ngại có ít nhất 2 cách vượt");
ok(OBSTACLES.every((o) => o.choices.some((ch) => !ch.need && !ch.cost?.food)), "luôn có cách vượt không cần Cổ / sức / đồ ăn");
ok(OBSTACLES.filter((o) => o.src === "nguyen-tac").every((o) => !!o.canon), "chướng ngại nguyên tác có ghi nguồn");
for (const zs of Object.values(EXPLORE_ZONES)) for (const z of zs.filter((x) => x.kind === "duong"))
  ok(obstaclesOf(z.id, ZONE_ICON[z.id]).length > 0, `đường farm ${z.id} có chướng ngại`);
ok(obstaclesOf("nc-phi-hau-son", ZONE_ICON["nc-phi-hau-son"]).some((o) => o.id === "tram-cuop"), "Phi Hầu sơn có trạm cướp khỉ");

// đi vòng: lùi tiến độ, không xuống âm
const p1 = mk(); p1.zoneTurns = 1;
const vong = OBSTACLE_BY_ID["vach-dung"].choices.find((x) => x.id === "vong")!;
applyObstacle(p1, OBSTACLE_BY_ID["vach-dung"], vong, safe);
ok(p1.zoneTurns === 0, "đi vòng +2 lượt khi mới đi 1: tiến độ về 0, không âm");
const p1b = mk(); p1b.zoneTurns = 5; applyObstacle(p1b, OBSTACLE_BY_ID["vach-dung"], vong, safe);
ok(p1b.zoneTurns === 3, "đi vòng: lùi 2 lượt");

// thể lực + rủi ro
const p2 = mk(); const leo = OBSTACLE_BY_ID["vach-dung"].choices.find((x) => x.id === "leo")!;
const r2 = applyObstacle(p2, OBSTACLE_BY_ID["vach-dung"], leo, hit)!;
ok(p2.stamina === 85 && r2.bad && p2.hp < 100, "leo: −15 thể lực, dính rủi ro thì mất khí huyết");
const p3 = mk(); const r3 = applyObstacle(p3, OBSTACLE_BY_ID["vach-dung"], leo, safe)!;
ok(p3.stamina === 85 && !r3.bad && p3.hp === 100, "leo êm: chỉ mất thể lực");

// điều kiện sức lực / Cổ
const suc = OBSTACLE_BY_ID["vach-dung"].choices.find((x) => x.id === "suc")!;
const weak = mk();
ok(!canUseObstacle(weak, "str") && applyObstacle(weak, OBSTACLE_BY_ID["vach-dung"], suc) === null, `sức 10 < ${OBSTACLE_STR}: không dùng sức được`);
const strong = mk(); strong.body.str = OBSTACLE_STR;
ok(canUseObstacle(strong, "str") && applyObstacle(strong, OBSTACLE_BY_ID["vach-dung"], suc) !== null, "đủ sức: dùng sức được");
ok(!canUseObstacle(mk(), "light"), "không có Cổ chiếu sáng: khoá lối soi đường");

// thiếu đồ ăn
const hungry = mk(); hungry.items = {};
const nop = OBSTACLE_BY_ID["tram-cuop"].choices.find((x) => x.id === "nop")!;
ok(applyObstacle(hungry, OBSTACLE_BY_ID["tram-cuop"], nop) === null, "không có đồ ăn: không nộp được");
ok(autoObstacleChoice(hungry, OBSTACLE_BY_ID["tram-cuop"]).id === "lach", "tự đi không có đồ ăn: chọn lách qua");

// tự đi chọn cách dùng được, ít thiệt nhất
ok(autoObstacleChoice(weak, OBSTACLE_BY_ID["vach-dung"]).id !== "suc", "tự đi: không chọn cách thiếu điều kiện");
ok(autoObstacleChoice(strong, OBSTACLE_BY_ID["vach-dung"]).id === "suc", "tự đi đủ sức: dùng sức (rẻ nhất)");

// gặp chướng ngại khi tự đi: tự xử lý, không dừng chờ
const auto = mk(); auto.autoExplore = true; auto.exploreZone = "tms-rung-truc"; auto.zoneTurns = 4;
exploreTurn(c, auto, null, {} as any, true, "suoi-lu");
ok(!auto.pendingEvent && auto.zoneTurns >= 3, "tự đi: chướng ngại tự vượt, không dừng");
// tắt tự đi: dừng chờ chọn; chọn xong bất biến
const man = mk(); man.autoExplore = false; man.exploreZone = "tms-rung-truc"; man.zoneTurns = 4;
exploreTurn(c, man, null, {} as any, true, "suoi-lu");
ok(man.pendingEvent?.id === "suoi-lu", "tắt tự đi: chờ người chơi chọn");
const before = JSON.stringify(man);
const res = resolveEvent(c, man, "vong", safe);
ok(res.progress.zoneTurns === 3 && !res.progress.pendingEvent, "chọn đi vòng: lùi 2 lượt (lượt này đã đếm 1)");
ok(JSON.stringify(man) === before, "resolveEvent không sửa bản cũ");
const blocked = resolveEvent(c, { ...man, pendingEvent: { id: "ham-toi", at: 0 } } as any, "sang", safe);
ok(blocked.progress.pendingEvent?.id === "ham-toi", "chọn lối cần Cổ mà không có: vẫn chờ");

// tần suất: đường farm gặp chướng ngại khi rand thấp
const rt = mk(); rt.exploreZone = "tms-rung-truc";
ok(!!OBSTACLE_BY_ID[rollEventId(rt, hit)], "đường farm, rand thấp: gặp chướng ngại");
ok(!OBSTACLE_BY_ID[rollEventId(rt, () => 0.95)], "rand cao: sự kiện thường");

console.log(fail ? `${fail} lỗi` : "obstacles: qua hết");
if (fail) process.exit(1);
