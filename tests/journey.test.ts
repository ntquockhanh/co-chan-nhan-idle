// Đi đường tốn thời gian thật (người chơi chốt 2026-12-16): 1 thể lực = 1 phút, bay nhanh ×3/5/8, Dừng chân, chạy cả khi offline
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity, simulateOffline, tick } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { travelTo } from "../src/game/explore";
import { SITE_AREA, TRAVEL_STAMINA, ZONE_BY_ID } from "../src/data/exploreZones";
import { TRAVEL_SEC_PER_STAMINA } from "../src/data/zoneLinks";
import { SOLO_MAP } from "../src/data/worldMap";
import { FLY_SPEED, planSec, planTravel, roadGraph, roadPath, startTravel, startVillageTrip, startWalk, travelBlock, type TravelPlan } from "../src/game/worldTravel";
import { journeyLeft, journeyLeg, journeySec, stopJourney } from "../src/game/journey";
import { pathStamina, planWalk, walkBlock } from "../src/game/zoneWalk";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const never = () => 0.999;
const base = (): any => ({ ...newProgress(c), rank: 5, stamina: 200, activity: "nghi" });
/** chạy vòng tick online từng giây */
const run = (p: any, sec: number) => { for (let i = 0; i < sec; i++) p = tick(c, p, 1); return p; };
// thử luật đường nhiều chặng (các vực chưa có bản đồ riêng): tắt bản đồ riêng Nam Cương trong file này
delete (SOLO_MAP as any)["nam-cuong"];
const cR = c, bR = base, runR = run;

// ── đi trong khu nhà: mỗi thể lực một phút ──
const p0 = { ...newProgress(c), rank: 2, stamina: 100, activity: "nghi" } as any;
const wp = planWalk(p0, "tms-vach-hau", never)!;
const w1 = startWalk(p0, wp);
const cost = pathStamina(wp.path);
ok(w1.travel && w1.activity === "di-duong" && w1.stamina === 100 - cost && w1.exploreZone === p0.exploreZone, "khởi hành: trừ thể lực, chuyển sang Đi đường, chưa tới nơi");
ok(journeySec(w1.travel!) === cost * TRAVEL_SEC_PER_STAMINA, "thời gian = số thể lực × 60 giây");
ok(p0.travel === null && p0.stamina === 100, "bất biến: bản cũ không đổi");
ok(walkBlock(w1, "tms-dinh-nui") === "Đang đi đường." && setActivity(w1, "tu-luyen") === w1, "đang đi: không đi chỗ khác, không đổi hoạt động");
const w2 = run(w1, journeySec(w1.travel!) - 1);
ok(w2.travel && w2.exploreZone === p0.exploreZone && w2.stamina === w1.stamina, "chưa đủ giờ: vẫn trên đường, thể lực không hồi");
const w3 = run(w2, 1);
ok(!w3.travel && w3.exploreZone === wp.path[wp.stop] && w3.activity === "nghi" && w3.visitedZones.includes(wp.path[wp.stop]), "đủ giờ: tới nơi, về nghỉ ngơi");

// ── bản đồ lớn: nhiều chặng, Dừng chân ──
const b0 = bR();
// chỉ nơi tam chuyển tới được (bên dưới thử bay bằng Cổ cánh tam chuyển)
const sites = [...roadGraph(c).nodes.values()].filter((n) => n.area === SITE_AREA && n.region === cR.regionId && ZONE_BY_ID[n.id].minRank <= 3).map((n) => n.id);
const far = sites.map((id) => [id, roadPath(cR, b0, id)] as const).filter(([, r]) => r && r.length >= 4)[0];
const pl = planTravel(cR, b0, far[0], "bo", never) as TravelPlan;
const t1 = startTravel(cR, b0, pl);
ok(journeySec(t1.travel!) === planSec(cR, b0, pl) && planSec(cR, b0, pl) === pl.cost * TRAVEL_SEC_PER_STAMINA, "đi bộ bản đồ lớn: thời gian = tổng thể lực × 60 giây, khớp xem trước");
const leg0 = t1.travel!.legSec[0];
const t2 = runR(t1, leg0 + 5);
ok(journeyLeg(t2.travel!).i === 1 && t2.exploreZone === b0.exploreZone, "qua đoạn đầu: đang ở đoạn thứ hai, chưa đổi chỗ đứng");
ok(journeyLeft(t2.travel!) === journeySec(t1.travel!) - leg0 - 5, "thời gian còn lại đúng");
const s1 = stopJourney(cR, t2);
const refund = t1.travel!.legCost.slice(2).reduce((a, b) => a + b, 0);
ok(!s1.travel && s1.exploreZone === pl.path[1] && s1.stamina === t2.stamina + refund && s1.activity === "nghi", "Dừng chân: đứng ở chặng vừa qua, trả thể lực các đoạn chưa bước vào");
const s0 = stopJourney(cR, runR(t1, leg0 * 0.25));
ok(!s0.travel && s0.exploreZone === b0.exploreZone && s0.zoneTurns === b0.zoneTurns, "Dừng chân ở đoạn đầu: quay lại chỗ xuất phát, giữ số lượt đã vượt");
// quá nửa đoạn thứ hai: đi nốt tới chặng kế (path[2]) rồi dừng, trả thể lực các đoạn sau, không mất thời gian đã đi
const t3 = runR(t1, leg0 + Math.ceil(t1.travel!.legSec[1] * 0.6));
const s2 = stopJourney(cR, t3);
ok(s2.travel && s2.travel.path.length === 3 && s2.travel.path[2] === pl.path[2] && s2.travel.t === t3.travel!.t && !s2.travel.event, "Dừng chân quá nửa đoạn: đi nốt tới chặng kế, giữ thời gian đã đi");
ok(s2.stamina === t3.stamina + t1.travel!.legCost.slice(2).reduce((a, b) => a + b, 0), "Dừng chân quá nửa đoạn: trả thể lực các đoạn sau chặng kế");
const s3 = runR(s2, journeyLeft(s2.travel!));
ok(!s3.travel && s3.exploreZone === pl.path[2], "đi nốt đủ giờ: đứng ở chặng kế");
const last = runR(t1, journeySec(t1.travel!) - 2);
ok(stopJourney(cR, last) === last, "quá nửa đoạn cuối: chặng gần nhất là đích, cứ đi tiếp");
ok(travelBlock(cR, t1, far[0]) === "Đang đi đường.", "đang đi: không lên kế hoạch chuyến khác");
ok(travelBlock(cR, { ...b0, activity: "tham-hiem" }, far[0]) === "Đang lên đường thám hiểm — dừng đi trước đã.", "đang thám hiểm: chặn di chuyển sang nơi khác");
ok(startTravel(cR, { ...b0, activity: "tham-hiem" }, pl).travel === null, "đang thám hiểm: không thể khởi hành sang nơi khác");

// ── bay: nhanh hơn đi bộ theo chuyển của Cổ cánh ──
const wing = (r: number) => ({ ...b0, rank: r, chanNguyen: 1e9, gu: [{ uid: "w", defId: r === 3 ? "eagle-wings-gu" : "thunderwings-gu", refined: true }] } as any);
const f3 = planTravel(cR, wing(3), far[0], "bay") as TravelPlan;
ok(!("why" in f3), "có Cổ cánh tam chuyển: bay được");
const fly3 = startTravel(cR, wing(3), f3);
ok(fly3.travel!.mode === "bay" && fly3.travel!.path.length === 2 && fly3.stamina === b0.stamina, "bay: một đoạn thẳng, không tốn thể lực");
ok(journeySec(fly3.travel!) < planSec(cR, b0, pl) && journeySec(fly3.travel!) >= TRAVEL_SEC_PER_STAMINA, "bay nhanh hơn đi bộ, tối thiểu 1 phút");
ok(FLY_SPEED[3] === 3 && FLY_SPEED[4] === 5 && FLY_SPEED[5] === 8, "hệ số bay đã chốt 3 / 5 / 8");

// ── theo thương đội: TRAVEL_STAMINA phút ──
const car = travelTo(c, { ...base(), rank: 3 }, "thuong-doi");
ok(car.travel && journeySec(car.travel) === TRAVEL_STAMINA * TRAVEL_SEC_PER_STAMINA && car.areaKey !== "thuong-doi", "theo thương đội: mất 30 phút, chưa tới ngay");
const car2 = run(car, journeySec(car.travel!));
ok(!car2.travel && car2.areaKey === "thuong-doi", "đủ giờ: tới khu thương đội");

// ── offline: vẫn đi tiếp, tới nơi ──
const off = simulateOffline(cR, t1, journeySec(t1.travel!) + 60).progress;
ok(!off.travel && off.exploreZone === pl.path[pl.stop], "tắt máy: chuyến vẫn đi, mở lại đã tới nơi");

// ── save cũ: chưa có trường travel → không đang đi ──
const old: any = { ...newProgress(c) }; delete old.travel;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
ok(loadSave()?.progress.travel === null, "save cũ: travel = null");
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: t2, lastSaved: Date.now() });
ok(loadSave()?.progress.travel?.t === t2.travel!.t, "đang đi mà lưu: nạp lại vẫn đang đi");

// ── vào sơn trại: tới nơi thì báo mở màn trại, dù một tick nhảy nhiều giây hay tới lúc tắt máy; dừng chân thì không ──
const cv: any = { ...c, factionId: "vo" };
const v0: any = { ...newProgress(cv), stamina: 100, activity: "nghi" };
const v1 = startVillageTrip(cv, v0), vSec = journeySec(v1.travel!);
ok(v1.travel && !v1.villageArrived, "khởi hành vào trại: chưa tới");
ok(tick(cv, tick(cv, v1, vSec - 4), 5).villageArrived, "còn 4 giây, tick nhảy 5 giây (tab chạy nền): vẫn vào trại");
ok(simulateOffline(cv, v1, vSec + 60).progress.villageArrived, "tới trại lúc tắt máy: vẫn vào trại");
ok(!stopJourney(cv, tick(cv, v1, vSec * 0.25)).villageArrived, "dừng chân giữa đường: không vào trại");

console.log(fail ? `${fail} LỖI` : "journey: qua hết");
if (fail) process.exit(1);
