// Sân đấu võ: Giờ võ (quyền cước, theo lượt) và Khảo hạch tuần (đấu Cổ, đấu loại). Hàm thuần nhận now / rand; số liệu ở data/arena.ts.
import {
  BEATS, EXAM_JITTER, EXAM_MAX_RANK, EXAM_MULT, EXAM_NAMES_CO_NGUYET, EXAM_NAMES_GENERIC, EXAM_PRIZE, EXAM_ROUNDS,
  PUSH_LOSE, PUSH_SAME, RING_ROUNDS, RIVAL_OF, RING_START, SPAR_FOES_CO_NGUYET, SPAR_FOES_GENERIC, SPAR_MAX_RANK, SPAR_PER_DAY,
  SPAR_READ_CHANCE, SPAR_STREAK, SPAR_STREAK_CONTRIB, SPAR_WIN_CONTRIB, STANCE_NAME, type SparFoe, type Stance,
} from "../data/arena";
import { WEEK_MS } from "../data/clanVault";
import { ENEMIES, type BattleResult, type EnemyDef } from "../combat/battle";
import { addContrib } from "./contrib";
import { applyMoveUses } from "./killerMoves";
import { applyPathXp } from "./paths";
import { applyWear, cloneGuState } from "./guSystem";
import { seeded } from "./trade";
import { maxHpOf } from "./vitality";
import { essenceCapacity } from "../data/realms";
import type { ArenaState, Character, Progress } from "./types";

export const newArenaState = (): ArenaState => ({ day: "", fights: 0, streak: 0, best: 0, match: null, exam: null });
const dayKey = (now: number) => new Date(now).toDateString();
const weekKey = (now: number) => Math.floor(now / WEEK_MS);
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };
const arenaOf = (p: Progress, now: number): ArenaState => {
  const a = p.arena ?? newArenaState();
  return a.day === dayKey(now) ? a : { ...a, day: dayKey(now), fights: 0 };
};

// ── Giờ võ ──
export const sparFoes = (c: Pick<Character, "factionId">): SparFoe[] => (c.factionId === "co-nguyet" ? SPAR_FOES_CO_NGUYET : SPAR_FOES_GENERIC);
export const sparLeft = (p: Progress, now = Date.now()) => Math.max(0, SPAR_PER_DAY - arenaOf(p, now).fights);
export const sparOpen = (p: Progress) => p.rank <= SPAR_MAX_RANK;

/** Vào vòng với đối thủ thứ `foe` (tính một lượt trong ngày ngay khi vào) */
export function startSpar(p: Progress, foe: number, now = Date.now()): Progress {
  const a = arenaOf(p, now);
  if (!sparOpen(p) || a.match || a.fights >= SPAR_PER_DAY || foe < 0 || foe > 2) return p;
  return { ...p, arena: { ...a, fights: a.fights + 1, match: { foe, me: RING_START, them: RING_START, round: 0, last: null } } };
}

/** Kết quả một lượt: bên nào lùi bao nhiêu */
export function resolveStance(mine: Stance, theirs: Stance): { me: number; them: number } {
  if (mine === theirs) return { me: PUSH_SAME[mine], them: PUSH_SAME[mine] };
  return BEATS[mine] === theirs ? { me: 0, them: PUSH_LOSE[theirs] } : { me: PUSH_LOSE[mine], them: 0 };
}

/** Thế đối thủ chọn: theo tính nết, đôi khi đoán thế khắc thế người chơi vừa ra */
export function foeStance(foe: SparFoe, lastMine: Stance | null, rand: () => number): Stance {
  if (lastMine && rand() < SPAR_READ_CHANCE) return (Object.keys(BEATS) as Stance[]).find((s) => BEATS[s] === lastMine)!;
  let v = rand();
  for (const s of ["danh", "do", "xo"] as Stance[]) { v -= foe.weights[s]; if (v <= 0) return s; }
  return "xo";
}

/** Ra một thế; hết trận thì cộng thưởng / chuỗi thắng */
export function sparTurn(c: Pick<Character, "factionId">, p: Progress, mine: Stance, now = Date.now(), rand: () => number = Math.random): Progress {
  const a = arenaOf(p, now);
  const m = a.match;
  if (!m || m.result) return p;
  const foe = sparFoes(c)[m.foe];
  const theirs = foeStance(foe, m.last?.[0] ?? null, rand);
  const d = resolveStance(mine, theirs);
  const me = Math.max(0, m.me - d.me), them = Math.max(0, m.them - d.them), round = m.round + 1;
  const match = { ...m, me, them, round, last: [mine, theirs] as [Stance, Stance] };
  const over = me === 0 || them === 0 || round >= RING_ROUNDS;
  if (!over) return { ...p, arena: { ...a, match } };
  const result = me === them ? "draw" : me > them ? "win" : "lose";
  const next: Progress = { ...p, arena: { ...a, match: { ...match, result } } };
  if (result === "win") {
    const streak = a.streak + 1;
    const bonus = streak % SPAR_STREAK === 0 ? SPAR_STREAK_CONTRIB : 0;
    next.arena = { ...next.arena, streak, best: Math.max(a.best, streak) };
    addContrib(next, SPAR_WIN_CONTRIB + bonus);
    log(next, `Giờ võ: thắng ${foe.name}, +${SPAR_WIN_CONTRIB + bonus} cống hiến${bonus ? ` (chuỗi ${streak} trận)` : ""}.`);
  } else if (result === "lose") {
    next.arena = { ...next.arena, streak: 0 };
    log(next, `Giờ võ: bị ${foe.name} đẩy ra khỏi vòng.`);
  } else log(next, `Giờ võ: hòa với ${foe.name}.`);
  return next;
}
/** Đóng bảng kết quả trận Giờ võ */
export function closeSpar(p: Progress, now = Date.now()): Progress {
  const a = arenaOf(p, now);
  return a.match?.result ? { ...p, arena: { ...a, match: null } } : p;
}
export const stanceName = (s: Stance) => STANCE_NAME[s];

// ── Khảo hạch tuần ──
export const examOpen = (p: Progress) => p.rank <= EXAM_MAX_RANK;
/** Khảo hạch tuần này (null: chưa ghi danh) */
export function examOf(p: Progress, now = Date.now()) {
  const e = p.arena?.exam;
  return e && e.week === weekKey(now) ? e : null;
}
export function joinExam(p: Progress, now = Date.now()): Progress {
  const a = arenaOf(p, now);
  if (!examOpen(p) || examOf(p, now)) return p;
  return { ...p, arena: { ...a, exam: { week: weekKey(now), rank: p.rank, round: 0, place: null, claimed: false } } };
}

/** Đối thủ vòng `round` của khảo hạch (cố định theo tuần, chuyển, gia tộc) */
export function examFoe(c: Pick<Character, "factionId" | "gender">, week: number, rank: number, round: number): EnemyDef {
  const pool = ENEMIES.filter((e) => e.rank === rank && !e.king && !e.pack && !e.unique);
  const avg = (k: "hp" | "atk" | "def" | "speed") => pool.reduce((s, e) => s + e[k], 0) / pool.length;
  const names = c.factionId === "co-nguyet" ? EXAM_NAMES_CO_NGUYET : EXAM_NAMES_GENERIC;
  const r = seeded(`khao-hach:${week}:${rank}:${c.factionId}`);
  const order = names.map((n) => ({ n, k: r() })).sort((x, y) => x.k - y.k).map((x) => x.n);
  const jit = () => 1 + (r() * 2 - 1) * EXAM_JITTER;
  const mults = EXAM_MULT.map(() => [jit(), jit(), jit(), jit()]);
  const m = EXAM_MULT[round], j = mults[round];
  const name = order[round];
  const female = name.includes("họ Bạch") || name.includes("họ Chu");
  return {
    id: `khao-hach-${round}`, name, rank,
    hp: Math.round(avg("hp") * m * j[0]), atk: Math.round(avg("atk") * m * j[1]), def: Math.round(avg("def") * m * j[2]), speed: Math.round(avg("speed") * j[3]),
    reward: [0, 0], color: "#5a4a3a", art: { kind: "wolf", tone: "#3a3631", scale: 1 },
    human: { gender: female ? "nu" : "nam", accent: ["#7a3b2e", "#3f4a6a", "#5a6a3a"][round], look: RIVAL_OF[name] },
  };
}

/** Bản sao Progress vào trận khảo hạch: được chữa lành, đầy chân nguyên, không mang thú (nguyên tác: chữa giữa các vòng) */
export function examFighter(c: Character, p: Progress): Progress {
  return { ...p, hp: maxHpOf(p), injured: false, chanNguyen: essenceCapacity(c.aptitude.percent, p.rank), pets: [] };
}

/** Ghi kết quả một vòng: thua thì dừng, chỉ mất độ bền Cổ / vật phẩm sát chiêu; không chết, không mất khí huyết */
export function applyExamFight(p0: Progress, r: BattleResult, now = Date.now()): Progress {
  const e = examOf(p0, now);
  if (!e || e.place != null) return p0;
  let p = cloneGuState(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  const won = r.outcome === "win";
  const round = e.round + (won ? 1 : 0);
  // thua vòng 1 → hạng 5–8, vòng 2 → 3–4, vòng 3 → nhì; thắng hết → nhất
  const place = won ? (round >= EXAM_ROUNDS ? 1 : null) : ([5, 3, 2] as const)[e.round];
  p.arena = { ...arenaOf(p, now), exam: { ...e, round, place } };
  log(p, won ? `Khảo hạch: thắng ${r.enemy.name}${place === 1 ? ", đoạt hạng nhất!" : "."}` : `Khảo hạch: thua ${r.enemy.name}${place ? `, xếp ${placeName(place)}` : ""}.`);
  return p;
}
export const placeName = (place: number) => (place === 1 ? "hạng nhất" : place === 2 ? "hạng nhì" : place === 3 ? "hạng ba–tư" : "ngoài tứ cường");
export const examPrize = (place: number | null): [number, number] | null => (place === 1 || place === 2 || place === 3 ? EXAM_PRIZE[place] : null);

export function claimExam(p: Progress, now = Date.now()): Progress {
  const e = examOf(p, now);
  const prize = examPrize(e?.place ?? null);
  if (!e || e.claimed || !prize) return p;
  const next: Progress = { ...p, nguyenThach: p.nguyenThach + prize[0], arena: { ...arenaOf(p, now), exam: { ...e, claimed: true } } };
  addContrib(next, prize[1]);
  log(next, `Nhận giải khảo hạch (${placeName(e.place!)}): ${prize[0]} nguyên thạch, ${prize[1]} cống hiến.`);
  return next;
}
