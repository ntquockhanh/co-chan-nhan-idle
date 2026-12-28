const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { defaultZoneId } from "../src/data/exploreZones";
import { TERRAIN } from "../src/data/hexTerrain";
import { villageBlock } from "../src/game/explore";
import { STOP_WORK, mustStay } from "../src/game/zoneWalk";
import { HEX, detourWhy, hexAt, hexCost, hexGrid, hexRoute } from "../src/game/hexMap";
import { HUNT_SIGHT, beastThreats, hexStep } from "../src/game/hexWalk";
import { pickHint, rumor, spotInfo } from "../src/game/soloHint";
import { resolveEvent } from "../src/game/explore";
import { EXPLORE_EVENTS } from "../src/data/exploreEvents";
import { SOLO_HINT, SOLO_SIGHT } from "../src/data/worldMap";
import { roadEvent } from "../src/game/journey";
import { seeded } from "../src/game/trade";
import { BEAST_SLOT_MS, SPAWN_WINDOW_MS, spawnWindow, type Spawn } from "../src/game/spawns";
import { RUN_STAMINA_MULT, activeHint, hexHere, reachableNodes, soloClear, soloDone, soloSight, soloUnknown, planTravel, roadGraph, soloView, spotTarget, startVillageTrip, villageEnterBlock } from "../src/game/worldTravel";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = 10 * SPAWN_WINDOW_MS + 1000, g = hexGrid("nam-cuong")!, quiet = { now: T, rand: () => 0.999 };
{
  // hexAt tìm nhanh trong 9 ô quanh điểm: phải khớp với quét cả lưới, kể cả điểm ngoài tranh và sát vực
  const scan = (p: [number, number], enter: boolean) => { let best = 0, bd = Infinity; g.at.forEach((q, n) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd && !(enter && g.terrain[n] === "vuc")) { bd = d; best = n; } }); return best; };
  const rand = seeded("hexAt"), pts = Array.from({ length: 4000 }, (): [number, number] => [rand() * 1800 - 150, rand() * 1500 - 150]);
  ok(pts.every((q) => hexAt(g, q) === scan(q, false) && hexAt(g, q, true) === scan(q, true)), "hexAt khớp với quét cả lưới");
}
const fresh = (): any => ({ ...newProgress(c), rank: 1, stamina: 100, activity: "nghi" });

// ── lưới ──
{ // ô sát bên mà bị chắn: phải nói lý do; đường thẳng thì không nói gì
  const near = (n: number) => g.at.flatMap((q, m) => (m !== n && g.terrain[m] !== "vuc" && Math.hypot(q[0] - g.at[n][0], q[1] - g.at[n][1]) < HEX * 1.1 ? [m] : []));
  let walls = 0, told = 0; for (let n = 0; n < g.at.length; n++) if (g.terrain[n] !== "vuc") for (const m of near(n)) if (!g.next[n].includes(m)) { const len = hexRoute(g, n, m)!.length; if (len <= 4) continue; walls++; if (detourWhy(g, n, m, len)?.startsWith("Sông")) told++; }
  ok(walls > 20 && told === walls, `hai ô sát nhau cách một con sông: ${told}/${walls} chỗ có nói phải vòng qua cầu`);
  const a = g.next.findIndex((l) => l.length === 6); ok(g.next[a].every((m) => detourWhy(g, a, m, 1) === null), "bước thẳng sang ô kề thì không báo đi vòng");
}
ok(hexGrid("trung-chau") === null, "vực chưa có địa hình: không đi theo ô");
ok(g.next.every((list, n) => list.length <= 6 && list.every((m) => Math.abs(Math.hypot(g.at[m][0] - g.at[n][0], g.at[m][1] - g.at[n][1]) - HEX) < 0.01)), `ô lục giác ${HEX}px: tối đa 6 ô kề, cách đều`);
ok(g.next.every((list, n) => list.every((m) => g.terrain[m] !== "vuc" && (g.terrain[n] === "vuc" || g.next[m].includes(n)))), "không bước vào vực; đi được thì về được");
{
  const seen = new Set([g.terrain.findIndex((t) => t !== "vuc")]), q = [...seen];
  while (q.length) for (const m of g.next[q.pop()!]) if (!seen.has(m)) { seen.add(m); q.push(m); }
  ok(g.terrain.every((t, n) => t === "vuc" || seen.has(n)), "hai bờ sông nào cũng thông nhau qua cầu / bến");
  ok(g.bridges.every((b) => g.at.some((p, n) => g.next[n].some((m) => Math.hypot((p[0] + g.at[m][0]) / 2 - b[0], (p[1] + g.at[m][1]) / 2 - b[1]) < HEX))), "cầu nào cũng có lối qua");
}
for (const f of ["co-nguyet", "vo", "thiet", "ba"]) {
  const nodes = [...roadGraph({ ...c, factionId: f }).nodes.values()].filter((n) => n.region === "nam-cuong"), a = hexAt(g, nodes[0].at, true);
  ok(nodes.every((n) => { const b = hexAt(g, n.at, true); return b === a || hexRoute(g, a, b); }), `${f}: ${nodes.length} địa điểm đều đi tới được`);
}
{
  const a = hexAt(g, roadGraph(c).nodes.get("tgt-cong-thanh")!.at, true), b = hexAt(g, roadGraph(c).nodes.get("tgia-tram")!.at, true), r = hexRoute(g, a, b)!;
  ok(r[r.length - 1] === b && r.every((n, i) => g.next[i ? r[i - 1] : a].includes(n)), "đường đi liền ô, tới đúng đích");
  const v = [[650, 416], [1090, 411]].map(([x, y]) => hexAt(g, [x * 1469 / 1536, 289.5 + y * 1469 / 1536])), rd = hexRoute(g, v[0], v[1])!;
  ok(rd.filter((n) => ["duong", "thanh"].includes(g.terrain[n])).length > rd.length * 0.6, "đường xa bám theo đường mòn cho đỡ tốn sức");
  ok(!hexRoute(g, a, b, 1, new Set([r[3]]))!.includes(r[3]), "vòng qua ô cần tránh");
  ok(hexCost(g, r[0], RUN_STAMINA_MULT) === Math.round(TERRAIN[g.terrain[r[0]]].cost * RUN_STAMINA_MULT), "Cổ bộ pháp giảm thể lực mỗi ô");
}

// ── bước ──
{
  const p = fresh(), me = hexHere(c, p), to = g.next[me].find((n) => g.terrain[n] !== "vuc" && !soloView(c, p, T).some((s) => s.kind === "thu" && hexAt(g, s.at) === n))!, frozen = JSON.stringify(p);
  const r = hexStep(c, p, to, quiet);
  ok(r.moved && hexHere(c, r.progress) === to && r.progress.stamina === 100 - hexCost(g, to) && !r.progress.travel, "bước sang ô kề: tới ngay, trừ thể lực theo địa hình");
  ok(JSON.stringify(p) === frozen, "bất biến: bản cũ không đổi");
  ok(!!villageBlock(c, r.progress) && villageBlock(c, p) === null, "rời ô cổng là không vào trại được nữa");
  const back = hexStep(c, { ...r.progress, pendingEvent: null, soloBeasts: [] }, me, { ...quiet, goal: p.exploreZone }).progress;
  ok(back.exploreZone === defaultZoneId(p.areaKey) && villageBlock(c, { ...back, pendingEvent: null }) === null, "về lại ô cổng: vào trại được");
  ok(!hexStep(c, p, me, quiet).moved && !hexStep(c, p, to + 5, quiet).moved, "không nhảy qua ô không kề");
  ok(!hexStep(c, { ...p, stamina: 0 }, to, quiet).moved && !hexStep(c, { ...p, injured: true }, to, quiet).moved, "hết sức hoặc trọng thương: không bước");
  const ev = hexStep(c, { ...p, soloBeasts: [] }, to, { now: T, rand: () => 0 });
  ok(ev.moved && !!ev.stop && ev.progress.stamina === 100 - hexCost(g, to), "gặp chuyện trên đường: dừng lại, không trừ thêm thể lực");
}

// ── Cổ Sư qua đường chỉ chỗ ──
// Cổ Nguyệt 1 chuyển: mọi chỗ vào được đều nằm sẵn trong tầm nhìn ở nhà, không còn gì để chỉ
ok(pickHint(c, fresh(), () => 0.5) === null && pickHint(c, { ...fresh(), rank: 2 }, () => 0.5) !== null, "không còn chỗ trong sương thì không chỉ; lên chuyển có chỗ mới thì chỉ");
for (const f of ["bach", "vo", "ba"]) {
  const cf: any = { ...c, factionId: f }, p0: any = { ...newProgress(cf), rank: 1, stamina: 100, activity: "nghi" };
  const h = pickHint(cf, p0, () => 0.5)!;
  ok(h && !p0.visitedZones.includes(h.id) && !soloClear(cf, p0, h.at), `${f}: chỉ một chỗ chưa tới, còn trong sương`);
  const gặp: any = { ...p0, pendingEvent: { id: "co-su-chi-duong", at: 0, hint: h } }, frozen = JSON.stringify(gặp);
  const r = resolveEvent(cf, gặp, "bat-chuyen").progress, now = { ...r, soloHint: { ...r.soloHint!, t: T } };
  ok(JSON.stringify(gặp) === frozen && !r.pendingEvent && r.soloHint!.id === h.id, "bắt chuyện: nhớ chỗ được chỉ, bản cũ không đổi");
  ok(resolveEvent(cf, gặp, "di-tiep").progress.soloHint === null, "đi tiếp: không được chỉ gì");
  ok(soloClear(cf, now, h.at) && soloSight(cf, now).points.some((x) => x.at === now.soloHint.at || (x.at[0] === h.at[0] && x.r === SOLO_HINT.r)), "tan sương quanh chỗ được chỉ");
  const info = spotInfo(cf, now, { at: h.at, ids: [h.id] })!, pl: any = planTravel(cf, now, h.id, "bo", () => 1, h.at, T);
  ok(info.mats.length + info.gu.length > 0 && info.cells > 0 && info.cost > 0 && !("why" in pl), `thẻ: ${info.cells} ô, −${info.cost}, ${info.mats.length} vật liệu, ${info.gu.length} dã Cổ hay gặp; đi tới được`);
  ok(pickHint(cf, now, () => 0.5) === null, "chưa tới chỗ cũ thì chưa chỉ chỗ mới");
  const to = hexAt(g, h.at, true), from = g.next[to].find((m) => g.terrain[m] !== "vuc")!;
  const near = hexStep(cf, { ...now, soloAt: g.at[from], soloBeasts: [] }, to, quiet).progress;
  ok(activeHint(cf, { ...now, soloAt: g.at[to] }) === null && near.soloHint === null, "tới gần: dấu tự mất");
}
{
  const only = (hint: any) => { const p: any = fresh(); let n = 0; for (let i = 0; i < 400; i++) { const q = structuredClone(p); roadEvent(c, q, {} as any, () => (i + 0.5) / 400, false, hint); if (q.pendingEvent?.id === "co-su-chi-duong") { n++; if (!q.pendingEvent.hint) n = -999; } } return n; };
  ok(EXPLORE_EVENTS.some((e) => e.id === "co-su-chi-duong") && only({ id: "x", at: [1, 1] }) > 0 && only(null) === 0, "có chỗ để chỉ mới gặp Cổ Sư qua đường, gặp thì luôn kèm chỗ");
}

// ── vệt hé mờ của nơi chưa tới không để trống: chỗ nào cũng có huy hiệu "?" ──
for (const f of ["bach", "vo", "ba", "thiet"]) {
  const cf: any = { ...c, factionId: f }, p0: any = { ...newProgress(cf), rank: 1, stamina: 100, activity: "nghi" };
  const pos = (id: string) => roadGraph(cf).nodes.get(id)!.at;
  let badges = 0, bad = 0, p = p0;
  // đi dần tới chỗ gần nhất chưa tới, tới khi hết
  for (let i = reachableNodes(cf, p0).size; i >= 0; i--) {
    const near = soloSight(cf, p).near, un = soloUnknown(cf, p);
    badges += un.length;
    bad += near.filter((id) => !soloClear(cf, p, pos(id)) && !un.some((u) => u.ids.includes(id))).length;
    bad += un.filter((u) => { const n = spotInfo(cf, p, u); return !n || !n.cells || !(n.mats.length + n.gu.length + n.beasts.length) || !rumor(p, u.ids, n).why || "why" in planTravel(cf, p, u.ids[0], "bo", () => 1, undefined, T); }).length;
    if (!near.length) break;
    p = { ...p, exploreZone: near[0], soloAt: null, visitedZones: [...p.visitedZones, near[0]] };
  }
  ok(badges > 0 && bad === 0 && !soloSight(cf, p).near.length, `${f}: vệt sáng nào cũng có huy hiệu, có gợi ý và đi tới được (${badges} lượt)`);
}

{
  const p: any = { ...fresh(), materials: {} }, info: any = { mats: ["x"], gu: [], beasts: [{ id: "soi", name: "Sói" }] };
  const q = (o: object) => ({ ...p, quests: { ...p.quests, board: [{ uid: "1", kind: "san-thu", target: "soi", n: 2, reward: 1, accepted: true, progress: 0, ...o }] } });
  const why = (pp: any, w: string) => rumor(pp, ["a"], info).why.startsWith(w), viec = "Việc mình đang lo";
  ok(why(q({}), viec) && !why(q({ accepted: false }), viec) && !why(q({ progress: 2 }), viec) && !why(q({ target: "gau" }), viec), "lời đồn nhiệm vụ: chỉ khi đã nhận, chưa xong, có đúng thú ở đó");
  ok(why(p, "Có thứ mình chưa từng") && why({ ...p, materials: { x: 1 } }, "Phải qua nơi này"), "lời đồn đồ mới: chỉ khi chưa có");
  ok(!JSON.stringify(rumor(p, ["a"], info)).includes("Sói"), "lời đồn không lộ tên");
}

// ── tới gần hoặc nhặt được đồ thì dấu "?" mất hẳn, đi khỏi không hiện lại ──
for (const f of ["bach", "vo", "ba", "thiet"]) {
  const cf: any = { ...c, factionId: f }, home: any = { ...newProgress(cf), rank: 1, stamina: 100, activity: "nghi" };
  // còn đúng một vệt sáng ở xa: các chỗ khác đã tới
  const { nodes } = roadGraph(cf), all = [...reachableNodes(cf, home)], far = all.filter((id) => soloUnknown(cf, { ...home, visitedZones: all.filter((x) => x !== id) }).length);
  let bad = 0;
  for (const id of far) {
    const at = nodes.get(id)!.at, p = { ...home, visitedZones: all.filter((x) => x !== id) }, cell = hexAt(g, at, true);
    const beside = g.next[cell].find((m) => g.terrain[m] !== "vuc" && Math.hypot(g.at[m][0] - at[0], g.at[m][1] - at[1]) <= SOLO_SIGHT.near.r), from = beside !== undefined && g.next[beside].find((m) => m !== cell && g.terrain[m] !== "vuc");
    if (beside === undefined || from === undefined || from === false) continue;
    const r = hexStep(cf, { ...p, soloAt: g.at[from], soloBeasts: [] }, beside, quiet).progress;
    if (soloUnknown(cf, { ...r, soloAt: home.soloAt, exploreZone: home.exploreZone }).length) bad++;
    const frozen = JSON.stringify(p), got = soloDone(cf, p, [at[0] + SOLO_SIGHT.near.r, at[1]], SOLO_SIGHT.near.r * 2);
    if (soloUnknown(cf, got).length || JSON.stringify(p) !== frozen || soloDone(cf, p, [at[0] + 500, at[1]], SOLO_SIGHT.near.r).visitedZones.includes(id)) bad++;
  }
  ok(far.length > 0 && bad === 0, `${f}: tới ô bên cạnh hoặc nhặt đồ ở đó là hết dấu (${far.length} chỗ)`);
}

// ── nơi đã đi qua tan sương mãi ──
{
  let p: any = fresh(); const path = [hexHere(c, p)];
  for (let i = 0; i < 25; i++) { // đi xa dần khỏi nhà
    const me = hexHere(c, p), to = g.next[me].filter((n) => g.terrain[n] !== "vuc" && !path.includes(n)).sort((a, b) => Math.hypot(g.at[b][0] - g.at[path[0]][0], g.at[b][1] - g.at[path[0]][1]) - Math.hypot(g.at[a][0] - g.at[path[0]][0], g.at[a][1] - g.at[path[0]][1]))[0];
    if (to === undefined) break;
    const before = JSON.stringify(p), r = hexStep(c, { ...p, stamina: 100, pendingEvent: null, soloBeasts: [] }, to, quiet);
    if (!r.moved || JSON.stringify(p) !== before) break;
    p = r.progress; path.push(to);
  }
  const mid = g.at[path[path.length >> 1]], d = Math.hypot(mid[0] - p.soloAt[0], mid[1] - p.soloAt[1]);
  ok(path.length > 12 && d > SOLO_SIGHT.here.r && path.every((n) => soloClear(c, p, g.at[n])), `đi ${path.length} ô: cả đoạn đường vẫn tan sương`);
  ok(path.every((n) => soloSight(c, p).points.some((x) => x.r === SOLO_SIGHT.here.r && Math.hypot(x.at[0] - g.at[n][0], x.at[1] - g.at[n][1]) < 40)) && p.soloSeen.length <= path.length, "lớp sương vẽ đúng chỗ đã đi, không nhớ trùng");
}
{
  const old: any = fresh(); delete old.soloSeen; old.visitedZones = [old.exploreZone, "tms-thach-lam"];
  (globalThis as any).localStorage = { getItem: () => JSON.stringify({ version: 1, character: c, progress: old }), setItem() {}, removeItem() {} };
  const q = loadSave()!.progress;
  ok(q.soloSeen.length === 2 && soloClear(c, q, roadGraph(c).nodes.get("tms-thach-lam")!.at), "save cũ: chỗ đã tới tan sương luôn");
}

// ── trọng thương ──
{
  const p: any = { ...fresh(), injured: true, villageArrived: false }, frozen = JSON.stringify(p), r = startVillageTrip(c, p);
  ok(villageEnterBlock(c, p) === null && r.villageArrived && r.injured && JSON.stringify(p) === frozen, "trọng thương đứng ở cổng: vẫn vào trại được, vẫn còn thương");
  ok(!startVillageTrip(c, { ...p, pendingEvent: { id: "da-thu", at: T, enemyId: "tho-nui" } }).villageArrived, "đang có chuyện thì vẫn phải giải quyết trước");
}

// ── đang làm việc trong trại (bế quan, luyện hoá, suy diễn, rèn luyện, nghe giảng) mà ra ngoài bản đồ ──
{
  const deduce = { core: "a", supports: [], elapsed: 5, need: 60 }, job = { kind: "chay-vach", left: 100 };
  for (const activity of ["tu-luyen", "luyen-hoa", "suy-dien", "ren-luyen", "nghe-giang"] as const) {
    const p: any = { ...fresh(), activity, villageArrived: false, refiningUid: activity === "luyen-hoa" ? "a" : null };
    p.moves = { ...p.moves, deduce: activity === "suy-dien" ? deduce : null };
    p.training = { ...p.training, job: activity === "ren-luyen" ? job : null };
    const r = startVillageTrip(c, p);
    ok(villageEnterBlock(c, p) === null && r.villageArrived, `${activity}: đứng ở cổng vẫn vào trại được`);
    ok(r.activity === activity && r.refiningUid === p.refiningUid && r.moves.deduce === p.moves.deduce && r.training.job === p.training.job, `${activity}: vào trại không làm mất việc đang làm`);
  }
  // chưa đi chỗ khác được thì phải có nút dừng, và câu báo nêu đúng tên nút đó
  const from = hexHere(c, fresh()), next = g.next[from][0];
  for (const activity of ["tu-luyen", "luyen-hoa", "suy-dien", "ren-luyen", "nghe-giang"] as const) {
    const p: any = { ...fresh(), activity }, r = hexStep(c, p, next);
    ok(!r.moved && !!STOP_WORK[activity] && r.stop!.includes(STOP_WORK[activity]!), `${activity}: chưa bước được, câu báo chỉ đúng nút dừng`);
    ok(hexStep(c, setActivity(p, "nghi"), next, { rand: () => 1 }).moved, `${activity}: bấm dừng rồi thì đi được`);
  }
  // rèn luyện, nghe giảng: phải dừng mới ra khỏi trại; bế quan, luyện hoá, suy diễn thì ra xem bản đồ được
  const stay = (activity: string) => mustStay({ ...fresh(), activity });
  ok(stay("ren-luyen") && stay("nghe-giang"), "đang rèn luyện / nghe giảng: chưa ra khỏi trại được");
  ok(!["nghi", "tu-luyen", "luyen-hoa", "suy-dien", "tham-hiem", "di-duong"].some(stay), "việc khác: ra khỏi trại không bị hỏi");
}

// ── thú bước theo ──
{
  const slot = Math.floor(T / BEAST_SLOT_MS), window = spawnWindow(T);
  // giữa đồng bằng, xa thành: mọi ô trong ba ô đều bước được
  const me = g.at.findIndex((q, n) => n % g.cols > 5 && n % g.cols < g.cols - 5 && g.at.every((o, m) => Math.hypot(o[0] - q[0], o[1] - q[1]) > HEX * 3.2 || (g.next[m].length === 6 && g.terrain[m] !== "thanh" && g.terrain[m] !== "rung")));
  ok(me > 0, "có bãi trống để thử");
  const far = (n: number, k: number) => g.at.findIndex((q) => Math.hypot(q[0] - g.at[n][0] - HEX * k, q[1] - g.at[n][1]) < 0.01);
  const beast = (def: string, n: number): Spawn => ({ id: `${window}:thu-${def}`, kind: "thu", def, anchor: "tms-rung-truc", window, at: g.at[n], until: (slot + 1) * BEAST_SLOT_MS });
  const at = (def: string, k: number): any => {
    const p = { ...fresh(), soloAt: g.at[me], soloBeasts: [beast(def, far(me, k))] };
    // bỏ thú khác quanh đó cho dễ thử
    p.spawnClaims = [...soloView(c, p, T), ...soloView(c, { ...p, soloAt: g.at[far(me, -1)] }, T)].filter((s) => s.kind === "thu" && !/:thu-/.test(s.id)).map((s) => ({ id: s.id, window, at: T }));
    return p;
  };
  const mine = (p: any, def: string) => hexAt(g, p.soloBeasts.find((b: Spawn) => b.id.endsWith(def)).at);
  const w = at("da-lang", 3), th = beastThreats(c, w, T).find((x) => x.beast.def === "da-lang");
  ok(th && g.next[th.from].includes(th.to), `sói trong ${HUNT_SIGHT} ô: báo trước ô nó sắp bước tới`);
  const away = hexStep(c, w, far(me, -1), quiet);
  ok(!away.stop && mine(away.progress, "da-lang") === th!.to, "mình đi một bước, sói bước đúng ô đã báo");
  const n2 = at("da-lang", 2), hit = beastThreats(c, n2, T).find((x) => x.beast.def === "da-lang")!, r = hexStep(c, n2, hit.to, quiet);
  ok(r.progress.pendingEvent?.id === "da-thu" && r.progress.pendingEvent?.enemyId === "da-lang" && /Chạm trán/.test(r.stop!), "bước vào ô sói sắp tới: chạm trán, mở trận như săn thường");
  ok(!soloView(c, { ...r.progress, pendingEvent: null }, T).some((s) => s.def === "da-lang" && /:thu-/.test(s.id)), "đã chạm trán thì con đó không còn trên bản đồ");
  const d = at("tho-nui", 2), run = hexStep(c, d, far(me, 1) === me ? me : g.next[me].find((n) => n !== far(me, 1) && Math.hypot(g.at[n][0] - g.at[far(me, 2)][0], g.at[n][1] - g.at[far(me, 2)][1]) < HEX * 2.1)!, { now: T, rand: (() => { let k = 0; return () => (k++ ? 0.999 : 0); })() });
  ok(mine(run.progress, "tho-nui") !== far(me, 2) && beastThreats(c, d, T).every((x) => x.beast.def !== "tho-nui"), "thỏ thấy người thì bỏ chạy, không đuổi");
  const still = at("coc-dam", 2), s2 = hexStep(c, still, far(me, -1), quiet);
  ok(mine(s2.progress, "coc-dam") === far(me, 2), "cóc đầm đứng yên");
  ok(!soloView(c, w, (slot + 1) * BEAST_SLOT_MS + 1).some((s) => /:thu-/.test(s.id)), "hết lượt thì con đã rời ổ cũng bỏ đi");
}

// ── đi dài ngẫu nhiên: không kẹt, không lỗi, thể lực không âm ──
{
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let p = fresh(), steps = 0, bad = 0, met = 0, events = 0, noMove = 0; const been = new Set<number>();
  for (; steps < 1500; steps++) {
    const now = T + steps * 2000, me = hexHere(c, p), opts = g.next[me];
    if (!opts.length) { noMove++; break; }
    const danger = new Set(beastThreats(c, p, now).map((x) => x.to)), safe = opts.filter((n) => !danger.has(n)), pool = safe.length ? safe : opts;
    const r = hexStep(c, { ...p, stamina: 100 }, pool[Math.floor(rnd() * pool.length)], { now, rand: rnd });
    if (!r.moved || r.progress.stamina < 0 || g.terrain[hexHere(c, r.progress)] === "vuc" && !r.progress.lastDeath) bad++;
    if (/Chạm trán/.test(r.stop ?? "")) met++; else if (r.stop) events++;
    been.add(hexHere(c, r.progress));
    p = { ...r.progress, pendingEvent: null, lootDrop: null, injured: false, hp: 100, activity: "nghi", resumeExplore: false, travel: null };
  }
  ok(!bad && !noMove, `đi ngẫu nhiên ${steps} bước qua ${been.size} ô: không kẹt, không lỗi`);
  ok(events > steps * 0.01 && events < steps * 0.1, `biến cố dọc đường ${events} lần (${((100 * events) / steps).toFixed(1)}% mỗi bước)`);
  ok(met < steps * 0.1, `né ô báo đỏ thì ít bị chặn: ${met} lần chạm trán`);
}

// ── xem trước và save cũ ──
{
  const p = fresh(), me = hexHere(c, p), at = g.at[g.next[me][0]], to = spotTarget(c, p, at)!, pl: any = planTravel(c, p, to, "bo", () => 1, at, T);
  ok(pl.cells.length >= 1 && pl.cost === pl.cells.reduce((t: number, n: number) => t + hexCost(g, n), 0), "xem trước: thể lực bằng tổng các ô");
  const old: any = { version: 1, character: c, progress: { ...newProgress(c), soloAt: [700, 600] } }; delete old.progress.soloBeasts; delete old.progress.soloHint;
  LS["ccn-save-v1"] = JSON.stringify(old);
  const l = loadSave()!.progress;
  ok(l.soloHint === null, "save cũ: có mặc định soloHint");
  ok(Array.isArray(l.soloBeasts) && g.next[hexHere(c, l)].length > 0, "save cũ: có mặc định soloBeasts, chỗ đứng cũ vẫn bước tiếp được");
}
if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("hex: qua hết");
