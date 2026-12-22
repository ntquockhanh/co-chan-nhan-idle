const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { REGION_RECT, SOLO_MAP, WORLD_W, WORLD_H, areaRect } from "../src/data/worldMap";
import { fogPoints, knownZones, villagePos } from "../src/game/worldFog";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const inside = (r: any, o: any) => r.x >= o.x - 1e-6 && r.y >= o.y - 1e-6 && r.x + r.w <= o.x + o.w + 1e-6 && r.y + r.h <= o.y + o.h + 1e-6;
const world = { x: 0, y: 0, w: WORLD_W, h: WORLD_H };
ok(Object.values(REGION_RECT).every((r) => inside(r, world) && Math.abs(r.w / r.h - 1.5) < 1e-9), "tranh vực nằm trong Ngũ Vực, giữ tỉ lệ 3:2");
// người chơi Nam Cương: khu đặt trên phần có cảnh của tranh vực riêng (SOLO_MAP)
const nc = SOLO_MAP["nam-cuong"]!.view;
ok(inside(nc, world), "bản đồ riêng Nam Cương nằm trong toạ độ Ngũ Vực (sương, máy quay dùng chung)");
const tms = areaRect("thanh-mao-son", "nam-cuong", "co-nguyet"), td = areaRect("thuong-doi", "nam-cuong", "co-nguyet"), tx = areaRect("tam-xoa", "nam-cuong", "co-nguyet");
ok([tms, td, tx].every((r) => inside(r, nc)), "khu Thanh Mao Sơn / thương đội / Tam Xoa nằm trong tranh Nam Cương");
const apart = (a: any, b: any) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
ok(apart(tms, td) && apart(td, tx) && apart(tms, tx), "tranh các khu không chồng nhau");
ok(inside({ x: villagePos(c)[0], y: villagePos(c)[1], w: 0, h: 0 }, tms), "sơn trại nằm trong tranh Thanh Mao Sơn");
const other: any = { ...c, regionId: "trung-chau", factionId: "tien-hac" };
ok(inside(areaRect("trung-chau", "trung-chau", "tien-hac"), REGION_RECT["trung-chau"]), "khu theo vực đặt ở cờ thế lực, trong tranh vực");
const p: any = newProgress(c);
const f0 = fogPoints(c, p);
const k0 = knownZones(p);
ok(k0.visited.size === 1 && k0.near.size > 0, "mới vào: một vùng đã tới, thấy lờ mờ vùng kề");
ok(f0.every((q) => q.r > 0 && q.a > 0 && q.a <= 1 && q.at[0] >= 0 && q.at[0] <= WORLD_W && q.at[1] >= 0 && q.at[1] <= WORLD_H), "điểm tan sương hợp lệ");
const next = [...k0.near][0];
const p1: any = { ...p, visitedZones: [...p.visitedZones, next] };
const k1 = knownZones(p1);
ok(k1.visited.has(next) && !k1.near.has(next) && fogPoints(c, p1).length >= f0.length, "tới vùng kề: tan sương rộng thêm");
const locked: any = { ...p, rank: 0 };
ok([...knownZones(locked).near].length <= k0.near.size, "vùng chưa đủ chuyển không tính là kề");
ok(fogPoints(other, newProgress(other) as any).length > 0, "thế lực vực khác vẫn có sương");

// địa danh nguyên tác trên bản đồ lớn
import { WORLD_SITES } from '../src/data/worldSites';
import { EXPLORE_ZONES, SITE_AREA, SITE_AT, ZONE_BY_ID, chapterRank } from '../src/data/exploreZones';
import { REGION_GATE_RANK, planTravel, roadGraph, siteLock, startTravel, travelBlock as roadBlock } from '../src/game/worldTravel';
// đi đường tốn thời gian thật (2026-12-16): khởi hành rồi tua đủ giờ cho tới nơi
import { journeySec, tickJourney } from '../src/game/journey';
import { clone, resourceWeights } from '../src/game/progression';
function arriveAll(c: any, s: any) { if (!s.travel) return s; const q: any = clone(s); tickJourney(c, q, journeySec(s.travel), resourceWeights(c)); return q; }
const commitTravel = (c: any, p: any, plan: any) => { const s = startTravel(c, p, plan); return s === p ? p : arriveAll(c, s); };
import { hexStep } from '../src/game/hexWalk';
import { loadSave } from '../src/game/save';
import { travelTo } from '../src/game/explore';
const ids = WORLD_SITES.map((s) => s[0]);
ok(ids.length >= 150 && new Set(ids).size === ids.length, 'đủ địa danh, không trùng id');
ok(ids.every((id) => !Object.entries(EXPLORE_ZONES).some(([k, zs]) => k !== SITE_AREA && zs.some((z) => z.id === id))), 'không trùng vùng cũ');
ok(WORLD_SITES.every(([, , , , , [x, y]]) => x > 0 && x < WORLD_W && y > 0 && y < WORLD_H), 'toạ độ nằm trong tranh Ngũ Vực');
const z0 = ZONE_BY_ID['vnc-khuong-son'];
ok(z0 && z0.src === 'nguyen-tac' && Object.keys(z0.gather).length > 0 && Object.keys(z0.beasts).length > 0, 'địa danh có bảng hái lượm, dã thú');
ok(chapterRank(1) === 1 && chapterRank(201) === 3 && chapterRank(2000) === 5, 'chuyển theo chương: 1 → 1, 201 → 3, 2000 → 5');
// bản đồ riêng: chỉ đi tới chỗ đã hết sương → coi như đã đi khắp vực, trừ Khương sơn
const explored = [...roadGraph(c).nodes.values()].filter((n) => n.region === c.regionId && n.id !== 'vnc-khuong-son').map((n) => n.id);
const p3: any = { ...newProgress(c), rank: 3, stamina: 100, visitedZones: explored };
ok(roadBlock(c, p3, 'vnc-khuong-son') === null, 'tam chuyển: tới được Khương sơn');
const plan: any = planTravel(c, { ...p3, stamina: 1000 }, 'vnc-khuong-son', 'bo', () => 1);
// bản đồ riêng đi theo ô (2026-12-22): bước lần lượt qua các ô đã xem trước, bỏ qua thú chặn đường
let t: any = { ...p3, stamina: 1000 };
for (const n of plan.cells) t = { ...hexStep(c, { ...t, soloBeasts: [], pendingEvent: null }, n, { goal: 'vnc-khuong-son', rand: () => 0.999 }).progress, pendingEvent: null };
ok(t.areaKey === SITE_AREA && t.exploreZone === 'vnc-khuong-son' && t.stamina === 1000 - plan.cost && t.visitedZones.includes('vnc-khuong-son'), 'đi đường tới nơi: đứng ở đó, tốn thể lực, tan sương');
ok(p3.areaKey !== SITE_AREA && p3.stamina === 100, 'bất biến: bản cũ không đổi');
ok(fogPoints(c, t).length > fogPoints(c, p3).length, 'tới địa danh: tan thêm sương');
ok(!!roadBlock(c, { ...p3, rank: 1 }, 'vnc-khuong-son'), '1 chuyển chưa vào được nơi chương 201');
ok(!!roadBlock(c, { ...p3, pendingEvent: { id: 'x', at: 0 } }, 'vnc-khuong-son') && !!roadBlock(c, { ...p3, injured: true }, 'vnc-khuong-son'), 'đang có sự kiện / trọng thương không đi được');
ok(/Vực bích/.test(siteLock(c, 4, 'vbn-lang-gia') ?? '') && siteLock(c, REGION_GATE_RANK, 'vbn-lang-gia') === null, 'vực khác: vực bích chặn tới 5 chuyển');
ok(siteLock({ regionId: 'bac-nguyen' } as any, 4, 'vbn-lang-gia') === null, 'người Bắc Nguyên vào vực nhà không bị vực bích');
const home = arriveAll(c, travelTo(c, { ...t, stamina: 100, activity: 'nghi' }, 'thanh-mao-son'));
ok(home.areaKey === 'thanh-mao-son', 'từ địa danh theo thương đội về núi nhà');
LS['ccn-save-v1'] = JSON.stringify({ version: 1, character: c, progress: t, lastSaved: Date.now() });
const back = loadSave();
ok(back?.progress.areaKey === SITE_AREA && back?.progress.exploreZone === 'vnc-khuong-son', 'lưu rồi nạp lại vẫn đứng ở địa danh');

// năm khu lớn thêm 2026-12-16: đường tới được, save cũ đứng ở địa danh nhỏ cũ chuyển sang cổng khu mới
import { MOVED_SITES } from '../src/data/exploreZones';
import { zoneLinks } from '../src/data/zoneLinks';
const NEW_AREAS = ['thuong-gia-thanh', 'nghia-thien', 'thiet-gia-thanh', 'ho-tien', 'vuong-dinh'];
ok(NEW_AREAS.every((k) => EXPLORE_ZONES[k]?.length && zoneLinks(k).every(([a, b]) => ZONE_BY_ID[a] && ZONE_BY_ID[b])), 'khu mới có vùng và đường nối hợp lệ');
ok(Object.keys(MOVED_SITES).every((id) => !SITE_AT[id]), 'địa danh nhỏ trùng khu mới đã bỏ khỏi bản đồ lớn');
const far: any = { ...p3, rank: 3, stamina: 5000 };
ok(!('why' in planTravel(c, far, 'tgt-cong-thanh', 'bo', () => 1)) && !('why' in planTravel(c, far, 'tgia-tram', 'bo', () => 1)), 'tam chuyển đi bộ tới được thành Thương gia, thành Thiết gia');
ok('why' in planTravel(c, far, 'ht-dong-hoa', 'bo', () => 1), 'Hồ Tiên (Trung Châu) còn bị vực bích chặn khi chưa ngũ chuyển');
LS['ccn-save-v1'] = JSON.stringify({ version: 1, character: c, progress: { ...t, areaKey: SITE_AREA, exploreZone: 'vnc-thiet-gia', visitedZones: ['vnc-thiet-gia', 'vnc-khuong-son'] }, lastSaved: Date.now() });
const moved = loadSave()?.progress;
ok(moved?.areaKey === 'thiet-gia-thanh' && moved?.exploreZone === 'tgia-tram' && moved?.visitedZones.includes('tgia-tram') && !moved?.visitedZones.includes('vnc-thiet-gia'), 'save cũ ở Thành Thiết gia (địa danh) chuyển sang cổng khu Thiết gia');
console.log(fail ? `${fail} LỖI` : "worldmap: qua hết");
if (fail) process.exit(1);
