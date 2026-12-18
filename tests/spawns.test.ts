const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, tick } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { SPAWN_ACT_STAMINA, SPAWN_CELL, SPAWN_CLUSTER_R, SPAWN_PATCH, BEAST_SLOT_MS, RING_CELL, SPAWN_NEAR, BEAST_PACK, ringBeasts, beastIntel, INTEL_SIMS, INTEL_WIN_EASY, itemIntel, regrows, REGROW_DIST, REGROW_LIMIT_TIER, SPAWN_REACH, SPAWN_WINDOW_MS, claimSpawn, regionSpawns, spawnAnchors, spawnRankOk, towns, SPAWN_TOWN_R, SPAWN_GAP, SPAWN_INSET, spawnBlock, visibleSpawns } from "../src/game/spawns";
import { ZONE_BY_ID, defaultZoneId } from "../src/data/exploreZones";
import { ENEMIES } from "../src/combat/battle";
import { encounterEnemy, eventBattle, resolveEvent } from "../src/game/explore";
import { goodRarity } from "../src/data/itemRarity";
import { SPOT_MIN, spotTarget, herePos, reachableNodes, roadGraph, soloClear, soloSees, soloSight, soloView, planSec, planTravel, startTravel, startVillageTrip, travelBlock, villageLegCost } from "../src/game/worldTravel";
import { SOLO_GUIDE_MAX, SOLO_MAP, SOLO_RING_FILL, SOLO_SIGHT, SOLO_WALK_MIN_SEC, SOLO_WALK_SEC_PER_PX } from "../src/data/worldMap";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = 10 * SPAWN_WINDOW_MS + 1000;

// ── sinh ──
const a = regionSpawns(c, T), b = regionSpawns(c, T + 60_000);
ok(a.length > 20 && JSON.stringify(a) === JSON.stringify(b), "cùng khung giờ: mọi người thấy cùng một bộ");
ok(JSON.stringify(regionSpawns(c, T + SPAWN_WINDOW_MS)) !== JSON.stringify(a), "khung mới: bộ mới");
ok(!spawnAnchors("nam-cuong").includes(defaultZoneId("thanh-mao-son")), "cổng khu (sơn trại) không có thú / Cổ");
ok(a.every((s) => ZONE_BY_ID[s.anchor] && s.kind !== "thu"), "dã thú không còn rải sẵn trên bản đồ");
ok(new Set(a.map((s) => s.id)).size === a.length, "id không trùng");
{
  const v = SOLO_MAP["nam-cuong"]!.view, g = roadGraph(c);
  ok(spawnAnchors("nam-cuong").filter((id) => Object.keys(ZONE_BY_ID[id].gather).length).every((id) => a.some((s) => s.anchor === id)), "chỗ có vật liệu nào cũng có ít nhất một món");
  for (const f of ["co-nguyet", "vo", "ba"]) {
    const all = regionSpawns({ ...c, factionId: f } as any, T);
    let g2 = Infinity;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) g2 = Math.min(g2, Math.hypot(all[i].at[0] - all[j].at[0], all[i].at[1] - all[j].at[1]));
    ok(g2 >= SPAWN_GAP - 0.5, `${f}: thú / vật phẩm không đè nhau (gần nhất cách ${g2.toFixed(1)}px)`);
    const vw = SOLO_MAP["nam-cuong"]!.view, edge = Math.min(...all.map((x) => Math.min(x.at[0] - vw.x, vw.x + vw.w - x.at[0], x.at[1] - vw.y, vw.y + vw.h - x.at[1])));
    ok(edge >= SPAWN_INSET - 0.5, `${f}: mọi món lùi vào trong viền (gần mép nhất ${edge.toFixed(0)}px)`);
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
  ok(gs.every((g) => g[0].kind === "co" ? g.length === 1 : g.length >= SPAWN_PATCH[0] && g.length <= SPAWN_PATCH[1]), "bãi 2–3 món, dã Cổ đi lẻ");
  const tw = towns(c), farTown = (g: typeof a) => g.every((x) => tw.every(([tx, ty]) => Math.hypot(x.at[0] - tx, x.at[1] - ty) > SPAWN_TOWN_R + 3));
  ok(gs.filter(farTown).every((g) => g.every((x) => Math.hypot(x.at[0] - ctr(g)[0], x.at[1] - ctr(g)[1]) <= SPAWN_CLUSTER_R + SPAWN_GAP)), "các con trong cụm quây quanh ổ (cụm sát thành bị đẩy ra rìa, nới cho khỏi đè)");
  const gf = gs.filter(farTown), cg = Math.min(...gf.flatMap((g, i) => gf.slice(i + 1).map((h) => Math.hypot(ctr(g)[0] - ctr(h)[0], ctr(g)[1] - ctr(h)[1]))));
  ok(cg >= SPAWN_CELL * 0.5 - 0.01, `giữa các cụm có khoảng trống (trừ cụm bị đẩy khỏi thành): hai cụm gần nhất cách ${cg.toFixed(0)}px`);
  ok(gs.length > 30 && gs.some((g) => g[0].kind === "vat"), `rải khắp vực: ${gs.length} cụm`);
  ok(a.every((s) => { const n = g.nodes.get(s.anchor)!.at; return Math.hypot(n[0] - s.at[0], n[1] - s.at[1]) <= SPAWN_REACH + SPAWN_CLUSTER_R + 0.01; }), "con nào cũng gắn với chỗ đứng săn / nhặt trong tầm (tính cả bán kính cụm)");
  // quanh nhà người mới (mọi thế lực) phải có thú / vật phẩm lấy được ngay, trong chỗ đã hết sương
for (const f of ["vo", "co-nguyet", "ba", "thiet"]) {
  const cf: any = { ...c, factionId: f }, q: any = { ...newProgress(cf), rank: 1 }, sv = soloSight(cf, q), rq = reachableNodes(cf, q);
  const n = soloView(cf, q, T).shown.filter((s) => s.kind === "thu" && rq.has(s.anchor) && spawnRankOk(q, s)).length;
  ok(n >= 1 && sv.points.length > 0, `${f}: mới vào đã có ${n} con thú quanh mình`);
}
ok(new Set(a.map((s) => s.anchor)).size > 30 && a.some((s) => s.kind === "vat"), "vật phẩm rải khắp nhiều chỗ");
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
const beast = soloView(c, p5, T).shown.find((x) => x.kind === "thu")!;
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
    const v = soloView(cc, q, T);
    return [...v.shown, ...v.hidden];
  };
  for (; steps < 1200; steps++) {
    const left = visibleSpawns(q, cc, T).filter((s) => reachableNodes(cc, q).has(s.anchor));
    if (!left.length) break;
    const v = shown(q), me = herePos(cc, q);
    if (!v.length) {
      // không có món / dấu vết gần: chạm chỗ trống trong vòng tầm nhìn, đi về phía món còn lại gần nhất
      const tg = left.sort((a, b) => Math.hypot(a.at[0] - me[0], a.at[1] - me[1]) - Math.hypot(b.at[0] - me[0], b.at[1] - me[1]))[0];
      const dd = Math.hypot(tg.at[0] - me[0], tg.at[1] - me[1]), k = Math.min(1, 90 / dd), at: [number, number] = [me[0] + (tg.at[0] - me[0]) * k, me[1] + (tg.at[1] - me[1]) * k];
      const to = spotTarget(cc, q, at), sp: any = to && planTravel(cc, { ...q, stamina: 100 }, to, "bo", () => 1, at, T);
      if (!sp || "why" in sp) { stuck = steps; break; }
      q = { ...q, exploreZone: sp.path[sp.path.length - 1], soloAt: sp.to, visitedZones: [...new Set([...q.visitedZones, sp.path[sp.path.length - 1]])] };
      continue;
    }
    const s = v.sort((a, b) => Math.hypot(a.at[0] - me[0], a.at[1] - me[1]) - Math.hypot(b.at[0] - me[0], b.at[1] - me[1]))[0];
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

// ── chỗ chưa tới không lộ thú / vật phẩm; vòng tầm nhìn luôn có chỗ đi (người chơi chốt 2026-12-18) ──
for (const f of ["vo", "co-nguyet"]) {
  const cc: any = { ...c, factionId: f };
  let q: any = { ...newProgress(cc), rank: 1, stamina: 100, activity: "nghi" }, bad = 0, noGoal = 0, steps = 0;
  for (; steps < 60; steps++) {
    // mỗi lần săn / nhặt tốn ít nhất một phút: thú bỏ đi, ra bầy mới theo lượt như khi chơi thật
    const tt = T + steps * 60_000;
    const v = soloView(cc, q, tt), me = herePos(cc, q);
    if (v.shown.some((s) => !soloClear(cc, q, s.at))) bad++;
    if (v.hidden.some((s) => soloClear(cc, q, s.at))) bad++;
    // có chỗ để đi: món / thú cách 40–100px, hoặc (góc đã săn hết trong lượt) chạm chỗ trống theo một trong bốn hướng
    const spot = ([[0, -90], [90, 0], [-90, 0], [0, 90]] as const).some(([dx, dy]) => spotTarget(cc, q, [me[0] + dx, me[1] + dy]));
    if (!v.shown.some((s) => { const d = Math.hypot(s.at[0] - me[0], s.at[1] - me[1]); return d > 40 && d <= 100; }) && !spot) noGoal++;
    // đi tới món gần nhất đang hiện (không phải dấu "?"), lấy nó
    const goal = v.shown.filter((s) => Math.hypot(s.at[0] - me[0], s.at[1] - me[1]) >= 3).sort((a, b) => Math.hypot(a.at[0] - me[0], a.at[1] - me[1]) - Math.hypot(b.at[0] - me[0], b.at[1] - me[1]))[0];
    if (!goal) break;
    const pl: any = planTravel(cc, { ...q, stamina: 100 }, goal.anchor, "bo", () => 1, goal.at, tt);
    if ("why" in pl) { bad++; break; }
    q = { ...q, exploreZone: pl.path[1], soloAt: pl.to, visitedZones: [...new Set([...q.visitedZones, pl.path[1]])] };
    if (pl.aim) continue;
    const there = soloView(cc, q, tt).shown.find((s) => s.id === goal.id);
    if (!there) { bad++; break; }
    const r: any = claimSpawn({ ...q, stamina: 100 }, there, tt);
    if (r.progress === q || /Phải tới/.test(r.message)) { bad++; break; }
    q = { ...q, spawnClaims: r.progress.spawnClaims };
  }
  ok(bad === 0, `${f}: món hiện đều ở chỗ tan sương, dấu "?" đều ngoài sương, tới món lẻ lấy được (${steps} bước)`);
  ok(noGoal === 0, `${f}: bước nào vòng tầm nhìn cũng có chỗ để đi tới`);
}

// ── dã thú tự sinh trong vòng tầm nhìn, mạnh yếu theo chuyển (người chơi chốt 2026-12-18) ──
{
  const vw = SOLO_MAP["nam-cuong"]!.view, R = SOLO_SIGHT.here.r * SOLO_RING_FILL, rankOf = (e: string) => ENEMIES.find((x) => x.id === e)!.rank;
  for (const rk of [1, 2, 3]) {
    const q: any = { ...newProgress(c), rank: rk }, anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(c, q).has(id));
    let n = 0, same = 0, over = 0, out = 0, noGoal = 0, centers = 0;
    for (let y = vw.y + 120; y < vw.y + vw.h - 120; y += 97) for (let x = vw.x + 120; x < vw.x + vw.w - 120; x += 97) {
      const bs = ringBeasts(c, q, T, [x, y], R, anc);
      centers++;
      if (!bs.some((b) => Math.hypot(b.at[0] - x, b.at[1] - y) > SPAWN_NEAR)) noGoal++;
      for (const b of bs) {
        n++;
        if (Math.hypot(b.at[0] - x, b.at[1] - y) > R + 0.01) out++;
        if (rankOf(b.def) > rk + 1 || !spawnRankOk(q, b)) over++;
        if (rankOf(b.def) === rk) same++;
      }
    }
    ok(n >= centers && out === 0 && over === 0, `${rk} chuyển: ${n} con ở ${centers} chỗ đứng, đều trong vòng, không con nào quá chuyển+1`);
    ok(noGoal === 0, `${rk} chuyển: chỗ nào vòng tầm nhìn cũng có thú để đi tới`);
    ok(same / n > 0.4, `${rk} chuyển: phần lớn thú ngang chuyển (${Math.round((100 * same) / n)}%)`);
  }
  const q: any = { ...newProgress(c), rank: 2 }, anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(c, q).has(id)), at: [number, number] = [vw.x + vw.w / 2, vw.y + vw.h / 2];
  const b0 = ringBeasts(c, q, T, at, R, anc), b1 = ringBeasts(c, q, T + 60_000, at, R, anc), b2 = ringBeasts(c, q, T + BEAST_SLOT_MS, at, R, anc);
  ok(JSON.stringify(b0) === JSON.stringify(b1) && JSON.stringify(b0) !== JSON.stringify(b2), "cùng lượt: thú đứng yên chỗ; qua lượt: ra thú mới");
  const stay: any = { ...q, stamina: 100, exploreZone: b0[0].anchor, soloAt: b0[0].at };
  ok(spawnBlock(stay, b0[0], T) === null && /bỏ đi/.test(spawnBlock(stay, b0[0], b0[0].until!) ?? ""), "tới kịp thì săn được; hết lượt thú bỏ đi");
  const taken: any = { ...q, spawnClaims: [{ id: b0[0].id, window: b0[0].window, at: T }] };
  ok(!ringBeasts(c, taken, T, at, R, anc).some((b) => b.id === b0[0].id), "săn rồi: không hiện lại trong lượt");
  ok(RING_CELL > 0 && b0.every((b) => b.until === (Math.floor(T / BEAST_SLOT_MS) + 1) * BEAST_SLOT_MS), "hạn bỏ đi đúng cuối lượt");
}

// ── nhặt xong vật liệu thường thì mọc lại gần đó; vật phẩm giới hạn thì không (người chơi chốt 2026-12-18) ──
{
  const q: any = { ...newProgress(c), rank: 5, stamina: 100 }, all = visibleSpawns(q, c, T);
  const com = all.find((s) => regrows(s))!, lim = all.find((s) => s.kind === "co" || (s.kind === "vat" && goodRarity("mat", s.def) >= REGROW_LIMIT_TIER));
  const r1: any = claimSpawn({ ...q, exploreZone: com.anchor }, com, T, () => 0);
  const kid = visibleSpawns(r1.progress, c, T).find((s) => s.id === `${com.id}+`);
  const d = kid && Math.hypot(kid.at[0] - com.at[0], kid.at[1] - com.at[1]);
  ok(!!kid && kid.def === com.def && d! >= REGROW_DIST[0] - 0.01 && d! <= REGROW_DIST[1] + 0.01, `vật liệu thường: nhặt xong mọc lại cách ${d?.toFixed(0)}px`);
  ok(/mọc thêm/.test(r1.message) && JSON.stringify(visibleSpawns(r1.progress, c, T + 60_000).find((s) => s.id === kid!.id)) === JSON.stringify(kid), "báo mọc thêm; chỗ mọc cố định, mọi máy như nhau");
  const r2: any = claimSpawn({ ...r1.progress, exploreZone: kid!.anchor, soloAt: kid!.at }, kid!, T, () => 0);
  ok(r2.progress.spawnClaims.length === 2 && visibleSpawns(r2.progress, c, T).some((s) => s.id === `${com.id}++`), "món mọc lại nhặt xong lại mọc tiếp");
  ok(!visibleSpawns(r1.progress, c, T + SPAWN_WINDOW_MS).some((s) => s.id.startsWith(com.id)), "qua khung giờ: món mọc lại cũng tan");
  if (lim) {
    const r3: any = claimSpawn({ ...q, exploreZone: lim.anchor }, lim, T, () => 0);
    ok(!visibleSpawns(r3.progress, c, T).some((s) => s.id === `${lim.id}+`) && !/mọc thêm/.test(r3.message), `vật phẩm giới hạn (${lim.kind}) không mọc lại`);
  } else ok(false, "có vật phẩm giới hạn để thử");
}

// ── con lẻ hoặc cả bầy; săn bầy là đánh cả bầy (người chơi chốt 2026-12-18) ──
{
  const vw = SOLO_MAP["nam-cuong"]!.view, R = SOLO_SIGHT.here.r * SOLO_RING_FILL, q: any = { ...newProgress(c), rank: 1, stamina: 100 };
  const anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(c, q).has(id)), all: any[] = [];
  for (let y = vw.y + 120; y < vw.y + vw.h - 120; y += 97) for (let x = vw.x + 120; x < vw.x + vw.w - 120; x += 97) all.push(...ringBeasts(c, q, T, [x, y], R, anc));
  const packs = all.filter((b) => b.pack), lone = all.filter((b) => !b.pack);
  ok(packs.length > 0 && lone.length > 0 && packs.every((b) => b.pack + 1 >= BEAST_PACK[0] && b.pack + 1 <= BEAST_PACK[1]), `có cả con lẻ (${lone.length}) lẫn bầy (${packs.length}), bầy 2–4 con`);
  const pk = packs[0], r: any = claimSpawn({ ...q, exploreZone: pk.anchor, soloAt: pk.at }, pk, T);
  ok(r.progress.pendingEvent?.enemyId === pk.def && r.progress.pendingEvent?.pack === pk.pack && /Bầy/.test(r.message), "săn bầy: mở một trận với cả bầy");
  const one = ENEMIES.find((e) => e.id === pk.def)!, grp = encounterEnemy({ enemyId: pk.def, pack: pk.pack });
  ok(grp.rank === one.rank && grp.hp > one.hp && grp.pack?.size === pk.pack, `bầy giữ chuyển của loài, máu gộp (${one.hp} → ${grp.hp})`);
  ok(eventBattle(r.progress, "danh")?.pack?.size === pk.pack && eventBattle(r.progress, "thu-phuc") === null, "đánh được cả bầy; không nô dịch giữa bầy");
  const ln = lone[0], r2: any = claimSpawn({ ...q, exploreZone: ln.anchor, soloAt: ln.at }, ln, T);
  ok(r2.progress.pendingEvent?.pack === undefined, "con lẻ: đánh một con");
  ok(beastIntel(c, q, pk.def, pk.pack)!.enemy.hp === grp.hp && /^Bầy/.test(beastIntel(c, q, pk.def, pk.pack)!.enemy.name), "thẻ rê chuột: chỉ số cả bầy");
}

// ── hạ cả bầy: mỗi con đều tính vào nhiệm vụ, đếm thú (người chơi chốt 2026-12-18) ──
{
  const q0: any = { ...newProgress(c), rank: 1, stamina: 100, pendingEvent: { id: "da-thu", at: T, enemyId: "tho-nui", pack: 2 } };
  q0.quests = { ...q0.quests, board: [{ uid: "q1", kind: "san-thu", target: "tho-nui", n: 10, progress: 0, accepted: true }] };
  const r: any = resolveEvent(c, q0, "danh", () => 0.5);
  ok(r.progress.beastLore["tho-nui"] === 3 && r.progress.quests.board[0].progress === 3, `bầy 3 thỏ núi: nhiệm vụ +3, đếm thú +3 (${r.progress.quests.board[0].progress}, ${r.message.slice(0, 40)})`);
  const one: any = resolveEvent(c, { ...q0, pendingEvent: { id: "da-thu", at: T, enemyId: "tho-nui" } }, "danh", () => 0.5);
  ok(one.progress.quests.board[0].progress === 1, "con lẻ: +1");
}

// ── chết khi thám hiểm: hồn phách bị kéo về sơn trại (người chơi chốt 2026-12-18) ──
{
  const far = [...reachableNodes(c, { ...newProgress(c), rank: 1 } as any)].find((id) => id !== defaultZoneId(newProgress(c).areaKey))!;
  const q0: any = { ...newProgress(c), rank: 1, hp: 1, exploreZone: far, soloAt: [123, 456], pendingEvent: { id: "da-thu", at: T, enemyId: "gau-nui", pack: 3 } };
  const r: any = resolveEvent(c, q0, "danh", () => 0.5);
  const home = newProgress(c);
  ok(r.progress.lastDeath && r.progress.areaKey === home.areaKey && r.progress.exploreZone === defaultZoneId(home.areaKey)
    && r.progress.soloAt === null && r.progress.villageArrived === true && !r.progress.pendingEvent, `chết: về sơn trại, đứng ở cổng trại (${r.progress.exploreZone}, ${r.message.slice(0, 30)})`);
}

// ── rê chuột lên thú: mạnh / yếu so với mình, gợi ý đối phó ──
{
  const q: any = { ...newProgress(c), rank: 2 };
  const lo = beastIntel(c, q, "tho-nui")!, eq = beastIntel(c, q, "gau-nui")!, hi = ENEMIES.find((e) => e.rank === 3) && beastIntel(c, q, ENEMIES.find((e) => e.rank === 3)!.id)!;
  ok(lo.tier === "yeu" && lo.wins >= INTEL_SIMS * INTEL_WIN_EASY && (!hi || hi.tier === "manh"), "xếp theo trận đánh thử: thỏ núi yếu hơn, thú 3 chuyển mạnh hơn tân thủ");
  ok(eq.tier === "manh" && eq.label.includes(`0/${INTEL_SIMS}`), "gấu núi cùng chuyển nhưng tay không đánh thua: nhãn mạnh hơn, không chỉ so chuyển");
  ok(beastIntel(c, q, "da-lang", 3)!.wins <= beastIntel(c, q, "da-lang")!.wins && beastIntel(c, q, "da-lang", 3)!.tier === "manh", "cả bầy khó hơn một con");
  ok(beastIntel(c, q, "huou-nui")!.wins === beastIntel(c, q, "huou-nui")!.wins, "nhãn ổn định (seed cố định), không nhảy mỗi lần vẽ");
  ok(lo.tips.some((t) => /Nhanh hơn/.test(t)) && eq.tips.some((t) => /Chậm hơn/.test(t)), "gợi ý theo tốc độ (thỏ núi nhanh, gấu núi chậm)");
  ok(beastIntel(c, q, "khong-co") === null, "thú lạ: không đoán");
}

// ── rê chuột lên vật liệu / dã Cổ: bậc hiếm, đang có, mọc lại không ──
{
  const q: any = { ...newProgress(c), rank: 5 }, all = visibleSpawns(q, c, T), m = all.find((x) => regrows(x))!, co = all.find((x) => x.kind === "co");
  const im = itemIntel({ ...q, materials: { [m.def]: 3 } }, m)!;
  ok(im.have === 3 && im.regrow && im.tier < REGROW_LIMIT_TIER && im.tierLabel.length > 0 && im.uses.length <= im.useCount, "vật liệu thường: đang có 3, mọc lại");
  ok(!co || (itemIntel(q, co)!.regrow === false && /chuyển/.test(itemIntel(q, co)!.note ?? "")), "dã Cổ: giới hạn, ghi chuyển");
  ok(itemIntel(q, { ...m, kind: "thu" }) === null, "thú: không dùng thẻ vật liệu");
}

// ── chạm chỗ trống trong vòng tầm nhìn để đi tới: hướng nào cũng đi được, không bao giờ bí (người chơi chốt 2026-12-18) ──
{
  let q: any = { ...newProgress(c), rank: 1, stamina: 100, activity: "nghi" }, bad = 0;
  // cứ đi thẳng lên phía trên (bắc) từng đoạn trong vòng tầm nhìn, mỗi đoạn đều đi được tới khi chạm viền tranh
  const top = SOLO_MAP["nam-cuong"]!.view.y + 60;
  for (let i = 0; i < 30 && herePos(c, q)[1] - 90 > top; i++) {
    const me = herePos(c, q), at: [number, number] = [me[0], me[1] - 90], to = spotTarget(c, q, at);
    if (!to) { bad++; break; }
    const pl: any = planTravel(c, { ...q, stamina: 100 }, to, "bo", () => 1, at);
    if ("why" in pl || pl.aim) { bad++; break; }
    q = { ...q, exploreZone: pl.path[pl.path.length - 1], soloAt: pl.to, visitedZones: [...new Set([...q.visitedZones, pl.path[pl.path.length - 1]])] };
  }
  ok(bad === 0 && herePos(c, q)[1] - 90 <= top, "chạm chỗ trống: đi thẳng lên bắc từng đoạn tới sát viền, không lần nào bí");
  const me = herePos(c, q);
  ok(spotTarget(c, q, [me[0] + 200, me[1]]) === null && spotTarget(c, q, [me[0] + SPOT_MIN / 2, me[1]]) === null, "ngoài vòng tầm nhìn hoặc sát chỗ đứng: không đi");
  const hid = soloView(c, q, T).hidden;
  ok(hid.every((s) => Math.hypot(s.at[0] - me[0], s.at[1] - me[1]) <= SOLO_GUIDE_MAX), "dấu vết trong sương chỉ ở gần người");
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
  const v = startVillageTrip(c, { ...p0, soloAt: [1, 2] } as any);
  ok(v.villageArrived && !v.travel && v.soloAt === null && v.stamina === p0.stamina, "vào trại ngay, không đếm thời gian");
}
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.spawnClaims; delete old.progress.soloAt;
LS["ccn-save-v1"] = JSON.stringify(old);
ok(Array.isArray(loadSave()!.progress.spawnClaims) && loadSave()!.progress.soloAt === null, "save cũ: có mặc định spawnClaims, soloAt");

if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("spawns: qua hết");
