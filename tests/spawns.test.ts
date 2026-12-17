const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, tick } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { SPAWN_ACT_STAMINA, SPAWN_CELL, SPAWN_CLUSTER_R, SPAWN_PACK, SPAWN_PATCH, SPAWN_REACH, SPAWN_WINDOW_MS, claimSpawn, regionSpawns, spawnAnchors, spawnRankOk, towns, SPAWN_TOWN_R, SPAWN_GAP, SPAWN_INSET, spawnBlock, visibleSpawns } from "../src/game/spawns";
import { ZONE_BY_ID, defaultZoneId } from "../src/data/exploreZones";
import { herePos, reachableNodes, roadGraph, soloGuide, soloSees, soloSight, planSec, planTravel, startTravel, startVillageTrip, travelBlock, villageLegCost } from "../src/game/worldTravel";
import { SOLO_MAP, SOLO_WALK_MIN_SEC, SOLO_WALK_SEC_PER_PX } from "../src/data/worldMap";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = 10 * SPAWN_WINDOW_MS + 1000;

// ── sinh ──
const a = regionSpawns(c, T), b = regionSpawns(c, T + 60_000);
ok(a.length > 20 && JSON.stringify(a) === JSON.stringify(b), "cùng khung giờ: mọi người thấy cùng một bộ");
ok(JSON.stringify(regionSpawns(c, T + SPAWN_WINDOW_MS)) !== JSON.stringify(a), "khung mới: bộ mới");
ok(!spawnAnchors("nam-cuong").includes(defaultZoneId("thanh-mao-son")), "cổng khu (sơn trại) không có thú / Cổ");
ok(a.every((s) => ZONE_BY_ID[s.anchor] && (s.kind !== "thu" || ZONE_BY_ID[s.anchor].beasts[s.def])), "thú lấy từ bảng của chỗ đó");
ok(new Set(a.map((s) => s.id)).size === a.length, "id không trùng");
{
  const v = SOLO_MAP["nam-cuong"]!.view, g = roadGraph(c);
  ok(spawnAnchors("nam-cuong").every((id) => a.some((s) => s.anchor === id)), "chỗ nào cũng có ít nhất một món");
  for (const f of ["co-nguyet", "vo", "ba"]) {
    const all = regionSpawns({ ...c, factionId: f } as any, T);
    let g2 = Infinity;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) g2 = Math.min(g2, Math.hypot(all[i].at[0] - all[j].at[0], all[i].at[1] - all[j].at[1]));
    ok(g2 >= SPAWN_GAP - 0.5, `${f}: thú / vật phẩm không đè nhau (gần nhất cách ${g2.toFixed(1)}px)`);
    const vw = SOLO_MAP["nam-cuong"]!.view, edge = Math.min(...all.map((x) => Math.min(x.at[0] - vw.x, vw.x + vw.w - x.at[0], x.at[1] - vw.y, vw.y + vw.h - x.at[1])));
    ok(edge >= SPAWN_INSET - 0.5, `${f}: mọi món lùi vào trong viền (gần mép nhất ${edge.toFixed(0)}px)`);
    // lấp đầy: mọi điểm trong vạch lùi vào (trừ trong thành) đều có món trong vòng 70px
    const tf = towns({ ...c, factionId: f } as any); let gaps = 0;
    for (let y = vw.y + SPAWN_INSET; y < vw.y + vw.h - SPAWN_INSET; y += 60) for (let x = vw.x + SPAWN_INSET; x < vw.x + vw.w - SPAWN_INSET; x += 60) {
      if (tf.some(([tx, ty]) => Math.hypot(x - tx, y - ty) < SPAWN_TOWN_R)) continue;
      if (Math.min(...all.map((s) => Math.hypot(s.at[0] - x, s.at[1] - y))) > 70) gaps++;
    }
    ok(gaps === 0, `${f}: không còn chỗ trống trên bản đồ (${gaps} điểm trống)`);
  }
  for (const f of ["co-nguyet", "vo", "thiet"]) {
    const cf: any = { ...c, factionId: f }, t = towns(cf), bs = regionSpawns(cf, T);
    const inside = bs.filter((s) => t.some(([x, y]) => Math.hypot(s.at[0] - x, s.at[1] - y) < SPAWN_TOWN_R * 0.95));
    ok(inside.length === 0 && bs.length > 100, `${f}: không thú / vật phẩm nào trong thành / trại (${bs.length} món, ${inside.length} trong thành)`);
  }
  // bầy và bãi: cùng ô lưới là một cụm, cùng loài / cùng món, cùng chỗ; giữa các cụm có khoảng trống
  const groups = new Map<string, typeof a>();
  for (const x of a.filter((s) => !/:o\d*:/.test(s.id))) { const key = x.id.split(":")[1].split("-").slice(0, 2).join("-"); groups.set(key, [...(groups.get(key) ?? []), x]); }
  const gs = [...groups.values()], ctr = (g: typeof a) => [g.reduce((t, x) => t + x.at[0], 0) / g.length, g.reduce((t, x) => t + x.at[1], 0) / g.length];
  ok(gs.every((g) => new Set(g.map((x) => x.def + x.kind + x.anchor)).size === 1), "mỗi cụm cùng một loài / một món, cùng một chỗ (theo bảng của chỗ đó)");
  ok(gs.every((g) => g[0].kind === "thu" ? g.length >= SPAWN_PACK[0] && g.length <= SPAWN_PACK[1] : g[0].kind === "co" ? g.length === 1 : g.length >= SPAWN_PATCH[0] && g.length <= SPAWN_PATCH[1]), "bầy 2–4 con, bãi 2–3 món, dã Cổ đi lẻ");
  const tw = towns(c), farTown = (g: typeof a) => g.every((x) => tw.every(([tx, ty]) => Math.hypot(x.at[0] - tx, x.at[1] - ty) > SPAWN_TOWN_R + 3));
  ok(gs.filter(farTown).every((g) => g.every((x) => Math.hypot(x.at[0] - ctr(g)[0], x.at[1] - ctr(g)[1]) <= SPAWN_CLUSTER_R + SPAWN_GAP)), "các con trong cụm quây quanh ổ (cụm sát thành bị đẩy ra rìa, nới cho khỏi đè)");
  const gf = gs.filter(farTown), cg = Math.min(...gf.flatMap((g, i) => gf.slice(i + 1).map((h) => Math.hypot(ctr(g)[0] - ctr(h)[0], ctr(g)[1] - ctr(h)[1]))));
  ok(cg >= SPAWN_CELL * 0.5 - 0.01, `giữa các cụm có khoảng trống (trừ cụm bị đẩy khỏi thành): hai cụm gần nhất cách ${cg.toFixed(0)}px`);
  { // vùng cao chuyển có bầy thú 1 chuyển, gắn vào chỗ 1 chuyển nên người mới đi tới và săn được
    const q1: any = { ...newProgress(c), rank: 1 }, weak = a.filter((s) => /:w/.test(s.id));
    ok(weak.length > 20 && weak.every((s) => s.kind === "thu" && spawnRankOk(q1, s) && reachableNodes(c, q1).has(s.anchor)), `vùng cao chuyển có thú 1 chuyển (${weak.length} con), người 1 chuyển săn được`);
  }
  ok(gs.length > 30 && gs.some((g) => g[0].kind === "thu") && gs.some((g) => g[0].kind === "vat"), `rải khắp vực: ${gs.length} cụm`);
  ok(a.filter((s) => !/:w/.test(s.id)).every((s) => { const n = g.nodes.get(s.anchor)!.at; return Math.hypot(n[0] - s.at[0], n[1] - s.at[1]) <= SPAWN_REACH + SPAWN_CLUSTER_R + 0.01; }), "con nào cũng gắn với chỗ đứng săn / nhặt trong tầm (tính cả bán kính cụm)");
  // quanh nhà người mới (mọi thế lực) phải có thú / vật phẩm lấy được ngay, trong chỗ đã hết sương
for (const f of ["vo", "co-nguyet", "ba", "thiet"]) {
  const cf: any = { ...c, factionId: f }, q: any = { ...newProgress(cf), rank: 1 }, sv = soloSight(cf, q), rq = reachableNodes(cf, q);
  const n = regionSpawns(cf, T).filter((s) => spawnRankOk(q, s) && rq.has(s.anchor) && (sv.seen.has(s.anchor) || s.anchor === q.exploreZone)).length;
  ok(n >= 2, `${f}: mới vào đã có ${n} con quanh nhà`);
}
ok(new Set(a.map((s) => s.anchor)).size > 30 && a.some((s) => s.kind === "thu") && a.some((s) => s.kind !== "thu"), "rải khắp nhiều chỗ, có cả thú lẫn vật phẩm");
}

// ── khoá theo chuyển ──
const p1: any = { ...newProgress(c), rank: 1 };
const p5: any = { ...newProgress(c), rank: 5 };
ok(visibleSpawns(p1, c, T).length < visibleSpawns(p5, c, T).length, "chuyển thấp thấy ít hơn");
ok(visibleSpawns(p1, c, T).every((s) => (ZONE_BY_ID[s.anchor].minRank ?? 1) <= 1), "chỉ thấy chỗ đủ chuyển");

const reach1 = reachableNodes(c, p1), reach5 = reachableNodes(c, p5);
ok(reach1.size > 3 && reach1.size < reach5.size && [...reach1].every((id) => (ZONE_BY_ID[id]?.minRank ?? 1) <= 1), "nhất chuyển: chỉ tới được chỗ nhất chuyển, có đường");
ok(visibleSpawns(p1, c, T).some((s) => reach1.has(s.anchor)), "nhất chuyển vẫn có thú / Cổ để đi lấy");

// ── lấy ──
const s = visibleSpawns(p5, c, T).find((x) => x.kind !== "thu")!;
const away = { ...p5, stamina: 100 };
ok(/Phải tới/.test(spawnBlock(away, s, T) ?? ""), "chưa tới nơi: không lấy được");
const here: any = { ...p5, stamina: 100, exploreZone: s.anchor, areaKey: "x" };
const r = claimSpawn(here, s, T, () => 0);
ok(r.progress.stamina === 100 - SPAWN_ACT_STAMINA && r.progress.spawnClaims.some((k: any) => k.id === s.id && k.at === T), "lấy được: trừ thể lực, có bản ghi người lấy và giờ");
ok(here.spawnClaims.length === 0 && here.stamina === 100, "bất biến: bản cũ không đổi");
ok(claimSpawn(r.progress, s, T).progress === r.progress && !visibleSpawns(r.progress, c, T).some((x) => x.id === s.id), "lấy rồi: không lấy lại, hết hiện");
ok(/thể lực/.test(spawnBlock({ ...here, stamina: SPAWN_ACT_STAMINA - 1 }, s, T) ?? ""), "thiếu thể lực: không lấy");
ok(/khung giờ mới/.test(spawnBlock(here, s, T + SPAWN_WINDOW_MS) ?? ""), "qua khung: tan mất");
const beast = visibleSpawns(p5, c, T).find((x) => x.kind === "thu")!;
const rb = claimSpawn({ ...p5, stamina: 100, exploreZone: beast.anchor } as any, beast, T);
ok(rb.progress.pendingEvent?.id === "da-thu" && rb.progress.pendingEvent?.enemyId === beast.def, "thú: mở trận như khi thám hiểm gặp");
const later = claimSpawn({ ...r.progress, exploreZone: beast.anchor } as any, { ...beast }, T).progress;
ok(later.spawnClaims.length === 2, "nhiều lần lấy trong cùng khung đều giữ bản ghi");

// ── tầm nhìn nhỏ (bản đồ riêng) ──
for (const rk of [1, 3]) {
  const q: any = { ...newProgress(c), rank: rk }, v = soloSight(c, q), rq = reachableNodes(c, q);
  const near = [...v.seen].filter((id) => !q.visitedZones.includes(id) && id !== q.exploreZone);
  ok(near.length > 0 && near.every((id) => rq.has(id)), `${rk} chuyển: mới vào đã thấy lối đi tiếp, chỗ hé ra đều tới được`);
  ok(v.seen.size < roadGraph(c).nodes.size / 4, `${rk} chuyển: chỉ thấy quanh mình, không lộ cả bản đồ`);
  // đi lần lượt tới chỗ hé ra: cuối cùng mở hết mọi chỗ đi tới được, không chỗ nào kẹt trong sương
  let w = q;
  for (let i = 0; i < 400; i++) {
    const nx = [...soloSight(c, w).seen].find((id) => !w.visitedZones.includes(id));
    if (!nx) break;
    w = { ...w, exploreZone: nx, visitedZones: [...w.visitedZones, nx] };
  }
  const sp = new Set(spawnAnchors("nam-cuong"));
  ok([...rq].filter((id) => sp.has(id)).every((id) => soloSight(c, w).seen.has(id)), `${rk} chuyển: đi dần sẽ tới và tan sương mọi chỗ có thú / vật phẩm`);
}
{
  const q: any = { ...newProgress(c), rank: 1, stamina: 400 }, v = soloSight(c, q);
  const far = [...reachableNodes(c, q)].find((id) => !v.seen.has(id))!, nb = [...v.seen].find((id) => id !== q.exploreZone && !q.visitedZones.includes(id))!;
  ok(/sương/.test(travelBlock(c, q, far) ?? ""), "chỗ còn trong sương: chưa đi tới được");
  const pl: any = planTravel(c, q, nb, "bo", () => 1);
  ok(pl.path?.length === 2 && pl.cost > 0, "chỗ đã thấy: đi thẳng một mạch, vẫn tốn thể lực");
  // thời gian theo đúng quãng đường: hai chỗ xa gần khác nhau thì thời gian tỉ lệ khoảng cách
  const g = roadGraph(c), at0 = g.nodes.get(q.exploreZone)!.at, dd = (id: string) => Math.hypot(g.nodes.get(id)!.at[0] - at0[0], g.nodes.get(id)!.at[1] - at0[1]);
  const two = [...v.seen].filter((id) => id !== q.exploreZone && !travelBlock(c, q, id)).sort((x, y) => dd(x) - dd(y));
  const [n1, n2] = [two[0], two[two.length - 1]], s1 = planSec(c, q, planTravel(c, q, n1, "bo", () => 1) as any), s2 = planSec(c, q, planTravel(c, q, n2, "bo", () => 1) as any);
  ok(dd(n2) > dd(n1) * 1.3 && s2 > s1 && Math.abs(s2 - Math.max(SOLO_WALK_MIN_SEC, Math.round(dd(n2) * SOLO_WALK_SEC_PER_PX))) <= 1, `thời gian theo khoảng cách: ${Math.round(dd(n1))}px ${s1}s, ${Math.round(dd(n2))}px ${s2}s`);
  const go = startTravel(c, q, planTravel(c, q, n2, "bo", () => 1) as any);
  ok(go.travel!.legSec[0] === s2, "khởi hành: thời gian đúng như xem trước");
}
ok(spawnAnchors("nam-cuong").filter((id) => !soloSight(c, { ...newProgress(c), rank: 1 } as any).seen.has(id)).length > 0, "thú / vật phẩm trong sương bị che");

// ── đi tới đúng hình (bản đồ riêng) ──
{
  const q: any = { ...newProgress(c), rank: 1, stamina: 400, activity: "nghi" }, v = soloSight(c, q), rq = reachableNodes(c, q);
  const tg = regionSpawns(c, T).find((s) => s.kind === "vat" && s.anchor !== q.exploreZone && v.seen.has(s.anchor) && rq.has(s.anchor))!;
  const pl: any = planTravel(c, q, tg.anchor, "bo", () => 1, tg.at);
  ok(!("why" in pl) && pl.to === tg.at, "chạm hình: lên kế hoạch tới đúng chỗ hình");
  const go = startTravel(c, q, pl);
  ok(go.travel!.to === tg.at && go.travel!.legSec[0] === planSec(c, q, pl), "khởi hành tới hình: thời gian khớp xem trước");
  const there: any = { ...go, travel: null, exploreZone: tg.anchor, soloAt: tg.at };
  ok(herePos(c, there) === tg.at && spawnBlock(there, tg, T) === null, "tới nơi: đứng ngay hình, nhặt được");
  const far = regionSpawns(c, T).find((s) => s.anchor === tg.anchor && Math.hypot(s.at[0] - tg.at[0], s.at[1] - tg.at[1]) > 60);
  ok(!far || /Phải tới/.test(spawnBlock(there, far, T) ?? ""), "món cùng chỗ nhưng xa hình đang đứng: phải đi tới");
  const back: any = planTravel(c, there, tg.anchor, "bo", () => 1);
  ok(!("why" in back) && back.cost >= 1, "đứng ở hình: vẫn đi về chỗ được, tính quãng từ hình");
}

// ── tầm nhìn đi theo người: tới gần là thấy ──
{
  const q: any = { ...newProgress(c), rank: 5, stamina: 400, activity: "nghi" }, all = regionSpawns(c, T);
  const v0 = soloSight(c, q), hid = all.find((s) => !v0.seen.has(s.anchor) && s.anchor !== q.exploreZone && spawnRankOk(q, s))!;
  const near: any = { ...q, soloAt: [hid.at[0] + 50, hid.at[1]] };
  ok(!soloSees(c, q, hid.anchor, hid.at) && soloSees(c, near, hid.anchor, hid.at), "món ở xa còn ẩn; đứng cách 50px là thấy");
  ok(!/sương/.test(travelBlock(c, near, hid.anchor, hid.at) ?? ""), "thấy rồi thì đi tới được");
  ok(soloSight(c, near).points.some((x) => Math.hypot(x.at[0] - near.soloAt[0], x.at[1] - near.soloAt[1]) < 1), "quanh chỗ đang đứng tan sương");
}

// ── không bao giờ kẹt: đi tới món gần nhất đang thấy, vét sạch quanh đó, lặp lại; bước nào cũng còn món để đi (tới khi hết món lấy được) ──
for (const f of ["vo", "co-nguyet"]) {
  const cc: any = { ...c, factionId: f };
  let q: any = { ...newProgress(cc), rank: 1, stamina: 100, activity: "nghi" }, stuck = -1, steps = 0, parts = 0;
  const shown = (q: any) => {
    const reach = reachableNodes(cc, q), guide = new Set(soloGuide(cc, q, T).map((s) => s.id));
    return visibleSpawns(q, cc, T).filter((s) => reach.has(s.anchor) && (guide.has(s.id) || soloSees(cc, q, s.anchor, s.at)));
  };
  for (; steps < 400; steps++) {
    const left = visibleSpawns(q, cc, T).filter((s) => reachableNodes(cc, q).has(s.anchor));
    if (!left.length) break;
    const v = shown(q);
    if (!v.length) { stuck = steps; break; }
    const me = herePos(cc, q), s = v.sort((a, b) => Math.hypot(a.at[0] - me[0], a.at[1] - me[1]) - Math.hypot(b.at[0] - me[0], b.at[1] - me[1]))[0];
    if (/sương/.test(travelBlock(cc, q, s.anchor, s.at, T) ?? "")) { stuck = steps; break; }
    const pl: any = planTravel(cc, { ...q, stamina: 100 }, s.anchor, "bo", () => 1, s.at, T); // nghỉ đầy thể lực rồi đi (tối đa 100)
    if ("why" in pl) { stuck = steps; break; }
    if (pl.aim) parts++;
    q = { ...q, exploreZone: pl.path[1], soloAt: pl.to, visitedZones: [...new Set([...q.visitedZones, pl.path[1]])] };
    if (pl.aim) continue;
    // dọn sạch mọi món đang thấy quanh chỗ mới tới (kiểu người chơi vét hết rồi mới đi)
    const clear = shown(q).filter((x) => Math.hypot(x.at[0] - s.at[0], x.at[1] - s.at[1]) <= 150);
    q.spawnClaims = [...q.spawnClaims, ...clear.map((x) => ({ id: x.id, window: x.window, at: T }))];
  }
  ok(stuck < 0, `${f}: đi ${steps} chuyến (${parts} chuyến đi một đoạn), không lần nào hết chỗ đi${stuck >= 0 ? ` (kẹt ở bước ${stuck})` : ""}`);
}

// ── thể lực không đủ tới đích: đi một đoạn về phía đó ──
{
  const q: any = { ...newProgress(c), rank: 5, stamina: 5, activity: "nghi", visitedZones: reachableNodes({ ...c } as any, { ...newProgress(c), rank: 5 } as any) && [...roadGraph(c).nodes.keys()] };
  const me = herePos(c, q), far = visibleSpawns(q, c, T).filter((s) => reachableNodes(c, q).has(s.anchor)).sort((a, b) => Math.hypot(b.at[0] - me[0], b.at[1] - me[1]) - Math.hypot(a.at[0] - me[0], a.at[1] - me[1]))[0];
  const pl: any = planTravel(c, q, far.anchor, "bo", () => 1, far.at);
  ok(!("why" in pl) && pl.aim?.id === far.anchor && pl.cost === 5, "không đủ thể lực: vẫn đi một đoạn, dùng hết 5 thể lực");
  const d0 = Math.hypot(far.at[0] - me[0], far.at[1] - me[1]), d1 = Math.hypot(far.at[0] - pl.to[0], far.at[1] - pl.to[1]);
  ok(d1 < d0 && d1 > 0, `đi một đoạn: lại gần đích (${Math.round(d0)} → ${Math.round(d1)}px)`);
  const go: any = startTravel(c, q, pl);
  ok(go.travel && go.stamina === 0, "khởi hành: trừ đúng thể lực đang có, không âm");
  ok("why" in planTravel(c, { ...q, stamina: 0 }, far.anchor, "bo", () => 1, far.at), "hết sạch thể lực: không đi được");
}

// ── save cũ ──
{ // bản đồ riêng: đứng ở cửa trại thì vào trại ngay, không tốn thể lực
  const p0 = { ...newProgress(c), areaKey: "thanh-mao-son", exploreZone: defaultZoneId("thanh-mao-son") };
  ok(villageLegCost(c) === 0, "vào trại không tốn thể lực");
  const v = tick(c, startVillageTrip(c, p0), 1);
  ok(v.villageArrived && v.stamina === p0.stamina, "vào trại ngay sau một nhịp");
}
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.spawnClaims; delete old.progress.soloAt;
LS["ccn-save-v1"] = JSON.stringify(old);
ok(Array.isArray(loadSave()!.progress.spawnClaims) && loadSave()!.progress.soloAt === null, "save cũ: có mặc định spawnClaims, soloAt");

if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("spawns: qua hết");
