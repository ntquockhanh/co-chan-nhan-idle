// Bot đo trận bàn cờ: tự đánh / chơi thường không né, so với trận theo thanh tốc độ cùng thú. Tham số: <chuyển> [số trận] [địa hình] [sức thú]
import { newProgress } from "../../src/game/progression";
import { newGu } from "../../src/game/guSystem";
import { ENEMIES, simulateBattle, type EnemyDef } from "../../src/combat/battle";
import { autoPlan, createBoard, FOE_RATE, type BoardSession } from "../../src/combat/board";
import { hexDist, toward, type Act, type BeatEvent, type Field } from "../../src/combat/boardField";
import { beastStats } from "../../src/game/noDao";
import { essenceCapacity } from "../../src/data/realms";
import { maxHpOf } from "../../src/game/vitality";
const c: any = { name: "x", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mk = (rank: number, gu: string[]) => { const p: any = newProgress(c); p.rank = rank; p.body = { hp: 80, str: 10, def: 1, speed: 6 }; p.gu = gu.map((g) => ({ ...newGu(g, "mua", 1), refined: true })); p.chanNguyen = essenceCapacity(50, rank); p.hp = maxHpOf(p); return p; };
const rank = Number(process.argv[2]) || 1, N = Number(process.argv[3]) || 200, kind = (process.argv[4] ?? "dat") as any, rate = Number(process.argv[5]) || FOE_RATE;
const KITS: Record<number, [string, string[]][]> = {
  1: [["tay không", []], ["1 Cổ xa", ["moonlight-gu"]], ["1 Cổ kề", ["bear-strength-gu"]], ["đủ bộ", ["moonlight-gu", "bear-strength-gu", "jade-skin-gu", "clear-wind-wheel-gu"]]],
  2: [["1 Cổ xa", ["moonglow-gu"]], ["đủ bộ", ["moonglow-gu", "brown-bear-strength-gu", "white-jade-gu", "revolving-gu"]]],
  3: [["1 Cổ xa", ["golden-moon-gu"]], ["đủ bộ", ["golden-moon-gu", "iron-hand-gu", "light-fences-gu", "sky-canopy-gu"]]],
};
/** Người chơi bình thường: tiến lại gần tới khi đánh được, rồi có chiêu nào đánh chiêu đó, không né, không hộ thể */
function plain(b: BoardSession): Act[] {
  const f = b.field(), list = b.options().filter((o) => !o.self && o.act.k === "danh" && o.act.kind !== "item").sort((x, y) => (y.act as any).est - (x.act as any).est);
  const fill = (acts: Act[]) => { for (const o of list) { const next = [...acts, o.act]; if (!b.planWhy(next) && b.preview(next).events.some((e) => e.type === "act" && e.act === o.act && e.hit)) acts = next; } return acts; };
  const way = toward(f.terrain, f.hero.cell, f.foe.cell, 1);
  for (let n = 0; n <= way.length; n++) { const go: Act[] = n ? [{ k: "di", path: way.slice(0, n) }] : []; if (b.planWhy(go)) break; const acts = fill(go); if (acts.length > go.length) return acts; }
  let n = way.length; while (n && b.planWhy([{ k: "di", path: way.slice(0, n) }])) n--;
  return n ? [{ k: "di", path: way.slice(0, n) }] : [];
}
/** Số đòn của thú trong một lượt, và bao nhiêu đòn ra tay khi còn cách người chơi hơn 2 ô (người chỉ đánh được ô kề chưa đánh trả được) */
const strikesOf = (f: Field, events: BeatEvent[]) => {
  let me = f.hero.cell, foe = f.foe.cell, gap = 0, all = 0, far = 0;
  for (const e of events) {
    if (e.type === "step") { if (e.who === "hero") me = e.to; else if (e.who === "foe") foe = e.to; }
    else if (e.type === "aim") gap = hexDist(me, foe);
    else if (e.type === "strike") { all++; far += +(gap > 2); }
  }
  return [all, far];
};
const pct = (n: number) => `${Math.round((100 * n) / N)}%`.padStart(4);
const foes: [string, EnemyDef][] = ENEMIES.filter((e) => e.rank === rank && !e.unique).map((e) => [e.name, e]);
if (rank < 3) { const e = ENEMIES.find((x) => x.id === (rank === 1 ? "heo-rung" : "gau-nui"))!; foes.push([`${e.name} vương`, beastStats(e, true)]); }
let gap = 0, plainGap = 0, rows = 0, longest = 0; const t0 = Date.now();
for (const [kit, gus] of KITS[rank]) for (const [name, e] of foes) {
  const p = mk(rank, gus); let aw = 0, bw = 0, sw = 0, turns = 0, dead = 0, adead = 0, ahp = 0, bhp = 0, hits = 0, far = 0;
  for (let i = 0; i < N; i++) {
    const a = simulateBattle(c, p, e, rng(i * 97 + 11)); aw += +(a.outcome === "win"); adead += +(a.outcome === "death"); ahp += Math.max(0, a.hpAfter);
    const b = createBoard(c, p, e, kind, rng(i * 97 + 11), rate); while (!b.done()) b.resolve(autoPlan(b)); const r = b.result();
    bw += +(r.outcome === "win"); dead += +(r.outcome === "death"); turns += b.turn(); longest = Math.max(longest, b.turn()); bhp += Math.max(0, r.hpAfter);
    const s = createBoard(c, p, e, kind, rng(i * 97 + 11), rate); while (!s.done()) { const [n, x] = strikesOf(s.field(), s.resolve(plain(s))); hits += n; far += x; } sw += +(s.result().outcome === "win");
  }
  gap += Math.abs(aw - bw) / N; plainGap += (sw - aw) / N; rows++;
  console.log(`${kit.padEnd(8)} ${name.padEnd(22)} cũ thắng ${pct(aw)} chết ${pct(adead)} máu ${String(Math.round(ahp / N)).padStart(3)} | bàn cờ thắng ${pct(bw)} chết ${pct(dead)} máu ${String(Math.round(bhp / N)).padStart(3)} ${(turns / N).toFixed(1).padStart(4)} lượt | chơi thường ${pct(sw)}, đòn từ xa ${Math.round((100 * far) / Math.max(1, hits))}%`);
}
console.log(`lệch trung bình ${Math.round((100 * gap) / rows)} điểm, chơi thường ${Math.round((100 * plainGap) / rows)} điểm, dài nhất ${longest} lượt, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
