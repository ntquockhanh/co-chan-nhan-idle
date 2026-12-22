// Trận tự né đòn: né được thì không mất máu, đứng yên thì trúng; cùng hạt ngẫu nhiên cho cùng kết quả; kết quả áp vào sự kiện gặp thú như trận thường
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { resolveEvent } from "../src/game/explore";
import { packEnemy } from "../src/game/packs";
import { ENEMIES } from "../src/combat/battle";
import { BEAST_TRAITS } from "../src/data/beastTraits";
import { FIELD, FOE_R, HERO_R, LOCK_AT, SPIT_R, spitAngles, STEP, TIME_LIMIT, attacksOf, createDodge, fieldFor } from "../src/combat/dodge";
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
ok(pk.r.outcome === "win" && pk.d.w.foes.length === 3, `đánh cả bầy: ${pk.r.outcome}, còn ${pk.d.w.foes.length} con hiện trên sân`);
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
console.log(fail ? `${fail} lỗi` : "tất cả qua"); process.exit(fail ? 1 : 0);
