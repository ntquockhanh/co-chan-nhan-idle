// Trận bàn cờ lục giác: ô, nhịp, thứ tự ra tay, né, ngắt chiêu, địa hình, chân nguyên
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { debugFreeGu } from "../src/debug/debugState";
import { essenceCapacity } from "../src/data/realms";
import { areaOf, herdCells, packCells, BEATS, CELLS, COLS, NEXT, SIZE, clearShot, hexDist, frameAt, isEdge, pathTo, runBeats, toward, walkable, type Act, type Field, type FoePlan } from "../src/combat/boardField";
import { FOE_AT, HERO_AT, POUNCE_BASE, SPIT_REACH, TURN_LIMIT, advice, autoPlan, boardTerrain, createBoard } from "../src/combat/board";
import { ENEMIES } from "../src/combat/battle";
import { attacksOf } from "../src/combat/dodge";
import { GU_GAME } from "../src/data/guGame";
import { guRange } from "../src/data/guRange";
import { GU_SHAPES, MOVE_SHAPES, guShape, moveShape } from "../src/data/guShape";
import { MOVE_BY_ID } from "../src/data/killerMoves";
import { groupEnemy } from "../src/game/packs";
import { beastStats } from "../src/game/noDao";
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const at = (x: number, y: number) => y * COLS + x;
const field = (o: any = {}): Field => ({ terrain: Array(CELLS).fill("dat"), pets: [], target: -1, seen: o.hero?.cell ?? at(4, 6), hide: 0, guard: null, carry: null, ...o,
  hero: { cell: at(4, 6), speed: 6, slow: false, rate: 1, ...o.hero }, foe: { cell: at(4, 5), speed: 5, slow: false, rate: 1, king: false, ...o.foe } });
const bite = (atBeat = 5, lock = 3, leap = 1, intent: FoePlan["intent"] = "thuong", reach = 2): FoePlan => ({ intent, strikes: [{ at: atBeat, lock, reach, leap, far: false, mult: 1 }] });
const shot = (cell: number | null, o: any = {}): Act => ({ k: "danh", kind: "gu", ref: "a", beats: 3, range: 3, cell, est: 10, breaks: false, ...o });
const has = (r: any, type: string, f: (e: any) => boolean = () => true) => r.events.some((e: any) => e.type === type && f(e));

// ── lưới ──
ok(NEXT.every((l, n) => l.every((m) => hexDist(n, m) === 1 && NEXT[m].includes(n))), "ô kề nhau hai chiều, cách đúng một ô");
ok(CELLS === 162 && hexDist(HERO_AT, FOE_AT) === 9 && !isEdge(HERO_AT) && isEdge(0), "sân 18×9, hai bên cách nhau 9 ô, không đứng sẵn ở mép");
{ const t = Array(CELLS).fill("dat"); t[at(4, 4)] = "rung"; ok(!clearShot(t, at(2, 4), at(6, 4)) && clearShot(t, at(2, 3), at(6, 3)) && clearShot(t, at(3, 4), at(4, 4)), "rừng ở giữa thì chặn đường bắn, ô bị nhắm là rừng thì không"); }
{ const t = Array(CELLS).fill("dat"); for (let y = 0; y < SIZE; y++) if (y !== 8) t[at(4, y)] = "vuc"; const p = pathTo(t, at(2, 2), (n) => n === at(6, 2))!; ok(p && p.every((n) => t[n] !== "vuc"), "đường đi vòng tránh vực"); }
for (const k of ["dat", "rung", "dam", "nui", "thanh", "duong"] as const) ok(Array.from({ length: 40 }, (_, i) => boardTerrain(k, rng(i))).every((t) => t.length === CELLS && t[HERO_AT] === "dat" && t[FOE_AT] === "dat" && pathTo(t, HERO_AT, (n) => n === FOE_AT)), `sân ${k}: hai bên luôn có đường tới nhau`);

// ── né và thứ tự ──
ok(has(runBeats(field(), [], bite()), "strike", (e) => e.hit), "đứng yên thì trúng đòn");
ok(has(runBeats(field(), [{ k: "di", path: [at(4, 7)] }], bite()), "strike", (e) => e.hit), "chạy sớm một ô: thú đuổi theo, vẫn trúng");
const away: Act[] = [{ k: "ho", ref: null }, { k: "ho", ref: null }, { k: "ho", ref: null }, { k: "di", path: [at(4, 7), at(4, 8)] }];
ok(has(runBeats(field(), away, bite()), "strike", (e) => !e.hit), "chạy hai ô đúng lúc thú đã thu mình thì né được");
{ // hai việc cùng xong ở nhịp 5: nhanh hơn thì kịp né, chậm hơn thì trúng
  const fast = runBeats(field(), away, bite()), slowHero = runBeats(field({ hero: { speed: 4 } }), away, bite());
  ok(has(fast, "strike", (e) => !e.hit) && has(slowHero, "strike", (e) => e.hit), "cùng một nhịp thì bên tốc độ cao trước");
}
{ const far: FoePlan = { intent: "thuong", strikes: [{ at: 4, lock: 2, reach: 5, leap: 0, far: true, mult: 1 }] }, f = field({ foe: { cell: at(4, 3) } });
  ok(has(runBeats(f, [], far), "strike", (e) => e.hit) && has(runBeats(f, [{ k: "ho", ref: null }, { k: "ho", ref: null }, { k: "di", path: [at(5, 6)] }, ], { ...far, strikes: [{ ...far.strikes[0], at: 3 }] }), "strike", (e) => !e.hit), "đòn bắn xa nhắm ô: rời ô sau khi bị ngắm thì trượt"); }
ok(has(runBeats(field(), [shot(at(4, 5))], null), "act", (e) => e.hit) && has(runBeats(field(), [shot(at(4, 4))], null), "act", (e) => !e.hit), "đòn xa của ta cũng phải đúng ô thú đứng");
ok(has(runBeats(field({ foe: { cell: at(4, 1) } }), [shot(at(4, 1))], null), "act", (e) => !e.hit && e.why === "Ngoài tầm"), "ngoài tầm thì không trúng");
{ const t = Array(CELLS).fill("dat"); t[at(4, 6)] = "nui"; ok(has(runBeats(field({ terrain: t, foe: { cell: at(4, 2) } }), [shot(at(4, 2))], null), "act", (e) => e.hit), "đứng trên núi thì bắn xa thêm một ô"); }
{ const t = Array(CELLS).fill("dat"); t[at(4, 7)] = "dam"; const r = runBeats(field({ terrain: t }), [{ k: "di", path: [at(4, 7)] }], null); ok(has(r, "step", (e) => e.beat === 2), "vào đầm tốn gấp đôi nhịp"); }
ok(runBeats(field({ hero: { rate: 2 } }), [{ k: "di", path: [at(4, 7), at(4, 8)] }], null).events.filter((e) => e.type === "step" && e.beat === 1).length === 2, "nhanh hơn hẳn thì một nhịp đi hai ô");

// ── ngắt chiêu, sát chiêu nối lượt, bỏ chạy, ẩn thân ──
ok(has(runBeats(field(), [{ k: "ho", ref: null }, { k: "ho", ref: null }, shot(at(4, 5), { beats: 2, breaks: true })], bite(5, 4, 2, "nang")), "cut", (e) => e.who === "foe"), "khống chế trúng lúc thú dồn đòn nặng thì ngắt được");
ok(!has(runBeats(field(), [{ k: "ho", ref: null }, { k: "ho", ref: null }, shot(at(4, 5), { beats: 2, breaks: true })], bite(5, 4, 2, "nang")), "strike"), "bị ngắt thì đòn nặng không ra");
{ let broke = 0; const cast = shot(at(4, 5), { kind: "move", beats: 8 }); runBeats(field(), [cast], bite(), { strike: () => ({ cut: true }), broken: () => { broke++; } }); ok(broke === 1, "đang vận sát chiêu mà choáng thì đứt chiêu"); }
{ const cast = shot(at(4, 5), { kind: "move", beats: 6 }), r1 = runBeats(field(), [{ k: "di", path: [at(4, 7)] }, cast], null); ok(r1.field.carry?.left === 2 && has(runBeats(r1.field, [], null), "act", (e) => e.beat === 2), "sát chiêu vận dở thì nối sang lượt sau"); }
ok(runBeats(field({ hero: { cell: at(4, 8) }, foe: { cell: at(4, 0) } }), [{ k: "thoat" }], bite()).escaped && !runBeats(field(), [{ k: "thoat" }], null).escaped, "chỉ rời trận được ở ô mép");
{ const f = field({ foe: { cell: at(4, 2) } }), go = bite(5, 3, 1, "thuong", 5), seen = runBeats(f, [{ k: "di", path: [at(5, 6), at(6, 6), at(7, 6)] }], go), hid = runBeats(f, [{ k: "an", ref: "x" }, { k: "di", path: [at(5, 6), at(6, 6), at(7, 6), at(8, 6)] }], go);
  ok(has(seen, "strike", (e) => e.hit) && !has(hid, "strike", (e) => e.hit), "ẩn thân thì thú đuổi tới chỗ thấy sau cùng"); }
{ const f = field(), before = JSON.stringify(f), acts = [...away], a0 = JSON.stringify(acts); runBeats(f, acts, bite()); ok(JSON.stringify(f) === before && JSON.stringify(acts) === a0, "không sửa dữ liệu đầu vào"); }

// ── phiên trận thật ──
{ // mẹo không được chỉ bảo đánh thêm khi đòn sắp trúng
  const p: any = { ...newProgress({ name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } } as any) }; p.body = { hp: 80, str: 10, def: 1, speed: 6 }; p.hp = 80; { const g = Object.values(GU_GAME).filter((x) => x.combat?.ctrl?.slow).sort((a, b) => a.rank - b.rank)[0]; p.rank = g.rank; p.chanNguyen = 600; p.gu = [{ ...newGu(g.id, "mua", g.rank), refined: true, will: 0 }]; } let seen = 0, bad = 0;
  for (let i = 0; i < 60; i++) { const b = createBoard({ name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } } as any, p, ENEMIES.find((e) => e.id === "cho-hoang")!, "dat", rng(i)); for (let t = 0; t < 4 && !b.done(); t++) { const f = b.field(), way = toward(f.terrain, f.hero.cell, f.foe.cell, 1), fist = b.options().at(-1)!.act, plan: Act[] = way.length ? [{ k: "di", path: way.slice(0, BEATS) }] : [fist]; if (b.planWhy(plan)) break; const blow = b.preview(plan).events.some((e) => e.type === "strike" && e.hit && e.target < 0), tip = advice(b, plan).text; if (blow && tip.includes("đánh thêm")) { seen++; if (!tip.includes("trúng đòn")) bad++; } b.resolve(plan); } }
  ok(seen > 0 && !bad, `mẹo nhắc đòn sắp trúng trước khi bảo đánh thêm (${seen} lần)`);
}
/** Đi tới cách thú đang đứng ba ô: Nguyệt Quang Cổ vừa tầm, còn dư nhịp để đánh */
/** Đi vài lượt tới khi thú vào tầm 3 (sân rộng hơn một lượt đi) */
const walkUp = (b: any) => { for (let k = 0; k < 6 && !b.done(); k++) { const f = b.field(), path = toward(f.terrain, f.hero.cell, f.foe.cell, 3); while (path.length && b.planWhy([{ k: "di", path }])) path.pop(); if (!path.length) return; b.resolve([{ k: "di", path }]); } };
const c: any = { name: "T", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 60 }, createdAt: 0 };
const mk = (ids: string[], o: any = {}) => { const p: any = { ...newProgress(c), rank: 1, chanNguyen: 600, body: { hp: 80, str: 10, def: 1, speed: 6 }, ...o }; p.hp = 80; p.gu = ids.map((id) => ({ ...newGu(id, "mua", 1), refined: true, will: 0 })); return p; };
const boar = ENEMIES.find((e) => e.id === "heo-rung")!, kit = ["moonlight-gu", "bear-strength-gu", "jade-skin-gu", "clear-wind-wheel-gu"];
{ const play = () => { const b = createBoard(c, mk(["moonlight-gu"]), boar, "rung", rng(9)); while (!b.done()) b.resolve(autoPlan(b)); return [b.result().outcome, b.result().hpAfter, b.turn()].join(); }; ok(play() === play(), "cùng hạt ngẫu nhiên thì ra cùng một trận"); }
{ const p = mk(kit), before = JSON.stringify(p); const b = createBoard(c, p, boar, "dam", rng(3)); while (!b.done()) b.resolve(autoPlan(b)); const r = b.result(); ok(JSON.stringify(p) === before, "không sửa nhân vật"); ok(r.essenceUsed > 0 && Object.keys(r.guWear).length > 0, "tốn chân nguyên và hao độ bền Cổ"); }
{ const b = createBoard(c, mk(kit), boar, "dat", rng(4)), ho = b.tools().ho!; b.resolve([{ k: "ho", ref: ho.uid }]); const e0 = b.s.view().essence; b.resolve([]); const used = e0 - b.s.view().essence; ok(Math.abs(used - b.s.view().cap * 0.01 * BEATS) < 1, "Cổ phòng ngự đang bật hút chân nguyên mỗi nhịp"); }
{ const b = createBoard(c, mk(kit, { chanNguyen: 20 }), boar, "dat", rng(4)), ho = b.tools().ho!; b.resolve([{ k: "ho", ref: ho.uid }]); ok(b.field().guard === null && b.s.view().essence >= 0, "cạn chân nguyên thì Cổ phòng ngự tắt"); }
{ const b = createBoard(c, mk(["moonlight-gu"], { chanNguyen: 0 }), boar, "dat", rng(4)), o = b.options(); ok(!o[0].ok && o.at(-1)!.ok && b.planWhy([o[0].act]) !== null, "hết chân nguyên chỉ còn quyền cước"); }
{ const b = createBoard(c, mk(["moonlight-gu"]), boar, "dat", rng(4)), a = b.options()[0].act; ok(b.planWhy([a, a]) !== null && b.planWhy([a]) === null && b.planWhy([{ k: "di", path: Array(11).fill(0) }]) === "Hết nhịp", "mỗi Cổ một lần mỗi lượt, không quá số nhịp của lượt"); }
{ const king = beastStats(ENEMIES.find((e) => !e.human && ["phun", "vong"].includes(attacksOf(e.id)[0]))!, true), scout = Object.values(GU_GAME).find((g) => g.util?.scout)!.id; const see = (ids: string[]) => { for (let i = 0; i < 60; i++) { const b = createBoard(c, mk(ids), king, "dat", rng(i)); if (b.shown().plan?.intent === "thuong") return b.shown(); } }; ok(see([])!.hidden === 1 && see([scout])!.hidden === 0, "thú vương giấu đòn sau, có Cổ trinh sát thì thấy hết"); }
{ const b = createBoard(c, mk(["moonlight-gu"]), { ...boar, hp: 1e7, atk: 0 }, "dat", rng(4)); while (!b.done()) b.resolve([]); ok(b.turn() === TURN_LIMIT && b.result().outcome === "draw", "trận quá dài thì bất phân thắng bại"); }
{ const b = createBoard(c, mk([], { pets: [{ uid: "p1", enemyId: "da-lang", hp: 60, king: false }] }), { ...boar, hp: 1e6 }, "dat", rng(4)); let bites = 0; for (let i = 0; i < 4 && !b.done(); i++) bites += b.resolve([]).filter((e) => e.type === "bite").length; ok(bites > 0, "thú nô dịch tự áp sát và cắn"); }
{ const f = field({ foe: { cell: at(4, 4) }, pets: [{ cell: at(4, 5), bites: 0 }] }), r = runBeats(f, [{ k: "di", path: [at(4, 5), at(4, 4)] }, { k: "di", path: [at(4, 3)] }], null);
  ok(r.events.every((e) => e.type !== "step" || NEXT[e.from].includes(e.to)) && r.field.hero.cell === at(4, 6), "chặng đầu bị chặn thì chặng sau không nhảy cóc"); }
{ const f = field({ foe: { cell: at(4, 1) } }), r = runBeats(f, [{ k: "di", path: [at(4, 7), at(4, 8)] }], bite()), end = frameAt(f, r.events, BEATS), go = frameAt(f, r.events, 1);
  ok(end.hero === r.field.hero.cell && end.foe === r.field.foe.cell && go.hero === at(4, 7) && frameAt(f, r.events, 0).hero === at(4, 6), "cảnh theo nhịp khớp với kết quả giải"); }
{ const b = createBoard(c, mk(["moonlight-gu"]), { ...boar, hp: 1e6 }, "dat", rng(4)); walkUp(b); const a = b.aimed([b.options()[0].act]).at(-1)!;
  ok(a.k === "danh" && a.cell != null, "đòn bắn xa chưa chọn ô thì nhắm theo bóng mờ");
  const hp0 = b.s.view().enemy.hp, ev = b.resolve([a]), last = ev.filter((e) => e.type === "hp").at(-1)!;
  ok(ev.filter((e) => e.type === "hp").length === BEATS && last.type === "hp" && last.foe < hp0, "diễn biến có khí huyết từng nhịp"); }
{ let out = false; for (let i = 0; i < 12 && !out; i++) { const b = createBoard(c, mk([]), { ...boar, hp: 1e6, atk: 0 }, "dat", rng(i)); for (let k = 0; k < 6 && !b.done(); k++) { const go = b.flee(); ok(b.planWhy(go) === null, "kế hoạch bỏ chạy luôn hợp lệ"); b.resolve(go); } out = b.done() && b.result().outcome === "retreat"; } ok(out, "bấm Bỏ chạy vài lượt thì ra khỏi trận"); }
// ── mẹo, chờ ──
{ const r = runBeats(field(), [{ k: "cho" }, { k: "cho" }, { k: "di", path: [at(4, 7)] }], null); ok(r.events[0].type === "step" && r.events[0].beat === 3, "chờ hai nhịp rồi mới bước"); }
{ // người mới chỉ làm theo mẹo: chạm thú, chạm thẻ, chờ, né, ra tay. Phải thắng được
  let wins = 0, stuck = 0; const N = 20;
  for (let i = 0; i < N; i++) { const b = createBoard(c, mk(["moonlight-gu"]), boar, "dat", rng(i));
    while (!b.done()) { let plan: Act[] = [];
      for (let k = 0; ; k++) { const t = advice(b, plan), pre = b.preview(plan), me = pre.field.hero.cell; if (k > 14) { stuck++; break; } if (t.at === "go") break;
        if (t.at === "flee") { plan = b.flee(); break; }
        if (t.at === "wait") { plan = [...plan, { k: "cho" }]; continue; }
        if (t.at === "cards") { const o = b.options().find((x) => !x.self && !b.planWhy([...plan, x.act]) && b.preview([...plan, x.act]).events.some((e) => e.type === "act" && e.act === x.act && e.hit))!; plan = [...plan, o.act]; continue; }
        let path = t.at === "foe" ? toward(b.field().terrain, me, pre.field.foe.cell, 1) : pathTo(b.field().terrain, me, (n) => t.safe!.includes(n))!;
        while (path.length && b.planWhy([...plan, { k: "di", path }])) path = path.slice(0, -1);
        if (!path.length) break; plan = [...plan, { k: "di", path }]; }
      b.resolve(b.aimed(plan)); }
    wins += +(b.result().outcome === "win"); }
  ok(stuck === 0 && wins >= N * 0.7, `làm theo mẹo thì thắng heo rừng ${wins}/${N}, không kẹt (${stuck})`); }
// ── số trên thẻ ──
{ const near: number[] = []; for (let i = 0; i < 40; i++) { const b = createBoard(c, mk(["moonlight-gu"]), { ...boar, hp: 1e6 }, "thanh", rng(i)); walkUp(b);
    for (let k = 0; k < 4 && !b.done(); k++) { const o = b.options()[0], acts = b.aimed([o.act]), hp0 = b.s.view().enemy.hp; b.resolve(acts); const d = hp0 - b.s.view().enemy.hp; if (d > 0) near.push(d / o.hit); } }
  const sorted = near.sort((x, y) => x - y), median = sorted[sorted.length >> 1]; ok(near.length > 50 && Math.abs(median - 1) < 0.12, `số trên thẻ khớp sát thương thật (${median.toFixed(2)})`); }
// ── ô đi được, ô đứng đánh tới, sát thương dự kiến ──
{ const f = field({ hero: { cell: at(4, 4) }, foe: { cell: at(13, 4) } }), t = [...f.terrain]; t[at(5, 4)] = "dam"; t[at(3, 4)] = "vuc"; const n1 = walkable({ ...f, terrain: t }, at(4, 4), 1);
  ok(walkable(f, at(4, 4), 1).length === 6 && n1.length === 4 && !n1.includes(at(5, 4)) && !n1.includes(at(3, 4)), "một nhịp: sáu ô kề, trừ đầm và vực");
  ok(!walkable({ ...f, hero: { ...f.hero, slow: true } }, at(4, 4), 1).length && walkable({ ...f, hero: { ...f.hero, rate: 2 } }, at(4, 4), 1).length === 18 && walkable(f, at(4, 4), 9).some((n) => n % COLS >= SIZE) && !walkable(f, at(4, 4), 9).includes(f.foe.cell), "trói chân, nhanh hơn hẳn đều được tính; đi sang nửa kia được, không vào ô thú đứng"); }
// ── chọn ô để tung chiêu ──
{ const calm = { ...boar, hp: 1e6, atk: 0 }; let bad = 0, hit = 0, tried = 0, walked = 0;
  for (let i = 0; i < 24; i++) { const b = createBoard(c, mk(kit), calm, (["dat", "rung", "dam", "nui"] as const)[i % 4], rng(i)); walkUp(b); const foe = b.field().foe.cell, me = b.field().hero.cell;
    for (const o of b.options().filter((x) => (x.act as any).range > 0)) for (const n of [foe, me + 2, me + COLS, 0, CELLS - 1]) {
      const r = b.castAt([], o.act as any, n); if ("why" in r) { if (!r.why) bad++; continue; }
      const e: any = b.preview(r.acts).events.find((x) => x.type === "act" && x.act === r.act);
      if (b.planWhy(r.acts) || r.acts.at(-1) !== r.act || !e || e.why || (n !== foe && e.cell !== n)) bad++;
      if (r.acts.length > 1) walked++;
      if (n === foe) { tried++; if (e?.hit) hit++; } } }
  ok(bad === 0 && walked > 20, `chọn ô nào cũng ra kế hoạch hợp lệ tới tầm, hoặc báo lý do (${bad}, tự đi ${walked})`); ok(tried > 20 && hit / tried > 0.95, `chạm thẳng vào thú thì trúng dù nó đang chạy (${hit}/${tried})`); }
{ const b = createBoard(c, mk(["moonlight-gu"]), boar, "thanh", rng(4)), a = b.options()[0].act as any, empty: any = b.castAt([], a, HERO_AT + 2), again: any = b.castAt(empty.acts, a, HERO_AT + 1, 0), far: any = b.castAt(empty.acts, a, FOE_AT + 3, 0);
  ok(empty.acts.length === 1 && empty.act.cell === HERO_AT + 2, "đánh vào ô trống được, không cần gần thú"); ok(again.acts.length === 1 && again.act.cell === HERO_AT + 1 && !!far.why, "nhắm lại thì đổi ô, ngoài tầm thì báo");
  ok("why" in b.castAt([], a, HERO_AT) && areaOf(b.field().terrain, HERO_AT, HERO_AT, 3, "no").size === 7, "chiêu có hướng không nhắm chỗ đang đứng, chiêu nổ thì nổ quanh mình được"); }
{ const f = field({ foe: { cell: at(4, 5) } }), miss = runBeats(f, [shot(at(5, 6), { range: 1, kind: "fist" })], null); ok(has(miss, "act", (e) => !e.hit && e.cell === at(5, 6)), "đòn kề cũng đánh đúng ô đã chọn"); }
{ const full = createBoard(c, mk(kit), boar, "dat", rng(1)); ok(!full.reach(Array(BEATS).fill({ k: "cho" })).length && full.forecast([]).deal === 0, "hết nhịp thì không ô nào sáng, chưa xếp chiêu thì không có sát thương dự kiến"); }
{ let n = 0, sum = 0, real = 0, lied = 0, sure = 0; for (let i = 0; i < 80; i++) { const b = createBoard(c, mk(["moonlight-gu"]), { ...boar, hp: 1e6 }, "thanh", rng(i)); walkUp(b); if (b.done()) continue; const acts = b.aimed([b.options()[0].act]), d = b.forecast(acts), hp0 = b.s.view().enemy.hp; b.resolve(acts); if (d.deal) { n++; sum += d.deal; real += hp0 - b.s.view().enemy.hp; }
    const w = createBoard(c, mk(["moonlight-gu"]), { ...boar, hp: 6 + (i % 12) }, "thanh", rng(i)); walkUp(w); if (w.done()) continue; const go = w.aimed([w.options()[0].act]); if (w.forecast(go).sure) { sure++; w.resolve(go); if (!w.done()) lied++; } }
  ok(n > 40 && Math.abs(real / sum - 1) < 0.15, `sát thương dự kiến khớp thật (${(real / sum).toFixed(2)})`); ok(sure > 5 && lied === 0, `báo đủ hạ thì hạ được (${sure} lần, sai ${lied}, mỗi đòn ${(sum / n).toFixed(1)})`); }
{ const p = mk(["moonlight-gu"]), b = createBoard(c, p, boar, "dat", rng(2)); ok(b.options().every((o) => o.fail === 0), "Cổ và quyền cước không có tỉ lệ hỏng"); }
// ── đi khắp sân ──
{ const L = at(8, 4), Q = at(9, 4), f = field({ hero: { cell: L }, foe: { cell: at(13, 4) } });
  ok(runBeats(f, [{ k: "di", path: [Q, at(10, 4)] }], null).field.hero.cell === at(10, 4) && pathTo(f.terrain, L, (n) => n === Q)?.length === 1, "người chơi bước sang nửa kia được");
  const r = runBeats(field({ hero: { cell: at(3, 4) }, foe: { cell: at(10, 4) } }), [], bite()); ok(r.field.foe.cell % COLS < SIZE && has(runBeats(r.field, [], bite()), "strike", (e) => e.hit), "thú đuổi sang tận nơi rồi mới vồ"); }
// ── tầm vồ ──
{ const f = field({ hero: { cell: at(3, 4) }, foe: { cell: at(10, 4) } }), r = runBeats(f, [], bite()); ok(!has(r, "aim") && !has(r, "strike") && hexDist(r.field.foe.cell, at(3, 4)) === 2, "còn ngoài tầm thì thú chỉ chạy lại gần, không vồ"); }
{ const f = field({ hero: { cell: at(3, 4) }, foe: { cell: at(8, 4) } }), near = runBeats(f, [], bite()), wide = runBeats(f, [], bite(5, 3, 1, "thuong", 3)); // đi 2 nhịp thì còn cách 3 ô
  ok(!has(near, "strike") && has(wide, "strike", (e) => e.hit) && hexDist(wide.field.foe.cell, at(3, 4)) === 1, "vồ xa 3 ô thì với tới, vồ xong đứng ngay cạnh người chơi");
  const dodge = runBeats(f, [{ k: "cho" }, { k: "cho" }, { k: "cho" }, { k: "di", path: [at(2, 4), at(1, 4)] }], bite(5, 3, 1, "thuong", 3)); ok(has(dodge, "strike", (e) => !e.hit) && dodge.field.foe.cell === at(3, 4), "vồ hụt thì đáp xuống đúng ô đã nhắm"); }
{ const f = field({ hero: { cell: at(3, 4) }, foe: { cell: at(10, 4) } }), r = runBeats(f, [], { intent: "thuong", strikes: [{ at: 2, lock: 2, reach: 5, leap: 0, far: true, mult: 1 }] }), aim = r.events.find((e) => e.type === "aim")!; ok(frameAt(f, r.events, aim.beat).foe === at(8, 4) && r.field.foe.cell !== at(3, 4) && !r.events.some((e) => e.type === "step" && e.leap), "thú phun lại gần đủ 5 ô mới bắn, bắn xong không nhảy tới"); }
{ const { t, f } = (() => { const t = Array(CELLS).fill("dat"); for (const n of NEXT[at(4, 6)]) if (n !== at(4, 7)) t[n] = "vuc"; return { t, f: field({ terrain: t, foe: { cell: at(4, 8) } }) }; })(), r = runBeats(f, [], bite()); ok(has(r, "strike", (e) => e.hit) && t[r.field.foe.cell] !== "vuc" && r.field.foe.cell === at(4, 7), "không đáp xuống vực hay ô đã có người"); }
{ let bad = 0, crossed = 0; const three = groupEnemy(boar, boar, 3, boar.rank); for (let i = 0; i < 24; i++) { const b = createBoard(c, mk(kit, { pets: [{ uid: "p1", enemyId: "da-lang", hp: 60, king: false }] }), three, (["dat", "rung", "dam", "nui"] as const)[i % 4], rng(i));
    while (!b.done()) { const f = b.field(), acts = autoPlan(b, 20), ev = b.resolve(acts); for (let k = 0; k <= BEATS; k++) { const s = frameAt(f, ev, k), here = [s.hero, ...s.pets, ...herdCells(f.terrain, s.foe, s.herd, [s.hero, ...s.pets])].filter((n) => n >= 0); if (new Set(here).size !== here.length || here.some((n) => f.terrain[n] === "vuc")) bad++; if (s.foe % COLS < SIZE) crossed++; } } }
  ok(bad === 0 && crossed > 0, `đánh trọn trận với cả bầy: không ai đứng chung ô, không ai vào vực (${bad})`); }
{ const plan = (e: any, speed: number) => Array.from({ length: 30 }, (_, i) => createBoard(c, mk([], { body: { hp: 80, str: 10, def: 1, speed } }), e, "dat", rng(i)).shown().plan!), of = (id: string) => ENEMIES.find((e) => e.id === id)!;
  const reaches = (id: string, speed = 30) => { const all = plan(of(id), speed), at0 = (nang: boolean) => [...new Set(all.filter((q) => (q.intent === "nang") === nang).map((q) => q.strikes[0].reach))].join(); return `${at0(false)}/${at0(true)}`; };
  ok(reaches("heo-rung") === `${1 + POUNCE_BASE}/${2 + POUNCE_BASE}` && reaches("gau-nui") === `${2 + POUNCE_BASE}/${3 + POUNCE_BASE}` && reaches("phi-hung") === `${3 + POUNCE_BASE}/${4 + POUNCE_BASE}`, `tầm vồ theo chuyển của thú, đòn nặng xa thêm một ô (${reaches("heo-rung")}, ${reaches("gau-nui")}, ${reaches("phi-hung")})`);
  ok(reaches("dien-lang", 1) === `${2 + POUNCE_BASE}/${3 + POUNCE_BASE}`, "thú nhanh hơn người chơi hẳn thì vồ xa thêm một ô");
  const spitter = ENEMIES.find((e) => e.rank === 1 && ["phun", "vong"].includes(attacksOf(e.id)[0]))!; ok(plan(spitter, 6).every((q) => q.strikes.every((k) => k.far && k.reach === SPIT_REACH)), `thú phun xa ${SPIT_REACH} ô (${spitter.name})`); }
{ // người mới chỉ đánh được ô kề, cứ đi thẳng tới thú nhất chuyển: vồ xong nó đứng cách nhiều nhất 2 ô, lượt sau bước một ô là đấm được
  let far = 0, n = 0; for (const e of ENEMIES.filter((x) => x.rank === 1 && !x.unique && !x.pack && !["phun", "vong"].includes(attacksOf(x.id)[0]))) for (let i = 0; i < 12; i++) { const b = createBoard(c, mk([]), { ...e, hp: 1e6 }, "dat", rng(i));
    for (let t = 0; t < 4 && !b.done(); t++) { const f = b.field(), way = toward(f.terrain, f.hero.cell, f.foe.cell, 1); while (way.length && b.planWhy([{ k: "di", path: way }])) way.pop(); const ev = b.resolve(way.length ? [{ k: "di", path: way }] : []); if (ev.some((x) => x.type === "strike")) { n++; const end = frameAt(f, ev, BEATS); if (hexDist(end.hero, end.foe) > 2) far++; } } }
  ok(n > 50 && far === 0, `bị thú nhất chuyển vồ thì lượt sau người chỉ đánh được ô kề luôn đánh trả được (${n} đòn, sai ${far})`); }
// ── phạm vi trúng ──
{ const flat = Array(CELLS).fill("dat"), me = at(4, 4), size = (s: any, r = 3, cell = at(7, 4), t = flat) => areaOf(t, me, cell, r, s), cone = size("quat"), line = size("xuyen", 5, at(6, 4));
  ok(size("don").size === 1 && size("no").size === 7 && size("giang").size === 7 && size("lon").size === 19, "đơn 1 ô, nổ và giăng 7 ô, nổ lớn 19 ô");
  ok(line.size === 5 && line.has(at(9, 4)) && !line.has(me), "xuyên đi hết tầm, quá cả ô nhắm");
  ok([...cone.keys()].every((n) => hexDist(n, me) <= 3 && n !== me) && cone.has(at(5, 4)) && cone.has(at(7, 4)) && !cone.has(at(3, 4)) && cone.size >= 6, `quạt mở về phía ô nhắm, dài 3 ô (${cone.size} ô)`);
  ok(NEXT[me].every((d) => { const n = size("quat", 3, d).size; return n === cone.size; }), "quạt sáu hướng rộng như nhau");
  const wood = [...flat]; wood[at(6, 4)] = "rung"; ok(!size("xuyen", 5, at(5, 4), wood).has(at(7, 4)) && !size("quat", 3, at(5, 4), wood).has(at(7, 4)), "rừng chặn phần phía sau");
  ok([at(0, 0), at(17, 8), at(0, 8)].every((c0) => [...size("lon", 30, c0).keys(), ...size("xuyen", 30, c0).keys()].every((n) => n >= 0 && n < CELLS)), "sát mép sân không văng ra ngoài");
  const f = (foe: number) => field({ hero: { cell: at(6, 4) }, foe: { cell: foe } }), go = (foe: number, shape: any, cell: number | null) => runBeats(f(foe), [shot(cell, { shape })], null).events.find((e) => e.type === "act") as any;
  ok(!go(at(10, 4), "don", at(9, 4)).hit && go(at(10, 4), "no", at(9, 4)).hit && Math.abs(go(at(10, 4), "no", at(9, 4)).hits[0].part - 0.6) < 1e-9, "thú lệch một ô: đơn trượt, nổ trúng rìa 60%");
  ok(!go(at(10, 4), "no", null).hit && go(at(9, 4), "no", null).hits[0].part === 1, "không chọn ô thì nhắm thẳng thú: ngoài tầm là không tới, trong tầm là trúng tâm"); }
{ const names = new Set(Object.values(GU_GAME).map((g) => g.name.replace(/ Cổ$/, ""))), moves = new Set(Object.values(MOVE_BY_ID).map((m) => m.name)), all = GU_SHAPES.flatMap(([, s]) => [...s]), mv = MOVE_SHAPES.flatMap(([, s]) => [...s]);
  ok(all.every((n) => names.has(n)) && mv.every((n) => moves.has(n)), `tên trong bảng phạm vi đều có thật (${[...all.filter((n) => !names.has(n)), ...mv.filter((n) => !moves.has(n))].join(", ")})`);
  ok(new Set(all).size === all.length && new Set(mv).size === mv.length, "không tên nào nằm hai kiểu");
  const lost = Object.values(GU_GAME).filter((g) => g.combat && all.includes(g.name.replace(/ Cổ$/, "")) && guShape(g) === "don").map((g) => g.name); ok(!lost.length, `Cổ có tên trong bảng đều nhận đúng kiểu (${lost})`);
  ok(moveShape("Tinh Vũ", undefined) === "lon" && guShape(GU_GAME["bear-strength-gu"]) === "don", "sát chiêu có kiểu riêng, đòn kề là đơn"); }
// ── nhiều Cổ: thử nhanh từng thẻ phải ra đúng như xem trước cả kế hoạch ──
{ const all = Object.values(GU_GAME).filter((g) => g.combat).map((g) => g.id), b = createBoard(c, mk(all), { ...boar, hp: 1e6 }, "rung", rng(5)); let same = true, fresh = true;
  for (let t = 0; t < 4 && !b.done(); t++) {
    const way = toward(b.field().terrain, b.field().hero.cell, b.field().foe.cell, 1).slice(0, 2);
    for (const plan of [[], way.length ? [{ k: "di", path: way } as Act] : []]) for (const o of b.options()) { const a = o.act as any, e: any = b.preview([...plan, a]).events.find((x) => x.type === "act" && x.act === a), q = b.tryAct(plan, a); if (!!e !== !!q || (e && (e.hit !== q!.hit || e.why !== q!.why))) same = false; }
    const was = b.options(); b.resolve(autoPlan(b)); if (b.options() === was) fresh = false;
  }
  ok(same, "thử nhanh từng thẻ khớp với xem trước"); ok(fresh, "giải lượt xong thì danh sách thẻ được tính lại"); }
{ const all = Object.values(GU_GAME).filter((g) => g.combat).map((g) => g.id), herd = groupEnemy(boar, boar, 3, boar.rank); let long = 0, lost = 0;
  for (let i = 0; i < 4; i++) { const p = mk(all, { rank: 3, chanNguyen: 6000, body: { hp: 900, str: 60, def: 10, speed: 14 } }); p.hp = 500; const b = createBoard(c, p, herd, "dat", rng(i * 31 + 5)); while (!b.done()) b.resolve(autoPlan(b)); long = Math.max(long, b.turn()); if (b.result().outcome !== "win") lost++; }
  ok(lost === 0 && long <= 20, `có đủ mọi Cổ thì Tự đánh không đứng ì (lâu nhất ${long} lượt, không thắng ${lost})`); }
// ── DEV: dùng được mọi Cổ ──
{ const all = Object.values(GU_GAME).map((g) => g.id), locked = (rank: number) => { const p = mk(all, { rank }); p.chanNguyen = essenceCapacity(60, rank); return createBoard(c, p, boar, "dat", rng(1)).options().filter((o) => o.act.k === "danh" && o.act.kind === "gu" && !o.ok).length; };
  const before = [1, 2, 3, 4, 5].map(locked); debugFreeGu.set(true); const after = [1, 2, 3, 4, 5].map(locked); debugFreeGu.set(false);
  ok(before[0] > 100 && after.every((n) => n === 0), `bật công tắc DEV thì Cổ nào cũng dùng được (bị chặn ${before} → ${after})`); }
// ── bầy ──
{ const three = { ...groupEnemy(boar, boar, 3, boar.rank), def: 0 }, big = { ...three, hp: 4e5, pack: { ...three.pack!, packHp: 3e5 } };
  const near = (e: any, seed: number, gu = "moonlight-gu") => { for (let n = seed; ; n++) { const b = createBoard(c, mk([gu]), e, "thanh", rng(n)); walkUp(b); if (!b.done() && !b.missed().length) return b; } };
  const sum = (b: any) => b.field().herd.reduce((n: number, hp: number) => n + Math.max(0, hp), 0);
  { const b = near(big, 1); ok(b.field().herd!.length === 4 && sum(b) === 4e5 && b.s.view().enemy.hp === 4e5, "bầy 4 con: tổng khí huyết không đổi"); }
  { let same = true, only = true, many = 0; for (let n = 0; n < 40; n++) { const b = near(big, n * 50), was = b.field().herd!, e: any = b.resolve(b.aimed([b.options()[0].act])).find((x) => x.type === "act"), now = b.field().herd!; const hurt = now.flatMap((hp, i) => (hp < was[i] ? [i] : [])); if (hurt.some((i) => !e.hits.some((h: any) => h.i === i))) only = false; if (hurt.length > 1) many++; if (sum(b) !== b.s.view().enemy.hp) same = false; }
    ok(only && many > 10, `chiêu quạt trúng con nào con đó mất máu (${many}/40 lần trúng nhiều con)`); ok(same, "tổng máu từng con luôn khớp máu của trận"); }
  { const b = near(big, 3), cells = herdCells(b.field().terrain, b.field().foe.cell, b.field().herd), o = b.options().find((x) => x.name === "Quyền cước")!.act as any;
    ok(b.preview([o]).events.some((e) => e.type === "act" && e.hits.length === 1 && e.hits[0].i === 0), "đòn đơn không chọn thì đánh con dẫn bầy");
    const f = { ...b.field(), hero: { ...b.field().hero } }, far = cells[3]; ok((runBeats({ ...f, terrain: Array(CELLS).fill("dat") }, [shot(far, { range: 9 })], null).events.find((e) => e.type === "act") as any).hits.map((h: any) => h.i).join() === "3", "chọn con thứ tư thì trúng đúng con đó, không cần trúng đầu đàn"); }
  { const weak = { ...big, hp: 3e5 + 1 }, b = near(weak, 7); b.resolve(b.aimed([b.options()[0].act])); for (let n = 0; n < 6 && b.field().herd![0] > 0 && !b.done(); n++) b.resolve(autoPlan(b)); const h = b.field().herd!;
    ok(h[0] === 0 && h.filter((x) => x === -1).length === 1 && herdCells(b.field().terrain, b.field().foe.cell, h)[1] === b.field().foe.cell, `đầu đàn ngã: một con bỏ chạy, con kế lên dẫn bầy (${h})`); }
  { const h = [10, 0, 5, -1], l = herdCells(Array(CELLS).fill("dat"), at(13, 4), h); ok(l[0] === at(13, 4) && l[1] === -1 && l[2] >= 0 && l[3] === -1 && !herdCells(Array(CELLS).fill("dat"), at(13, 4), [0, 0]).some((n) => n >= 0), "con ngã, con chạy không còn trên sân"); }
  let won = 0; for (let n = 0; n < 20; n++) { const p2 = mk(["moonlight-gu", "jade-skin-gu"]); const b = createBoard(c, p2, { ...three, atk: 1 }, "rung", rng(n)); while (!b.done()) { b.resolve(autoPlan(b)); if (!b.done() && sum(b) !== b.s.view().enemy.hp) won = -99; } won += +(b.result().outcome === "win"); }
  ok(won >= 19, `đánh hết cả bầy thì thắng (${won}/20)`); }
{ const holes = Array(CELLS).fill("dat"); holes[at(14, 4)] = "vuc";
  ok([at(9, 0), at(9, 4), at(13, 4), at(17, 8)].every((foe) => { const l = packCells(holes, foe, 8); return new Set(l).size === 8 && l.every((m) => m !== foe && m !== at(14, 4)); }) && !packCells(holes, at(9, 4), 8, [at(10, 4)]).includes(at(10, 4)), "con theo mỗi con một ô, chừa ô đã có người, không đứng trong vực"); }
ok(Object.values(GU_GAME).filter((g) => g.combat).every((g) => [1, 3, 5].includes(guRange(g))), "Cổ công kích nào cũng có tầm");
if (fail) { console.log(`${fail} LỖI`); process.exitCode = 1; } else console.log("board: qua hết");
