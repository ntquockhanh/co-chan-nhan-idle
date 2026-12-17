const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { exploreTurn } from "../src/game/explore";
import { WORLD_SITES } from "../src/data/worldSites";
import { SITE_AREA, SITE_AT, SITE_REGION, ZONE_BY_ID } from "../src/data/exploreZones";
import { FLY_RANGE_PX, RUN_STAMINA_MULT, flyCost, startTravel, legStamina, planTravel, roadGraph, roadPath, travelBlock, type TravelPlan } from "../src/game/worldTravel";
import { capacityOf } from "../src/game/progression";
import { SOLO_MAP } from "../src/data/worldMap";
// thử luật đường nhiều chặng tới địa danh (các vực chưa có bản đồ riêng): tắt bản đồ riêng Nam Cương trong file này
delete (SOLO_MAP as any)["nam-cuong"];
import { BOON_COUNT, BOON_LOOT_TURNS, BOON_WINDOW_MS, boonHere, lootBoonLeft, regionBoons } from "../src/game/siteBoons";
// đi đường tốn thời gian thật (2026-12-16): khởi hành rồi tua đủ giờ cho tới nơi
import { journeySec as __js, tickJourney as __tj } from "../src/game/journey";
import { clone as __cl, resourceWeights as __rw } from "../src/game/progression";
function __arrive(c: any, s: any, rand: () => number = Math.random) { if (!s.travel) return s; const q: any = __cl(s); __tj(c, q, __js(s.travel), __rw(c), true, rand); return q; }
const commitTravel = (c: any, p: any, plan: any, rand: () => number = Math.random) => { const s = startTravel(c, p, plan); return s === p ? p : __arrive(c, s, rand); };
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const base = (): any => ({ ...newProgress(c), rank: 5, stamina: 400 });// ── save ──
ok(!("trip" in newProgress(c)) && newProgress(c).boonTurns.n === 0, "save mới: không còn trường trip, chưa hưởng dấu");
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.boonTurns;
LS["ccn-save-v1"] = JSON.stringify(old);
const ld = loadSave()!.progress;
ok(ld.boonTurns.key === "" && ld.boonTurns.n === 0, "save cũ: có mặc định boonTurns");
// save đang đi kiểu cũ (chuyến xa / đi bộ thời gian thật) → coi như đã tới nơi
const oldTrip: any = { version: 1, character: c, progress: { ...newProgress(c), trip: { site: WORLD_SITES[0][0], from: [100, 100], startAt: 0, endAt: 1 }, pos: null } };
LS["ccn-save-v1"] = JSON.stringify(oldTrip);
const lt: any = loadSave()!.progress;
ok(lt.areaKey === SITE_AREA && lt.exploreZone === WORLD_SITES[0][0] && !("trip" in lt) && !("pos" in lt), "save cũ đang đi: tới luôn nơi đang đến");

// ── mạng đường mòn ──
const g = roadGraph(c);
const reach = (from: string) => { const seen = new Set([from]), q = [from]; while (q.length) for (const n of g.adj.get(q.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen; };
ok(reach(newProgress(c).exploreZone).size === g.nodes.size, "từ núi nhà đi khắp mọi địa danh được (khi đủ chuyển)");
const p0 = base();
const sites = WORLD_SITES.map(([id]) => id).filter((id) => SITE_REGION[id] === "nam-cuong");
const far = sites.map((id) => [id, roadPath(c, p0, id)] as const).filter(([, r]) => r).sort((a, b) => b[1]!.length - a[1]!.length)[0];
ok(far && far[1]!.length >= 3 && far[1]![0] === p0.exploreZone, "tìm đường: đi qua nhiều chặng, bắt đầu ở chỗ đang đứng");
const never = () => 1;
const pl = planTravel(c, p0, far[0], "bo", never) as TravelPlan;
const need = far[1]!.slice(1).reduce((s, id, i) => s + legStamina(c, p0, far[1]![i], id), 0);
ok(!("why" in pl) && pl.stop === pl.path.length - 1 && pl.cost === need && !pl.event, "đủ thể lực: tới đích, tốn đúng tổng các chặng");
const moved = commitTravel(c, p0, pl);
ok(moved.exploreZone === far[0] && moved.areaKey === SITE_AREA && moved.stamina === p0.stamina - need && pl.path.every((id) => moved.visitedZones.includes(id)), "tới nơi ngay: trừ thể lực, tan sương dọc đường");
ok(p0.exploreZone !== far[0] && p0.stamina === 400, "bất biến: bản cũ không đổi");
ok(commitTravel(c, moved, pl) === moved, "kế hoạch cũ (đã đổi chỗ đứng): không đi");
const weak = { ...p0, stamina: legStamina(c, p0, pl.path[0], pl.path[1]) };
const half = planTravel(c, weak, far[0], "bo", never) as TravelPlan;
ok(!("why" in half) && half.stop === 1 && half.cost === weak.stamina, "thiếu thể lực: dừng ở chặng xa nhất còn tới được");
ok("why" in planTravel(c, { ...p0, stamina: 0 }, far[0], "bo", never), "hết thể lực: không đi");
const ev = planTravel(c, p0, far[0], "bo", () => 0) as TravelPlan;
ok(ev.event && ev.stop === 1, "gặp biến cố: dừng ở chặng đầu");
const evd = commitTravel(c, p0, ev, () => 0);
ok(evd.exploreZone === ev.path[1] && evd.totalExplores === p0.totalExplores + 1, "biến cố: một lượt thám hiểm ở chỗ dừng");
const run = { ...p0, gu: [{ uid: "r", defId: "blood-steps-gu", refined: true }] } as any;
ok(legStamina(c, run, pl.path[0], pl.path[1]) <= Math.max(1, Math.round(legStamina(c, p0, pl.path[0], pl.path[1]) * RUN_STAMINA_MULT + 0.5)), "Cổ bộ pháp: đi bộ đỡ tốn thể lực");
ok(!!travelBlock(c, { ...p0, pendingEvent: { id: "x" } as any }, far[0]) && !!travelBlock(c, { ...p0, injured: true }, far[0]) && !!travelBlock(c, p0, p0.exploreZone), "đang gặp chuyện / trọng thương / đang ở đây: không đi");
const other = WORLD_SITES.find(([, , r]) => r !== "nam-cuong")![0];
ok(!!travelBlock(c, { ...p0, rank: 1 }, other) && roadPath(c, { ...p0, rank: 4 }, other) === null, "chưa đủ chuyển: vực bích chặn đường sang vực khác");

// ── bay bằng Cổ cánh ──
ok(flyCost(c, p0, far[0]) === null && "why" in planTravel(c, p0, far[0], "bay"), "chưa có Cổ cánh: không bay");
const wing = { ...p0, chanNguyen: 1e9, gu: [{ uid: "w", defId: "eagle-wings-gu", refined: true }] } as any;
const fc = flyCost(c, wing, far[0])!;
const [A, B] = [g.nodes.get(p0.exploreZone)!.at, SITE_AT[far[0]]];
ok(fc === Math.ceil(Math.hypot(A[0] - B[0], A[1] - B[1]) / FLY_RANGE_PX[3] * capacityOf(c, wing)), "bay: chân nguyên theo quãng thẳng và không khiếu");
const fl = planTravel(c, wing, far[0], "bay") as TravelPlan;
const flown = commitTravel(c, wing, fl);
ok(fl.path.length === 2 && flown.exploreZone === far[0] && flown.chanNguyen === 1e9 - fc && flown.stamina === p0.stamina, "bay thẳng tới đích: trừ chân nguyên, giữ thể lực");
ok(flyCost(c, { ...wing, gu: [{ uid: "w", defId: "eagle-wings-gu", refined: false }] }, far[0]) === null, "Cổ cánh chưa luyện hoá: chưa bay được");



const now = 1_800_000_000_000;
// ── dấu biến cố ──
const b1 = regionBoons("nam-cuong", now), b2 = regionBoons("nam-cuong", now + 1000);
ok(b1.length === BOON_COUNT && new Set(b1.map((b) => b.site)).size === BOON_COUNT, "mỗi vực 3 dấu, không trùng chỗ");
ok(JSON.stringify(b1) === JSON.stringify(b2), "cùng khung giờ: mọi người thấy như nhau");
ok(b1.every((b) => SITE_REGION[b.site] === "nam-cuong" && b.endsAt > now && b.endsAt - now <= BOON_WINDOW_MS), "dấu đúng vực, hết hạn cuối khung");
ok(b1.every((b) => b.kind === "bay-thu" || ZONE_BY_ID[b.site].wildGu.length > 0), "Dã Cổ lộ diện chỉ ở nơi có dã Cổ");
// tìm một khung có "Bầy thú lớn" để thử
let w = now, bt = regionBoons("nam-cuong", w).find((b) => b.kind === "bay-thu");
for (let i = 0; !bt && i < 50; i++) { w += BOON_WINDOW_MS; bt = regionBoons("nam-cuong", w).find((b) => b.kind === "bay-thu"); }
ok(!!bt, "có khung có Bầy thú lớn");
const at: any = { ...base(), areaKey: SITE_AREA, exploreZone: bt!.site };
ok(boonHere(at, w)?.site === bt!.site && lootBoonLeft(at, w) === BOON_LOOT_TURNS, "đứng ở dấu: còn đủ lượt");
ok(lootBoonLeft({ ...at, exploreZone: sites.find((s) => !regionBoons("nam-cuong", w).some((b) => b.site === s))! }, w) === 0, "chỗ không có dấu: không thưởng");
ok(lootBoonLeft({ ...at, boonTurns: { key: bt!.key, n: BOON_LOOT_TURNS } }, w) === 0, "hết lượt: không thưởng nữa");
ok(lootBoonLeft({ ...at, boonTurns: { key: "khung-cu", n: BOON_LOOT_TURNS } }, w) === BOON_LOOT_TURNS, "khung mới: đếm lại từ đầu");
// lượt săn ở dấu (giờ thật) đếm lượt khi dấu còn hiệu lực
const live = regionBoons("nam-cuong", Date.now()).find((b) => b.kind === "bay-thu");
if (live) {
  const q: any = { ...base(), areaKey: SITE_AREA, exploreZone: live.site, activity: "tham-hiem" };
  exploreTurn(c, q, null, {} as any, false, "yen-binh");
  ok(q.boonTurns.key === live.key && q.boonTurns.n === 1, "săn ở dấu Bầy thú lớn: đếm một lượt");
}

if (fail) { console.log(`${fail} lỗi`); process.exit(1); } else console.log("siteTrip: qua hết");
