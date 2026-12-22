/**
 * Trận tự né đòn (người chơi chốt 2026-12-22, game): trận thời gian thực một mình với dã thú. Đứng yên thì tự thôi động Cổ, chạy thì né.
 * Hàm thuần: bước thời gian cố định + `rand`, không đụng giao diện. Sát thương, chân nguyên, sát chiêu, hao mòn vẫn do createBattle tính
 * (cùng luật với trận theo lượt); ở đây chỉ có vị trí, nhịp ra đòn và đòn của thú có trúng hay không.
 */
import { createBattle, type BattleEvent, type EnemyDef, type PlayerAction } from "./battle";
import { beastTrait, type Species } from "../data/beastTraits";
import { GU_GAME } from "../data/guGame";
import { MOVE_BY_ID } from "../data/killerMoves";
import type { PathId } from "../data/paths";
import { PACKS } from "../data/packs";
import type { Character, GuInstance, Progress } from "../game/types";

// ── Sân và nhịp (con số game tự đặt) ──
/** Sân: cả hình (w × h), chỗ đứng được nằm giữa mép `top` (chân cảnh phía xa) và `bottom` (chừa hàng nút) */
export interface Field { w: number; h: number; top: number; bottom: number }
export const FIELD: Field = { w: 720, h: 1000, top: 110, bottom: 40 };
const FIELD_AREA = 1.2e6;              // diện tích sân phủ trọn màn hình: máy nào cũng rộng như nhau
const SCENE_H = 140;                   // phần cảnh xa lộ ra dưới thanh khí huyết
/** Sân phủ kín khung `w` × `h` điểm ảnh, chừa `head` (thanh khí huyết) và `foot` (hàng nút) */
export function fieldFor(w: number, h: number, head: number, foot: number): Field {
  const k = Math.sqrt(FIELD_AREA / Math.max(1, w * h));
  return { w: w * k, h: h * k, top: head * k + SCENE_H, bottom: foot * k + 20 };
}
export const STEP = 1 / 60;            // giây mỗi bước mô phỏng
export const TIME_LIMIT = 120;         // giây; quá thì bất phân thắng bại
export const TURN_SPEED = 8;           // một lượt = TURN_SPEED / tốc độ giây (tốc độ 6: 1,3 giây một lượt)
export const HIT_TURNS = 0.9;          // thú ra một đòn lớn sau chừng này lượt của nó
export const HIT_GAP_MIN = 0.35;        // hai đòn cách nhau ít nhất: lúc ngắm + chừng này giây
export const CIRCLE_REST = 0.45;       // sau đòn giáng vòng thì nghỉ thêm chừng này giây, để hai đợt vòng không chồng kín chỗ đứng
export const HIT_RATE = 1.5;           // đứng yên chịu hết thì đau hơn trận tự động chừng này lần
export const HERO_RUN = 230, HERO_RUN_PER_SPEED = 10; // tốc độ chạy trên sân
export const SLOW_MOVE = 0.6;          // bị trói chân / đóng băng: chạy còn chừng này
export const STAGGER = 0.8;            // thú húc trượt vào rìa sân: choáng (giây)
// ── Thời cơ và Cổ chủ công (người chơi chốt 2026-12-22; game) ──
export const OPEN_MULT = 1.5;          // đánh lúc thú choáng: sát thương × chừng này
export const INTERRUPT_CD = 6;         // ngắt đòn bằng Cổ khống chế: chừng này giây mới ngắt được lần nữa
export const KING_DELAY = 0.5;         // thú vương không bị ngắt, chỉ ngắm lâu thêm chừng này giây
// Khoảng cách tới con đang nhắm (tâm tới tâm): áp sát đánh đau hơn, đứng xa thì yếu
export const NEAR = 190, FAR = 420;
export const NEAR_MULT = 1.25, FAR_MULT = 0.8;
export type Range = "gan" | "vua" | "xa";
export const LEAD_CD = 2;              // đổi Cổ chủ công: chừng này giây mới đổi tiếp được
const OPEN_TEXT = "Đúng thời cơ!";
// ── Cổ bấm tay: di chuyển, phòng thủ, ẩn thân; Cổ trinh sát (người chơi duyệt 2026-12-23; các con số game tự đặt) ──
// Nguyên tác: di chuyển, phòng ngự, trinh sát là các nhóm Cổ riêng (ch. 122, 66, 128). Không tốn lượt, tốn chân nguyên và độ bền
export const DASH_COST = 0.02, DASH_CD = 2.2;            // lướt: phần chân nguyên tối đa, giây chờ
const DASH_BASE = 120, DASH_PER_SPEED = 30, DASH_TIME = 0.15, DASH_WEAR = 0.5; // quãng lướt theo tốc của Cổ
export const GUARD_TIME = 0.6, GUARD_CD = 5;             // hộ thể: giữ chừng này giây, đỡ một đòn
export const GUARD_COST = 2;                             // một lần bấm tốn gấp chừng này một lần đỡ ghi trên Cổ
export const GUARD_PIERCED = 0.5;                        // nguyên tác: chuyển cao hơn đánh vào thì xuyên thủng; còn ăn chừng này sát thương
export const HIDE_TIME = 2.5, HIDE_CD = 12, HIDE_COST = 0.1, HIDE_ESCAPE = 0.2; // ẩn thân: giây, chờ, chân nguyên, cộng tỉ lệ bỏ chạy
const HIDE_WEAR = 1;
const HIDE_GU = ["breath-concealment-gu"];              // Liễm Tức: che khí tức. Lam Diện chỉ đổi mặt nên không tính; Ẩn Thạch, Ẩn Lân chưa có trong game
export const SCOUT_EARLY = 0.25;                         // có Cổ trinh sát: đòn bất ngờ và cú nối báo sớm thêm chừng này giây
export const PANIC = 1.5;                                // thủ lĩnh ngã: cả bầy hoảng loạn (như bị choáng) chừng này giây
const FLEE_SPEED = 520;
export type Tool = "luot" | "ho" | "an";
const SETTLE = 0.12;                   // dừng chân chừng này mới ra chiêu
const FIST_RANGE = 170;                // quyền cước phải áp sát
// Vùng chạm: vòng chân HERO_R đụng vào hình đỏ (vòng nổ bán kính r, đạn SPIT_R, thân thú FOE_R) là trúng. Hình vẽ phải đúng các bán kính này
export const HERO_R = 16, FOE_R = 32;
export const LOCK_AT = 0.62;                 // ngắm tới phần này thì khoá hướng
const BLADE_SPEED = 900;
const LUNGE = 960, LEAP = 840;         // tốc độ lao cả sân / vồ ngắn
const CIRCLE_R = 62, SPIT_SPEED = 340;
export const SPIT_R = 20, POUNCE = 460; // POUNCE: quãng vồ ngắn
const CAST = 0.36, CAST_BIG = 0.6;     // giữ tư thế ra đòn thường / sát chiêu (giây, chỉ để nhìn)
const PACK_SHOWN = 3;                  // số con theo hiện trên sân (cả bầy vẫn chung một thanh khí huyết)

// ── Đòn bất ngờ (game tự đặt): mỗi đòn có điều kiện riêng, vẫn báo đỏ trước; tổng sát thương mỗi lượt đòn không đổi ──
export const TRICK_CHANCE = 0.6;       // đủ điều kiện thì chừng này phần đòn là đòn bất ngờ; đòn đầu trận luôn là đòn thường
export const COUNTER_CHANCE = 0.5;    // người vừa tung sát chiêu: thú đánh trả ngay (đòn sau lùi lại bằng phần đã sớm)
export const LOW_HP = 0.6;             // thú còn dưới chừng này khí huyết mới đánh liên hoàn, phun tỏa
export const STAND_LONG = 1;
const RUN_LONG = 0.6;  // chạy mãi (giây) → đón đầu; đứng yên mãi → vòng sườn
export const AIM_FLOOR = 0.82;         // ngắm ngắn nhất: sau khi khoá hướng còn đủ thời gian thấy rồi mới chạy (đo với phản xạ 0,28 giây)
const CLOSE = 230;                     // áp sát hơn chừng này thì thú phun / giáng tỏa khắp phía
const LEAD = 0.5, SLIDE = 0.35;        // đón trước chừng này giây; thời gian vọt vòng sang sườn
const CHAIN_REACH = 560, CHAIN_AIM = AIM_FLOOR; // liên hoàn: mỗi cú lao ngắn lại, cú sau ngắm ít nhất chừng này giây
const RING_SPITS = 10, RING_CIRCLES = 5, COUNTER_WAIT = 0.25;
// ── Nhịp đòn khó đoán (người chơi yêu cầu 2026-12-22; con số game tự đặt): không áp dụng cho đòn đầu trận ──
export const AIM_MIN = 0.95, AIM_MAX = 1.4; // lúc ngắm dài ngắn khác nhau từng đòn: phải nhìn thú, không né theo nhịp được
export const FOLLOW_CHANCE = 0.35;      // đòn lao / vồ / phun thường: chừng này phần có thêm cú thứ hai
const CHAIN_MORE = 1;                  // liên hoàn lúc thú yếu máu: số cú nối thêm
const CHASERS = 1, CHASE_GAP = 0.42;   // vòng nổ bám theo: số vòng, cách nhau (giây); hiện dưới chân lúc bắt đầu báo
const FAN = 0.4;                       // hai đạn liền nhau lệch chừng này (rad): đủ kẽ để đứng lọt
/** Đón đầu · vòng sườn · liên hoàn nhiều cú · tỏa khắp phía */
export type Trick = "don" | "vong" | "lien" | "toa";
export const TRICK_LABEL: Record<Trick, string> = { don: "Đón đầu", vong: "Vòng sườn", lien: "Liên hoàn", toa: "Tỏa khắp" };

/** Kiểu đòn: lao cả sân, vồ ngắn, vòng nổ dưới chân, phun đạn */
export type Attack = "lao" | "vo" | "vong" | "phun";
const SPECIES_ATTACK: Record<Species, Attack[]> = {
  lang: ["vo"], khuyen: ["vo"], bao: ["vo", "lao"], tho: ["vo"], chuot: ["vo", "vong"], xa: ["vo", "phun"],
  tru: ["lao"], hung: ["vo", "lao"], nguu: ["lao"], ma: ["lao"], huou: ["lao"], ngac: ["vo", "lao"],
  dieu: ["lao"], doi: ["phun"], thiem: ["phun", "vo"], hat: ["vo", "phun"], giai: ["vo"], hau: ["vong"], man: ["vong", "vo"],
};
export const attacksOf = (enemyId: string): Attack[] => {
  const t = beastTrait(enemyId), a = SPECIES_ATTACK[t.species];
  return t.path === "loi" && !a.includes("vong") ? [...a, "vong"] : a; // thú Lôi đạo: thêm sét đánh xuống
};

export interface Actor {
  id: string; x: number; y: number; face: 1 | -1;
  phase: "di" | "ngam" | "lao" | "choang" | "tron"; // tron: thủ lĩnh ngã, con này bỏ chạy khỏi sân
  t: number; dur: number;                      // thời gian đã qua / tổng của pha
  ang: number; left: number; fast: number;     // hướng, quãng còn lại, tốc độ khi lao
  attack: Attack; hit: boolean;
  trick: Trick | null; share: number; chain: number; // đòn bất ngờ; phần sát thương của cú này; số cú liên hoàn còn lại
  second: boolean;                             // đang ra cú nối, không phải cú đầu
  reach: number;                               // quãng lao / vồ
  slide: { x: number; y: number; r0: number; r: number; a: number; da: number } | null; // đang vọt vòng quanh điểm này
}
/** Các hướng đạn phun, lệch so với hướng ngắm */
export const spitAngles = (f: Actor) => f.trick === "toa" ? Array.from({ length: RING_SPITS }, (_, i) => (i / RING_SPITS) * Math.PI * 2) : f.second ? [-0.5, 0.5].map((k) => k * FAN) // loạt hai so le: chỗ đang đứng là kẽ hở, né theo thói quen là trúng
  : [-1, 0, 1].map((k) => k * FAN);
export interface Shot { x: number; y: number; delay: number; path: PathId | null; big: boolean; dmg: number; crit: boolean; dodged: boolean; hp: number; ally: boolean; open: boolean; ox: number; oy: number }
export interface Circle { x: number; y: number; r: number; t: number; dur: number; volley: number; chase: boolean }
export interface Spit { x: number; y: number; vx: number; vy: number; volley: number }
export interface Float { x: number; y: number; t: number; text: string; tone: "foe" | "crit" | "hurt" | "good" | "note" }
/** Đang ra tay kiểu gì: giao diện chọn tư thế theo đó (không ảnh hưởng luật). `n`: đòn thứ mấy, để đổi thế qua lại */
export interface Act { kind: "danh" | "thu" | "hoi" | "hong"; path: PathId | null; big: boolean; n: number; dur: number }
/** Việc vừa xảy ra trên sân, giao diện đọc rồi xoá để vẽ hiệu ứng (không ảnh hưởng luật) */
export type Cue =
  | { type: "cast"; name: string; path: PathId | null; fail: boolean; guard: boolean; heal: boolean; attack: boolean }
  | { type: "hit"; x: number; y: number; path: PathId | null; big: boolean; crit: boolean; miss: boolean; ally: boolean; ang: number }
  | { type: "shoot"; path: PathId | null; big: boolean; ally: boolean }
  | { type: "hurt"; x: number; y: number; ang: number }
  | { type: "blocked"; x: number; y: number; ang: number }
  | { type: "blast"; x: number; y: number; r: number }
  | { type: "crash"; x: number; y: number }
  | { type: "cut"; x: number; y: number };
interface Volley { mult: number; left: number; hit: boolean }
export interface DodgeInput { x: number; y: number }

export function createDodge(c: Character, p: Progress, enemyDef: EnemyDef, rand: () => number = Math.random, field: Field = FIELD) {
  const s = createBattle(c, p, enemyDef, rand, true, undefined, true);
  const first = s.view();
  const enemy = enemyDef;
  const attacks = attacksOf(enemy.id);
  const pack = enemy.pack ? Math.min(PACK_SHOWN, enemy.pack.size) : 0;
  const member = PACKS[enemy.id]?.member ?? enemy.id;
  const play = (k: number) => field.top + (field.h - field.bottom - field.top) * k;
  const actor = (id: string, i: number): Actor => ({
    id, x: field.w * (0.5 + (i ? (i % 2 ? -0.22 : 0.22) * Math.ceil(i / 2) : 0)), y: play(i ? 0.09 : 0.16), face: -1,
    phase: "di", t: 0, dur: 0, ang: 0, left: 0, fast: 0, attack: attacks[0], hit: false, trick: null, share: 1, chain: 0, second: false, reach: POUNCE, slide: null,
  });
  const foes = [actor(enemy.id, 0), ...Array.from({ length: pack }, (_, i) => actor(member, i + 1))];
  const w = {
    time: 0,
    hero: { x: field.w / 2, y: play(0.72), face: 1 as 1 | -1, still: 0, moving: false, cast: 0, hurt: 0, stun: 0, go: 0, run: 0, vx: 0, vy: 0, act: null as Act | null, dash: 0, dashX: 0, dashY: 0 },
    foes,
    aim: foes[0],                              // con đang bị nhắm: con choáng, không có thì con đầu đàn
    guard: 0, guardRank: 0, hide: 0,           // giây còn lại của hộ thể, ẩn thân
    wait: { luot: 0, ho: 0, an: 0 } as Record<Tool, number>, // giây chờ của ba nút
    seen: { x: field.w / 2, y: play(0.72) },   // chỗ thú thấy người chơi lần cuối
    blocked: 0,
    cut: 0, swap: 0,                           // giây còn phải chờ: ngắt đòn, đổi Cổ chủ công
    shots: [] as Shot[], circles: [] as Circle[], spits: [] as Spit[], floats: [] as Float[], cues: [] as Cue[],
    foeHp: first.enemy.hp, foeStun: 0, dodged: 0, taken: 0,
  };
  const turnOf = (speed: number) => TURN_SPEED / Math.max(1, speed);
  const heroTurn = turnOf(s.party.speed), foeTurn = turnOf(enemy.speed);
  const aimTime = Math.max(AIM_FLOOR, Math.min(0.9, 1 - enemy.speed * 0.025));
  const gap = Math.max(foeTurn * HIT_TURNS, aimTime + HIT_GAP_MIN), hitMult = HIT_RATE * gap / foeTurn;
  const run = HERO_RUN + HERO_RUN_PER_SPEED * s.party.speed;
  const pets = s.party.units().filter((u) => !s.party.isMaster(u)).map((u) => ({ u, gauge: rand() * turnOf(u.speed) }));
  // sát chiêu theo tên → lưu phái của Cổ hạch tâm (sự kiện trận chỉ mang tên chiêu)
  const movePath = new Map(first.moves.map((m) => [m.name, GU_GAME[MOVE_BY_ID[m.id].core]?.path ?? null]));
  let heroGauge = heroTurn, foeGauge = 0, nextAttack = gap * 0.5, turn = 0, seen = 0, acted = false, attackNo = 0;
  let blow = Math.PI / 2, strikes = 0, debt = 0; // hướng đòn thú vừa đánh tới; số lần đã ra tay
  let queued: PlayerAction | null = null; // chiêu bấm sẵn
  let lead: string | null = null, open = false; // Cổ chủ công (defId); đòn đang ra có trúng lúc thú choáng không
  const volleys: Volley[] = [];
  const scouts = (p.gu ?? []).some((g) => g.refined && GU_GAME[g.defId]?.util?.scout), early = scouts ? SCOUT_EARLY : 0;
  let broken = false; // thủ lĩnh đã ngã

  const float = (x: number, y: number, text: string, tone: Float["tone"]) => { w.floats.push({ x, y, t: 0, text, tone }); };
  /** Diễn các sự kiện mới của trận thành đạn bay, số nổi */
  const drain = () => {
    const evs = s.view().events;
    const pose = (kind: Act["kind"], path: PathId | null, big: boolean, dur: number) => { w.hero.cast = dur; w.hero.act = { kind, path, big, n: strikes++, dur }; };
    let n = 0;
    for (; seen < evs.length; seen++) {
      const e: BattleEvent = evs[seen];
      if (e.type === "attack" && e.actor !== "enemy") {
        const gu = s.view().gus.find((g) => g.skill === e.skill);
        const big = e.actor === "player" && movePath.has(e.skill), path = big ? movePath.get(e.skill)! : gu?.path ?? null;
        w.shots.push({ x: w.hero.x + w.hero.face * 24, y: w.hero.y - 40, delay: n++ * 0.09, path, big, dmg: e.damage, crit: e.crit, dodged: !!e.dodged, hp: e.targetHp, ally: e.actor === "ally", open, ox: w.hero.x + w.hero.face * 24, oy: w.hero.y - 40 });
        if (e.actor === "player") pose("danh", path, big, big ? CAST_BIG : CAST);
      } else if (e.type === "attack") {
        if (e.toAlly) float(w.hero.x - 50, w.hero.y - 20, `${e.name} đỡ −${e.damage}`, "note");
        else if (e.dodged) float(w.hero.x, w.hero.y - 100, "Lướt khỏi", "good");
        else { float(w.hero.x, w.hero.y - 100, e.damage ? `−${e.damage}` : "Hộ thể đỡ hết", e.damage ? "hurt" : "good"); if (e.damage) { w.hero.hurt = 0.35; w.taken++; } w.cues.push({ type: e.damage ? "hurt" : "blocked", x: w.hero.x, y: w.hero.y - 50, ang: blow }); }
      } else if (e.type === "move") {
        pose(e.fail ? "hong" : e.heal ? "hoi" : e.shield ? "thu" : "danh", movePath.get(e.name) ?? null, true, CAST_BIG);
        w.cues.push({ type: "cast", name: e.name, path: movePath.get(e.name) ?? null, fail: e.fail, guard: !!e.shield, heal: !!e.heal, attack: evs[seen + 1]?.type === "attack" });
        if (nextAttack > COUNTER_WAIT && w.foeStun <= 0 && rand() < COUNTER_CHANCE) { debt += nextAttack - COUNTER_WAIT; nextAttack = COUNTER_WAIT; } // đánh trả lúc người chơi mải tung chiêu
        if (e.fail) float(w.hero.x, w.hero.y - 130, `${e.name} thất bại −${e.backlash ?? 0}`, "hurt");
      } else if (e.type === "status") {
        const at = e.target === "enemy" ? w.foes[0] : w.hero;
        float(at.x, at.y - 120, e.text, "note");
      } else if (e.type === "escape") float(w.hero.x, w.hero.y - 130, e.success ? "Thoát thân!" : "Chạy không thoát", e.success ? "good" : "hurt");
    }
  };
  const settle = (v: Volley) => {
    if (v.hit && w.guard > 0) { // hộ thể đỡ một đòn; thú chuyển cao hơn Cổ thì xuyên thủng một phần
      w.guard = 0; w.blocked++;
      const full = w.guardRank >= enemy.rank;
      s.party.foeAttack(false, !full, v.mult * GUARD_PIERCED);
      if (full) w.cues.push({ type: "blocked", x: w.hero.x, y: w.hero.y - 30, ang: blow });
      float(w.hero.x, w.hero.y - 130, full ? "Đỡ được!" : "Hộ thể bị xuyên thủng", full ? "good" : "note"); drain(); return;
    }
    s.party.foeAttack(false, v.hit, v.mult); if (!v.hit) { w.dodged++; float(w.hero.x, w.hero.y - 100, "Né!", "good"); } drain(); };
  const near = (x: number, y: number, r: number) => Math.hypot(w.hero.x - x, w.hero.y - y) < r + HERO_R;
  const clampX = (x: number) => Math.max(40, Math.min(field.w - 40, x));
  const clampY = (y: number) => Math.max(field.top, Math.min(field.h - field.bottom, y));

  /** Chọn đòn bất ngờ theo việc người chơi đang làm và khí huyết thú; null = đòn thường */
  const pickTrick = (kind: Attack, dist: number): Trick | null => {
    const v = s.view(), low = v.enemy.hp < v.enemy.maxHp * LOW_HP, lunge = kind === "lao" || kind === "vo", can: Trick[] = [];
    if (attackNo <= 1 || rand() >= TRICK_CHANCE) return null;
    if (w.hero.run > RUN_LONG) can.push("don");
    if (w.hero.still > STAND_LONG && kind !== "vong") can.push("vong");
    if (lunge && low) can.push("lien");
    if (!lunge && (low || dist < CLOSE)) can.push("toa");
    return can[Math.floor(rand() * can.length)] ?? null;
  };
  /** Chỗ thú nhắm: người chơi; đòn đón đầu và mọi cú nối nhắm chỗ sắp chạy tới, nên phải đổi hướng hoặc dừng */
  const aimAt = (f: Actor) => { const h = w.hero, k = w.hide <= 0 && h.moving && (f.trick === "don" || f.second) ? LEAD : 0; return { x: clampX(w.seen.x + h.vx * k), y: clampY(w.seen.y + h.vy * k) }; };
  const startAttack = () => {
    const kind = attacks[attackNo++ % attacks.length];
    if (kind === "vong") nextAttack += CIRCLE_REST;
    // bầy: nhiều con lao nối nhau, chia đều sát thương
    const lunge = kind === "lao" || kind === "vo";
    const free = w.foes.filter((f) => f.phase === "di");
    const group = lunge ? free.sort((a, b) => Math.hypot(a.x - w.hero.x, a.y - w.hero.y) - Math.hypot(b.x - w.hero.x, b.y - w.hero.y)).slice(0, enemy.pack && !broken ? 2 : 1) : free.slice(0, 1);
    const f0 = group[0], trick = f0 ? pickTrick(kind, Math.hypot(f0.x - w.hero.x, f0.y - w.hero.y)) : null, turnTo = rand() < 0.5 ? 1 : -1, swing = 1.2 + rand() * 1.1;
    const calm = attackNo <= 1, slow = calm ? 1 : AIM_MIN + rand() * (AIM_MAX - AIM_MIN);
    const more = trick === "lien" ? CHAIN_MORE : !calm && kind !== "vong" && trick !== "toa" && rand() < FOLLOW_CHANCE ? 1 : 0;
    if (scouts && more && f0) float(f0.x, f0.y - 60, "Sắp nối đòn", "good");
    group.forEach((f, i) => {
      const chain = more, r0 = Math.hypot(f.x - w.hero.x, f.y - w.hero.y);
      Object.assign(f, {
        phase: "ngam", t: -i * 0.28, dur: aimTime * slow * (kind === "lao" ? 1.1 : 1) + (trick === "vong" ? SLIDE : 0) + (trick ? early : 0), attack: kind, hit: false, trick, chain, second: false,
        share: 1 / group.length / (1 + chain), reach: kind === "vo" ? POUNCE : chain ? CHAIN_REACH : 2000,
        // vòng sườn: vọt quanh người chơi sang phía khác; đi bầy thì hai con tách hai bên
        slide: trick === "vong" ? { x: w.hero.x, y: w.hero.y, r0, r: Math.max(210, Math.min(330, r0)), a: Math.atan2(f.y - w.hero.y, f.x - w.hero.x), da: swing * turnTo * (i % 2 ? -1 : 1) } : null,
      });
    });
  };
  /** Ngắm lại ngay để ra cú nối */
  const again = (f: Actor) => { f.chain--; Object.assign(f, { phase: "ngam", t: 0, dur: Math.max(CHAIN_AIM, aimTime * 0.8) + early, hit: false, second: true }); };
  const release = (f: Actor) => {
    const mult = hitMult * f.share, ring = f.trick === "toa";
    if (f.attack === "vong") {
      const n0 = ring ? RING_CIRCLES : 3, n = n0 + (attackNo > 1 ? CHASERS : 0), at = aimAt(f), id = volleys.push({ mult, left: n, hit: false }) - 1;
      // một vòng dưới chân, hai vòng chặn quanh đó
      const a0 = rand() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        if (i >= n0) { w.circles.push({ x: at.x, y: at.y, r: CIRCLE_R, t: -(i - n0 + 1) * CHASE_GAP, dur: aimTime, volley: id, chase: true }); continue; } // chỗ rơi tính lúc bắt đầu báo
        const d = i ? 150 : 0, a = a0 + i * (ring ? Math.PI / 2 : 2.4);
        w.circles.push({ x: clampX(at.x + Math.cos(a) * d), y: clampY(at.y + Math.sin(a) * d), r: CIRCLE_R, t: -i * 0.12, dur: aimTime, volley: id, chase: false });
      }
      f.phase = "di"; f.t = 0;
    } else if (f.attack === "phun") {
      const way = spitAngles(f), id = volleys.push({ mult, left: way.length, hit: false }) - 1;
      for (const o of way) w.spits.push({ x: f.x, y: f.y, vx: Math.cos(f.ang + o) * SPIT_SPEED, vy: Math.sin(f.ang + o) * SPIT_SPEED, volley: id });
      if (f.chain > 0) again(f); else { f.phase = "di"; f.t = 0; }
    } else {
      f.phase = "lao"; f.t = mult; // giữ hệ số sát thương của đòn trong lúc lao
      f.left = f.reach;
      f.fast = (f.attack === "lao" ? LUNGE : LEAP) + enemy.speed * 15;
    }
  };

  const stepFoes = (dt: number) => {
    const v = s.view();
    const slowed = v.enemy.st.slow || v.enemy.st.freeze ? SLOW_MOVE : 1;
    foeGauge += dt;
    if (foeGauge >= foeTurn) { foeGauge -= foeTurn; if (s.party.foeStart()) w.foeStun = foeTurn; drain(); if (s.done()) return; }
    w.foeStun = Math.max(0, w.foeStun - dt);
    if (w.hide <= 0) w.seen = { x: w.hero.x, y: w.hero.y };
    if (w.foeStun <= 0 && w.hide <= 0) nextAttack -= dt; // mất dấu thì không ra đòn mới
    if (nextAttack <= 0 && w.foes.some((f) => f.phase === "di")) { nextAttack = gap + debt; debt = 0; startAttack(); }
    for (const [i, f] of w.foes.entries()) {
      if (f.phase === "tron") { f.x += f.face * FLEE_SPEED * dt; continue; }
      if (w.foeStun > 0 && f.phase !== "lao") continue;
      const dx = w.seen.x - f.x, dy = w.seen.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.phase === "di") {
        if (Math.abs(dx) > 12) f.face = dx > 0 ? 1 : -1;
        const want = (attacks.includes("phun") || attacks[0] === "vong" ? 380 : 250) + i * 50;
        const go = (95 + enemy.speed * 9) * slowed * dt * (d > want + 20 ? 1 : d < want - 60 ? -0.6 : 0);
        const side = Math.sin(w.time * 0.9 + i * 2.1) * 45 * slowed * dt; // lượn quanh con mồi
        f.x = clampX(f.x + (dx / d) * go - (dy / d) * side); f.y = clampY(f.y + (dy / d) * go + (dx / d) * side);
      } else if (f.phase === "ngam") {
        f.t += dt;
        const q = f.slide;
        if (q && f.t > 0) { // vọt theo cung tròn quanh chỗ người chơi vừa đứng
          const u = Math.min(1, f.t / SLIDE), e = u * u * (3 - 2 * u), r = q.r0 + (q.r - q.r0) * e;
          f.x = clampX(q.x + Math.cos(q.a + q.da * e) * r); f.y = clampY(q.y + Math.sin(q.a + q.da * e) * r);
          if (u >= 1) f.slide = null;
        }
        if (f.t < f.dur * LOCK_AT) { const at = aimAt(f); f.ang = Math.atan2(at.y - f.y, at.x - f.x); f.face = at.x > f.x ? 1 : -1; }
        if (f.t >= f.dur) release(f);
      } else if (f.phase === "lao") {
        const m = Math.min(f.left, f.fast * dt);
        f.left -= m; f.x += Math.cos(f.ang) * m; f.y += Math.sin(f.ang) * m;
        const wall = f.x !== clampX(f.x) || f.y !== clampY(f.y);
        f.x = clampX(f.x); f.y = clampY(f.y);
        if (!f.hit && near(f.x, f.y, FOE_R)) { f.hit = true; blow = f.ang; settle({ mult: f.t, left: 0, hit: true }); if (s.done()) return; }
        if (wall || f.left <= 0) {
          if (!f.hit) settle({ mult: f.t, left: 0, hit: false });
          if (f.chain > 0) { again(f); if (s.done()) return; continue; } // quay đầu lao tiếp
          const stagger = wall && f.attack === "lao" && !f.hit;
          Object.assign(f, { phase: stagger ? "choang" : "di", t: 0, dur: STAGGER });
          if (stagger) w.cues.push({ type: "crash", x: f.x, y: f.y });
          if (stagger) nextAttack = Math.max(nextAttack, STAGGER + 0.3);
          if (s.done()) return;
        }
      } else { f.t += dt; if (f.t >= f.dur) { f.phase = "di"; f.t = 0; } }
    }
    w.foes = w.foes.filter((f) => f.phase !== "tron" || (f.x > -90 && f.x < field.w + 90));
    const land = (id: number, hit: boolean) => { const q = volleys[id]; q.left--; if (hit && !q.hit) { q.hit = true; settle(q); } else if (q.left === 0 && !q.hit) settle(q); }; // cả loạt một lần sát thương, tính ngay lúc chạm
    for (const k of w.circles) { k.t += dt; if (k.chase && k.t >= 0) { k.chase = false; k.x = w.seen.x; k.y = w.seen.y; } if (k.t >= k.dur) w.cues.push({ type: "blast", x: k.x, y: k.y, r: k.r });
      if (k.t >= k.dur) { blow = Math.PI / 2; land(k.volley, near(k.x, k.y, k.r)); } if (s.done()) return; }
    w.circles = w.circles.filter((k) => k.t < k.dur);
    w.spits = w.spits.filter((k) => {
      if (s.done()) return false;
      k.x += k.vx * dt; k.y += k.vy * dt;
      const hit = near(k.x, k.y, SPIT_R), out = k.x < -30 || k.y < -30 || k.x > field.w + 30 || k.y > field.h + 30;
      if (hit || out) { blow = Math.atan2(k.vy, k.vx); land(k.volley, hit); }
      return !hit && !out;
    });
  };

  const dist = (f: Actor) => Math.hypot(f.x - w.hero.x, f.y - w.hero.y);
  const rangeTo = (f: Actor): Range => (dist(f) <= NEAR ? "gan" : dist(f) > FAR ? "xa" : "vua");
  /** Nhắm con đang choáng (không có thì con đầu đàn), rồi mới tính sát thương; đòn của thú nô dịch không tính khoảng cách */
  const takeAim = (pet = false) => {
    const dazed = w.foeStun > 0 ? w.foes[0] : w.foes.find((f) => f.phase === "choang");
    open = !!dazed; w.aim = dazed ?? w.foes[0];
    const r = pet ? "vua" : rangeTo(w.aim);
    s.party.setEdge((open ? OPEN_MULT : 1) * (r === "gan" ? NEAR_MULT : r === "xa" ? FAR_MULT : 1));
  };
  const aiming = () => w.foes.filter((f) => f.phase === "ngam");
  /** Cổ khống chế ra đúng lúc thú ngắm: đòn đó mất, thú choáng; thú vương chỉ ra đòn chậm lại */
  const interrupt = () => {
    const list = aiming();
    if (!list.length || w.cut > 0 || s.done()) return;
    w.cut = INTERRUPT_CD;
    for (const f of list) {
      if (enemy.king) { f.dur += KING_DELAY; float(f.x, f.y - 30, "Khựng lại", "note"); continue; }
      Object.assign(f, { phase: "choang", t: 0, dur: STAGGER, slide: null, chain: 0, trick: null });
      w.cues.push({ type: "cut", x: f.x, y: f.y }); float(f.x, f.y - 30, "Ngắt đòn!", "good");
    }
    if (!enemy.king) nextAttack = Math.max(nextAttack, STAGGER + 0.3);
  };
  /** Cổ tự thôi động: Cổ chủ công, không dùng được thì con mạnh nhất còn dùng được */
  const leadGu = () => { const can = s.view().gus.filter((x) => x.ok && x.cat === "cong"); return can.find((x) => x.defId === lead) ?? can[0]; };

  // ── Cổ bấm tay ──
  const own = (p.gu ?? []).filter((g) => g.refined && GU_GAME[g.defId]), defOf = (g: GuInstance) => GU_GAME[g.defId];
  const TOOLS: Record<Tool, { list: GuInstance[]; ratio: (g: GuInstance) => number; wear: number }> = {
    luot: { list: own.filter((g) => defOf(g).passive?.speed).sort((a, b) => defOf(b).passive!.speed! - defOf(a).passive!.speed!), ratio: () => DASH_COST, wear: DASH_WEAR },
    ho: { list: own.filter((g) => defOf(g).guard).sort((a, b) => defOf(b).rank - defOf(a).rank || defOf(b).guard!.block - defOf(a).guard!.block), ratio: (g) => defOf(g).guard!.costRatio * GUARD_COST, wear: 1 },
    an: { list: own.filter((g) => HIDE_GU.includes(g.defId)), ratio: () => HIDE_COST, wear: HIDE_WEAR },
  };
  /** Con mạnh nhất còn đủ chân nguyên và độ bền; không con nào đủ thì con rẻ nhất (nút mờ) */
  const toolGu = (k: Tool) => {
    const t = TOOLS[k];
    return t.list.find((g) => s.party.toolOk(g, t.ratio(g), t.wear)) ?? [...t.list].sort((a, b) => s.party.toolCost(a, t.ratio(a)) - s.party.toolCost(b, t.ratio(b)))[0] ?? null;
  };
  const reveal = () => { w.hide = 0; s.party.setEscape(0); };
  const useTool = (k: Tool, input: DodgeInput): boolean => {
    const g = toolGu(k), t = TOOLS[k], h = w.hero;
    if (!g || s.done() || h.stun > 0 || w.wait[k] > 0 || !s.party.toolOk(g, t.ratio(g), t.wear)) return false;
    s.party.useTool(g, t.ratio(g), t.wear);
    if (k === "luot") {
      const n = Math.hypot(input.x, input.y), v = s.view().player.st;
      let a = n > 0.05 ? Math.atan2(input.y, input.x) : h.go;
      const f = n > 0.05 ? undefined : w.foes.find((q) => q.phase === "lao" || q.phase === "ngam");
      if (f) { const side = Math.cos(f.ang) * (h.y - f.y) - Math.sin(f.ang) * (h.x - f.x); a = f.ang + (side >= 0 ? 1 : -1) * Math.PI / 2; } // đứng yên mà bấm: lướt ngang khỏi vệt
      const sp = (DASH_BASE + DASH_PER_SPEED * defOf(g).passive!.speed!) * (v.slow || v.freeze ? SLOW_MOVE : 1) / DASH_TIME;
      h.dash = DASH_TIME; h.dashX = Math.cos(a) * sp; h.dashY = Math.sin(a) * sp; h.go = a; h.cast = 0; w.wait.luot = DASH_CD;
      if (Math.abs(h.dashX) > 1) h.face = h.dashX > 0 ? 1 : -1;
    } else if (k === "ho") {
      w.guard = GUARD_TIME; w.guardRank = defOf(g).rank; w.wait.ho = GUARD_CD;
      h.cast = GUARD_TIME; h.act = { kind: "thu", path: defOf(g).path, big: false, n: strikes++, dur: GUARD_TIME };
    } else { w.hide = HIDE_TIME; w.wait.an = HIDE_CD; s.party.setEscape(HIDE_ESCAPE); float(h.x, h.y - 110, "Ẩn thân", "good"); }
    return true;
  };

  /** Ra tay ngay nếu đang tới lượt và chiêu dùng được */
  const doAct = (a: PlayerAction): boolean => {
    if (s.done() || !s.waiting() || w.hero.stun > 0) return false;
    const v = s.view();
    if (a.type === "move" && !v.moves.some((m) => m.id === a.id && m.ok)) return false;
    if (a.type === "gu" && !v.gus.some((g) => g.uid === a.uid && g.ok)) return false;
    const cuts = a.type === "gu" ? v.gus.some((g) => g.uid === a.uid && g.cat !== "cong") : a.type === "move" && v.moves.some((m) => m.id === a.id && m.breaks);
    if (a.type !== "escape") reveal();
    takeAim();
    const n0 = v.events.length;
    s.act(a); acted = true; queued = null;
    const failed = s.view().events.slice(n0).some((e) => e.type === "move" && e.fail);
    drain();
    if (cuts && !failed) interrupt();
    return true;
  };

  const stepHero = (dt: number, input: DodgeInput) => {
    const h = w.hero;
    h.cast = Math.max(0, h.cast - dt); h.hurt = Math.max(0, h.hurt - dt); h.stun = Math.max(0, h.stun - dt);
    heroGauge += dt;
    if (heroGauge >= heroTurn) {
      heroGauge -= heroTurn; turn++;
      s.endTurn();
      if (!s.done() && !s.party.beginTurn()) h.stun = heroTurn;
      acted = false; drain();
      // chiêu bấm sẵn từ lượt trước; vẫn chưa ra được thì bỏ
      if (queued && !s.done() && h.stun <= 0) { doAct(queued); queued = null; }
      if (s.done()) return;
    }
    const v = s.view(), n = Math.hypot(input.x, input.y);
    if (h.dash > 0 && h.stun <= 0) {
      h.dash -= dt; h.moving = true; h.still = 0;
      h.x = clampX(h.x + h.dashX * dt); h.y = clampY(h.y + h.dashY * dt);
      return;
    }
    h.moving = n > 0.05 && h.stun <= 0;
    if (h.moving) {
      const sp = run * (v.player.st.slow || v.player.st.freeze ? SLOW_MOVE : 1) * Math.min(1, n);
      h.x = clampX(h.x + (input.x / n) * sp * dt); h.y = clampY(h.y + (input.y / n) * sp * dt);
      h.go = Math.atan2(input.y, input.x);
      if (Math.abs(input.x) > 0.1) h.face = input.x > 0 ? 1 : -1;
      h.still = 0; h.run += dt; h.vx = (input.x / n) * sp; h.vy = (input.y / n) * sp;
      return;
    }
    h.still += dt; h.run = 0;
    if (w.hide > 0 || h.still < SETTLE || acted || h.stun > 0 || !s.waiting()) return;
    const g = leadGu();
    if (!g && Math.min(...w.foes.map((x) => Math.hypot(x.x - h.x, x.y - h.y))) > FIST_RANGE) return;
    acted = true; takeAim();
    h.face = w.aim.x > h.x ? 1 : -1;
    s.act(g ? { type: "gu", uid: g.uid } : { type: "fist" });
    drain();
  };

  return {
    w, enemy, field,
    /** Trận đã xong và mọi đạn đã tới nơi */
    done: () => s.done() && !w.shots.length,
    result: s.result,
    view: s.view,
    turnSeconds: heroTurn,
    /** Bấm nút: sát chiêu, Cổ khống chế, vật phẩm, bỏ chạy. Mỗi lượt một việc (tâm lực cao thì thêm việc). false = chưa ra được, để dành tới lượt sau */
    act: (a: PlayerAction): boolean => { if (doAct(a)) return true; queued = a; return false; },
    queued: () => queued,
    /** Nút lướt / hộ thể / ẩn thân: không tốn lượt. false = chưa bấm được */
    tool: useTool,
    /** Con Cổ đứng sau nút; null = không mang Cổ loại đó */
    toolView: (k: Tool) => { const g = toolGu(k), t = TOOLS[k]; return g && { defId: g.defId, name: defOf(g).name, path: defOf(g).path, cost: Math.round(s.party.toolCost(g, t.ratio(g))), cd: w.wait[k], ok: w.wait[k] <= 0 && s.party.toolOk(g, t.ratio(g), t.wear) }; },
    /** Đang đứng gần, vừa hay xa con sẽ bị đánh */
    range: () => rangeTo(w.foes[0]),
    /** Đang rảnh tay, bấm là ra ngay */
    ready: () => !s.done() && s.waiting() && w.hero.stun <= 0,
    /** Thú đang ngắm và Cổ khống chế ngắt được */
    canCut: () => w.cut <= 0 && aiming().length > 0,
    /** Cổ chủ công đang chọn (defId); chưa chọn thì là con mạnh nhất */
    lead: () => lead ?? s.view().gus.find((x) => x.cat === "cong")?.defId ?? null,
    /** Đổi Cổ chủ công: không tốn lượt, chờ LEAD_CD giây mới đổi tiếp */
    setLead: (defId: string): boolean => {
      if (w.swap > 0 || !s.view().gus.some((x) => x.cat === "cong" && x.defId === defId)) return false;
      lead = defId; w.swap = LEAD_CD; return true;
    },
    step(input: DodgeInput) {
      const dt = STEP;
      w.time += dt; w.cut = Math.max(0, w.cut - dt); w.swap = Math.max(0, w.swap - dt);
      w.guard = Math.max(0, w.guard - dt);
      if (w.hide > 0 && (w.hide -= dt) <= 0) reveal();
      for (const k of ["luot", "ho", "an"] as Tool[]) w.wait[k] = Math.max(0, w.wait[k] - dt);
      if (!w.shots.length && w.hero.cast <= 0) w.aim = w.foes[0];
      for (const f of w.floats) f.t += dt;
      w.floats = w.floats.filter((f) => f.t < 1.1);
      w.shots = w.shots.filter((b) => {
        const held = b.delay > 0 || (b.x === b.ox && b.y === b.oy);
        if ((b.delay -= dt) > 0) return true;
        if (held) w.cues.push({ type: "shoot", path: b.path, big: b.big, ally: b.ally });
        const f = w.aim, dx = f.x - b.x, dy = f.y - 30 - b.y, d = Math.hypot(dx, dy);
        if (d > BLADE_SPEED * dt + 20) { b.x += (dx / d) * BLADE_SPEED * dt; b.y += (dy / d) * BLADE_SPEED * dt; return true; }
        w.foeHp = b.hp;
        w.cues.push({ type: "hit", x: f.x, y: f.y - 30, path: b.path, big: b.big, crit: b.crit, miss: b.dodged, ally: b.ally, ang: Math.atan2(f.y - 30 - b.oy, f.x - b.ox) });
        float(f.x + (rand() - 0.5) * 50, f.y - 100, b.dodged ? "Trượt" : `−${b.dmg}`, b.dodged ? "note" : b.crit || b.open ? "crit" : "foe");
        if (b.open && !b.dodged && !w.floats.some((q) => q.text === OPEN_TEXT)) float(f.x, f.y - 150, OPEN_TEXT, "good");
        return false;
      });
      if (!w.shots.length) w.foeHp = s.view().enemy.hp;
      // thủ lĩnh ngã: con đầu đàn rời sân, bầy đánh tiếp
      if (enemy.pack && w.foes.length === pack + 1 && pack && w.foeHp <= enemy.pack.packHp && w.aim === w.foes.shift()) {
        // luật bầy (checkPack) đã trừ máu và sức; ở đây cho thấy: cả bầy hoảng loạn, vài con bỏ chạy khỏi sân
        broken = true; w.aim = w.foes[0];
        for (const f of w.foes) Object.assign(f, { phase: "choang", t: 0, dur: PANIC, slide: null, chain: 0, trick: null });
        for (let i = Math.min(w.foes.length - 1, Math.max(1, Math.round(pack * enemy.pack.flee))); i > 0; i--) { const f = w.foes[w.foes.length - i]; f.phase = "tron"; f.face = f.x < field.w / 2 ? -1 : 1; }
        nextAttack = Math.max(nextAttack, PANIC + 0.3);
        float(w.foes[0].x, w.foes[0].y - 150, "Bầy rối loạn!", "good");
      }
      if (s.done()) return;
      stepHero(dt, input);
      if (s.done()) return;
      for (const a of pets) { a.gauge += dt; const t = turnOf(a.u.speed); if (a.gauge >= t && a.u.hp > 0) { a.gauge -= t; takeAim(true); s.party.allyTurn(a.u); drain(); if (s.done()) return; } }
      stepFoes(dt);
      if (!s.done() && w.time >= TIME_LIMIT) s.party.end("draw");
    },
  };
}
export type DodgeSession = ReturnType<typeof createDodge>;
