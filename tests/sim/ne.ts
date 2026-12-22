// Bot đo trận tự né đòn: đứng yên / né với phản xạ người thường, so với trận tự động cùng thú.
import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { GU_GAME } from "../../src/data/guGame";
import { ENEMIES, simulateBattle, type EnemyDef } from "../../src/combat/battle";
import { createDodge, fieldFor, STEP } from "../../src/combat/dodge";
import { dodgeInput } from "./neBot";
import { essenceCapacity } from "../../src/data/realms";
import { maxHpOf } from "../../src/game/vitality";
import { packEnemy } from "../../src/game/packs";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const mk = (rank: number, gu: string) => { const p: any = newProgress(c); p.rank = rank; p.gu = [{ ...newGu(gu, "mua", 1), refined: true }]; p.chanNguyen = essenceCapacity(50, rank); p.hp = maxHpOf(p); return p; };
// màn hình đo: đt (390×844) hoặc máy tính (1280×800)
const FIELD = process.argv[3] === "pc" ? fieldFor(1280, 800, 72, 86) : fieldFor(390, 844, 84, 86);
const REACT = 0.28; // giây từ lúc thấy tới lúc chạy
function play(p: any, e: EnemyDef, seed: number, dodge: boolean) {
  const d = createDodge(c, p, e, seeded(seed), FIELD); const lag = Math.round(REACT / STEP); const q: any[] = [];
  while (!d.done()) { q.push(dodge ? dodgeInput(d) : { x: 0, y: 0 }); d.step(q.length > lag ? q.shift() : { x: 0, y: 0 }); }
  const r = d.result(); return { r, t: d.w.time, dodged: d.w.dodged, taken: d.w.taken };
}
const CTRL = Object.values(GU_GAME).find((g) => g.combat?.ctrl?.slow)!.id;
/** Người chơi biết tính: giữ đòn chờ thú choáng nếu nó sắp lao, ngắt đòn bằng Cổ khống chế, áp sát lúc thú rảnh */
function smart(p0: any, e: EnemyDef, seed: number) {
  const p = { ...p0, gu: [...p0.gu, { ...newGu(CTRL, "mua", 1), refined: true }] };
  const d = createDodge(c, p, e, seeded(seed), FIELD), lag = Math.round(REACT / STEP), q: any[] = [], uid = d.view().gus.find((g) => g.cat !== "cong")!.uid;
  let seen = 0;
  while (!d.done()) {
    const f = d.w.foes[0], h = d.w.hero; let m = dodgeInput(d);
    seen = d.canCut() ? seen + STEP : 0;
    if (seen > REACT && d.ready()) d.act({ type: "gu", uid });
    const free = f.phase === "di" || f.phase === "choang";
    if (!m.x && !m.y && free && d.range() !== "gan") m = { x: f.x - h.x, y: f.y - h.y };
    q.push(m); d.step(q.length > lag ? q.shift() : { x: 0, y: 0 });
  }
  const r = d.result(); return { r, t: d.w.time, dodged: d.w.dodged, taken: d.w.taken };
}
/** Người chơi mang thêm Cổ di chuyển, Cổ phòng thủ cùng chuyển và biết bấm */
const KIT: Record<number, string[]> = { 1: ["clear-wind-wheel-gu", "jade-skin-gu"], 2: ["revolving-gu", "white-jade-gu"] };
function kit(p0: any, e: EnemyDef, seed: number) {
  const p = { ...p0, gu: [...p0.gu, ...(KIT[p0.rank] ?? KIT[2]).map((g) => ({ ...newGu(g, "mua", 1), refined: true }))] };
  const d = createDodge(c, p, e, seeded(seed), FIELD), lag = Math.round(REACT / STEP), q: any[] = [];
  while (!d.done()) {
    q.push(dodgeInput(d)); const m = q.length > lag ? q.shift() : { x: 0, y: 0 };
    // để dành chân nguyên: lướt khi đã khoá hướng mà mình còn trên đường đòn; hộ thể khi thú, đạn hay vòng nổ đã sát người
    const h = d.w.hero, close = d.w.foes.some((f) => f.phase === "lao" && Math.hypot(f.x - h.x, f.y - h.y) < 130 && Math.abs(Math.cos(f.ang) * (h.y - f.y) - Math.sin(f.ang) * (h.x - f.x)) < 48)
      || d.w.spits.some((k) => Math.hypot(k.x - h.x, k.y - h.y) < 60) || d.w.circles.some((k) => k.dur - k.t < 0.15 && Math.hypot(k.x - h.x, k.y - h.y) < k.r + 16);
    if (close && !d.tool("ho", m) && d.w.guard <= 0) d.tool("luot", m);
    d.step(m);
  }
  const r = d.result(); return { r, t: d.w.time, dodged: d.w.dodged, taken: d.w.taken };
}
const N = 24, MOON = ["", "moonlight-gu", "moonglow-gu"];
const row = (label: string, p: any, e: EnemyDef) => {
  const f = (rs: any[]) => `${Math.round(100 * rs.filter((x) => x.r.outcome === "win").length / N)}% máu ${Math.round(rs.reduce((a, x) => a + x.r.hpAfter, 0) / N)}`;
  const run = (k: (i: number) => any) => Array.from({ length: N }, (_, i) => k(i * 97 + 11));
  const au = run((i) => ({ r: simulateBattle(c, p, e, seeded(i)) })), st = run((i) => play(p, e, i, false)), dg = run((i) => play(p, e, i, true));
  const sm = run((i) => smart(p, e, i)), kt = run((i) => kit(p, e, i));
  const avg = (k: string) => (dg.reduce((a, x) => a + x[k], 0) / N).toFixed(1);
  console.log(`${label.padEnd(26)} tự động ${f(au).padEnd(13)} | đứng yên ${f(st).padEnd(13)} | né ${f(dg).padEnd(13)} ${avg("t")}s, né ${avg("dodged")} trúng ${avg("taken")} | đủ Cổ ${f(kt).padEnd(13)} | tính toán ${f(sm).padEnd(13)} ${(sm.reduce((a, x) => a + x.t, 0) / N).toFixed(1)}s`);
};
const only = Number(process.argv[2]) || 0;
for (const rank of only ? [only] : [1, 2]) for (const e of ENEMIES.filter((x) => x.rank === rank || (rank === 1 && x.id === "loi-quan-lang"))) row(`${rank}ch · ${e.name}`, mk(rank, MOON[rank]), e);
if (only !== 1) row("2ch · Lôi Quan bầy 3", mk(2, MOON[2]), packEnemy(3));
