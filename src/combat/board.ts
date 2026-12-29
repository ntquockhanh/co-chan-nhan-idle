/**
 * Trận bàn cờ lục giác với dã thú (người chơi chốt 2026-12-23, đặc tả docs/ke-hoach/TRAN-BAN-CO.md).
 * Mỗi lượt BEATS nhịp: thú lên kế hoạch và báo trước, người chơi xếp việc, rồi hai bên cùng giải (boardField.ts).
 * Sát thương, chân nguyên, sát chiêu, hao mòn, thú nô dịch vẫn do createBattle tính, cùng luật với hai kiểu trận kia.
 * Không đụng giao diện. Cùng `rand` và cùng các kế hoạch trong `log` thì ra đúng trận cũ, để sau máy chủ kiểm lại được.
 */
import { GUARD_TAKE, INTENT_HIT, OPEN_TAKE, createBattle, rollIntent, type EnemyDef, type IntentKind } from "./battle";
import { DASH_COST, HIDE_COST, attacksOf } from "./dodge";
import { BEATS, CELLS, COLS, HIDE_BEATS, NEXT, SPEED_GAP, actBeats, beastsOf, hexDist, isAimed, isEdge, pathTo, rateOf, reachWhy, runBeats, stood, toward, walkable, type Act, type BeatEvent, type Field, type FoePlan, type Strike } from "./boardField";
import { GU_GAME, ITEMS } from "../data/guGame";
import { FAR, MID, NEAR, guRange } from "../data/guRange";
import { SHAPES, guShape, moveShape, shapeRange, type Shape } from "../data/guShape";
import type { Terrain } from "../data/hexTerrain";
import { MOVE_BY_ID } from "../data/killerMoves";
import { INJURED_BELOW } from "../game/vitality";
import type { Character, GuInstance, Progress } from "../game/types";

// ── Con số game tự đặt, chờ chốt ──
export const GU_BEATS = 3, CTRL_BEATS = 2, ITEM_BEATS = 2, FIST_BEATS = 3;
export const CAST_BASE = 4, CAST_MAX = 8;          // sát chiêu: 4 nhịp + mỗi Cổ phụ một nhịp
export const GUARD_DRAIN = 0.01;                   // Cổ phòng ngự đang bật: phần dung lượng chân nguyên mỗi nhịp
export const GUARD_PIERCED = 0.5;                  // Cổ thấp chuyển hơn thú: chỉ đỡ được chừng này
export const TURN_LIMIT = 60;                      // quá thì bất phân thắng bại
const RATE_BEATS = 10;                             // FOE_RATE và tốc độ cắn của thú nô dịch đo cho chừng này nhịp; lượt ngắn hơn thì chia theo tỉ lệ
export const FOE_RATE = 1.45;                      // sức thú mỗi RATE_BEATS nhịp so với trận theo thanh tốc độ. Lượt 5 nhịp thì Cổ mạnh nhất dùng được dày gấp đôi, nên tăng từ 1 lên để tỉ lệ thắng gần như lượt 10 nhịp (bot bc, 2026-12-27)
export const FOE_RATIO_MIN = 0.6, FOE_RATIO_MAX = 1.25; // tỉ số tốc độ thú / người tính vào sức đó
/** Tầm vồ: thú chuyển r vồ được mục tiêu cách nó r + POUNCE_BASE ô; đòn nặng, hoặc nhanh hơn người chơi từ SPEED_GAP, thì mỗi thứ xa thêm một ô. Thú chuyển thấp vồ gần, để người mới chỉ đánh được ô kề không bị đánh từ xa (bot bc, 2026-12-29) */
export const POUNCE_BASE = 1;
export const SPIT_REACH = FAR;                     // thú phun, ném, thét: xa bằng Cổ tầm xa của người chơi
const BOMB_RANGE = MID;
const AIM_TRIES = 5;                               // số lần nhắm lại khi thú vừa đi vừa bị nhắm
const HIT_LOW = 0.9;                               // sát thương thấp nhất so với số ước tính (resolveHit lệch ±10%)

/** Nhịp ra đòn của thú theo ý định: đòn cận chiến và đòn bắn xa */
const NEAR_BEATS: Record<FoePlan["intent"], [at: number, lock: number, leap: number][]> = { thuong: [[5, 3, 1]], nang: [[5, 4, 2]], thu: [[5, 3, 1]] };
const FAR_BEATS: Record<FoePlan["intent"], [at: number, lock: number, leap: number][]> = { thuong: [[2, 2, 0], [5, 2, 0]], nang: [[4, 2, 0]], thu: [[5, 2, 0]] };

/** Sân theo địa hình ô đang đứng trên bản đồ lớn. Hai bên luôn có đường tới nhau */
export function boardTerrain(kind: Terrain, rand: () => number): Terrain[] {
  const LOTS: Partial<Record<Terrain, [Terrain, number][]>> = { rung: [["rung", 32]], dam: [["dam", 36], ["rung", 8]], nui: [["nui", 24], ["vuc", 12]], dat: [["rung", 10], ["nui", 4]], duong: [["rung", 8]], thanh: [] };
  for (;;) {
    const t: Terrain[] = Array(CELLS).fill("dat");
    for (const [what, n] of LOTS[kind] ?? []) for (let left = n; left > 0;) { // từng cụm 2–4 ô
      let at = Math.floor(rand() * CELLS);
      for (let k = 2 + Math.floor(rand() * 3); k > 0 && left > 0; k--) { if (t[at] === "dat" && at !== HERO_AT && at !== FOE_AT) t[at] = what; left--; at = NEXT[at][Math.floor(rand() * NEXT[at].length)]; }
    }
    if (pathTo(t, HERO_AT, (n) => n === FOE_AT)) return t;
  }
}
export const HERO_AT = 4 * COLS + 4, FOE_AT = 4 * COLS + 13; // sân nằm ngang: người chơi giữa nửa trái, thú giữa nửa phải (người chơi chốt 2026-12-23)

export interface Option { act: Act; name: string; cost: number; ok: boolean; uids: string[]; self: boolean; /** sát thương ghi trên thẻ: đã trừ phòng thủ, tính cả lúc thú thủ thế / lộ sơ hở */ hit: number; /** sát chiêu: % vận hỏng rồi phản phệ */ fail: number }
export type BoardSession = ReturnType<typeof createBoard>;

export function createBoard(c: Character, p: Progress, enemy: EnemyDef, kind: Terrain = "dat", rand: () => number = Math.random, foeRate = FOE_RATE) {
  const terrain = boardTerrain(kind, rand);
  const s = createBattle(c, p, enemy, rand, true, undefined, true), X = s.party.board;
  X.start();
  const petUnits = s.party.units().filter((u) => !s.party.isMaster(u));
  const own = (p.gu ?? []).filter((g) => g.refined && GU_GAME[g.defId]), defOf = (g: GuInstance) => GU_GAME[g.defId];
  const scouts = own.some((g) => defOf(g).util?.scout);
  const isFar = ["phun", "vong"].includes(attacksOf(enemy.id)[0]) && !enemy.human;
  const speed = s.party.speed;
  let field: Field = {
    terrain, hero: { cell: HERO_AT, speed, slow: false, rate: rateOf(speed, enemy.speed) }, foe: { cell: FOE_AT, speed: enemy.speed, slow: false, rate: rateOf(enemy.speed, speed), king: !!enemy.king },
    pets: petUnits.map((_, i) => ({ cell: HERO_AT + 1 + Math.floor(i / 7) + COLS * [0, -1, 1, 2, -2, 3, -3][i % 7], bites: 0 })), target: -1, seen: HERO_AT, hide: 0, guard: null, carry: null,
  };
  for (const q of field.pets) terrain[q.cell] = "dat"; // thú của ta không đứng trong vực
  const gauge = petUnits.map(() => 0);
  let turn = 0, plan: FoePlan | null = null, intent: IntentKind = "thuong", next: IntentKind = rollIntent("thuong", rand), open = 0;
  let events: BeatEvent[] = [], missed: BeatEvent[][] = []; // missed: các lượt mất trắng vì choáng, giải ngay trong begin()
  const log: Act[][] = [];

  const slowed = (st: { slow?: unknown; freeze?: unknown }) => !!(st.slow || st.freeze);
  const makePlan = (): FoePlan => {
    const kindOf = intent as FoePlan["intent"], beats = (isFar ? FAR_BEATS : NEAR_BEATS)[kindOf];
    const total = Math.max(FOE_RATIO_MIN, Math.min(FOE_RATIO_MAX, enemy.speed / Math.max(1, speed))) * foeRate * INTENT_HIT[kindOf] * (BEATS / RATE_BEATS);
    const fast = enemy.speed >= speed + SPEED_GAP ? 1 : 0, reach = isFar ? SPIT_REACH : enemy.rank + POUNCE_BASE + (kindOf === "nang" ? 1 : 0) + fast;
    return { intent: kindOf, strikes: beats.map(([at, lock, leap]): Strike => ({ at, lock, reach, leap: isFar ? 0 : leap + fast, far: isFar, mult: total / beats.length })) };
  };
  /** Đầu lượt: trạng thái theo lượt, thú chọn việc. Người chơi bị choáng thì lượt này đứng yên và giải luôn */
  const begin = () => {
    for (;;) {
      if (s.done()) return;
      if (turn >= TURN_LIMIT) { s.party.end("draw"); return; }
      turn++;
      const ready = s.party.beginTurn();
      if (s.done()) return;
      const stunned = s.party.foeStart();
      if (s.done()) return;
      syncHerd();
      if (s.done()) return;
      const v = s.view();
      const target = X.target();
      petUnits.forEach((u, i) => { gauge[i] = u.hp > 0 ? gauge[i] + (u.speed / Math.max(1, speed)) * (BEATS / RATE_BEATS) : 0; field.pets[i].bites = Math.floor(gauge[i]); gauge[i] -= field.pets[i].bites; if (u.hp <= 0) field.pets[i].cell = -1; });
      field = { ...field, target: petUnits.indexOf(target), hero: { ...field.hero, slow: slowed(v.player.st) }, foe: { ...field.foe, slow: slowed(v.enemy.st) } };
      if (!stunned) { intent = next; next = rollIntent(intent, rand); }
      plan = stunned ? null : makePlan();
      if (ready) return;
      run([]); missed.push(events);
    }
  };

  const guardOf = (uid: string | null) => own.find((g) => g.uid === uid);
  const blockOf = (uid: string | null) => { const g = guardOf(uid); return g ? Math.round(defOf(g).guard!.block * (defOf(g).rank < enemy.rank ? GUARD_PIERCED : 1)) : 0; };
  const edgeNow = () => (open > 0 ? OPEN_TAKE : plan?.intent === "thu" ? GUARD_TAKE : 1), setEdge = (k = 1) => s.party.setEdge(edgeNow() * k);
  const hitOf = (est: number, uid?: string, shape: Shape = "don") => (est > 0 ? X.dealEst(est, own.find((g) => g.uid === uid) ?? null, edgeNow() * SHAPES[shape].mid) : 0);
  // ── Bầy: mỗi con một máu, chung kế hoạch, chung trạng thái (choáng, trói chân…) ──
  const pk = enemy.pack;
  let herd = pk && [s.view().enemy.hp - pk.packHp, ...Array.from({ length: pk.size }, (_, i) => Math.floor((pk.packHp * (i + 1)) / pk.size) - Math.floor((pk.packHp * i) / pk.size))];
  const herdMax = herd ?? [];
  if (herd) field.herd = herd;
  const total = () => herd!.reduce((n, hp) => n + Math.max(0, hp), 0);
  /** Trừ máu từng con, phần thừa không tràn sang con khác. Đầu đàn ngã thì vài con cuối bầy bỏ chạy */
  const wound = (dmg: (i: number) => number) => {
    const led = herd![0] > 0;
    herd = herd!.map((hp, i) => (hp > 0 ? Math.max(0, hp - dmg(i)) : hp));
    const alive = herd.flatMap((hp, i) => (hp > 0 ? [i] : []));
    if (led && herd[0] <= 0 && alive.length) {
      const fled = alive.slice(alive.length - Math.round(alive.length * pk!.flee));
      herd = herd.map((hp, i) => (fled.includes(i) ? -1 : hp)); X.breakPack(fled.length);
    }
    return total();
  };
  const front = () => herd!.findIndex((hp) => hp > 0);
  /** Độc, bỏng tính vào con dẫn bầy; dã Cổ hồi máu cho con đang bị thương */
  const syncHerd = () => {
    if (!herd || s.done()) return;
    const diff = total() - s.view().enemy.hp, lead = front();
    if (diff > 0) wound((i) => (i === lead ? diff : 0));
    else if (diff < 0) { const at = herd.findIndex((hp, i) => hp > 0 && hp < herdMax[i]); herd = herd.map((hp, i) => (i === at ? Math.min(herdMax[i], hp - diff) : hp)); }
    if (diff) X.setHp(total());
    field.herd = herd;
  };
  const run = (acts: Act[]) => {
    log.push(acts);
    let struck = false;
    const res = runBeats(field, acts, plan, {
      act(a, hits) {
        if (a.k === "ho") return { ok: !a.ref || s.party.toolOk(guardOf(a.ref)!, GUARD_DRAIN, 0) };
        if (a.k === "luot" || a.k === "an") {
          const g = own.find((x) => x.uid === a.ref)!, cost = a.k === "luot" ? DASH_COST : HIDE_COST;
          if (!s.party.toolOk(g, cost, 1)) return { ok: false };
          s.party.useTool(g, cost, 1); return;
        }
        if (a.k !== "danh") return;
        const v0 = s.view();
        if (a.kind !== "fist" && !makeOptions().find((o) => o.act.k === "danh" && o.act.kind === a.kind && o.act.ref === a.ref)?.ok) return { ok: false }; // hết chân nguyên, Cổ hỏng giữa chừng
        const mid = SHAPES[a.shape ?? "don"].mid, hit = a.range === 0 || hits.length > 0, go = () => X.act(a.kind === "fist" ? { type: "fist" } : a.kind === "gu" ? { type: "gu", uid: a.ref } : { type: a.kind, id: a.ref }, hit);
        setEdge(herd ? mid : mid * (hits[0]?.part ?? 1));
        if (herd) X.herdHit(go, (dmg) => wound((i) => { const h = hits.find((x) => x.i === i); return h && dmg > 0 ? Math.max(1, Math.round(dmg * h.part)) : 0; })); else go();
        const st = s.view().enemy.st, was = v0.enemy.st, fresh = (k: "stun" | "slow" | "freeze") => (st[k]?.turns ?? 0) > (was[k]?.turns ?? 0);
        return { cut: fresh("stun") || fresh("slow") || fresh("freeze"), slow: slowed(st), over: s.done() };
      },
      strike(k, hit, target, last) {
        const was = s.view().player.st, unit = target >= 0 ? petUnits[target] : null, block = target < 0 && hit ? blockOf(field.guard) : 0;
        X.foeHit(k.mult, hit, unit, last && !struck, block);
        syncHerd();
        if (block) s.party.useTool(guardOf(field.guard)!, 0, defOf(guardOf(field.guard)!).guard!.wear);
        if (last) struck = true;
        const st = s.view().player.st;
        return { cut: (!!st.stun && !was.stun) || (!!st.freeze && !was.freeze), slow: slowed(st), over: s.done(), down: !!unit && unit.hp <= 0 };
      },
      bite(i) { setEdge(); const go = () => s.party.allyTurn(petUnits[i]); if (herd) { const lead = front(); X.herdHit(go, (dmg) => wound((k) => (k === lead ? dmg : 0))); } else go(); return { over: s.done() }; },
      broken(a) { if (a.k === "danh") X.breakMove(a.ref); return { over: s.done() }; },
      herd: () => herd,
      foeCut() { if (!enemy.king) open = 2; },
      hp() { const v = s.view(); return { me: v.player.hp, foe: v.enemy.hp, essence: v.essence, herd }; },
      beat(f) {
        field.guard = f.guard; // đỡ đòn hỏi theo Cổ đang bật lúc này
        const g = guardOf(f.guard);
        if (!g || !s.party.toolOk(g, GUARD_DRAIN, 0)) { field.guard = null; return { guardOff: true }; }
        s.party.drain(g, GUARD_DRAIN);
      },
    });
    field = res.field; events = res.events;
    if (res.escaped) s.party.end("retreat");
    s.endTurn();
    if (open > 0) open--;
  };

  /** Các việc có thể xếp lượt này. `ok` = còn đủ chân nguyên, độ bền, hết hồi chiêu */
  const makeOptions = (v = s.view()): Option[] => {
    const out: Option[] = [];
    for (const g of v.gus) {
      const def = GU_GAME[g.defId], shape = guShape(def), self = !!def.combat!.ctrl && !def.combat!.ctrl.slow;
      out.push({ act: { k: "danh", kind: "gu", ref: g.uid, beats: def.combat!.ctrl ? CTRL_BEATS : GU_BEATS, range: self ? 0 : shapeRange(guRange(def), shape), cell: null, est: g.est * SHAPES[shape].mid, breaks: g.breaks, shape }, name: g.name, cost: g.cost, ok: g.ok, uids: [g.uid], self, hit: hitOf(g.est, g.uid, shape), fail: 0 });
    }
    for (const m of v.moves) {
      const def = MOVE_BY_ID[m.id], core = GU_GAME[def.core], shape = moveShape(def.name, core), self = !def.effect.hits && !m.breaks;
      out.push({ act: { k: "danh", kind: "move", ref: m.id, beats: Math.min(CAST_MAX, CAST_BASE + def.supports.length), range: self ? 0 : shapeRange(core?.combat ? guRange(core) : MID, shape), cell: null, est: m.est * SHAPES[shape].mid, breaks: m.breaks, shape }, name: m.name, cost: m.cost, ok: m.ok, uids: m.uids, self, hit: hitOf(m.est, m.uids[0], shape), fail: m.fail });
    }
    for (const i of v.items) out.push({ act: { k: "danh", kind: "item", ref: i.id, beats: ITEM_BEATS, range: ITEMS[i.id].bomb ? BOMB_RANGE : 0, cell: null, est: 0, breaks: !!ITEMS[i.id].bomb?.stun }, name: i.name, cost: 0, ok: true, uids: [], self: !ITEMS[i.id].bomb, hit: 0, fail: 0 });
    out.push({ act: { k: "danh", kind: "fist", ref: "", beats: FIST_BEATS, range: NEAR, cell: null, est: s.party.fist, breaks: false }, name: "Quyền cước", cost: 0, ok: true, uids: [], self: false, hit: hitOf(s.party.fist), fail: 0 });
    return out;
  };
  // Lúc xếp việc trận đứng yên: tính một lần rồi dùng lại tới khi giải lượt. Có vài trăm Cổ mà mỗi thẻ tính lại từ đầu thì giật hẳn
  let memo: { v: ReturnType<typeof s.view>; list: Option[]; plan: Act[] | null; tried: Map<string, { hit: boolean; why?: string } | null> } | null = null;
  const still = () => { if (!memo) { const v = s.view(); memo = { v, list: makeOptions(v), plan: null, tried: new Map() }; } return memo; };
  const options = () => still().list;
  /** Xếp thêm đòn `a` vào sau `acts` thì ra sao (null = không kịp ra đòn). Đòn cùng nhịp, tầm, phạm vi thì kết quả như nhau nên chỉ thử một lần */
  const tryAct = (acts: Act[], a: Extract<Act, { k: "danh" }>) => {
    const m = still(), key = [a.kind === "move", a.beats, a.range, a.shape, a.breaks, a.cell].join();
    if (m.plan !== acts) { m.plan = acts; m.tried.clear(); }
    let r = m.tried.get(key);
    if (r === undefined) { const e = preview([...acts, a]).events.find((x) => x.type === "act" && x.act === a); m.tried.set(key, r = e?.type === "act" ? { hit: e.hit, why: e.why } : null); }
    return r;
  };
  /** Cổ bấm thêm: di chuyển, phòng ngự, ẩn thân (con cao chuyển nhất còn dùng được) */
  const tools = () => {
    const best = (list: GuInstance[], ratio: number, wear: number) => list.filter((g) => s.party.toolOk(g, ratio, wear)).sort((a, b) => defOf(b).rank - defOf(a).rank)[0] ?? null;
    return { luot: best(own.filter((g) => defOf(g).passive?.speed), DASH_COST, 1), ho: best(own.filter((g) => defOf(g).guard), GUARD_DRAIN, 0), an: best(own.filter((g) => defOf(g).util?.stealth && g.defId === "breath-concealment-gu"), HIDE_COST, 1) };
  };
  /** Kế hoạch của thú mà người chơi được thấy: thú vương chỉ lộ đòn đầu, có Cổ trinh sát thì thấy hết */
  const shown = (): { plan: FoePlan | null; hidden: number } => {
    if (!plan || !enemy.king || scouts) return { plan, hidden: 0 };
    return { plan: { ...plan, strikes: plan.strikes.slice(0, 1) }, hidden: plan.strikes.length - 1 };
  };
  /** Bóng mờ: mình và thú sẽ ở đâu, đòn nào trúng, theo những gì đang thấy được */
  const preview = (acts: Act[]) => runBeats(field, acts, shown().plan);
  /** Vì sao kế hoạch này chưa được (null = được) */
  const planWhy = (acts: Act[]): string | null => {
    const carry = field.carry?.left ?? 0, { list, v } = still(), used = new Set<string>();
    let beats = carry, cost = 0;
    for (const [i, a] of acts.entries()) {
      if (beats >= BEATS) return "Hết nhịp";
      beats += actBeats(field, a);
      if (beats > BEATS && !(a.k === "danh" && a.kind === "move" && i === acts.length - 1)) return "Hết nhịp"; // chỉ sát chiêu cuối cùng được vận nối sang lượt sau
      if (a.k === "luot" || a.k === "an") { if (used.has(a.k)) return "Mỗi lượt một lần"; used.add(a.k); cost += v.cap * (a.k === "luot" ? DASH_COST : HIDE_COST); }
      if (a.k !== "danh" || a.kind === "fist") continue;
      const o = list.find((x) => x.act.k === "danh" && x.act.kind === a.kind && x.act.ref === a.ref);
      if (!o?.ok) return "Chưa dùng được";
      const ids = o.uids.length ? o.uids : [a.ref];
      if (ids.some((u) => used.has(u))) return a.kind === "item" ? "Đã xếp" : "Cổ đã xếp";
      ids.forEach((u) => used.add(u));
      cost += o.cost;
    }
    return cost > v.essence ? "Thiếu chân nguyên" : null;
  };

  /** Đòn bắn xa chưa chọn ô thì nhắm vào chỗ địch sẽ đứng theo bóng mờ */
  const aimed = (acts: Act[]): Act[] => {
    const cells = new Map(preview(acts).events.flatMap((e) => (e.type === "act" ? [[e.act, e.cell] as const] : [])));
    return acts.map((a) => (a.k === "danh" && a.range > 1 && a.cell == null && cells.has(a) ? { ...a, cell: cells.get(a)! } : a));
  };
  /** Chạm một ô thì chặng đi xếp sau cùng bị thay, nên tính từ kế hoạch chưa có chặng đó */
  const headOf = (acts: Act[]) => (acts[acts.length - 1]?.k === "di" ? acts.slice(0, -1) : acts);
  /** Các ô còn đủ nhịp để đi tới */
  const reach = (acts: Act[]): number[] => {
    const head = headOf(acts), left = BEATS - head.reduce((n, a) => n + actBeats(field, a), field.carry?.left ?? 0);
    return left > 0 ? walkable(field, preview(head).field.hero.cell, left) : [];
  };
  /**
   * Kế hoạch tung đòn `a` vào ô `n`, trống hay có thú đều được. Ô ngoài tầm thì thêm chặng đi ngắn nhất tới chỗ đánh được.
   * Chọn đúng ô một con thú thì nhắm chỗ con đó sẽ đứng lúc ra đòn. `at`: nhắm lại đòn đã xếp ở vị trí này, không thêm chặng đi
   */
  const castAt = (acts: Act[], a: Extract<Act, { k: "danh" }>, n: number, at = acts.length): { acts: Act[]; act: Act } | { why: string } => {
    const head = acts.slice(0, at), tail = acts.slice(at + 1), from = preview(head).field.hero.cell, who = beastsOf(field).indexOf(n);
    if (n === from && isAimed(a.shape)) return { why: "Chọn ô khác chỗ đang đứng" };
    /** Con thú đã chọn đứng đâu lúc đòn `act` tung ra, và đòn có trúng ai không */
    const after = (next: Act[], act: Act) => {
      const now: Field = { ...field, hero: { ...field.hero }, foe: { ...field.foe }, pets: field.pets.map((q) => ({ ...q })) };
      for (const e of preview(next).events) {
        if (e.type === "act" && e.act === act) return { cell: beastsOf(now)[who], hit: e.hit };
        if (e.type === "step") (e.who === "hero" ? now.hero : e.who === "foe" ? now.foe : now.pets[e.i!]).cell = e.to;
      }
      return { cell: beastsOf(now)[who], hit: false };
    };
    const still0: Act = { ...a, cell: n };
    let cell = who < 0 ? n : after([...head, still0, ...tail], still0).cell, found: { acts: Act[]; act: Act } | null = null, why = "Không có đường tới";
    for (let k = 0; k < AIM_TRIES; k++) {
      const near = reachWhy(field, from, cell, a.range), path = near ? pathTo(terrain, from, (m) => m !== cell && !reachWhy(field, m, cell, a.range), stood(field)) : [];
      if (near && at < acts.length) { why = near; break; }
      if (!path) break;
      const act: Act = { ...a, cell }, next: Act[] = [...head, ...(path.length ? [{ k: "di" as const, path }] : []), act, ...tail], no = planWhy(next);
      if (no) { why = path.length && no === "Hết nhịp" ? `${near}, lượt này đi không kịp` : no; break; }
      found = { acts: next, act };
      if (who < 0) break;
      const r = after(next, act);
      if (r.hit || r.cell === cell) break;
      cell = r.cell; // thú đuổi theo chỗ đứng mới nên ô của nó đổi: nhắm lại
    }
    return found ?? { why };
  };
  /**
   * Các chiêu đã xếp dự kiến gây bao nhiêu (không kể thú nô dịch, bom, bạo kích), hạ được mấy con.
   * `sure`: vẫn hạ hết dù sát thương lệch xuống mức thấp nhất và sát chiêu có thể hỏng đều hỏng
   */
  const forecast = (acts: Act[]): { deal: number; down: number; all: boolean; sure: boolean } => {
    const { v, list } = still(), full = field.herd ? field.herd.map((hp) => Math.max(0, hp)) : [v.enemy.hp + v.enemy.shield], hp = [...full], low = [...full];
    let deal = 0, edge = 1;
    for (const e of preview(acts).events) {
      if (e.type === "cut" && e.who === "foe" && !enemy.king && open <= 0) edge = OPEN_TAKE; // ngắt được đòn nặng: các đòn sau trúng lúc lộ sơ hở
      if (e.type !== "act" || e.act.k !== "danh") continue;
      const a = e.act, o = list.find((x) => x.act.k === "danh" && x.act.kind === a.kind && x.act.ref === a.ref);
      if (!o?.hit) continue;
      for (const h of e.hits) {
        const n = Math.min(hp[h.i], Math.round(o.hit * h.part * edge));
        hp[h.i] -= n; deal += n;
        if (!o.fail) low[h.i] = Math.max(0, low[h.i] - Math.floor(o.hit * h.part * HIT_LOW));
      }
    }
    return { deal, down: hp.filter((n, i) => n <= 0 && full[i] > 0).length, all: hp.every((n) => n <= 0), sure: !shown().hidden && low.every((n) => n <= 0) };
  };
  /** Kế hoạch chạy ra mép sân rồi rời trận; chưa kịp trong lượt này thì chạy được tới đâu hay tới đó */
  const flee = (): Act[] => {
    const path = pathTo(terrain, field.hero.cell, isEdge, stood(field));
    if (!path) return [];
    const go: Act[] = path.length ? [{ k: "di", path }] : [];
    if (!planWhy([...go, { k: "thoat" }])) return [...go, { k: "thoat" }];
    while (path.length && planWhy([{ k: "di", path }])) path.pop();
    return path.length ? [{ k: "di", path }] : [];
  };

  begin();
  return {
    s, log, options, tools, preview, planWhy, tryAct, shown, aimed, flee, reach, castAt, forecast,
    missed: () => missed,
    field: () => field, turn: () => turn, done: () => s.done(), result: () => s.result(),
    open: () => open > 0, nextIntent: () => (scouts ? next : null),
    foeEst: () => X.foeEst(), blockOf, herdMax,
    /** Giải lượt này rồi mở lượt sau. Trả về diễn biến từng nhịp để vẽ */
    resolve(acts: Act[]): BeatEvent[] {
      if (s.done()) return [];
      const why = planWhy(acts);
      if (why) throw new Error(why);
      missed = [];
      memo = null;
      run(acts);
      const out = events;
      begin();
      memo = null;
      return out;
    },
  };
}

// ── Mẹo cho người chơi ──
const DODGE_LOOK = 3; // chỉ tìm ô né trong chừng này ô
const LOW_HP = 0.3, MORE_BEATS = 2; // còn chừng này khí huyết thì khuyên lui; dư chừng này nhịp thì khuyên đánh thêm
export type AdviceAt = "foe" | "cards" | "move" | "wait" | "flee" | "go";
/** Các ô chạy tới ngay bây giờ thì né được đòn ở nhịp `beat` */
function dodgeCells(b: BoardSession, plan: Act[], beat: number): number[] {
  const f = b.field(), me = b.preview(plan).field.hero.cell, busy = stood(f);
  return f.terrain.map((_, n) => n).filter((n) => {
    if (n === me || hexDist(n, me) > DODGE_LOOK || f.terrain[n] === "vuc") return false;
    const path = pathTo(f.terrain, me, (m) => m === n, busy), next: Act[] = path ? [...plan, { k: "di", path }] : [];
    return !!path && !b.planWhy(next) && b.preview(next).events.some((e) => e.type === "strike" && e.beat === beat && !e.hit);
  });
}
/** Việc nên làm tiếp với kế hoạch đang xếp, và chỗ cần bấm. Chỉ dựa vào những gì người chơi thấy được */
export function advice(b: BoardSession, plan: Act[]): { text: string; at: AdviceAt; safe?: number[] } {
  const v = b.s.view(), f = b.field(), pre = b.preview(plan), start = f.carry?.left ?? 0;
  const free = BEATS - plan.reduce((n, a) => n + actBeats(f, a), start);
  const can = b.options().some((o) => o.act.k === "danh" && !o.self && !b.planWhy([...plan, o.act]) && (o.cost > 0 || o.act.kind === "fist") && b.tryAct(plan, o.act)?.hit);
  const hits = plan.some((a) => a.k === "danh" && a.range > 0);
  if (!plan.length && v.player.hp <= v.player.maxHp * LOW_HP) return { text: "Khí huyết còn ít: ăn đồ hồi khí huyết, hoặc Bỏ chạy.", at: "flee" };
  if (plan.some((a) => a.k === "thoat")) return { text: "Đã xếp đường chạy. Bấm Ra tay.", at: "go" };
  if (!can && !hits && free > 0 && toward(f.terrain, pre.field.hero.cell, pre.field.foe.cell, 1, stood(pre.field)).length && !plan.some((a) => a.k === "di")) return { text: "Thú còn ngoài tầm. Chạm vào thú để lại gần, hoặc chọn thẻ rồi chạm thú.", at: "foe" };
  const blow = pre.events.find((e) => e.type === "strike" && e.hit && e.target < 0), aim = blow && pre.events.filter((e) => e.type === "aim" && e.at === blow.beat)[0];
  if (blow && aim && !pre.field.guard) { // đòn sẽ trúng: rời vùng đỏ sau nhịp thú thu mình
    const now = BEATS - free;
    if (now < blow.beat && now >= aim.beat) {
      const safe = dodgeCells(b, plan, blow.beat);
      if (safe.length) return { text: `Nhịp ${blow.beat} thú đánh trúng. Chạm một ô xanh để né.`, at: "move", safe };
    }
    if (now < aim.beat && !can) return { text: `Thú nhắm ở nhịp ${aim.beat}. Bấm Chờ tới đó rồi mới chạy.`, at: "wait" };
  }
  if (can && !hits) return { text: "Thú đã vào tầm. Chạm một thẻ sáng rồi chạm vào thú.", at: "cards" };
  if (can && free >= MORE_BEATS && blow && !pre.field.guard) return { text: `Nhịp ${blow.beat} sẽ trúng đòn. Muốn né thì bỏ bớt việc, không thì đánh thêm trong ${free} nhịp còn lại.`, at: "cards" };
  if (can && free >= MORE_BEATS) return { text: `Còn ${free} nhịp, đánh thêm được.`, at: "cards" };
  if (blow) return { text: pre.field.guard ? "Hộ thể sẽ đỡ bớt đòn. Bấm Ra tay." : `Nhịp ${blow.beat} sẽ trúng đòn. Muốn né thì bỏ bớt việc, không thì bấm Ra tay.`, at: "go" };
  return { text: "Lượt này ổn rồi. Bấm Ra tay.", at: "go" };
}

// ── Tự đánh ──
export const AUTO_TRIES = 80; // số kế hoạch thử mỗi lượt
const MANY = 12;              // nhiều thẻ hơn chừng này thì không bốc bừa nữa
const DEAL_WEIGHT = 1.2;      // điểm khi gây hết khí huyết địch
const THRIFT = 0.7, THRIFT_EASY = 0.2; // dè chân nguyên: phần giá trị của chân nguyên bị tính là mất, khi không đủ / khi thừa chân nguyên để hạ địch
/** Kế hoạch cho nút Tự đánh: thử nhiều cách xếp ngẫu nhiên, xem trước rồi chọn cách lợi nhất. Chỉ dùng những gì người chơi thấy được */
export function autoPlan(b: BoardSession, tries = AUTO_TRIES): Act[] {
  let seed = b.turn() * 7919 + 13;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const f = b.field(), v = b.s.view(), T = b.tools(), hurt = v.player.hp <= v.player.maxHp * INJURED_BELOW, low = v.player.hp <= v.player.maxHp * 0.5;
  const list = b.options().filter((o) => o.ok && !(o.act.k === "danh" && o.act.kind === "item") && (!o.self || low || (o.act.k === "danh" && o.act.kind === "gu")));
  const attacks = list.filter((o) => o.act.k === "danh" && (o.act.est > 0 || o.act.breaks || o.self));
  const est = b.foeEst(), blocked = (uid: string | null) => b.blockOf(uid);
  // có cả trăm Cổ mà chỉ bốc bừa thì hiếm khi gặp con rẻ mà mạnh: quá MANY thẻ thì thử riêng con đáng chân nguyên nhất và quyền cước (luôn đứng cuối danh sách)
  const thrifty = (o: Option) => (o.cost > 0 ? (o.act as { est: number }).est / o.cost : 0), top1 = (l: Option[], by: (o: Option) => number) => l.reduce((a, z) => (by(z) > by(a) ? z : a));
  // một điểm chân nguyên đáng bao nhiêu sát thương: theo Cổ hiệu quả nhất đang dùng được
  const eff = Math.max(0, ...attacks.map(thrifty));
  const spendWeight = (v.cap * eff / Math.max(1, v.enemy.hp)) * DEAL_WEIGHT * (v.essence * eff < v.enemy.hp ? THRIFT : THRIFT_EASY);
  let best: Act[] = [], top = -Infinity;
  const consider = (acts: Act[]) => {
    while (acts.length && b.planWhy(acts)) acts = acts.slice(0, -1);
    const r = b.preview(acts);
    const herd = [...(f.herd ?? [v.enemy.hp])]; // phần thừa trên một con không tính là đã đánh
    let dealt = 0, taken = 0, on = f.guard ?? null;
    const final: Act[] = [...acts], turnGuard = acts.find((a) => a.k === "ho"), willGuard = turnGuard ? !!turnGuard.ref : !!f.guard;
    let spent = willGuard ? GUARD_DRAIN * BEATS : 0; // phần dung lượng chân nguyên lượt này tiêu
    for (const a of acts) spent += a.k === "luot" ? DASH_COST : a.k === "an" ? HIDE_COST : a.k === "danh" ? (list.find((o) => o.act === a)?.cost ?? 0) / v.cap : 0;
    for (const e of r.events) {
      if (e.type === "act") {
        const i = final.indexOf(e.act);
        if (e.act.k === "danh" && e.act.range > 1 && i >= 0) final[i] = { ...e.act, cell: e.cell };
        if (e.hit && e.act.k === "danh") {
          const { est: raw, breaks, range } = e.act;
          if (!raw) dealt += breaks || range === 0 ? est * 0.3 : 0;
          else if (!f.herd) dealt += raw * (e.hits[0]?.part ?? 1);
          else for (const h of e.hits) { const n = Math.min(Math.max(0, herd[h.i]), raw * h.part); herd[h.i] -= n; dealt += n; }
        }
      }
      if (e.type === "strike" && e.hit && e.target < 0) { on = turnGuard ? turnGuard.ref : f.guard; taken += Math.max(1, est * (b.shown().plan?.strikes[0]?.mult ?? 1) - blocked(on)); }
      if (e.type === "cut" && e.who === "foe") dealt += est;
    }
    if (b.open()) dealt *= OPEN_TAKE;
    const foe = v.enemy.hp, me = v.player.hp;
    let score = Math.min(1, dealt / foe) * DEAL_WEIGHT - (taken / me) * (hurt ? 2 : 1) - (taken >= me ? 3 : 0) + (dealt >= foe ? 2 : 0) + (r.escaped && hurt ? 1.5 : r.escaped ? -2 : 0);
    score -= hexDist(r.field.hero.cell, r.field.foe.cell) * 0.004 + acts.length * 0.001 + spent * spendWeight; // hoà thì đừng chạy xa, đừng làm việc thừa
    if (score > top) { top = score; best = final; }
  };
  const walk = (from: number, n: number): number[] => { const out: number[] = []; let at = from; for (let i = 0; i < n; i++) { const c = NEXT[at].filter((m) => f.terrain[m] !== "vuc" && !out.includes(m)); if (!c.length) break; at = pick(c); out.push(at); } return out; };
  consider([]);
  for (let k = 0; k < tries; k++) {
    const acts: Act[] = []; let at = f.hero.cell, left = [...attacks];
    if (f.guard ? rnd() < 0.3 : T.ho && rnd() < 0.4) acts.push({ k: "ho", ref: f.guard ? null : T.ho!.uid });
    if (hurt && k % 3 === 0) { const out = pathTo(f.terrain, at, isEdge, stood(f)); if (out) { if (out.length) acts.push({ k: "di", path: out }); acts.push({ k: "thoat" }); consider(acts); continue; } }
    for (let i = 0; i < 5; i++) {
      const x = rnd();
      if (x < 0.45) { // đi: lại gần thú, hoặc dạt đi vài ô
        const n = 1 + Math.floor(rnd() * 4), to = rnd() < 0.5 ? toward(f.terrain, at, f.foe.cell, 1, stood(f)).slice(0, n) : walk(at, n);
        if (to.length) { acts.push({ k: "di", path: to }); at = to[to.length - 1]; }
      } else if (x < 0.55 && T.luot && !acts.some((a) => a.k === "luot")) { const to = walk(at, 2); if (to.length) { acts.push({ k: "luot", path: to, ref: T.luot.uid }); at = to[to.length - 1]; } }
      else if (left.length) { const o = rnd() < 0.6 ? top1(left, (z) => (z.act as { est: number }).est) : left.length > MANY && rnd() < 0.7 ? (rnd() < 0.7 ? top1(left, thrifty) : left[left.length - 1]) : pick(left); if (o.name !== "Quyền cước") left = left.filter((z) => z !== o && !z.uids.some((u) => o.uids.includes(u))); acts.push(o.act); }
    }
    consider(acts);
  }
  for (let i = best.length - 1; i >= 0; i--) consider(best.filter((_, k) => k !== i)); // bỏ việc thừa
  return best;
}
export { reachWhy, HIDE_BEATS };
