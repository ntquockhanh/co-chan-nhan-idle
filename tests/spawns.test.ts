const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, tick } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { hexAt, hexGrid } from "../src/game/hexMap";
import { hexStep } from "../src/game/hexWalk";
import { SPAWN_ACT_STAMINA, BEAST_SLOT_MS, RING_CELL, SPAWN_NEAR, BEAST_PACK, ringBeasts, ringItems, HUNTERS, kingGu, spawnName, limited, LIMIT_TIER, beastIntel, INTEL_SIMS, INTEL_WIN_EASY, itemIntel, spawnHere, SPAWN_WINDOW_MS, claimSpawn, spawnAnchors, spawnRankOk, towns, SPAWN_TOWN_R, SPAWN_GAP, SPAWN_INSET, spawnBlock, type Spawn } from "../src/game/spawns";
import { ZONE_BY_ID, defaultZoneId } from "../src/data/exploreZones";
import { ENEMIES } from "../src/combat/battle";
import { KING_MULT } from "../src/data/beastTraits";
import { encounterEnemy, eventBattle, resolveEvent } from "../src/game/explore";
import { SPOT_MIN, spotTarget, herePos, reachableNodes, roadGraph, soloClear, soloSees, soloSight, soloView, planTravel, startVillageTrip, travelBlock, villageLegCost } from "../src/game/worldTravel";
import { SOLO_MAP, SOLO_RING_FILL, SOLO_SIGHT } from "../src/data/worldMap";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = 10 * SPAWN_WINDOW_MS + 1000;

// ── vật phẩm tự sinh ngẫu nhiên quanh người như dã thú (người chơi chốt 2026-12-22) ──
const RI = SOLO_SIGHT.here.r * SOLO_RING_FILL, VW = SOLO_MAP["nam-cuong"]!.view;
/** mọi món sẽ thấy nếu lần lượt đứng khắp vực */
const allItems = (cc: any, p: any, t: number): Spawn[] => {
  const anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(cc, p).has(id)), out = new Map<string, Spawn>();
  for (let y = VW.y + 60; y < VW.y + VW.h; y += 90) for (let x = VW.x + 60; x < VW.x + VW.w; x += 90) for (const s of ringItems(cc, p, t, [x, y], RI, anc)) out.set(s.id, s);
  return [...out.values()];
};
const p1: any = { ...newProgress(c), rank: 1 };
const p5: any = { ...newProgress(c), rank: 5 };
const a = allItems(c, p5, T), NEXT = T + BEAST_SLOT_MS;
{
  const b = allItems(c, p5, NEXT), w = allItems(c, p5, T + SPAWN_WINDOW_MS), ids = (l: Spawn[]) => new Set(l.map((s) => s.id));
  ok(a.length > 60 && JSON.stringify(a) === JSON.stringify(allItems(c, p5, T + 60_000)), `cùng lượt: ai đứng đó cũng thấy như nhau (${a.length} món cả vực)`);
  ok(a.some((s) => s.kind === "co") && a.some((s) => s.kind === "vat" && !limited(s)), "có cả dã Cổ lẫn vật liệu thường");
  ok(a.filter(limited).every((s) => ids(b).has(s.id) && !ids(w).has(s.id)), "đồ giới hạn: qua lượt vẫn món đó (đứng chờ không ra thêm), qua khung giờ mới đổi");
  ok(a.filter((s) => !limited(s) && !s.id.includes(":g-")).every((s) => !ids(b).has(s.id) && s.until === (Math.floor(T / BEAST_SLOT_MS) + 1) * BEAST_SLOT_MS), "vật liệu thường: qua lượt là đổi như dã thú");
  ok(a.every((s) => ZONE_BY_ID[s.anchor] && s.kind !== "thu") && !spawnAnchors("nam-cuong").includes(defaultZoneId("thanh-mao-son")), "món nào cũng lấy theo bảng của một chỗ, không phải cổng trại");
  const at: [number, number] = [VW.x + VW.w / 2, VW.y + VW.h / 2], anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(c, p5).has(id));
  const here = ringItems(c, p5, T, at, RI, anc), step = ringItems(c, p5, T, [at[0] + 20, at[1]], RI, anc);
  ok(here.every((s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) <= RI) && step.every((s) => { const o = here.find((x) => x.id === s.id); return !o || (o.at[0] === s.at[0] && o.at[1] === s.at[1]); }), "chỉ hiện trong vòng tầm nhìn; bước đi thì món cũ vẫn đứng yên chỗ");
  for (const f of ["co-nguyet", "vo", "ba", "thiet"]) {
    const cf: any = { ...c, factionId: f }, all = allItems(cf, p5, T), t = towns(cf); let g2 = Infinity;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) g2 = Math.min(g2, Math.hypot(all[i].at[0] - all[j].at[0], all[i].at[1] - all[j].at[1]));
    ok(g2 >= SPAWN_GAP && all.every((s) => t.every(([x, y]) => Math.hypot(s.at[0] - x, s.at[1] - y) >= SPAWN_TOWN_R)), `${f}: vật phẩm không đè nhau (gần nhất ${g2.toFixed(0)}px), không nằm trong thành / trại`);
    ok(Math.min(...all.map((x) => Math.min(x.at[0] - VW.x, VW.x + VW.w - x.at[0], x.at[1] - VW.y, VW.y + VW.h - x.at[1]))) >= SPAWN_INSET, `${f}: lùi vào trong viền`);
  }
}
for (const f of ["vo", "co-nguyet", "ba", "thiet"]) {
  const cf: any = { ...c, factionId: f }, q: any = { ...newProgress(cf), rank: 1 }, sv = soloSight(cf, q), rq = reachableNodes(cf, q);
  const n = soloView(cf, q, T).filter((s) => s.kind === "thu" && rq.has(s.anchor) && spawnRankOk(q, s)).length;
  let none = 0; for (let k = 0; k < 36; k++) if (!soloView(cf, q, T + k * BEAST_SLOT_MS).some((s) => s.kind === "thu")) none++;
  ok(none === 0, `${f}: lượt nào quanh cổng trại cũng có thú (${none}/36 lượt trống)`);
  ok(n >= 1 && sv.points.length > 0, `${f}: mới vào đã có ${n} con thú quanh mình`);
}
// ── khoá theo chuyển ──
ok(allItems(c, p1, T).every((s) => (ZONE_BY_ID[s.anchor].minRank ?? 1) <= 1 && spawnRankOk(p1, s)), "chỉ thấy món hợp tu vi");

const reach1 = reachableNodes(c, p1), reach5 = reachableNodes(c, p5);
ok(reach1.size > 3 && reach1.size < reach5.size && [...reach1].every((id) => (ZONE_BY_ID[id]?.minRank ?? 1) <= 1), "nhất chuyển: chỉ tới được chỗ nhất chuyển, có đường");
ok(allItems(c, p1, T).length > 60, "nhất chuyển vẫn có vật phẩm để đi lấy");

// ── lấy ──
const s = a.find((x) => limited(x))!;
const away = { ...p5, stamina: 100 };
ok(/Phải tới/.test(spawnBlock(away, s, T) ?? ""), "chưa tới nơi: không lấy được");
const here: any = { ...p5, stamina: 100, exploreZone: s.anchor, areaKey: "x" };
const r = claimSpawn(here, s, T, () => 0);
ok(r.progress.stamina === 100 - SPAWN_ACT_STAMINA && r.progress.spawnClaims.some((k: any) => k.id === s.id && k.at === T), "lấy được: trừ thể lực, có bản ghi người lấy và giờ");
ok(here.spawnClaims.length === 0 && here.stamina === 100, "bất biến: bản cũ không đổi");
ok(claimSpawn(r.progress, s, T).progress === r.progress && !allItems(c, r.progress, T).some((x) => x.id === s.id) && !allItems(c, r.progress, NEXT).some((x) => x.id === s.id), "lấy rồi: không lấy lại, hết hiện");
ok(/thể lực/.test(spawnBlock({ ...here, stamina: SPAWN_ACT_STAMINA - 1 }, s, T) ?? ""), "thiếu thể lực: không lấy");
ok(/khung giờ mới/.test(spawnBlock(here, s, T + SPAWN_WINDOW_MS) ?? ""), "qua khung: tan mất");
const beast = soloView(c, p5, T).find((x) => x.kind === "thu")!;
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
  ok(pl.path?.length === 2 && pl.cost > 0 && pl.cells.length > 0, "chỗ đã thấy: đi theo ô tới đó, tốn thể lực");
}
ok(spawnAnchors("nam-cuong").filter((id) => !soloSight(c, { ...newProgress(c), rank: 1 } as any).seen.has(id)).length > 0, "thú / vật phẩm trong sương bị che");

// ── đi tới đúng hình (bản đồ riêng) ──
{
  const q: any = { ...newProgress(c), rank: 1, stamina: 400, activity: "nghi" };
  // lượt đầu tiên có vật phẩm trong vòng tầm nhìn nhưng chưa với tới
  let t = T; const hit = () => soloView(c, q, t).find((s) => s.kind !== "thu" && Math.hypot(s.at[0] - herePos(c, q)[0], s.at[1] - herePos(c, q)[1]) > 60);
  while (!hit()) t += BEAST_SLOT_MS;
  const tg = hit()!;
  const pl: any = planTravel(c, q, tg.anchor, "bo", () => 1, tg.at, t);
  const g = hexGrid("nam-cuong")!, cell = hexAt(g, tg.at, true);
  ok(!("why" in pl) && pl.cells[pl.cells.length - 1] === cell && pl.to === g.at[cell], "chạm hình: đường đi tới đúng ô có hình");
  const there: any = { ...q, exploreZone: tg.anchor, soloAt: pl.to };
  ok(spawnBlock(there, tg, t) === null, "tới ô có hình: nhặt được");
  const far = allItems(c, q, t).find((s) => s.anchor === tg.anchor && Math.hypot(s.at[0] - tg.at[0], s.at[1] - tg.at[1]) > 80);
  ok(!far || /Phải tới/.test(spawnBlock(there, far, t) ?? ""), "món cùng chỗ nhưng xa hình đang đứng: phải đi tới");
  const back: any = planTravel(c, there, tg.anchor, "bo", () => 1);
  ok(!("why" in back) && back.cost >= 1, "đứng ở hình: vẫn đi về chỗ được, tính quãng từ hình");
}

// ── tầm nhìn đi theo người: tới gần là thấy ──
{
  const q: any = { ...newProgress(c), rank: 5, stamina: 400, activity: "nghi" }, all = allItems(c, q, T);
  const v0 = soloSight(c, q), hid = all.find((s) => !v0.seen.has(s.anchor) && s.anchor !== q.exploreZone && spawnRankOk(q, s))!;
  const near: any = { ...q, soloAt: [hid.at[0] + 50, hid.at[1]] };
  ok(!soloSees(c, q, hid.anchor, hid.at) && soloSees(c, near, hid.anchor, hid.at), "món ở xa còn ẩn; đứng cách 50px là thấy");
  ok(!/sương/.test(travelBlock(c, near, hid.anchor, hid.at) ?? ""), "thấy rồi thì đi tới được");
  ok(soloSight(c, near).points.some((x) => Math.hypot(x.at[0] - near.soloAt[0], x.at[1] - near.soloAt[1]) < 1), "quanh chỗ đang đứng tan sương");
}

// ── chỗ chưa tới không lộ thú / vật phẩm; vòng tầm nhìn luôn có chỗ đi (người chơi chốt 2026-12-18) ──
for (const f of ["vo", "co-nguyet"]) {
  const cc: any = { ...c, factionId: f };
  let q: any = { ...newProgress(cc), rank: 1, stamina: 100, activity: "nghi" }, bad = 0, noGoal = 0, steps = 0;
  for (; steps < 60; steps++) {
    // mỗi lần săn / nhặt tốn ít nhất một phút: thú bỏ đi, ra bầy mới theo lượt như khi chơi thật
    const tt = T + steps * 60_000;
    const v = soloView(cc, q, tt), me = herePos(cc, q);
    if (v.some((s) => !soloClear(cc, q, s.at))) bad++;
    // có chỗ để đi: món / thú cách 40–100px, hoặc (góc đã săn hết trong lượt) chạm chỗ trống theo một trong bốn hướng
    const spot = ([[0, -90], [90, 0], [-90, 0], [0, 90]] as const).some(([dx, dy]) => spotTarget(cc, q, [me[0] + dx, me[1] + dy]));
    if (!v.some((s) => { const d = Math.hypot(s.at[0] - me[0], s.at[1] - me[1]); return d > 40 && d <= 100; }) && !spot) noGoal++;
    // đi tới món gần nhất đang hiện, lấy nó
    const goal = v.filter((s) => Math.hypot(s.at[0] - me[0], s.at[1] - me[1]) >= 3).sort((a, b) => Math.hypot(a.at[0] - me[0], a.at[1] - me[1]) - Math.hypot(b.at[0] - me[0], b.at[1] - me[1]))[0];
    if (!goal) break;
    if (spawnHere(q, goal)) { q = { ...q, spawnClaims: (claimSpawn({ ...q, stamina: 100 }, goal, tt) as any).progress.spawnClaims }; continue; } // với tới từ ô đang đứng
    const pl: any = planTravel(cc, { ...q, stamina: 100 }, goal.anchor, "bo", () => 1, goal.at, tt);
    if ("why" in pl) { bad++; break; }
    let met = false;
    for (const n of pl.cells) { const r = hexStep(cc, { ...q, stamina: 100 }, n, { now: tt, rand: () => 0.999 }); if (!r.moved) bad++; q = r.progress; if (r.stop) { met = true; break; } }
    q = { ...q, pendingEvent: null };
    if (met || pl.aim) continue; // thú dữ chặn giữa đường
    const now2 = soloView(cc, q, tt).find((s) => s.id === goal.id);
    if (now2 && !spawnHere(q, now2)) continue; // thú đuổi / chạy sang ô khác
    const there = soloView(cc, q, tt).find((s) => s.id === goal.id);
    if (!there) { bad++; break; }
    const r: any = claimSpawn({ ...q, stamina: 100 }, there, tt);
    if (r.progress === q || /Phải tới/.test(r.message)) { bad++; break; }
    q = { ...q, spawnClaims: r.progress.spawnClaims };
  }
  ok(bad === 0, `${f}: món hiện đều ở chỗ tan sương, tới món lẻ lấy được (${steps} bước)`);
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

// ── rê chuột lên vật liệu / dã Cổ: bậc hiếm, đang có, giới hạn không ──
{
  const q: any = { ...newProgress(c), rank: 5 }, m = a.find((x) => !limited(x))!, co = a.find((x) => x.kind === "co")!;
  const im = itemIntel({ ...q, materials: { [m.def]: 3 } }, m)!;
  ok(im.have === 3 && !im.limited && im.tier < LIMIT_TIER && im.tierLabel.length > 0 && im.uses.length <= im.useCount, "vật liệu thường: đang có 3, không giới hạn");
  ok((itemIntel(q, co)!.limited && /chuyển/.test(itemIntel(q, co)!.note ?? "")), "dã Cổ: giới hạn, ghi chuyển");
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
}

// ── thể lực không đủ tới đích: đi một đoạn về phía đó ──
{
  const q: any = { ...newProgress(c), rank: 5, stamina: 5, activity: "nghi", visitedZones: reachableNodes({ ...c } as any, { ...newProgress(c), rank: 5 } as any) && [...roadGraph(c).nodes.keys()] };
  const me = herePos(c, q), far = allItems(c, q, T).sort((a, b) => Math.hypot(b.at[0] - me[0], b.at[1] - me[1]) - Math.hypot(a.at[0] - me[0], a.at[1] - me[1]))[0];
  const pl: any = planTravel(c, q, far.anchor, "bo", () => 1, far.at);
  ok(!("why" in pl) && pl.aim?.id === far.anchor && pl.cost <= 5 && pl.cost > 0, "không đủ thể lực: vẫn đi được một đoạn, không quá 5 thể lực");
  const d0 = Math.hypot(far.at[0] - me[0], far.at[1] - me[1]), d1 = Math.hypot(far.at[0] - pl.to[0], far.at[1] - pl.to[1]);
  ok(d1 < d0 && d1 > 0, `đi một đoạn: lại gần đích (${Math.round(d0)} → ${Math.round(d1)}px)`);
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

// ── thú vương trên bản đồ (người chơi 2026-12-22: bản đồ thiếu dã thú mạnh) ──
for (const rk of [1, 2, 3, 4, 5]) {
  const q: any = { ...newProgress(c), rank: rk, stamina: 100 }, anc = spawnAnchors("nam-cuong").filter((id) => reachableNodes(c, q).has(id)), sweep = (pp: any, t: number) => {
    const m = new Map<string, Spawn>(); for (let y = VW.y + 60; y < VW.y + VW.h; y += 80) for (let x = VW.x + 60; x < VW.x + VW.w; x += 80) for (const s of ringBeasts(c, pp, t, [x, y], RI, anc)) if (s.king) m.set(s.id, s); return [...m.values()]; };
  let n = 0; for (let k = 0; k < 6; k++) n += sweep(q, T + k * SPAWN_WINDOW_MS).length;
  let t0 = T, ks = sweep(q, t0); while (!ks.length) ks = sweep(q, t0 += SPAWN_WINDOW_MS);
  const k = ks[0], base = ENEMIES.find((e) => e.id === k.def)!;
  ok(n >= 6 && n <= 60, `${rk} chuyển: có thú vương, mà hiếm (${(n / 6).toFixed(1)} con cả vực mỗi khung)`);
  ok(ks.every((s) => HUNTERS.has(s.def) && !s.pack && ENEMIES.find((e) => e.id === s.def)!.rank <= rk), `${rk} chuyển: chỉ thú dữ, không cao chuyển hơn mình`);
  ok(JSON.stringify(sweep(q, t0 + BEAST_SLOT_MS)) === JSON.stringify(ks), `${rk} chuyển: qua lượt vẫn con đó`);
  const r = claimSpawn({ ...q, soloAt: k.at, exploreZone: k.anchor }, k, t0).progress, e = encounterEnemy(r.pendingEvent!);
  ok(r.pendingEvent?.king && e.king && e.hp === Math.round(base.hp * KING_MULT.hp) && JSON.stringify(e.wildGu) === JSON.stringify(kingGu(k)) && spawnName(k) === e.name, `${rk} chuyển: gặp là đánh thú vương (${e.name}, ${e.wildGu?.length} dã Cổ)`);
  ok(!sweep(r, t0).some((s) => s.id === k.id), `${rk} chuyển: hạ rồi không ra lại trong khung`);
  ok(beastIntel(c, q, k.def, 0, kingGu(k))!.wins <= beastIntel(c, q, k.def)!.wins, `${rk} chuyển: thẻ tính theo sức thú vương`);
}
if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("spawns: qua hết");
