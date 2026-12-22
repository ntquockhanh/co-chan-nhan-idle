// Trận tự né đòn: né được thì không mất máu, đứng yên thì trúng; cùng hạt ngẫu nhiên cho cùng kết quả; kết quả áp vào sự kiện gặp thú như trận thường
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { resolveEvent } from "../src/game/explore";
import { packEnemy } from "../src/game/packs";
import { ENEMIES } from "../src/combat/battle";
import { BEAST_TRAITS } from "../src/data/beastTraits";
import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
import { beastStats } from "../src/game/noDao";
import { FAR_MULT, INTERRUPT_CD, LEAD_CD, NEAR, NEAR_MULT, OPEN_MULT, FIELD, FOE_R, HERO_R, LOCK_AT, SPIT_R, spitAngles, STEP, TIME_LIMIT, attacksOf, createDodge, fieldFor } from "../src/combat/dodge";
import { dodgeInput } from "./sim/neBot";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const mk = (gu = true): any => { const p: any = newProgress(c); p.activity = "nghi"; if (gu) p.gu = [{ ...newGu("moonlight-gu", "mua", 1), refined: true }]; p.chanNguyen = 500; return p; };
const foe = (id: string) => ENEMIES.find((e) => e.id === id)!;
const play = (p: any, e: any, seed: number, move: (d: any) => { x: number; y: number }) => {
  const d = createDodge(c, p, e, seeded(seed)); let n = 0;
  while (!d.done() && n++ < (TIME_LIMIT + 5) / STEP) d.step(move(d));
  return { d, r: d.result() };
};
const still = () => ({ x: 0, y: 0 });

ok(Object.keys(BEAST_TRAITS).every((id) => attacksOf(id).length > 0), "loài nào cũng có kiểu đòn");
const p = mk(), before = JSON.stringify(p);
let hurt = 0, dodgedHp = 0, stillHp = 0;
for (let k = 1; k <= 10; k++) {
  const a = play(p, foe("heo-rung"), k * 31, still), b = play(p, foe("heo-rung"), k * 31, dodgeInput);
  hurt += a.d.w.taken; stillHp += a.r.hpAfter; dodgedHp += b.r.hpAfter;
}
ok(hurt > 0 && dodgedHp > stillHp, `né còn nhiều máu hơn đứng yên (${dodgedHp} > ${stillHp})`);
ok(JSON.stringify(p) === before, "trận không sửa tiến trình đang giữ");
const x = play(p, foe("da-lang"), 5, still).r, y = play(p, foe("da-lang"), 5, still).r;
ok(x.hpAfter === y.hpAfter && x.events.length === y.events.length, "cùng hạt ngẫu nhiên → cùng kết quả");
ok(x.outcome === "win" && x.essenceUsed > 0 && Object.values(x.guWear)[0] > 0, "thắng dã lang, có tốn chân nguyên và hao Cổ");
// chạy mãi không đánh: không ra chiêu, hết giờ thì bất phân
const run = play(mk(), foe("tho-nui"), 3, (d) => ({ x: Math.cos(d.w.time * 2), y: Math.sin(d.w.time * 2) }));
ok(run.r.essenceUsed === 0 && ["draw", "death"].includes(run.r.outcome), `chạy liên tục thì không ra chiêu (${run.r.outcome})`);
ok(run.d.w.hero.x >= 0 && run.d.w.hero.x <= FIELD.w && run.d.w.hero.y <= FIELD.h, "nhân vật không ra khỏi sân");
// không có Cổ: phải áp sát mới đánh được
const far = createDodge(c, mk(false), foe("coc-dam"), seeded(2));
for (let i = 0; i < 60; i++) far.step(still());
ok(!far.view().events.some((e) => e.type === "attack" && e.actor === "player"), "không Cổ, đứng xa thì quyền cước không tới");
// bỏ chạy: mỗi lượt một việc
const esc = createDodge(c, mk(), foe("tho-nui"), () => 0.01);
ok(!esc.act({ type: "escape" }) && !esc.done(), "chưa tới lượt thì chưa ra tay được");
esc.step(still());
ok(esc.done() && esc.result().outcome === "retreat", "tới lượt thì việc bấm sẵn tự làm; bỏ chạy thành công thì kết thúc trận");
// sát chiêu chưa học thì không biến thành một cú đấm từ xa
const bad = createDodge(c, mk(), foe("coc-dam"), seeded(6)); bad.step({ x: 1, y: 0 });
ok(!bad.act({ type: "move", id: "khong-co" }) && !bad.view().events.some((e) => e.type === "attack"), "chiêu không dùng được thì không ra đòn nào");
// bầy: thủ lĩnh ngã thì rời sân, trận vẫn kết thúc
const strong = mk(); strong.rank = 5; strong.chanNguyen = 1e5; strong.gu[0].durability = 1e6;
const pk = play(strong, packEnemy(3), 9, dodgeInput);
ok(pk.r.outcome === "win" && pk.d.w.foes.length <= 3, `đánh cả bầy: ${pk.r.outcome}, còn ${pk.d.w.foes.length} con hiện trên sân`);
// áp kết quả như trận thường
const at = { ...mk(), pendingEvent: { id: "da-thu", at: 0, enemyId: "da-lang" } } as any;
const res = resolveEvent(c, at, "ne-don", seeded(4), x);
ok(res.progress.pendingEvent === null && /^Hạ /.test(res.message) && at.pendingEvent, "thắng thì nhận đồ như trận thường, save cũ không bị sửa");
const dead = resolveEvent(c, at, "ne-don", seeded(4), { ...x, outcome: "death", winner: "enemy", hpAfter: 0 });
ok(/giết chết/.test(dead.message), "thua thì tử vong như trận thường");
// sân phủ kín màn hình: máy nào cũng rộng như nhau, chừa thanh khí huyết và hàng nút, vẫn né được như sân gốc
for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
  const f = fieldFor(w, h, 84, 86), q = createDodge(c, mk(), foe("heo-rung"), seeded(8), f);
  let inside = true;
  for (let i = 0; i < 600 && !q.done(); i++) { q.step({ x: i % 240 < 120 ? 1 : -1, y: i % 300 < 150 ? 1 : -1 }); const m = q.w.hero; inside &&= m.x >= 40 && m.x <= f.w - 40 && m.y >= f.top && m.y <= f.h - f.bottom; }
  ok(Math.abs(f.w * f.h - 1.2e6) < 1 && Math.abs(f.w / f.h - w / h) < 1e-6 && f.h - f.bottom - f.top > 200 && inside, `sân ${w}×${h}: đúng diện tích, đúng tỉ lệ, nhân vật ở trong`);
}
// vùng chạm: tự đo lại từng đòn bằng đúng các bán kính đem ra vẽ, số lần trượt phải khớp số lần né mà trận tính
for (const [id, kind] of [["heo-rung", "lao"], ["da-lang", "vo"], ["thach-hau", "vong"], ["doi-hang", "phun"]] as const) {
  let missed = 0, struck = 0, dodged = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const p2 = mk(); const q = createDodge(c, p2, foe(id), seeded(seed * 53)), rnd = seeded(seed * 7), v = new Map<number, { n: number; hit: boolean }>(), touch = new Map<object, boolean>();
    let dir = { x: 0, y: 0 }; const near = (o: { x: number; y: number }, r: number) => Math.hypot(q.w.hero.x - o.x, q.w.hero.y - o.y) < r + HERO_R;
    const land = (n: number, hit: boolean) => { const s = v.get(n) ?? { n: 0, hit: false }; s.n++; s.hit ||= hit; v.set(n, s); };
    for (let i = 0; i < 2400 && !q.done(); i++) {
      if (i % 40 === 0) dir = rnd() < 0.4 ? { x: 0, y: 0 } : { x: rnd() * 2 - 1, y: rnd() * 2 - 1 };
      const lunging = q.w.foes.filter((f) => f.phase === "lao"), circles = [...q.w.circles], spits = [...q.w.spits];
      q.step(dir);
      if (q.done()) break;
      for (const f of lunging) { if (near(f, FOE_R)) touch.set(f, true); if (f.phase !== "lao") { touch.get(f) ? struck++ : missed++; touch.delete(f); } }
      for (const k of circles) if (k.t >= k.dur) land(k.volley, near(k, k.r));
      for (const k of spits) if (!q.w.spits.includes(k)) land(k.volley, near(k, SPIT_R));
      for (const [n, s] of v) if (![...q.w.circles, ...q.w.spits].some((k) => k.volley === n)) { s.hit ? struck++ : missed++; v.delete(n); } // cả loạt đã xong
    }
    dodged += q.w.dodged;
  }
  ok(missed === dodged && missed > 0 && struck > 0, `vùng chạm đòn ${kind} khớp hình vẽ (trượt ${missed} = né ${dodged}, trúng ${struck})`);
}
// đòn bất ngờ: có đủ bốn kiểu, đúng điều kiện, luôn chừa thời gian né sau khi khoá hướng
const seen = new Map<string, number>(); let early = 0, wrong = 0;
for (const id of ["da-lang", "heo-rung", "gau-nui", "thach-hau", "coc-dam"]) for (let seed = 1; seed <= 30; seed++) {
  const q = createDodge(c, mk(), foe(id), seeded(seed * 71)), was = new Map<object, string>(); let first = true;
  for (let i = 0; i < 2400 && !q.done(); i++) {
    const h = q.w.hero, run = h.run, stood = h.still;
    q.step(Math.floor(i / 150) % 2 ? { x: Math.floor(i / 300) % 2 ? 1 : -1, y: 0.2 } : { x: 0, y: 0 });
    for (const f of q.w.foes) {
      if (f.phase === "ngam" && was.get(f) !== "ngam" && was.get(f) !== "lao") {
        if (first && f.trick) wrong++; first = false;
        if (f.trick) seen.set(f.trick, (seen.get(f.trick) ?? 0) + 1);
        if (f.trick === "don" && run < 0.55 || f.trick === "vong" && stood < 0.95) wrong++;
      }
      if (f.phase === "ngam" && f.dur * (1 - LOCK_AT) < 0.25) early++;
      was.set(f, f.phase);
    }
  }
}
ok(["don", "vong", "lien", "toa"].every((k) => (seen.get(k) ?? 0) > 0) && !wrong && !early, `đòn bất ngờ đủ bốn kiểu, đúng điều kiện (${[...seen].map(([k, n]) => `${k} ${n}`).join(", ")}; sai ${wrong}, gấp ${early})`);
// nhịp khó đoán: lúc ngắm dài ngắn khác nhau, có cú nối, có vòng bám; loạt phun nào cũng chừa kẽ đứng lọt
{
  const durs = new Set<string>(); let second = 0, chased = 0, noGap = 0, firstOdd = 0;
  for (const id of ["da-lang", "thach-hau", "doi-hang"]) for (let seed = 1; seed <= 20; seed++) {
    const q = createDodge(c, mk(), foe(id), seeded(seed * 37)); let was = "", n = 0;
    for (let i = 0; i < 1800 && !q.done(); i++) {
      q.step(i % 200 < 100 ? { x: 1, y: 0 } : { x: 0, y: 0 });
      const f = q.w.foes[0]; if (q.w.circles.some((k) => k.chase)) chased++;
      if (f.phase === "ngam" && was !== "ngam") { if (n++ === 0 && (f.second || f.chain)) firstOdd++; durs.add(f.dur.toFixed(2)); }
      if (f.phase === "ngam" && f.second) second++;
      if (f.phase === "ngam" && f.attack === "phun") { const a = [...spitAngles(f)].sort((m, k) => m - k); if (!a.some((m, k) => k && (m - a[k - 1]) * 250 > 2 * (HERO_R + SPIT_R))) noGap++; }
      was = f.phase;
    }
  }
  ok(durs.size > 10 && second > 0 && chased > 0 && !noGap && !firstOdd, `nhịp khó đoán: ${durs.size} lúc ngắm khác nhau, có cú nối và vòng bám, đạn luôn có kẽ, đòn đầu vẫn là đòn thường`);
}
// thời cơ, khoảng cách, ngắt đòn, Cổ chủ công
{
  const kit = mk(), tank = (e: any) => ({ ...e, hp: 1e6, atk: 1 }), ctrlId = Object.values(GU_GAME).find((g) => g.combat?.ctrl?.slow)!.id;
  // sát thương trung bình của đòn đầu tiên khi đặt người cách thú `gap`, thú choáng hay không
  const blow = (gap: number, dazed: boolean) => {
    let sum = 0, n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const q = createDodge(c, kit, tank(foe("heo-rung")), seeded(seed * 35999)), f = q.w.foes[0];
      f.x = 400; f.y = 200; q.w.hero.x = 400; q.w.hero.y = 200 + gap;
      if (dazed) { f.phase = "choang"; f.dur = 9; }
      for (let i = 0; i < 30; i++) q.step(still());
      const hit = q.view().events.find((e) => e.type === "attack" && e.actor === "player") as any; if (!hit.crit && !hit.dodged) { sum += hit.damage; n++; }
    }
    return sum / n;
  };
  const mid = blow(300, false), near = blow(NEAR - 40, false), far = blow(600, false), open = blow(300, true), close = (a: number, b: number) => Math.abs(a / b - 1) < 0.12;
  ok(close(near / mid, NEAR_MULT) && close(far / mid, FAR_MULT) && close(open / mid, OPEN_MULT), `áp sát ×${(near / mid).toFixed(2)}, đứng xa ×${(far / mid).toFixed(2)}, thú choáng ×${(open / mid).toFixed(2)}`);

  const withCtrl = () => { const q = mk(); q.gu.push({ ...newGu(ctrlId, "mua", 1), refined: true }); q.chanNguyen = 1e5; return q; };
  // chạy tới lúc thú ngắm rồi bấm Cổ khống chế; trả về pha trước và sau
  const cut = (e: any, seed: number) => {
    const q = createDodge(c, withCtrl(), tank(e), seeded(seed)), uid = q.view().gus.find((g) => g.cat !== "cong")!.uid;
    const wait = () => { let n = 0; while (n++ < 3000 && !(q.w.foes[0].phase === "ngam" && q.w.foes[0].t > 0.1 && q.ready())) q.step({ x: Math.cos(q.w.time * 3), y: Math.sin(q.w.time * 3) }); };
    wait(); const f = q.w.foes[0], dur = f.dur, can = q.canCut(), did = q.act({ type: "gu", uid });
    return { q, f, dur, can, did, wait, uid };
  };
  const a = cut(foe("da-lang"), 5);
  ok(a.can && a.did && a.f.phase === "choang" && !a.q.canCut(), "Cổ khống chế lúc thú ngắm: ngắt đòn, thú choáng");
  a.wait();
  ok(a.q.w.cut > 0 ? (a.q.act({ type: "gu", uid: a.uid }), a.f.phase === "ngam") : false, `chưa đủ ${INTERRUPT_CD} giây thì không ngắt được lần nữa`);
  const k = cut(beastStats(foe("da-lang"), true), 5);
  ok(k.did && k.f.phase === "ngam" && k.f.dur > k.dur, "thú vương không bị ngắt, chỉ ngắm lâu hơn");

  const two = mk(); two.gu.push({ ...newGu("star-dart-gu", "mua", 1), refined: true }); two.chanNguyen = 1e5;
  const q = createDodge(c, two, tank(foe("da-lang")), seeded(3)), top = q.lead()!, other = q.view().gus.find((g) => g.cat === "cong" && g.defId !== top)!;
  ok(q.setLead(other.defId) && !q.setLead(top), "đổi Cổ chủ công xong phải chờ mới đổi tiếp");
  for (let i = 0; i < 30; i++) q.step(still());
  const used = q.view().events.find((e) => e.type === "attack" && e.actor === "player") as any;
  for (let i = 0; i < LEAD_CD / STEP; i++) q.step(still());
  ok(used?.skill === other.skill && q.setLead(top) && !q.setLead("khong-co"), "đứng yên thì thôi động đúng Cổ chủ công");
}
// Cổ bấm tay: lướt, hộ thể, ẩn thân; trinh sát; sát chiêu ngắt đòn; bầy rối loạn
{
  const withGu = (...ids: string[]) => { const q = mk(); q.gu.push(...ids.map((id) => ({ ...newGu(id, "mua", 1), refined: true }))); return q; };
  const none = createDodge(c, mk(), foe("heo-rung"), seeded(3));
  ok((["luot", "ho", "an"] as const).every((k) => none.toolView(k) === null && !none.tool(k, still())), "không mang Cổ thì không có nút");
  const raw = withGu("clear-wind-wheel-gu"); raw.gu[1].refined = false;
  ok(createDodge(c, raw, foe("heo-rung"), seeded(3)).toolView("luot") === null, "Cổ chưa luyện hóa thì không có nút");
  // lướt
  const run = createDodge(c, withGu("clear-wind-wheel-gu"), foe("heo-rung"), seeded(3)), x0 = run.w.hero.x, e0 = run.view().essence;
  ok(run.tool("luot", { x: 1, y: 0 }) && run.view().essence < e0, "lướt tốn chân nguyên");
  ok(!run.tool("luot", { x: 1, y: 0 }), "đang chờ thì không lướt tiếp được");
  for (let i = 0; i < 12; i++) run.step(still());
  const slid = run.w.hero.x - x0; ok(slid > 120 && slid < 180, `lướt một quãng rồi dừng (${Math.round(slid)})`);
  const dry = withGu("clear-wind-wheel-gu", "jade-skin-gu"); dry.chanNguyen = 0;
  const dr = createDodge(c, dry, foe("heo-rung"), seeded(3)); ok(!dr.tool("luot", still()) && !dr.tool("ho", still()), "hết chân nguyên thì không bấm được");
  const old = withGu("clear-wind-wheel-gu"); old.gu[1].durability = 0; ok(!createDodge(c, old, foe("heo-rung"), seeded(3)).tool("luot", still()), "Cổ hết độ bền thì không bấm được");
  // hộ thể: bấm lúc thú đang lao tới
  const block = (seed: number, e: any) => { const d = createDodge(c, withGu("jade-skin-gu"), e, seeded(seed)); const hp = d.view().player.hp;
    for (let i = 0; i < 1200 && !d.w.blocked && !d.done(); i++) { const f = d.w.foes[0]; if (f.phase === "lao") d.tool("ho", still()); d.step(still()); if (d.w.taken) break; } return { d, lost: hp - d.view().player.hp }; };
  const b1 = block(3, { ...foe("heo-rung"), hp: 9999 }), pierced = [3, 5, 8, 13, 21, 34].map((k) => block(k, { ...foe("heo-rung"), hp: 9999, rank: 2 })); // vài hạt: thân pháp có lúc tự lướt khỏi
  ok(b1.d.w.blocked === 1 && b1.lost === 0 && b1.d.w.taken === 0, "hộ thể cùng chuyển đỡ trọn đòn");
  ok(pierced.every((b) => b.d.w.blocked === 1) && pierced.some((b) => b.lost > 0), `thú cao chuyển hơn thì xuyên (mất ${pierced.map((b) => b.lost)})`);
  // ẩn thân: không có đòn mới, không tự thôi động, ra tay thì lộ
  const hid = withGu("breath-concealment-gu"); hid.rank = 3; hid.chanNguyen = 1e5;
  const hd = createDodge(c, hid, { ...foe("heo-rung"), hp: 9999 }, seeded(3)), esc0 = hd.view().escape;
  ok(hd.tool("an", still()) && hd.view().escape > esc0, "ẩn thân: dễ bỏ chạy hơn");
  let atk = false; for (let i = 0; i < 120; i++) { hd.step(still()); if (hd.w.foes[0].phase !== "di") atk = true; }
  ok(!atk && !hd.view().events.some((e) => e.type === "attack"), "đang ẩn: thú không ra đòn mới, mình không tự đánh");
  for (let i = 0; i < 60; i++) hd.step(still()); ok(hd.w.hide === 0 && hd.view().escape === esc0, "hết giờ thì lộ, tỉ lệ bỏ chạy về như cũ");
  // sát chiêu khống chế ngắt được đòn đang ngắm
  const mv = KILLER_MOVES.find((m) => m.minRank === 1 && !m.party && (m.effect.stun || m.effect.slow) && !Object.keys(m.items ?? {}).length)!;
  const q = mk(); q.rank = 3; q.chanNguyen = 1e5; q.gu = [mv.core, ...mv.supports.map((s) => s.gu ?? "jade-skin-gu")].map((id) => ({ ...newGu(id, "mua", 1), refined: true })); q.moves.known[mv.id] = 100;
  let cut = 0, tried = 0;
  for (let k = 1; k <= 12; k++) { const d = createDodge(c, q, { ...foe("heo-rung"), hp: 1e6 }, seeded(k * 7));
    for (let i = 0; i < 900; i++) { if (d.canCut() && d.view().moves.some((m) => m.id === mv.id && m.ok) && d.ready()) { tried++; d.act({ type: "move", id: mv.id }); if (d.w.foes[0].phase === "choang") cut++; break; } d.step({ x: 0.1, y: 0 }); } }
  ok(tried > 5 && cut > 0, `sát chiêu ${mv.name} ngắt đòn (${cut}/${tried})`);
  // bầy: thủ lĩnh ngã thì hoảng loạn, có con bỏ chạy
  const mid = { ...strong, rank: 3, gu: strong.gu.map((g: any) => ({ ...g })) }, big = packEnemy(3), bd = createDodge(c, mid, { ...big, atk: 1, hp: 1e6, pack: { ...big.pack!, packHp: 999990, brokenAtk: 1 } }, seeded(9)); let panic = false, fled = false;
  for (let i = 0; i < 4000 && !bd.done(); i++) { bd.step(dodgeInput(bd)); if (bd.w.foes.length < 4 && !panic) panic = bd.w.foes[0].phase === "choang" && bd.w.foes.some((f) => f.phase === "tron"); if (bd.w.foes.length === 2) fled = true; }
  ok(panic && fled, "thủ lĩnh ngã: bầy hoảng loạn, một con chạy khỏi sân");
}
console.log(fail ? `${fail} lỗi` : "tất cả qua"); process.exit(fail ? 1 : 0);
