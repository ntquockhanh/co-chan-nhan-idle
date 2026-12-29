/**
 * Logic chiến đấu thuần TypeScript — không phụ thuộc giao diện.
 * Kết quả là danh sách sự kiện; nhật ký chữ chỉ "diễn lại".
 * Nhờ vậy: tính được combat offline, bỏ qua animation, và sau này server kiểm tra chống hack.
 */
import { factionById } from "../data/factions";
import { permaStrength } from "../game/strength";
import { GU_GAME, ITEMS, type GuGameDef } from "../data/guGame";
import { WILD_GU_EVERY, WILD_GU_HEAL, WILD_GU_POWER } from "../data/wildGuHost";
import { PATHS } from "../data/paths";
import type { BeastKind } from "../art/ink";
import { essenceCapacity } from "../data/realms";
import { randInt } from "../game/rng";
import type { Character, Progress } from "../game/types";
import { combatGu, defOf, effectiveness } from "../game/guSystem";
import { INJURED_BELOW, bodyOf, essenceCostMult, maxHpOf, powerOf } from "../game/vitality";
import { CRIT_BASE, DODGE_BASE, defReduction, resolveHit } from "./formulas";
import { MIX_COUNTER_COST, MIX_COUNTER_FAIL, PATH_TRAITS, XP_GU_USE, XP_MOVE_CORE, XP_MOVE_FAIL, XP_MOVE_SUPPORT, STATUS_LABEL, counterMult, pathTrait, type OnHit, type StatusId } from "../data/pathTraits";
import { beastTrait } from "../data/beastTraits";
import type { Rival } from "../data/arena";
import type { PathId } from "../data/paths";
import { mainPath, realmMult } from "../game/paths";
import { PET_ATK_MULT, bypassCount, TAM_LUC_EXTRA_COST, beastStats, extraActions, maxTamLuc, petActCost } from "../game/noDao";
import { COMBO_COST, KILLER_MOVES, MOVE_BY_ID, MOVE_CORE_POWER, MOVE_FAIL_COST, MOVE_FAIL_HP_PCT, MOVE_SUPPORT_WEAR, TAM_TAM_COST, TAM_TAM_ID, TAM_TAM_LEAVE_TURNS, TAM_TAM_SHOCK_TURNS, type KillerMoveDef } from "../data/killerMoves";
import { failChance, matchMove, mixInfo, moveCostRatio, moveWear, profPower } from "../game/killerMoves";
import type { GuInstance } from "../game/types";

export interface Fighter {
  name: string;
  rank: number;
  hp: number;
  atk: number;
  def: number;
  speed: number;
}

export interface EnemyDef extends Fighter {
  id: string;
  rank: number;
  reward: [number, number]; // nguyên thạch
  color: string;
  art: { kind: BeastKind; tone: string; scale: number };
  king?: boolean;           // thú vương (chỉ số đã nhân — xem noDao.beastStats)
  /**
   * Bầy có thủ lĩnh (data/packs.ts): máu = máu thủ lĩnh + `packHp`. Máu tụt xuống `packHp` → thủ lĩnh ngã:
   * công còn `brokenAtk`, `flee` phần máu bầy còn lại bỏ chạy.
   */
  pack?: { leaderName: string; packHp: number; brokenAtk: number; flee: number; size: number };
  /** Dã Cổ ký sinh (id GU_GAME) — thú vương mang theo, bị tấn công thì chui ra trợ giúp (data/wildGuHost.ts) */
  wildGu?: string[];
  /** Thú độc nhất (chân truyền, không gặp ngoài hoang dã / thủ vệ / nhiệm vụ) */
  unique?: boolean;
  /** Đối thủ là người (khảo hạch sân đấu): vẽ hình người thay vì thú */
  human?: { gender: "nam" | "nu"; accent: string; /** học viên có hình riêng */ look?: Rival };
}

export const ENEMIES: EnemyDef[] = [
  { id: "da-lang", name: "Dã lang", rank: 1, hp: 60, atk: 9, def: 2, speed: 6, reward: [3, 6], color: "#5d5850", art: { kind: "wolf", tone: "#3a3631", scale: 0.9 } },
  { id: "heo-rung", name: "Heo rừng nanh sắt", rank: 1, hp: 110, atk: 12, def: 5, speed: 3, reward: [6, 10], color: "#7a5a3a", art: { kind: "boar", tone: "#4a3f33", scale: 1 } },
  { id: "loi-quan-lang", name: "Lôi Quan Lang", rank: 2, hp: 220, atk: 22, def: 8, speed: 8, reward: [15, 25], color: "#3f4a8a", art: { kind: "thunder-wolf", tone: "#2f3340", scale: 1.15 } },
  // ── theo vùng thám hiểm (exploreZones.ts); chỉ số game tự đặt ──
  { id: "cho-hoang", name: "Chó hoang", rank: 1, hp: 45, atk: 7, def: 1, speed: 7, reward: [2, 4], color: "#6b5a44", art: { kind: "wolf", tone: "#4a3f33", scale: 0.75 } },
  { id: "tho-nui", name: "Thỏ núi", rank: 1, hp: 22, atk: 3, def: 0, speed: 11, reward: [1, 2], color: "#8a7d6a", art: { kind: "boar", tone: "#7a6d5a", scale: 0.45 } },
  { id: "huou-nui", name: "Hươu núi", rank: 1, hp: 70, atk: 7, def: 2, speed: 10, reward: [3, 5], color: "#8a6a3a", art: { kind: "boar", tone: "#6a4f2a", scale: 0.8 } },
  { id: "doi-hang", name: "Dơi hang", rank: 1, hp: 30, atk: 6, def: 0, speed: 11, reward: [1, 3], color: "#3a3440", art: { kind: "wolf", tone: "#2a2530", scale: 0.55 } },
  { id: "ran-rung", name: "Rắn độc rừng", rank: 1, hp: 35, atk: 11, def: 1, speed: 8, reward: [2, 4], color: "#4a6a3a", art: { kind: "wolf", tone: "#33502a", scale: 0.55 } },
  { id: "chim-ung", name: "Chim ưng núi", rank: 1, hp: 50, atk: 9, def: 1, speed: 12, reward: [3, 5], color: "#6a5a4a", art: { kind: "wolf", tone: "#4a3a2a", scale: 0.6 } },
  { id: "coc-dam", name: "Cóc đầm", rank: 1, hp: 55, atk: 6, def: 4, speed: 4, reward: [2, 4], color: "#5a6a3a", art: { kind: "boar", tone: "#4a5530", scale: 0.55 } },
  { id: "cua-dam", name: "Cua đầm lầy", rank: 1, hp: 90, atk: 8, def: 8, speed: 3, reward: [4, 6], color: "#7a4a3a", art: { kind: "boar", tone: "#5a3a2a", scale: 0.7 } },
  { id: "thach-hau", name: "Ngọc Nhãn Thạch Hầu", rank: 1, hp: 80, atk: 10, def: 5, speed: 9, reward: [4, 7], color: "#6a6a5a", art: { kind: "wolf", tone: "#55554a", scale: 0.8 } },
  { id: "dien-lang", name: "Điện Lang", rank: 1, hp: 90, atk: 12, def: 3, speed: 9, reward: [5, 8], color: "#4a5a8a", art: { kind: "thunder-wolf", tone: "#3a4050", scale: 0.95 } },
  { id: "dung-dien-lang", name: "Dũng Điện Lang", rank: 2, hp: 160, atk: 16, def: 7, speed: 9, reward: [12, 18], color: "#3f4a9a", art: { kind: "thunder-wolf", tone: "#2f3548", scale: 1.05 } },
  { id: "gau-nui", name: "Gấu núi", rank: 2, hp: 224, atk: 18, def: 9, speed: 4, reward: [14, 22], color: "#5a4030", art: { kind: "boar", tone: "#3f2f22", scale: 1.25 } },
  { id: "tho-ma", name: "Thổ Mã", rank: 2, hp: 184, atk: 14, def: 8, speed: 10, reward: [12, 20], color: "#8a6a40", art: { kind: "boar", tone: "#6a5030", scale: 1.1 } },
  { id: "da-nguu", name: "Dã ngưu", rank: 2, hp: 240, atk: 16, def: 10, speed: 5, reward: [14, 22], color: "#5a4a3a", art: { kind: "boar", tone: "#3a3028", scale: 1.25 } },
  { id: "ca-sau", name: "Ngạc ngư", rank: 2, hp: 208, atk: 19, def: 12, speed: 4, reward: [15, 24], color: "#4a5a3a", art: { kind: "boar", tone: "#33402a", scale: 1.1 } },
  { id: "hong-cham-hat", name: "Hồng Châm Hạt", rank: 2, hp: 144, atk: 20, def: 10, speed: 7, reward: [13, 20], color: "#9a3a2a", art: { kind: "wolf", tone: "#7a2a1a", scale: 0.7 } },
  { id: "loi-man", name: "Lôi man", rank: 2, hp: 160, atk: 18, def: 6, speed: 9, reward: [13, 21], color: "#2a4a7a", art: { kind: "wolf", tone: "#1f3558", scale: 0.8 } },
  { id: "da-tru-vuong", name: "Dã Trư Vương", rank: 3, hp: 520, atk: 38, def: 16, speed: 5, reward: [35, 55], color: "#6a4a2a", art: { kind: "boar", tone: "#3a2a1a", scale: 1.4 } },
  { id: "cuong-dien-lang", name: "Cuồng Điện Lang", rank: 3, hp: 450, atk: 42, def: 12, speed: 11, reward: [35, 55], color: "#3a3aaa", art: { kind: "thunder-wolf", tone: "#26264a", scale: 1.25 } },
  { id: "anh-bao", name: "Ảnh Báo", rank: 3, hp: 400, atk: 45, def: 10, speed: 13, reward: [38, 60], color: "#2a2a2a", art: { kind: "wolf", tone: "#151515", scale: 1.0 } },
  // ── tứ chuyển (Tam Xoa sơn): tên loài theo wiki Cổ Tiên Lộ / nguyên tác; chỉ số game đặt ──
  { id: "ac-khuyen", name: "Ác khuyển", rank: 3, hp: 380, atk: 40, def: 10, speed: 12, reward: [28, 45], color: "#4a3a2a", art: { kind: "wolf", tone: "#2a2018", scale: 0.9 } },
  { id: "soi-gio", name: "Sói Gió", rank: 4, hp: 950, atk: 88, def: 22, speed: 15, reward: [80, 120], color: "#5a7a8a", art: { kind: "wolf", tone: "#3a5060", scale: 1.15 } },
  { id: "soi-rau-doc", name: "Sói Râu Độc", rank: 4, hp: 900, atk: 84, def: 20, speed: 13, reward: [80, 120], color: "#4a6a3a", art: { kind: "wolf", tone: "#2f4a24", scale: 1.1 } },
  { id: "qua-anh", name: "Quạ Ảnh", rank: 4, hp: 700, atk: 80, def: 15, speed: 17, reward: [75, 115], color: "#2a2a35", art: { kind: "wolf", tone: "#15151d", scale: 0.6 } },
  { id: "dia-thu", name: "Chuột Địa Thử", rank: 4, hp: 1050, atk: 78, def: 32, speed: 9, reward: [85, 125], color: "#6a5a40", art: { kind: "boar", tone: "#4a3d2a", scale: 0.8 } },
  // ── Khuyển hoàng (nguyên tác ch. 391: tinh túy truyền thừa Khuyển Vương; chỉ là chân truyền cột vàng, không gặp ngoài hoang dã; chỉ số do game đặt) ──
  { id: "ung-minh", name: "Khuyển hoàng Ứng Minh", rank: 5, hp: 2800, atk: 190, def: 40, speed: 18, reward: [0, 0], unique: true, color: "#6a4a2a", art: { kind: "wolf", tone: "#3a2614", scale: 1.3 } },
  { id: "ba-hoang", name: "Khuyển hoàng Bá Hoàng", rank: 5, hp: 3600, atk: 170, def: 55, speed: 14, reward: [0, 0], unique: true, color: "#5a3a1a", art: { kind: "wolf", tone: "#2a1a0a", scale: 1.45 } },
  { id: "phi-hung", name: "Phi Hùng", rank: 3, hp: 600, atk: 40, def: 18, speed: 6, reward: [40, 62], color: "#5a3a2a", art: { kind: "boar", tone: "#2f1f15", scale: 1.4 } },
];

/** win: thắng · retreat: thua nhưng thoát thân · death: tử vong · draw: bất phân thắng bại */
export type BattleOutcome = "win" | "retreat" | "death" | "draw";

export type Side = "player" | "enemy" | "ally";
export type BattleEvent =
  /** actor "ally": thú nô dịch đánh (name = tên thú); toAlly: địch đánh vào thú của ta (name = tên thú, targetHp = máu thú) */
  | { type: "attack"; actor: Side; skill: string; damage: number; crit: boolean; dodged?: boolean; targetHp: number; name?: string; toAlly?: boolean; status?: string; who?: string }
  | { type: "escape"; success: boolean; chance: number; who?: string }
  /** thi triển sát chiêu; các đòn đánh của nó theo sau dưới dạng "attack" mang tên chiêu */
  | { type: "move"; name: string; fail: boolean; backlash?: number; cost?: number; heal?: number; shield?: number; playerHp: number; who?: string }
  /** trạng thái: choáng mất lượt, sát thương / hồi máu theo lượt (hp = máu sau đó của `target`) */
  | { type: "status"; text: string; target?: Side; hp?: number; good?: boolean /* điều lợi cho `target`: diễn như vận hộ thể, không phải trúng đòn */ }
  | { type: "end"; winner: "player" | "enemy"; outcome: BattleOutcome; reward: number; essenceUsed: number };

export interface BattleResult {
  player: Fighter;
  look: { gender: Character["gender"]; accent: string };
  enemy: EnemyDef;
  events: BattleEvent[];
  winner: "player" | "enemy";
  outcome: BattleOutcome;
  startHp: number;   // khí huyết lúc vào trận
  hpAfter: number;   // khí huyết sau trận
  reward: number;
  essenceUsed: number;
  guWear: Record<string, number>; // uid Cổ → độ bền mất trong trận
  moveUses: Record<string, { ok: number; fail: number }>; // sát chiêu → số lần thành công / thất bại (thuần thục)
  itemsUsed: Record<string, number>; // vật phẩm sát chiêu đã tiêu
  petHp: Record<string, number>;     // thú nô dịch → khí huyết sau trận (≤ 0: tử trận)
  pathXp: Record<string, number>;    // lĩnh ngộ lưu phái từ trận này (thực hành)
  tamUsed: number;                   // tâm lực đã tiêu (điều khiển thú)
}

/** Lưu phái của các Cổ đã luyện hóa (mỗi lưu phái tính một lần) → tốc độ, né cộng thêm; Cổ bị động không tính */
function pathBonuses(p: Progress) {
  const paths = new Set<PathId>();
  for (const g of p.gu ?? []) if (g.refined && defOf(g).path && defOf(g).role !== "passive") paths.add(defOf(g).path!);
  let speed = 0, dodge = 0;
  for (const x of paths) { speed += PATH_TRAITS[x]?.speed ?? 0; dodge += PATH_TRAITS[x]?.dodge ?? 0; }
  return { speed, dodge };
}

/**
 * Chỉ số thân thể khi chiến đấu. Nguyên tác: thân thể Cổ Sư không có Cổ cải tạo thì như người thường →
 * khí huyết, sức (quyền cước), thủ, tốc độ lấy từ thân thể (sức Thỉ Cổ đã tập là của thân thể), không tăng theo chuyển.
 * Cổ bị động không có tác dụng trong trận (người chơi chốt 2026-12-21).
 * Uy lực Cổ mới theo phẩm chân nguyên (powerOf).
 */
export function playerFighter(c: Character, p: Progress): Fighter {
  const body = bodyOf(p);
  return {
    name: c.name,
    rank: p.rank,
    hp: maxHpOf(p),
    atk: Math.round(body.str + permaStrength(p)),
    def: Math.round(body.def),
    speed: body.speed + pathBonuses(p).speed,
  };
}
/** Sát thương gốc một đòn Cổ (nhân với uy lực Cổ, phẩm chân nguyên) */
export const GU_DMG_UNIT = 10;

const MAX_TURNS = 40;
/** Địch nhắm vào thú nô dịch thay vì chủ */

/** Tỉ lệ thoát thân khi khí huyết tụt xuống ngưỡng trọng thương: nhanh hơn đối thủ thì dễ thoát */
export const escapeChance = (playerSpeed: number, enemySpeed: number) =>
  Math.max(0.3, Math.min(0.9, 0.6 + (playerSpeed - enemySpeed) * 0.05));

/** Sát chiêu mang vào trận cùng Cổ đã ghép */
interface Armed { def: KillerMoveDef; parts: GuInstance[]; prof: number; ratio: number; cd: number; failAdd: number }
export const SLOW_MULT = 0.7; // địch bị trói chân: −30% sát thương
const isGuard = (d: KillerMoveDef) => !!(d.effect.shield || d.effect.heal || d.effect.evade);
const isAttack = (d: KillerMoveDef) => d.effect.hits > 0;
const isBuff = (d: KillerMoveDef) => !!(d.effect.costCut || d.effect.petBuff);

/** Sát chiêu mang theo đủ điều kiện thi triển (đủ chuyển, đủ Cổ, đủ bí pháp trộn lưu phái) */
export function armedMoves(p: Progress): Armed[] {
  const out: Armed[] = [];
  // mọi sát chiêu đã học đều mang vào trận (người chơi chốt 2026-12-20: bỏ chọn mang theo)
  for (const id of Object.keys(p.moves?.known ?? {})) {
    const def = MOVE_BY_ID[id];
    if (!def || def.party || def.field || p.rank < def.minRank) continue; // hợp kích nhiều người: không mang theo một mình; chiêu ngoài trận không dùng để đánh
    const parts = matchMove(def, p.gu ?? []);
    if (!parts) continue;
    const mix = mixInfo(parts);
    if (mix.count > (p.paths?.mix ?? 1)) continue;
    const prof = p.moves.known[id] ?? 0;
    out.push({ def, parts, prof, ratio: moveCostRatio(def, parts, prof, (r) => essenceCostMult(p, r)) * (mix.counter ? 1 + MIX_COUNTER_COST : 1), cd: 0, failAdd: mix.counter ? MIX_COUNTER_FAIL : 0 });
  }
  return out;
}

// ── Đơn vị trong trận ──
interface Unit {
  side: Side; name: string; rank: number; king?: boolean;
  hp: number; maxHp: number; atk: number; def: number; speed: number;
  path: PathId | null; crit: number; dodgeAdd: number; onHit?: OnHit; skill: string;
  st: Partial<Record<StatusId, { turns: number; power: number; src: number }>>;
  shield: number; petUid?: string; tamCost?: number;
  gauge?: number; // thanh tốc độ (0 → ATB_FULL)
}

/**
 * Lượt đánh theo thanh tốc độ (người chơi chốt 2026-12-20, game): mỗi đơn vị (Cổ Sư, thú nô dịch, địch) tích thanh theo tốc độ,
 * ai đầy thanh trước tới lượt, ra tay xong trừ đi một mốc. Nhanh gấp đôi thì được đánh gấp đôi số lượt.
 */
export const ATB_FULL = 100;
const atbSpeed = (u: Unit) => Math.max(1, u.speed);
const SIDE_ORDER: Record<Side, number> = { player: 0, ally: 1, enemy: 2 };
/** Đơn vị tới lượt kế tiếp (đột biến thanh của mọi đơn vị). Đầy cùng lúc: bên ta trước, rồi ai nhanh hơn */
function atbNext(units: Unit[]): Unit {
  let best = units[0], bt = Infinity;
  for (const u of units) {
    const t = Math.max(0, (ATB_FULL - (u.gauge ?? 0)) / atbSpeed(u));
    const tie = Math.abs(t - bt) <= 1e-9;
    if ((!tie && t < bt) || (tie && (SIDE_ORDER[u.side] - SIDE_ORDER[best.side] || atbSpeed(best) - atbSpeed(u)) < 0)) { best = u; bt = t; }
  }
  for (const u of units) u.gauge = (u.gauge ?? 0) + atbSpeed(u) * bt;
  best.gauge = Math.max(0, (best.gauge ?? 0) - ATB_FULL);
  return best;
}
/** Một đơn vị trên thanh tốc độ chung: pct 0–1, tới 1 thì tới lượt */
export interface AtbMark { name: string; side: Side; pct: number; mine: boolean; acting: boolean }
const markOf = (u: Unit, mine: boolean, acting: boolean): AtbMark => ({ name: u.name, side: u.side, pct: acting ? 1 : Math.min(1, (u.gauge ?? 0) / ATB_FULL), mine, acting });
/** Xem trước thứ tự n lượt tới (không đổi thanh thật) */
function atbPreview(units: Unit[], n: number): Unit[] {
  const copy = units.map((u) => ({ u, c: { ...u, st: u.st } as Unit }));
  const out: Unit[] = [];
  for (let i = 0; i < n && copy.length; i++) { const nx = atbNext(copy.map((x) => x.c)); out.push(copy.find((x) => x.c === nx)!.u); }
  return out;
}
const SELF_STATUS: StatusId[] = ["regen", "shield"];
const DOT: StatusId[] = ["burn", "poison", "bleed"];

function beastUnit(e: EnemyDef, side: Side, hp?: number, petUid?: string): Unit {
  // đối thủ là người (khảo hạch): đánh bằng quyền cước, không mang lưu phái thú
  const t = e.human ? { path: null, skill: "Quyền cước" } as ReturnType<typeof beastTrait> : beastTrait(e.id);
  return {
    side, name: e.name, rank: e.rank, king: e.king, hp: hp ?? e.hp, maxHp: e.hp, atk: e.atk, def: e.def, speed: e.speed,
    path: t.path, crit: CRIT_BASE + (t.crit ?? 0), dodgeAdd: pathTrait(t.path)?.dodge ?? 0,
    onHit: t.onHit ?? pathTrait(t.path)?.onHit, skill: t.skill, st: {}, shield: 0, petUid,
  };
}

// ── Ý định của địch trong trận theo lượt đánh một mình (người chơi chốt 2026-12-23; mọi con số tự đặt) ──
/** thuong: đòn thường · nang: đòn nặng · thu: thủ thế · ho: vừa bị ngắt đòn nặng, lộ sơ hở và mất lượt */
export type IntentKind = "thuong" | "nang" | "thu" | "ho";
/** Tỉ lệ chọn đòn nặng / thủ thế; còn lại là đòn thường. Không ra đòn nặng hai lượt liền, lượt đầu trận luôn là đòn thường */
export const INTENT_ODDS = { nang: 0.3, thu: 0.15 };
/** Sát thương lượt đó so với đòn thường */
export const INTENT_HIT: Record<IntentKind, number> = { thuong: 0.85, nang: 1.7, thu: 0.4, ho: 0 };
/** Địch thủ thế: chỉ nhận chừng này sát thương */
export const GUARD_TAKE = 0.6;
/** Địch lộ sơ hở (bị ngắt hoặc bị đỡ trúng đòn nặng): nhận sát thương nhân lên, tới hết lượt kế của ta */
export const OPEN_TAKE = 1.5;
/** Ta thủ thế: bớt chừng này sát thương trong lượt địch kế tiếp; đỡ trúng đòn nặng thì địch lộ sơ hở */
export const BRACE_CUT = 0.7;
export const rollIntent = (prev: IntentKind, rand: () => number): IntentKind => {
  const x = rand();
  if (prev !== "nang" && x < INTENT_ODDS.nang) return "nang";
  return x >= 1 - INTENT_ODDS.thu ? "thu" : "thuong";
};
/** Trạng thái đủ sức ngắt đòn nặng */
const BREAKS: StatusId[] = ["stun", "slow", "freeze"];

/** Hành động người chơi chọn trong một lượt (chế độ tự thao tác) */
export type PlayerAction =
  | { type: "auto" }                 // để Cổ Sư tự chọn theo chiến thuật
  | { type: "gu"; uid: string }      // đơn chiêu bằng một Cổ chiến đấu
  | { type: "move"; id: string }     // sát chiêu (công / thủ / hồi phục)
  | { type: "fist" }                 // quyền cước
  | { type: "brace" }                // thủ thế: đỡ bớt sát thương lượt địch kế tiếp
  | { type: "item"; id: string }     // ăn vật phẩm hồi khí huyết
  | { type: "escape" }               // bỏ chạy
  | { type: "fuse" }                 // tổ đội: Tam Tâm Hợp Hồn
  | { type: "combo"; id: string }    // tổ đội: sát chiêu hợp kích khác (mọi người cùng ra chiêu trong một lượt)
  | { type: "unfuse" };              // tổ đội: tách hồn (mất TAM_TAM_LEAVE_TURNS lượt)

/** Hồi khí huyết bằng vật phẩm giữa trận */
export const BATTLE_HEAL_ITEMS = () => Object.values(ITEMS).filter((i) => i.heal || i.bomb);

export type BattleSession = ReturnType<typeof createBattle>;

/** Mô phỏng tự động toàn trận (thám hiểm, khiêu chiến tự động) */
export function simulateBattle(c: Character, p: Progress, enemyDef: EnemyDef, rand: () => number = Math.random): BattleResult {
  const s = createBattle(c, p, enemyDef, rand, false);
  while (!s.done()) s.act({ type: "auto" });
  return s.result();
}

/**
 * `live`: trận tự né đòn (combat/dodge.ts) tự giữ nhịp, gọi các móc `party`; ở đây không chạy thanh tốc độ.
 * Phiên trận đấu theo lượt. `manual`: người chơi tự chọn hành động mỗi lượt của mình (không tự bỏ chạy).
 * Gọi act() khi waiting() = true; result() khi done().
 */
/**
 * Kẻ địch dùng chung trong trận (một mình hay tổ đội): thú, dã Cổ ký sinh, trạng thái bầy, nhật ký trận.
 * Tổ đội: mọi thành viên cùng đánh một `Foe`; số người không đổi chỉ số thú.
 */
export interface Foe { enemy: EnemyDef; E: Unit; wild: GuGameDef[]; wildTurn: number; packBroken: boolean; events: BattleEvent[] }
export function makeFoe(enemyDef: EnemyDef): Foe {
  const enemy = { ...enemyDef };
  const E = beastUnit(enemy, "enemy");
  // ── Dã Cổ ký sinh: công kích / trị liệu ra tay trong lượt thú; dã Cổ bị động không có tác dụng trong trận ──
  const wild = (enemy.wildGu ?? []).map((id) => GU_GAME[id]).filter(Boolean);
  const events: BattleEvent[] = [];
  if (wild.length) events.push({ type: "status", text: `${E.name} mang dã Cổ ký sinh: ${wild.map((g) => g.name).join(", ")}${E.shield ? ` · hộ thể ${E.shield}` : ""}`, target: "enemy", hp: E.hp });
  return { enemy, E, wild, wildTurn: 0, packBroken: false, events };
}
/** Nối một Cổ Sư vào trận tổ đội: lượt địch do bên điều phối (createPartyBattle) chạy */
interface PartyLink { foe: Foe; idx: number; shared: PartyShared }
/** Trạng thái hợp hồn (Tam Tâm Hợp Hồn) của cả tổ */
interface Fusion { on: boolean; members: number[]; leaving: number; used: boolean; pending: number[] /* đã ra chiêu lượt này, chờ đủ người */ }
/** Phần chung giữa các thành viên tổ đội, do createPartyBattle giữ */
interface PartyShared {
  fusion: Fusion;
  /** tâm lực chung của những người đang hợp hồn (thú nô dịch dùng chung) */
  poolTam(): number;
  spendPool(n: number): void;
  /** thú che chắn của cả nhóm hợp hồn */
  poolScreen(): Unit[];
  fuseCheck(i: number): string | null;
  /** tên những người đã ra chiêu hợp kích lượt này */
  pendingNames(): string[];
  tryFuse(i: number): string | null;
  unfuse(i: number): void;
  /** rút lui cùng nhau theo tốc độ người nhanh nhất */
  groupEscape(i: number): void;
  /** Sát chiêu hợp kích (trừ Tam Tâm Hợp Hồn): lý do chưa ra được (null = ra được) */
  comboCheck(i: number, id: string): string | null;
  tryCombo(i: number, id: string): string | null;
  /** tên những người đã ra chiêu hợp kích `id`, đang chờ người cuối */
  comboPending(id: string, i: number): { names: string[]; mine: boolean };
  /** người i đang vận chiêu hợp kích chờ đồng đội (tới lượt thì đứng vận chiêu, không làm gì khác) */
  channeling(i: number): string | null;
  /** thứ tự lượt sắp tới của cả trận */
  preview(n: number): { name: string; side: Side }[];
  /** thanh tốc độ của mọi đơn vị trong trận (mine: của người i) */
  track(i: number): AtbMark[];
}

export function createBattle(c: Character, p: Progress, enemyDef: EnemyDef, rand: () => number = Math.random, manual = false, link?: PartyLink, live = false) {
  const player = playerFighter(c, p);
  const foe = link?.foe ?? makeFoe(enemyDef);
  const { enemy, E, wild } = foe;
  const startHp = Math.max(1, Math.min(player.hp, Math.round(p.hp ?? player.hp)));
  const P: Unit = {
    side: "player", name: player.name, rank: p.rank, hp: startHp, maxHp: player.hp, atk: player.atk, def: player.def, speed: player.speed,
    path: mainPath(p), crit: CRIT_BASE, dodgeAdd: pathBonuses(p).dodge, skill: "Quyền cước", st: {}, shield: 0,
  };
  const allies: Unit[] = (p.pets ?? []).filter((x) => x.hp > 1).map((x) => {
    const base = ENEMIES.find((e) => e.id === x.enemyId);
    if (!base) return null;
    const u = beastUnit(beastStats(base, x.king), "ally", x.hp, x.uid);
    u.atk = Math.round(u.atk * PET_ATK_MULT);
    u.tamCost = petActCost(base.rank, x.king);
    return u;
  }).filter((u): u is Unit => !!u);

  let outcome: BattleOutcome | null = null;
  let triedEscape = false;
  let tam = p.tamLuc ?? maxTamLuc(p), tamUsed = 0;
  let essence = p.chanNguyen;
  const cap = essenceCapacity(c.aptitude.percent, p.rank);
  const gus = combatGu(p);           // Cổ chiến đấu, mạnh nhất trước
  const guWear: Record<string, number> = {};
  const moveUses: Record<string, { ok: number; fail: number }> = {};
  const itemsUsed: Record<string, number> = {};
  const armed = armedMoves(p);
  const tactic = p.moves?.tactic ?? "toan-luc";
  let cutLeft = 0, cutRatio = 0;
  let essenceUsed = 0;
  const events = foe.events;
  const pathXp: Record<string, number> = {};
  const addXp = (path: PathId | null | undefined, n: number) => { if (path) pathXp[path] = (pathXp[path] ?? 0) + n; };
  const wearLeft = (g: GuInstance, w: number) => (guWear[g.uid] ?? 0) + w <= g.durability;
  const quality = powerOf(p);
  /** Uy lực gốc của Cổ theo phẩm chân nguyên; Cổ Lực đạo cộng thêm sức thân thể */
  const guBase = (g: GuInstance) => GU_DMG_UNIT * quality + (defOf(g).path === "luc" ? P.atk : 0);
  const hpEventOf = (u: Unit): Side => u.side;
  /** Bầy có thủ lĩnh: đánh tụt hết phần máu của thủ lĩnh thì bầy rối loạn */
  const checkPack = (u: Unit) => {
    const pk = enemy.pack;
    if (onBoard || !pk || u !== E || foe.packBroken || E.hp <= 0 || E.hp > pk.packHp) return;
    foe.packBroken = true;
    E.hp = Math.max(1, E.hp - Math.round(E.hp * pk.flee));
    E.atk = pk.brokenAtk;
    events.push({ type: "status", text: `${pk.leaderName} ngã xuống — bầy rối loạn, ${Math.round(pk.flee * 100)}% bỏ chạy`, target: "enemy", hp: E.hp });
  };

  const putStatus = (target: Unit, self: Unit, oh: OnHit) => {
    const who = SELF_STATUS.includes(oh.status) ? self : target;
    if (oh.status === "shield") { who.shield += Math.round(who.maxHp * oh.power); return; }
    who.st[oh.status] = { turns: Math.max(oh.turns, who.st[oh.status]?.turns ?? 0), power: oh.power, src: self.atk };
  };
  /** Đầu lượt: hiệu ứng theo lượt, trừ thời gian; trả về true nếu mất lượt */
  const startTurn = (u: Unit): boolean => {
    for (const id of DOT) {
      const s = u.st[id];
      if (!s) continue;
      const raw = s.power * s.src * (id === "poison" ? 1 : 1 - defReduction(u.def, u.rank) * 0.5);
      const dmg = Math.max(1, Math.round(raw));
      u.hp = Math.max(0, u.hp - dmg);
      events.push({ type: "status", text: `${u.name} ${STATUS_LABEL[id].toLowerCase()} −${dmg}`, target: hpEventOf(u), hp: u.hp });
      checkPack(u);
    }
    if (u.st.regen && u.hp > 0) {
      const h = Math.round(u.maxHp * u.st.regen.power);
      u.hp = Math.min(u.maxHp, u.hp + h);
      events.push({ type: "status", text: `${u.name} hồi phục +${h}`, target: hpEventOf(u), hp: u.hp });
    }
    const stunned = !!u.st.stun && u.hp > 0;
    for (const k of Object.keys(u.st) as StatusId[]) { const s = u.st[k]!; s.turns--; if (s.turns <= 0) delete u.st[k]; }
    if (stunned) events.push({ type: "status", text: `${u.name} choáng váng, mất lượt`, target: hpEventOf(u) });
    return stunned;
  };
  const weakened = (u: Unit) => 1 - (u.st.slow?.power ?? 0) - (u.st.freeze?.power ?? 0);

  /** Một đòn: né / bạo kích / thủ / áp chế / khắc chế; trúng thì có thể gây hiệu ứng */
  // ── Hiệu ứng sát chiêu kéo dài (né đòn, tăng sức thú nô dịch, tăng sức hợp kích) ──
  let evadeLeft = 0;
  // ── Ý định: chỉ có khi đánh một mình theo lượt (tổ đội, tự né đòn: không) ──
  const reads = !link && !live;
  const scouts = (p.gu ?? []).some((g) => g.refined && defOf(g).util?.scout);
  let intent: IntentKind = "thuong";
  let nextIntent: IntentKind = reads ? rollIntent(intent, rand) : "thuong";
  let braced = false;
  let shown = false; // ý định này đã hiện trong một lượt của ta: đòn nặng chưa báo thì chưa được đánh (thú nhanh ra tay nhiều lần liền)
  let openLeft = 0; // địch còn lộ sơ hở trong ngần này lượt của ta
  const shiftIntent = () => { if (reads) { intent = nextIntent; shown = false; nextIntent = rollIntent(intent, rand); } };
  /** Khống chế trúng lúc địch dồn đòn nặng thì ngắt đòn; thú vương chỉ hụt đà còn đòn thường */
  const breakHeavy = (id: StatusId) => {
    if (intent !== "nang" || !BREAKS.includes(id) || E.hp <= 0) return;
    intent = E.king ? "thuong" : "ho";
    if (!E.king) openLeft = 2; // lượt đang đánh và lượt kế
    events.push({ type: "status", text: E.king ? `${E.name} hụt đà, chỉ còn đòn thường` : `Ngắt đòn nặng: ${E.name} lộ sơ hở`, target: "enemy", hp: E.hp });
  };
  let edge = 1; // trận tự né đòn: đánh lúc thú choáng thì nhân sát thương
  let onBoard = false, whiff = false; // trận bàn cờ (combat/board.ts): né bằng vị trí nên bỏ né ngẫu nhiên cơ bản; whiff: đòn đang ra trượt mục tiêu
  const petBuff = { mult: 1, turns: 0 }, teamBuff = { mult: 1, turns: 0 };
  const strike = (att: Unit, tgt: Unit, base: number, o: { skill: string; crit: number; pierce?: number; guRank?: number; path: PathId | null; mult?: number; accuracy?: number; onHit?: OnHit }) => {
    if (evadeLeft > 0 && att.side === "enemy" && tgt.side === "player") {
      evadeLeft--;
      events.push({ type: "attack", actor: att.side, skill: o.skill, damage: 0, crit: false, dodged: true, targetHp: tgt.hp, who: link ? P.name : undefined });
      return;
    }
    if (whiff && tgt === E) {
      events.push({ type: "attack", actor: att.side, skill: o.skill, damage: 0, crit: false, dodged: true, targetHp: tgt.hp });
      return;
    }
    const buffMult = (att.side === "player" && teamBuff.turns > 0 ? teamBuff.mult : 1) * (att.side === "ally" && petBuff.turns > 0 ? petBuff.mult : 1);
    const h = resolveHit({
      base: base * weakened(att) * buffMult, def: tgt.def * (1 - (tgt.st.defDown?.power ?? 0)), pierce: o.pierce, attackerRank: att.rank, defenderRank: tgt.rank,
      guRank: o.guRank, critChance: o.crit, atkSpeed: onBoard ? 0 : att.speed, defSpeed: onBoard ? 0 : tgt.speed, accuracy: onBoard ? 0 : o.accuracy,
      dodgeAdd: tgt.dodgeAdd - (tgt.st.freeze?.power ?? 0) - (onBoard ? DODGE_BASE : 0), mult: (o.mult ?? 1) * counterMult(o.path, tgt.path) * (tgt === E ? edge * (openLeft > 0 ? OPEN_TAKE : intent === "thu" ? GUARD_TAKE : 1) : 1) * (braced && tgt === P ? 1 - BRACE_CUT : 1),
      attackerKing: att.king, defenderKing: tgt.king,
    }, rand);
    let dmg = h.damage;
    if (dmg > 0 && tgt.shield > 0) { const a = Math.min(tgt.shield, dmg); tgt.shield -= a; dmg -= a; }
    tgt.hp = Math.max(0, tgt.hp - dmg);
    let status: string | undefined;
    if (!h.dodged && o.onHit && tgt.hp > 0 && rand() < o.onHit.chance) { putStatus(tgt, att, o.onHit); status = STATUS_LABEL[o.onHit.status]; }
    events.push({
      type: "attack", actor: att.side, skill: o.skill, damage: dmg, crit: h.crit, dodged: h.dodged || undefined, targetHp: tgt.hp, status,
      name: att.side === "ally" ? att.name : tgt.side === "ally" ? tgt.name : undefined, toAlly: tgt.side === "ally" || undefined,
      who: link ? P.name : undefined, // tổ đội: Cổ Sư của đòn này (người đánh, chủ thú, hoặc người bị đánh)
    });
    checkPack(tgt);
    if (status && tgt === E && att !== E) breakHeavy(o.onHit!.status);
  };

  /** Đòn của người chơi bằng Cổ `g` (hoặc quyền cước) */
  const playerHit = (base: number, skill: string, g?: GuInstance, extra: { crit?: number; pierce?: number } = {}) => {
    const path = g ? defOf(g).path : null;
    const t = pathTrait(path);
    strike(P, E, base, {
      skill, path, guRank: g ? defOf(g).rank : undefined, crit: CRIT_BASE + (g ? defOf(g).combat?.crit ?? 0 : 0) + (t?.crit ?? 0) + (extra.crit ?? 0),
      pierce: Math.min(0.9, (t?.pierce ?? 0) + (extra.pierce ?? 0)), accuracy: t?.accuracy, mult: realmMult(p, path), onHit: t?.onHit,
    });
  };

  /** Chọn sát chiêu theo chiến thuật; null = đánh đơn chiêu */
  const chooseMove = (): Armed | null => {
    const costNow = (m: Armed) => cap * m.ratio * (cutLeft > 0 ? 1 - cutRatio : 1);
    const ready = armed.filter((m) => m.cd <= 0 && essence >= costNow(m)
      && m.parts.every((g) => wearLeft(g, moveWear(m.def, g)))
      && Object.entries(m.def.items ?? {}).every(([k, n]) => (p.items[k] ?? 0) - (itemsUsed[k] ?? 0) >= n));
    if (!ready.length) return null;
    const low = P.hp < P.maxHp * (tactic === "thu-vung" ? 0.6 : 0.4);
    const guards = ready.filter((m) => isGuard(m.def)).sort((a, b) => ((b.def.effect.heal ?? 0) + (b.def.effect.shield ?? 0)) - ((a.def.effect.heal ?? 0) + (a.def.effect.shield ?? 0)));
    if (low && guards.length) return guards[0];
    const buff = ready.find((m) => isBuff(m.def));
    if (buff && tactic === "toan-luc" && cutLeft <= 0 && armed.some((m) => isAttack(m.def))) return buff;
    const allowAttack = tactic === "toan-luc" || enemy.rank >= p.rank || E.hp <= E.maxHp * 0.35;
    if (!allowAttack) return null;
    const dmgOf = (m: Armed) => m.def.effect.hits * m.def.effect.power * corePower(m.parts[0]) * effectiveness(m.parts[0]);
    const attacks = ready.filter((m) => isAttack(m.def)).sort((a, b) => dmgOf(b) - dmgOf(a));
    return attacks[0] ?? null;
  };

  /** Uy lực Cổ hạch tâm của sát chiêu: Cổ công kích dùng uy lực của nó, Cổ khác dùng mức theo chuyển */
  const corePower = (g: GuInstance) => { const cb = defOf(g).combat; return cb && cb.power > 0 ? cb.power : MOVE_CORE_POWER[defOf(g).rank] ?? 1; };
  /** Tác dụng ghi trên thẻ sát chiêu; sát thương ước tính cùng cách với thẻ Cổ (chưa trừ phòng thủ địch) */
  const moveMods = (m: Armed): { text: string; tone: "plus" | "minus" }[] => {
    const e = m.def.effect, core = m.parts[0], path = defOf(core).path;
    const mods: { text: string; tone: "plus" | "minus" }[] = [];
    const add = (text: string) => mods.push({ text, tone: "plus" });
    if (e.hits > 0 && e.power > 0) {
      const each = Math.max(1, Math.round(guBase(core) * corePower(core) * effectiveness(core) * e.power * profPower(m.prof) * realmMult(p, path) * counterMult(path, E.path)));
      add(`~${each}${e.hits > 1 ? `×${e.hits}` : ""} ST`);
    }
    if (e.shield) add(`+${Math.round(P.maxHp * e.shield)} Hộ thể`);
    if (e.heal) add(`+${Math.round(P.maxHp * e.heal)} Khí huyết`);
    if (e.stun) add(`Choáng ${e.stun} lượt`);
    if (e.slow) add(`Chậm ${e.slow} lượt`);
    if (e.crit) add(`+${Math.round(e.crit * 100)}% Bạo`);
    if (e.defPierce) add(`Xuyên ${Math.round(e.defPierce * 100)}% thủ`);
    if (e.evade) add(`Né ${e.evade} đòn`);
    if (e.costCut) add(`−${Math.round(e.costCut.ratio * 100)}% CN ${e.costCut.casts} chiêu tới`);
    if (e.petBuff) add(`Thú +${Math.round((e.petBuff.mult - 1) * 100)}% ST ${e.petBuff.turns} lượt`);
    if (e.teamBuff) add(`Ta +${Math.round((e.teamBuff.mult - 1) * 100)}% ST ${e.teamBuff.turns} lượt`);
    if (e.flee) add("Thoát chắc chắn");
    if (e.overuseHp) mods.push({ text: `Dùng lại: −${Math.round(e.overuseHp * 100)}% khí huyết`, tone: "minus" });
    return mods;
  };
  const castCount: Record<string, number> = {};
  const castMove = (mv: Armed) => {
    const d = mv.def;
    for (const g of mv.parts) usedThisTurn.add(g.uid);
    const fail = rand() < failChance(mv.prof) + mv.failAdd;
    const cost = cap * mv.ratio * (cutLeft > 0 ? 1 - cutRatio : 1) * (fail ? MOVE_FAIL_COST : 1);
    if (cutLeft > 0) cutLeft--;
    essence -= cost; essenceUsed += cost;
    for (const g of mv.parts) guWear[g.uid] = (guWear[g.uid] ?? 0) + moveWear(d, g);
    for (const [k, n] of Object.entries(d.items ?? {})) itemsUsed[k] = (itemsUsed[k] ?? 0) + n;
    mv.cd = d.cooldown;
    const u = (moveUses[d.id] ??= { ok: 0, fail: 0 });
    if (fail) {
      u.fail++;
      addXp(defOf(mv.parts[0]).path, XP_MOVE_FAIL);
      const backlash = Math.max(1, Math.round(P.maxHp * MOVE_FAIL_HP_PCT));
      P.hp = Math.max(0, P.hp - backlash);
      events.push({ type: "move", name: d.name, fail: true, backlash, cost: Math.round(cost), playerHp: P.hp, who: link ? P.name : undefined });
      return;
    }
    u.ok++;
    const corePath = defOf(mv.parts[0]).path;
    addXp(corePath, XP_MOVE_CORE);
    for (const sp of new Set(mv.parts.slice(1).map((g) => defOf(g).path).filter((x) => x && x !== corePath))) addXp(sp, XP_MOVE_SUPPORT);
    const e = d.effect;
    const heal = e.heal ? Math.round(P.maxHp * e.heal) : 0;
    const sh = e.shield ? Math.round(P.maxHp * e.shield) : 0;
    P.hp = Math.min(P.maxHp, P.hp + heal); P.shield += sh;
    events.push({ type: "move", name: d.name, fail: false, heal: heal || undefined, shield: sh || undefined, playerHp: P.hp, who: link ? P.name : undefined });
    // lạm dụng (Lục Tý Thiên Cương Vương): từ lần thứ hai trong trận mất khí huyết
    castCount[d.id] = (castCount[d.id] ?? 0) + 1;
    if (e.overuseHp && castCount[d.id] > 1) {
      const lose = Math.max(1, Math.round(P.maxHp * e.overuseHp));
      P.hp = Math.max(1, P.hp - lose);
      events.push({ type: "status", text: `${d.name}: thi khí phản phệ, mất ${lose} khí huyết`, target: "player", hp: P.hp });
    }
    const core = mv.parts[0];
    const base = guBase(core) * corePower(core) * effectiveness(core) * e.power * profPower(mv.prof);
    for (let h = 0; h < e.hits && E.hp > 0; h++) playerHit(base, d.name, core, { crit: e.crit, pierce: e.defPierce });
    if (e.stun) E.st.stun = { turns: Math.max(e.stun, E.st.stun?.turns ?? 0), power: 0, src: 0 };
    if (e.slow) E.st.slow = { turns: Math.max(e.slow, E.st.slow?.turns ?? 0), power: 1 - SLOW_MULT, src: 0 };
    if (e.stun || e.slow) breakHeavy(e.stun ? "stun" : "slow");
    if (e.costCut) { cutLeft = e.costCut.casts; cutRatio = e.costCut.ratio; }
    applyLasting(d);
    if (e.flee && !outcome) {
      events.push({ type: "escape", success: true, chance: 1, who: link ? P.name : undefined });
      outcome = "retreat";
    }
  };
  /** Né đòn, tăng sức thú nô dịch / tăng sức bản thân (dùng chung cho sát chiêu một người và hợp kích) */
  const applyLasting = (d: KillerMoveDef) => {
    const e = d.effect;
    if (e.evade) { evadeLeft = Math.max(evadeLeft, e.evade); events.push({ type: "status", text: `${d.name}: né hẳn ${e.evade} đòn kế tiếp`, target: "player", hp: P.hp }); }
    if (e.petBuff) { petBuff.mult = e.petBuff.mult; petBuff.turns = e.petBuff.turns; events.push({ type: "status", text: `${d.name}: thú nô dịch đánh mạnh hơn ${Math.round((e.petBuff.mult - 1) * 100)}% trong ${e.petBuff.turns} lượt`, target: "ally" }); }
    if (e.teamBuff) { teamBuff.mult = e.teamBuff.mult; teamBuff.turns = e.teamBuff.turns; events.push({ type: "status", text: `${d.name}: ${P.name} đánh mạnh hơn ${Math.round((e.teamBuff.mult - 1) * 100)}% trong ${e.teamBuff.turns} lượt`, target: "player", hp: P.hp }); }
  };
  const usedThisTurn = new Set<string>(); // mỗi con Cổ / sát chiêu chỉ dùng một lần trong một lượt
  const guCost = (g: GuInstance) => cap * defOf(g).combat!.costRatio * essenceCostMult(p, defOf(g).rank);
  let escapeAdd = 0; // trận tự né đòn: đang ẩn thân thì dễ thoát hơn
  /** Trận tự né đòn: chân nguyên cho một lần bấm Cổ di chuyển / phòng thủ / ẩn thân (các Cổ này không có đòn đánh riêng) */
  const toolCost = (g: GuInstance, ratio: number) => cap * ratio * essenceCostMult(p, defOf(g).rank);
  const guUsable = (g: GuInstance) => !usedThisTurn.has(g.uid) && essence >= guCost(g) && wearLeft(g, defOf(g).combat!.wear);
  const useGu = (g: GuInstance) => {
    usedThisTurn.add(g.uid);
    const cb = defOf(g).combat!;
    const cost = guCost(g);
    essence -= cost; essenceUsed += cost;
    guWear[g.uid] = (guWear[g.uid] ?? 0) + cb.wear;
    addXp(defOf(g).path, XP_GU_USE);
    if (cb.ctrl) return useCtrl(g, cb.ctrl);
    playerHit(guBase(g) * cb.power * effectiveness(g), cb.skill, g);
  };
  // ── Cổ khống chế (Quang Lan, Huyễn Nguyệt…): không gây sát thương ──
  let dodgeLeft = 0, dodgeBuff = 0;
  const ctrlUsed = new Set<string>();
  const useCtrl = (g: GuInstance, c: NonNullable<GuGameDef["combat"]>["ctrl"] & {}) => {
    ctrlUsed.add(g.defId);
    const name = defOf(g).combat!.skill;
    if (c.slow) {
      E.st.slow = { turns: Math.max(c.turns, E.st.slow?.turns ?? 0), power: 1 - SLOW_MULT, src: 0 };
      events.push({ type: "status", text: `${name}: ${E.name} bị trói chân ${c.turns} lượt`, target: "enemy", hp: E.hp });
      breakHeavy("slow");
    }
    if (c.dodge) {
      if (dodgeLeft <= 0) { P.dodgeAdd += c.dodge; dodgeBuff = c.dodge; }
      dodgeLeft = c.turns;
      events.push({ type: "status", text: `${name}: phân thân hút đòn, +${Math.round(c.dodge * 100)}% né ${c.turns} lượt`, target: "player", hp: P.hp });
    }
  };
  const tickDodge = () => { if (dodgeLeft > 0 && --dodgeLeft === 0) { P.dodgeAdd -= dodgeBuff; dodgeBuff = 0; } };
  // ── Vật phẩm ném (Tiêu Lôi Thổ Đậu…) ──
  let bombUsed = false;
  const throwBomb = (id: string) => {
    const it = ITEMS[id]; const bm = it.bomb!;
    itemsUsed[id] = (itemsUsed[id] ?? 0) + 1; bombUsed = true;
    strike(P, E, GU_DMG_UNIT * quality * bm.mult, { skill: it.name, path: bm.path, crit: 0, mult: 1 });
    if (bm.stun && E.hp > 0) { E.st.stun = { turns: Math.max(bm.stun, E.st.stun?.turns ?? 0), power: 0, src: 0 }; breakHeavy("stun"); }
  };
  const moveReadyNow = (m: Armed) => m.cd <= 0 && m.parts.every((g) => !usedThisTurn.has(g.uid)) && essence >= cap * m.ratio * (cutLeft > 0 ? 1 - cutRatio : 1)
    && m.parts.every((g) => wearLeft(g, moveWear(m.def, g)))
    && Object.entries(m.def.items ?? {}).every(([k, n]) => (p.items[k] ?? 0) - (itemsUsed[k] ?? 0) >= n);
  const itemLeft = (id: string) => (p.items[id] ?? 0) - (itemsUsed[id] ?? 0);

  /** Lượt của người chơi */
  const playerAct = (a: PlayerAction) => {
    if (!onBoard) tickDodge(); // bàn cờ: nhiều việc một lượt, đếm ở đầu lượt
    if (a.type === "auto") {
      // mở màn với thú không yếu hơn mình: ném vật phẩm nổ, dùng Cổ khống chế (mỗi loại một lần)
      const bomb = !bombUsed && enemy.rank >= p.rank ? Object.keys(p.items).find((k) => ITEMS[k]?.bomb && itemLeft(k) > 0) : undefined;
      if (bomb) return throwBomb(bomb);
      const ctrl = enemy.rank >= p.rank ? gus.find((g) => defOf(g).combat?.ctrl && !ctrlUsed.has(g.defId) && guUsable(g)) : undefined;
      if (ctrl) return useGu(ctrl);
      const mv = chooseMove();
      if (mv) return castMove(mv);
      const g = gus.find((x) => guUsable(x) && !defOf(x).combat?.ctrl);
      return g ? useGu(g) : playerHit(P.atk, "Quyền cước");
    }
    if (a.type === "move") {
      const mv = armed.find((m) => m.def.id === a.id);
      if (mv && moveReadyNow(mv)) return castMove(mv);
    }
    if (a.type === "gu") {
      const g = gus.find((x) => x.uid === a.uid);
      if (g && guUsable(g)) return useGu(g);
    }
    if (a.type === "item") {
      const it = ITEMS[a.id];
      if (it?.bomb && itemLeft(a.id) > 0) return throwBomb(a.id);
      if (it?.heal && itemLeft(a.id) > 0) {
        itemsUsed[a.id] = (itemsUsed[a.id] ?? 0) + 1;
        const h = Math.round(P.maxHp * it.heal);
        P.hp = Math.min(P.maxHp, P.hp + h);
        events.push({ type: "status", text: `${P.name} dùng ${it.name} +${h} khí huyết`, target: "player", hp: P.hp });
        return;
      }
    }
    if (a.type === "brace" && reads && !braced) {
      braced = true;
      events.push({ type: "status", text: `${P.name} thủ thế, −${Math.round(BRACE_CUT * 100)}% sát thương lượt địch tới`, target: "player", hp: P.hp, good: true });
      return;
    }
    if (a.type === "fuse" && sh) {
      const why = sh.tryFuse(myIdx);
      if (!why) return;
      events.push({ type: "status", text: `${P.name}: ${why}`, target: "player", hp: P.hp });
    }
    if (a.type === "combo" && sh) {
      const why = sh.tryCombo(myIdx, a.id);
      if (!why) return;
      events.push({ type: "status", text: `${P.name}: ${why}`, target: "player", hp: P.hp });
    }
    if (a.type === "unfuse" && sh && fused()) return sh.unfuse(myIdx);
    if (a.type === "escape" && fused()) return sh!.groupEscape(myIdx);
    if (a.type === "escape") {
      const chance = Math.min(0.95, escapeChance(P.speed, E.speed) + escapeAdd);
      const success = rand() < chance;
      events.push({ type: "escape", success, chance, who: link ? P.name : undefined });
      if (success) outcome = "retreat";
      return;
    }
    playerHit(P.atk, "Quyền cước");
  };

  const beastHit = (att: Unit, tgt: Unit, mult = 1) =>
    strike(att, tgt, att.atk * mult, { skill: reads && att === E && intent === "nang" ? `${att.skill} (đòn nặng)` : att.skill, crit: att.crit, path: att.path, accuracy: pathTrait(att.path)?.accuracy, pierce: pathTrait(att.path)?.pierce, onHit: att.onHit });

  // ── Nhiều việc trong một lượt (tâm lực) ──
  let actionsThisTurn = 0;
  const maxActions = 1 + extraActions(p);
  const canExtra = () => actionsThisTurn < maxActions && tam >= TAM_LUC_EXTRA_COST;
  /** Việc phụ khi tự đánh: sát chiêu thủ khi máu thấp, rồi sát chiêu / Cổ chiến đấu chưa dùng lượt này */
  const autoExtra = (): PlayerAction | null => {
    const ready = armed.filter(moveReadyNow);
    const guard = ready.find((m) => isGuard(m.def));
    if (guard && P.hp < P.maxHp * 0.5) return { type: "move", id: guard.def.id };
    const atk = ready.find((m) => isAttack(m.def));
    if (atk && (tactic === "toan-luc" || enemy.rank >= p.rank)) return { type: "move", id: atk.def.id };
    const g = gus.find((x) => guUsable(x) && !defOf(x).combat?.ctrl);
    return g ? { type: "gu", uid: g.uid } : null;
  };

  // ── luồng lượt (thanh tốc độ, xem atbNext) ──
  let halfTurns = 0;
  let awaiting = false;
  let final: BattleResult | null = null;

  /** Thú còn nghe lệnh: chủ không bị hồn chấn và còn đủ tâm lực */
  const sh = link?.shared;
  const myIdx = link?.idx ?? 0;
  /** Đang hợp hồn cùng tổ */
  const fused = () => !!sh && sh.fusion.on && sh.fusion.members.includes(myIdx);
  const spendOwn = (n: number) => { tam -= n; tamUsed += n; };
  const spendTam = (n: number) => (fused() ? sh!.spendPool(n) : spendOwn(n));
  const controlled = (a: Unit) => a.hp > 0 && !P.st.soulShock && (fused() ? sh!.poolTam() : tam) >= (a.tamCost ?? 0);
  let lostNoticed = false;
  /** Lượt của một con thú nô dịch (thanh tốc độ riêng) */
  const allyTurn = (a: Unit) => {
    if (outcome || a.hp <= 0 || E.hp <= 0) return;
    if (!controlled(a)) {
      if (!lostNoticed) { lostNoticed = true; events.push({ type: "status", text: P.st.soulShock ? "Hồn chấn: bầy thú mất kiểm soát" : "Cạn tâm lực: bầy thú không nghe lệnh", target: "ally" }); }
      return;
    }
    lostNoticed = false;
    spendTam(a.tamCost ?? 0);
    if (!startTurn(a) && a.hp > 0) beastHit(a, E);
    if (E.hp <= 0) outcome = "win";
  };
  /** Chém đầu: lách qua tối đa BYPASS_BASE con thú che chắn; đông hơn thì phải đánh thú (con yếu nhất) trước */
  const screenNow = () => (fused() ? sh!.poolScreen() : allies.filter(controlled));
  const bypassNow = () => bypassCount({ atkSpeed: E.speed, atkPath: E.path, atkRank: E.rank, masterSpeed: P.speed, screen: screenNow() });
  const pickTarget = (): Unit => {
    const screen = screenNow();
    if (screen.length <= bypassNow()) return P;
    return screen.sort((x, y) => x.hp - y.hp)[0];
  };
  /** Đầu lượt địch (trạng thái theo lượt); true = mất lượt */
  const foeStart = () => { const skip = startTurn(E); if (E.hp <= 0) outcome = "win"; return skip; };
  /** Địch ra đòn vào Cổ Sư này (hoặc thú che chắn của người này). Trận tự né đòn: `hit` = false là người chơi đã né được, `mult` nhân sát thương vì đòn thưa hơn lượt */
  const foeAttack = (skip = false, hit = true, mult = 1, on?: { target: Unit; wild: boolean } /* bàn cờ: đánh đúng con này; dã Cổ chỉ ra tay một lần mỗi lượt */) => {
    if (outcome) return;
    if (!skip) {
      if (hit) beastHit(E, on?.target ?? pickTarget(), mult);
      // dã Cổ ký sinh ra tay
      if (on?.wild !== false) foe.wildTurn++;
      for (const g of on?.wild === false ? [] : wild) {
        if (E.hp <= 0 || P.hp <= 0) break;
        if (g.heal && E.hp < E.maxHp) {
          const h = Math.round(E.maxHp * WILD_GU_HEAL); E.hp = Math.min(E.maxHp, E.hp + h);
          events.push({ type: "status", text: `Dã Cổ ${g.name} trong người ${E.name} hồi +${h}`, target: "enemy", hp: E.hp });
        }
        if (hit && g.combat && g.combat.power > 0 && foe.wildTurn % WILD_GU_EVERY === 0) {
          // sức dã Cổ theo sức thú chủ: Cổ uy lực 5 ≈ một cú vồ × WILD_GU_POWER
          strike(E, on?.target ?? pickTarget(), enemy.atk * (g.combat.power / 5) * WILD_GU_POWER, { skill: `Dã Cổ · ${g.name}`, path: g.path, crit: CRIT_BASE + (g.combat.crit ?? 0) });
        }
      }
    }
    if (P.hp <= 0) { outcome = "death"; return; }
    // tự động: khí huyết tụt tới ngưỡng trọng thương → thử thoát thân một lần (tự thao tác thì người chơi tự quyết)
    if (!manual && !triedEscape && P.hp <= P.maxHp * INJURED_BELOW) {
      triedEscape = true;
      if (fused()) { sh!.groupEscape(myIdx); return; }
      const chance = escapeChance(P.speed, E.speed);
      const success = rand() < chance;
      events.push({ type: "escape", success, chance, who: link ? P.name : undefined });
      if (success) outcome = "retreat";
    }
  };
  const enemyPhase = () => {
    const stunned = foeStart();
    const broken = intent === "ho";
    const early = intent === "nang" && !shown && !stunned;
    if (early) intent = "thuong"; // còn dồn sức: lượt này chỉ đánh thường, đòn nặng để lượt sau
    if (broken && !stunned && !outcome) events.push({ type: "status", text: `${E.name} chưa gượng lại được, mất lượt`, target: "enemy", hp: E.hp });
    foeAttack(stunned || broken, true, reads ? INTENT_HIT[intent] : 1);
    if (braced && intent === "nang" && !stunned && !outcome) {
      openLeft = 1;
      events.push({ type: "status", text: `Đỡ được đòn nặng: ${E.name} lộ sơ hở`, target: "enemy", hp: E.hp });
    }
    if (early) { intent = "nang"; return; } // thế thủ của ta cũng giữ tới lúc đòn nặng ra
    braced = false;
    shiftIntent();
  };
  const endPlayerPhase = () => {
    if (!outcome && E.hp <= 0) outcome = "win";
    if (petBuff.turns > 0) petBuff.turns--;
    if (teamBuff.turns > 0) teamBuff.turns--;
    if (openLeft > 0) openLeft--;
    halfTurns++;
  };
  /** Cổ Sư đầy thanh: bắt đầu lượt. true = chờ người chơi chọn */
  const beginTurn = (): boolean => {
    if (outcome) return false;
    const skip = startTurn(P);
    if (P.hp <= 0) { outcome = "death"; return false; }
    if (skip) { endPlayerPhase(); return false; }
    // tổ đội: đang vận chiêu hợp kích chờ đồng đội thì đứng vận chiêu
    const ch = sh?.channeling(myIdx);
    if (ch) { events.push({ type: "status", text: `${P.name} đang vận ${ch}, chờ đồng đội`, target: "player" }); endPlayerPhase(); return false; }
    if (onBoard) tickDodge();
    for (const m of armed) m.cd--;
    usedThisTurn.clear(); actionsThisTurn = 0;
    awaiting = true; shown = true; return true;
  };
  /** Đánh một mình: chạy đồng hồ thanh tốc độ tới khi cần người chơi chọn hoặc trận kết thúc (tổ đội: bên điều phối chạy) */
  const advance = () => {
    if (link || live) return;
    while (!outcome) {
      if (halfTurns >= MAX_TURNS) { outcome = E.hp <= 0 ? "win" : "draw"; break; }
      const u = atbNext([P, ...allies.filter((a) => a.hp > 0), E]);
      if (u === P) { if (beginTurn()) return; continue; }
      if (u === E) { enemyPhase(); halfTurns++; continue; }
      allyTurn(u);
    }
  };

  const finalize = (): BattleResult => {
    if (final) return final;
    if (!outcome) outcome = E.hp <= 0 ? "win" : P.hp <= 0 ? "death" : "draw";
    const winner = outcome === "win" ? "player" : "enemy";
    // tổ đội: chiến lợi phẩm do bên điều phối tính một lần (về tay tổ trưởng)
    const reward = winner === "player" && !link ? randInt(enemy.reward[0], enemy.reward[1], rand) : 0;
    if (!link) events.push({ type: "end", winner, outcome, reward, essenceUsed });
    const path = factionById(c.factionId)?.paths[0];
    const look = { gender: c.gender, accent: path ? PATHS[path].color : "#4d6a5c" };
    const petHp: Record<string, number> = {};
    for (const a of allies) petHp[a.petUid!] = a.hp;
    final = { player, look, enemy, events, winner, outcome, startHp, hpAfter: P.hp, reward, essenceUsed, guWear, moveUses, itemsUsed, petHp, pathXp, tamUsed };
    return final;
  };

  advance();

  return {
    manual,
    waiting: () => awaiting && !outcome,
    done: () => !!outcome,
    /** Thực hiện lượt của người chơi rồi chạy tiếp tới lượt sau */
    /**
     * Một hành động của người chơi. Tâm lực đủ cao thì làm thêm việc trong cùng lượt (mỗi việc thêm tốn tâm lực);
     * "auto" tự làm hết lượt; bỏ chạy hoặc hết lượt thì chuyển sang địch.
     */
    act(a: PlayerAction) {
      if (outcome || !awaiting) return;
      if (actionsThisTurn > 0) { tam -= TAM_LUC_EXTRA_COST; tamUsed += TAM_LUC_EXTRA_COST; }
      actionsThisTurn++;
      playerAct(a);
      if (a.type === "auto") {
        // tự đánh: dùng thêm lượt phụ nếu có việc đáng làm (không tự ăn đồ trong túi)
        while (!outcome && E.hp > 0 && canExtra()) {
          const extra = autoExtra();
          if (!extra) break;
          tam -= TAM_LUC_EXTRA_COST; tamUsed += TAM_LUC_EXTRA_COST; actionsThisTurn++;
          playerAct(extra);
        }
      }
      // vận hợp kích: đứng vận chiêu, hết lượt luôn
      const channel = (a.type === "combo" || a.type === "fuse") && !!sh?.channeling(myIdx);
      if (a.type === "auto" || a.type === "escape" || channel || outcome || E.hp <= 0 || !canExtra()) this.endTurn();
    },
    /** Kết thúc lượt (khi còn hành động phụ mà không muốn dùng) */
    endTurn() {
      if (outcome && !awaiting) return;
      if (!awaiting) return;
      awaiting = false;
      endPlayerPhase();
      advance();
    },
    result: finalize,
    /** Móc cho bên điều phối tổ đội */
    party: {
      name: P.name,
      hp: () => P.hp,
      maxHp: P.maxHp,
      speed: P.speed,
      foeStart,
      foeAttack,
      setEdge(m: number) { edge = m; },
      setEscape(add: number) { escapeAdd = add; },
      toolCost,
      toolOk: (g: GuInstance, ratio: number, wear: number) => !outcome && essence >= toolCost(g, ratio) && wearLeft(g, wear),
      /** Trả chân nguyên và độ bền cho một lần bấm Cổ di chuyển / phòng thủ / ẩn thân; không tốn lượt */
      useTool(g: GuInstance, ratio: number, wear: number) {
        const cost = toolCost(g, ratio);
        essence -= cost; essenceUsed += cost;
        guWear[g.uid] = (guWear[g.uid] ?? 0) + wear;
        addXp(defOf(g).path, XP_GU_USE);
      },
      /** Cổ đang bật liên tục hút chân nguyên (bàn cờ) */
      drain(g: GuInstance, ratio: number) { const cost = Math.min(essence, toolCost(g, ratio)); essence -= cost; essenceUsed += cost; },
      fist: P.atk,
      /** Móc cho trận bàn cờ (combat/board.ts) */
      board: {
        start() { onBoard = true; },
        /** Làm một việc không tốn tâm lực, không hết lượt; `hit` = false: đòn trượt mục tiêu (vẫn tốn chân nguyên, vẫn hộ thể / hồi máu) */
        act(a: PlayerAction, hit: boolean) {
          const st = { ...E.st };
          whiff = !hit;
          playerAct(a);
          whiff = false;
          if (!hit) E.st = st;
          if (!outcome && E.hp <= 0) outcome = "win";
          if (!outcome && P.hp <= 0) outcome = "death";
        },
        /** Bầy trên bàn cờ mỗi con một máu, ở đây E.hp chỉ là tổng: chạy `run` với máu nâng cao cho đòn không bị cắt ngọn, rồi `share` chia sát thương về từng con và trả tổng còn lại */
        herdHit(run: () => void, share: (dmg: number) => number) {
          const LIFT = 1e9, from = events.length, hp = E.hp + LIFT;
          E.hp = hp; run();
          this.setHp(share(Math.max(0, hp - E.hp)));
          for (const e of events.slice(from)) { if (e.type === "attack" && !e.toAlly && e.actor !== "enemy") e.targetHp = E.hp; else if (e.type === "status" && e.target === "enemy" && e.hp != null) e.hp = E.hp; }
        },
        setHp(n: number) { E.hp = n; if (!outcome && n <= 0) outcome = "win"; },
        /** Đầu đàn ngã: bầy yếu đi, `fled` con bỏ chạy */
        breakPack(fled: number) {
          foe.packBroken = true; E.atk = enemy.pack!.brokenAtk;
          events.push({ type: "status", text: `${enemy.pack!.leaderName} ngã xuống — bầy rối loạn${fled ? `, ${fled} con bỏ chạy` : ""}`, target: "enemy" });
        },
        /** Đang vận sát chiêu thì bị ngắt: phản phệ như thi triển hỏng */
        breakMove(id: string) {
          const m = armed.find((x) => x.def.id === id);
          if (!m || outcome) return;
          const cost = Math.min(essence, cap * m.ratio * MOVE_FAIL_COST), backlash = Math.max(1, Math.round(P.maxHp * MOVE_FAIL_HP_PCT));
          essence -= cost; essenceUsed += cost; m.cd = m.def.cooldown;
          for (const g of m.parts) guWear[g.uid] = (guWear[g.uid] ?? 0) + moveWear(m.def, g);
          (moveUses[id] ??= { ok: 0, fail: 0 }).fail++;
          P.hp = Math.max(0, P.hp - backlash);
          events.push({ type: "move", name: m.def.name, fail: true, backlash, cost: Math.round(cost), playerHp: P.hp });
          if (P.hp <= 0) outcome = "death";
        },
        /** Địch ra đòn vào chủ (null) hoặc một con thú; `block`: Cổ phòng ngự đang bật đỡ chừng này sát thương */
        foeHit(mult: number, hit: boolean, target: Unit | null, wild: boolean, block: number) {
          P.shield += block; const before = P.shield;
          foeAttack(false, hit, mult, { target: target ?? P, wild });
          P.shield -= Math.min(P.shield, Math.max(0, block - (before - P.shield)));
        },
        /** Sát thương ước tính một đòn thường của địch vào chủ (chưa trừ hộ thể) */
        foeEst: () => resolveHit({ base: E.atk * weakened(E), def: P.def, pierce: pathTrait(E.path)?.pierce, attackerRank: E.rank, defenderRank: P.rank, critChance: 0, atkSpeed: 0, defSpeed: 0, dodgeAdd: -1, mult: counterMult(E.path, P.path), attackerKing: E.king }, () => 0.5).damage,
        /** Sát thương một đòn của ta lên địch sau khi trừ phòng thủ, không tính bạo kích. `est`: số chưa trừ; `g`: Cổ hạch tâm, null = quyền cước */
        dealEst: (est: number, g: GuInstance | null, mult: number) => resolveHit({ base: est * weakened(P), def: E.def * (1 - (E.st.defDown?.power ?? 0)), pierce: pathTrait(g ? defOf(g).path : null)?.pierce, attackerRank: P.rank, defenderRank: E.rank, guRank: g ? defOf(g).rank : undefined, critChance: 0, atkSpeed: 0, defSpeed: 0, dodgeAdd: -1, mult, defenderKing: E.king }, () => 0.5).damage,
        target: pickTarget,
      },
      /** Các đơn vị của người này đang tích thanh tốc độ: Cổ Sư và thú nô dịch còn sống */
      units: (): Unit[] => (outcome ? [] : [P, ...allies.filter((a) => a.hp > 0)]),
      isMaster: (u: Unit) => u === P,
      beginTurn,
      allyTurn,
      /** Kết thúc trận cho người này (địch đã chết / chủ phòng mất kết nối → rút lui) */
      end(o: BattleOutcome) { if (!outcome) outcome = o; awaiting = false; },
      outcome: () => outcome,
      // ── cho hợp hồn ──
      tam: () => tam,
      spendOwn,
      screen: () => allies.filter((a) => a.hp > 0 && !P.st.soulShock),
      knows: (id: string) => p.moves?.known?.[id] != null,
      rank: p.rank,
      gus: () => (p.gu ?? []).filter((g) => g.refined && wearLeft(g, MOVE_SUPPORT_WEAR)),
      essence: () => essence,
      cap,
      /** Trả giá hợp hồn: chân nguyên, độ bền các Cổ mình giữ, thuần thục */
      pay(cost: number, uids: string[], moveId: string, fail = false) {
        essence -= cost; essenceUsed += cost;
        for (const u of uids) guWear[u] = (guWear[u] ?? 0) + MOVE_SUPPORT_WEAR;
        const mu = (moveUses[moveId] ??= { ok: 0, fail: 0 });
        if (fail) {
          mu.fail++;
          const backlash = Math.max(1, Math.round(P.maxHp * MOVE_FAIL_HP_PCT));
          P.hp = Math.max(0, P.hp - backlash);
        } else mu.ok++;
      },
      shock(turns: number) { P.st.soulShock = { turns, power: 0, src: 0 }; },
      // ── cho sát chiêu hợp kích khác ──
      /** Người ra chiêu đầu tiên thi triển hiệu quả chung (sát thương theo chuyển Cổ hạch tâm × số người) */
      comboHit(d: KillerMoveDef, n: number) {
        const e = d.effect;
        const coreDef = GU_GAME[d.core];
        const corePow = coreDef?.combat && coreDef.combat.power > 0 ? coreDef.combat.power : MOVE_CORE_POWER[coreDef?.rank ?? 1] ?? 1;
        const base = GU_DMG_UNIT * quality * corePow * e.power * n;
        for (let h = 0; h < e.hits && E.hp > 0; h++) strike(P, E, base, { skill: d.name, path: coreDef?.path ?? null, guRank: coreDef?.rank, crit: CRIT_BASE + (e.crit ?? 0), pierce: e.defPierce, mult: realmMult(p, coreDef?.path ?? null) });
        if (e.stun) E.st.stun = { turns: Math.max(e.stun, E.st.stun?.turns ?? 0), power: 0, src: 0 };
        if (e.slow) E.st.slow = { turns: Math.max(e.slow, E.st.slow?.turns ?? 0), power: 1 - SLOW_MULT, src: 0 };
      },
      /** Mỗi người cùng ra chiêu nhận khiên / hồi / tăng sức */
      comboSelf(d: KillerMoveDef) {
        const e = d.effect;
        const heal = e.heal ? Math.round(P.maxHp * e.heal) : 0, shd = e.shield ? Math.round(P.maxHp * e.shield) : 0;
        P.hp = Math.min(P.maxHp, P.hp + heal); P.shield += shd;
        events.push({ type: "move", name: d.name, fail: false, heal: heal || undefined, shield: shd || undefined, playerHp: P.hp, who: P.name });
        applyLasting(d);
      },
    },
    /** Ảnh chụp trạng thái cho giao diện tự thao tác */
    view() {
      const playerEffects: { kind: "buff" | "debuff"; name: string; detail: string }[] = [];
      const enemyEffects: { kind: "buff" | "debuff"; name: string; detail: string }[] = [];
      const pushStatus = (
        list: { kind: "buff" | "debuff"; name: string; detail: string }[],
        st: Partial<Record<StatusId, { turns: number; power: number; src: number }>>,
        maxHp: number,
      ) => {
        for (const [k, s] of Object.entries(st) as [StatusId, { turns: number; power: number; src: number }][]) {
          if (!s || s.turns <= 0) continue;
          const lbl = `${STATUS_LABEL[k]} (${s.turns}t)`;
          if (k === "regen") list.push({ kind: "buff", name: lbl, detail: `Hồi +${Math.max(1, Math.round(maxHp * s.power))} HP/lượt` });
          else if (k === "shield") list.push({ kind: "buff", name: lbl, detail: "Tạo lớp hộ thể chống đòn" });
          else if (k === "stun") list.push({ kind: "debuff", name: lbl, detail: "Mất lượt hành động" });
          else if (k === "slow") list.push({ kind: "debuff", name: lbl, detail: `−${Math.round(s.power * 100)}% sát thương gây ra` });
          else if (k === "freeze") list.push({ kind: "debuff", name: lbl, detail: `−${Math.round(s.power * 100)}% công & −${Math.round(s.power * 100)}% né` });
          else if (k === "burn") list.push({ kind: "debuff", name: lbl, detail: `Mất ~${Math.max(1, Math.round(s.src * s.power))} HP/lượt` });
          else if (k === "poison") list.push({ kind: "debuff", name: lbl, detail: `Mất ~${Math.max(1, Math.round(s.src * s.power))} HP/lượt (xuyên thủ)` });
          else if (k === "bleed") list.push({ kind: "debuff", name: lbl, detail: `Mất ~${Math.max(1, Math.round(s.src * s.power))} HP/lượt` });
          else if (k === "defDown") list.push({ kind: "debuff", name: lbl, detail: `−${Math.round(s.power * 100)}% phòng thủ` });
          else if (k === "soulShock") list.push({ kind: "debuff", name: lbl, detail: "Thú nô dịch mất kiểm soát" });
        }
      };
      if (P.shield > 0) playerEffects.push({ kind: "buff", name: "Hộ thể", detail: `Đỡ ${Math.round(P.shield)} sát thương` });
      if (dodgeLeft > 0 && dodgeBuff > 0) playerEffects.push({ kind: "buff", name: `Tăng né (${dodgeLeft}t)`, detail: `+${Math.round(dodgeBuff * 100)}% né tránh` });
      if (cutLeft > 0 && cutRatio > 0) playerEffects.push({ kind: "buff", name: `Tiết nguyên (${cutLeft})`, detail: `−${Math.round(cutRatio * 100)}% chân nguyên chiêu tới` });
      pushStatus(playerEffects, P.st, P.maxHp);
      if (E.shield > 0) enemyEffects.push({ kind: "buff", name: "Hộ thể", detail: `Đỡ ${Math.round(E.shield)} sát thương` });
      pushStatus(enemyEffects, E.st, E.maxHp);

      return {
        player: { hp: P.hp, maxHp: P.maxHp, shield: P.shield, st: { ...P.st }, effects: playerEffects },
        enemy: { name: E.name, rank: E.rank, king: !!E.king, hp: E.hp, maxHp: E.maxHp, shield: E.shield, st: { ...E.st }, effects: enemyEffects, path: E.path, skill: E.skill,
          // có Cổ trinh sát: thấy thêm sát thương ước tính và ý định lượt sau nữa
          intent: reads ? { kind: intent, king: !!E.king, open: openLeft > 0,
            hit: scouts && INTENT_HIT[intent] > 0 ? resolveHit({ base: E.atk * weakened(E) * INTENT_HIT[intent], def: P.def, pierce: pathTrait(E.path)?.pierce, attackerRank: E.rank, defenderRank: P.rank, critChance: 0, atkSpeed: E.speed, defSpeed: P.speed, dodgeAdd: -1, mult: counterMult(E.path, P.path) * (braced ? 1 - BRACE_CUT : 1), attackerKing: E.king }, () => 0.5).damage : null,
            next: scouts ? nextIntent : null } : null },
        brace: reads ? { on: braced, cut: Math.round(BRACE_CUT * 100) } : null,
        allies: allies.map((a) => ({ name: a.name, hp: a.hp, maxHp: a.maxHp, controlled: controlled(a), enemyId: (p.pets ?? []).find((x) => x.uid === a.petUid)?.enemyId ?? "" })),
        tam, tamMax: maxTamLuc(p), bypass: bypassNow(), screen: allies.filter(controlled).length, actions: actionsThisTurn, maxActions, extraCost: TAM_LUC_EXTRA_COST, canExtra: awaiting && actionsThisTurn > 0 && canExtra(),
        essence, cap, events,
        gus: gus.map((g) => {
          const def = defOf(g);
          const cb = def.combat!;
          const eff = effectiveness(g);
          const rm = realmMult(p, def.path);
          const cm = counterMult(def.path, E.path);
          const estDmg = cb.ctrl ? 0 : Math.max(1, Math.round(guBase(g) * cb.power * eff * rm * cm));
          const mods: { text: string; tone: "plus" | "minus" }[] = [];
          if (estDmg > 0) mods.push({ text: `~${estDmg} ST`, tone: "plus" });
          if (def.path === "luc" && P.atk > 0) mods.push({ text: `+${Math.round(P.atk)} Lực`, tone: "plus" });
          if (cm > 1.005) mods.push({ text: `+${Math.round((cm - 1) * 100)}% Khắc`, tone: "plus" });
          else if (cm < 0.995) mods.push({ text: `−${Math.round((1 - cm) * 100)}% Khắc`, tone: "minus" });
          if (rm > 1.005) mods.push({ text: `+${Math.round((rm - 1) * 100)}% Cảnh giới`, tone: "plus" });
          if (cb.crit) mods.push({ text: `+${Math.round(cb.crit * 100)}% Bạo`, tone: "plus" });
          if (cb.ctrl?.slow) mods.push({ text: `−${Math.round((1 - SLOW_MULT) * 100)}% Công địch`, tone: "plus" });
          if (cb.ctrl?.dodge) mods.push({ text: `+${Math.round(cb.ctrl.dodge * 100)}% Né`, tone: "plus" });
          if (eff < 0.99) mods.push({ text: `−${Math.round((1 - eff) * 100)}% Hiệu quả`, tone: "minus" });
          const cat: "cong" | "thu" | "phu" = cb.ctrl?.dodge ? "thu" : cb.ctrl ? "phu" : "cong";
          return { est: estDmg, breaks: !!cb.ctrl?.slow, uid: g.uid, defId: g.defId, path: def.path, name: def.name, skill: cb.skill, cat, cost: Math.round(guCost(g)), ok: guUsable(g), wearLeft: Math.max(0, g.durability - (guWear[g.uid] ?? 0)), mods };
        }),
        moves: armed.map((m) => {
          const guard = isGuard(m.def);
          const e = m.def.effect;
          const cat: "cong" | "thu" | "phu" = guard || !!e.shield ? "thu" : (e.costCut || !isAttack(m.def)) ? "phu" : "cong";
          return { est: isAttack(m.def) ? e.hits * Math.round(guBase(m.parts[0]) * corePower(m.parts[0]) * effectiveness(m.parts[0]) * e.power * profPower(m.prof) * realmMult(p, defOf(m.parts[0]).path) * counterMult(defOf(m.parts[0]).path, E.path)) : 0, uids: m.parts.map((g) => g.uid), breaks: !!(e.stun || e.slow), id: m.def.id, name: m.def.name, cat, cd: Math.max(0, m.cd), cost: Math.round(cap * m.ratio * (cutLeft > 0 ? 1 - cutRatio : 1)), ok: moveReadyNow(m), guard, fail: Math.round((failChance(m.prof) + m.failAdd) * 100), mods: moveMods(m) };
        }),
        items: BATTLE_HEAL_ITEMS().filter((i) => itemLeft(i.id) > 0).map((i) => ({ id: i.id, name: i.name, left: itemLeft(i.id), heal: Math.round(P.maxHp * (i.heal ?? 0)) })),
        escape: Math.round(Math.min(0.95, escapeChance(P.speed, E.speed) + escapeAdd) * 100),
        // thanh tốc độ: vị trí từng bên trên thanh chung và thứ tự lượt sắp tới
        atb: {
          next: sh ? sh.preview(5) : atbPreview([P, ...allies.filter((a) => a.hp > 0), E], 5).map((u) => ({ name: u.name, side: u.side })),
          // thanh chung: mọi đơn vị chạy trên một thanh, ai chạm đích thì tới lượt
          track: sh ? sh.track(myIdx) : [P, ...allies.filter((a) => a.hp > 0), E].map((u) => markOf(u, u !== E, u === P && awaiting)),
        },
        combos: sh ? KILLER_MOVES.filter((d) => d.party && d.id !== TAM_TAM_ID && p.moves?.known?.[d.id] != null).map((d) => {
          const pend = sh.comboPending(d.id, myIdx);
          return { id: d.id, name: d.name, why: pend.mine ? null : sh.comboCheck(myIdx, d.id), mine: pend.mine, waiting: pend.names, size: d.party!.size };
        }) : [],
        fuse: sh && p.moves?.known?.[TAM_TAM_ID] != null ? {
          on: fused(), leaving: sh.fusion.leaving, why: fused() ? null : sh.fuseCheck(myIdx),
          mine: sh.fusion.pending.includes(myIdx), waiting: sh.pendingNames(),
        } : null,
      };
    },
  };
}

// ── Tổ đội ──
/** Thành viên có mặt trong trận tổ đội (vắng mặt = không tham chiến) */
export interface PartyMember { c: Character; p: Progress }
export interface PartyResult {
  outcome: BattleOutcome;         // win: diệt địch · retreat / death / draw: không ai diệt được
  reward: number;                 // nguyên thạch — về tay tổ trưởng chia
  events: BattleEvent[];
  members: BattleResult[];        // theo thứ tự members: khí huyết, hao mòn Cổ, thuần thục… của từng người
}

/**
 * Trận tổ đội theo lượt: mọi người có mặt cùng ra tay trong lượt ta (mỗi người hành động của mình),
 * rồi tới lượt địch — địch nhắm một người còn đứng (ngẫu nhiên). Chỉ số thú không đổi theo số người.
 * Hàm thuần (rand truyền vào) để máy chủ / chủ phòng chạy lại được.
 */
export function createPartyBattle(members: PartyMember[], enemyDef: EnemyDef, rand: () => number = Math.random, manual = true) {
  const foe = makeFoe(enemyDef);
  // ── Tam Tâm Hợp Hồn: trạng thái chung + các móc của từng người (gán sau khi dựng) ──
  const fusion: Fusion = { on: false, members: [], leaving: 0, used: false, pending: [] };
  type Hook = BattleSession["party"];
  let H: Hook[] = [];
  const say = (text: string) => foe.events.push({ type: "status", text, target: "player" });
  const def = MOVE_BY_ID[TAM_TAM_ID];
  const need = def ? [def.core, ...def.supports.map((r) => r.gu!)] : [];
  type Part = { i: number; uid: string; id: string };
  /**
   * Chia bốn Cổ thành phần cho ba người: mỗi Cổ một con của một người, và người nào cũng phải dùng Cổ của chính mình
   * (ít nhất một con). Không chia được thì trả lý do.
   */
  const assign = (): Part[] | string => {
    const opts = need.map((id) => H.flatMap((h, i) => h.gus().filter((g) => g.defId === id).map((g) => ({ i, uid: g.uid, id }))));
    const missing = need.find((_, k) => !opts[k].length);
    if (missing) return `Cả nhóm thiếu ${GU_GAME[missing]?.name ?? missing}.`;
    const pick: Part[] = [];
    const go = (k: number): boolean => {
      if (k === need.length) return H.every((_, i) => pick.some((x) => x.i === i));
      for (const o of opts[k]) {
        if (pick.some((x) => x.uid === o.uid)) continue;
        pick.push(o); if (go(k + 1)) return true; pick.pop();
      }
      return false;
    };
    if (go(0)) return pick;
    const idle = H.filter((_, i) => !opts.some((list) => list.some((o) => o.i === i)));
    return idle.length ? `${idle.map((h) => h.name).join(", ")} không giữ Cổ thành phần nào — mỗi người phải dùng Cổ của chính mình.`
      : "Không chia được Cổ để mỗi người đều dùng Cổ của mình.";
  };
  /** Người cuối cùng ra chiêu thì xét ngay: đủ Cổ, đủ chân nguyên thì thành, không thì thất bại */
  const resolveFuse = () => {
    if (!fusion.pending.length) return;
    const who = fusion.pending; fusion.pending = [];
    const a = assign();
    const missing = H.map((_, k) => k).filter((k) => !who.includes(k));
    const short = H.filter((h) => h.essence() < h.cap * TAM_TAM_COST);
    if (missing.length || typeof a === "string" || short.length) {
      for (const k of who) H[k].pay(H[k].cap * TAM_TAM_COST * MOVE_FAIL_COST, typeof a === "string" ? [] : a.filter((x) => x.i === k).map((x) => x.uid), TAM_TAM_ID, true);
      const why = missing.length ? `${missing.map((k) => H[k].name).join(", ")} chưa ra chiêu` : typeof a === "string" ? a : `${short.map((h) => h.name).join(", ")} không đủ chân nguyên`;
      say(`Tam Tâm Hợp Hồn thất bại: ${why} — người đã ra chiêu mất nửa chân nguyên`);
      return;
    }
    H.forEach((h, k) => h.pay(h.cap * TAM_TAM_COST, a.filter((x) => x.i === k).map((x) => x.uid), TAM_TAM_ID));
    fusion.on = true; fusion.used = true; fusion.leaving = 0; fusion.members = H.map((_, k) => k);
    say(`Tam Tâm Hợp Hồn: ${H.map((h) => h.name).join(", ")} cùng ra chiêu, hợp hồn làm một — thú nô dịch chung tâm lực, rút lui cùng nhau`);
  };
  // ── Sát chiêu hợp kích khác (Kim Ngân Lôi Long, Vô Cực Sưu Tỏa, Tam Đầu Lục Tý…) ──
  const combo = { pending: {} as Record<string, number[]>, used: new Set<string>() };
  const comboCost = (d: KillerMoveDef, k: number) => H[k].cap * COMBO_COST * d.costMult;
  /** Chia Cổ thành phần cho những người cùng ra chiêu (mỗi Cổ một con của một người) */
  const assignCombo = (d: KillerMoveDef, who: number[]): Part[] | string => {
    const need = [d.core, ...d.supports.map((r) => r.gu).filter((x): x is string => !!x)];
    const opts = need.map((id) => who.flatMap((i) => H[i].gus().filter((g) => g.defId === id).map((g) => ({ i, uid: g.uid, id }))));
    const missing = need.find((_, k) => !opts[k].length);
    if (missing) return `Những người ra chiêu thiếu ${GU_GAME[missing]?.name ?? missing}.`;
    const pick: Part[] = [];
    const go = (k: number): boolean => {
      if (k === need.length) return true;
      for (const o of opts[k]) { if (pick.some((x) => x.uid === o.uid)) continue; pick.push(o); if (go(k + 1)) return true; pick.pop(); }
      return false;
    };
    return go(0) ? pick : "Không chia được Cổ thành phần.";
  };
  /** Người cuối cùng cần thiết ra chiêu thì hợp kích kích hoạt ngay */
  const resolveCombo = (id: string) => {
    const who = combo.pending[id] ?? [];
    delete combo.pending[id];
    const d = MOVE_BY_ID[id];
    if (!d?.party || !who.length) return;
    const a = assignCombo(d, who);
    const short = who.filter((k) => H[k].essence() < comboCost(d, k));
    if (typeof a === "string" || short.length) {
      for (const k of who) H[k].pay(comboCost(d, k) * MOVE_FAIL_COST, typeof a === "string" ? [] : a.filter((x) => x.i === k).map((x) => x.uid), id, true);
      say(`${d.name} thất bại: ${typeof a === "string" ? a : `${short.map((k) => H[k].name).join(", ")} không đủ chân nguyên`} — người đã ra chiêu bị phản phệ`);
      return;
    }
    for (const k of who) H[k].pay(comboCost(d, k), a.filter((x) => x.i === k).map((x) => x.uid), id);
    combo.used.add(id);
    say(`${d.name}: ${who.map((k) => H[k].name).join(", ")} hợp kích`);
    for (const k of who) H[k].comboSelf(d);
    H[who[0]].comboHit(d, who.length);
  };
  /**
   * Đang vận hợp kích mà có người đã ra chiêu ngã xuống / rời trận: hợp kích thất bại,
   * những người đã ra chiêu còn lại bị phản phệ (mất nửa chân nguyên, mất khí huyết) — người chơi chốt 2026-12-20
   */
  const breakChannels = () => {
    const gone = (k: number) => !!H[k].outcome();
    const out = H.map((_, k) => k).filter(gone);
    const names = (ks: number[]) => ks.map((k) => H[k].name).join(", ");
    // Tam Tâm Hợp Hồn cần đủ cả ba: ai rời trận là hỏng
    if (fusion.pending.length && out.length) {
      const who = fusion.pending; fusion.pending = [];
      for (const k of who) if (!gone(k)) H[k].pay(H[k].cap * TAM_TAM_COST * MOVE_FAIL_COST, [], TAM_TAM_ID, true);
      say(`Tam Tâm Hợp Hồn thất bại: ${names(out)} ngã xuống / rời trận giữa lúc vận chiêu — người đã ra chiêu bị phản phệ`);
    }
    // hợp kích khác: hỏng khi người đã ra chiêu rời trận, hoặc số người còn lại không đủ
    for (const [id, who] of Object.entries(combo.pending)) {
      const d = MOVE_BY_ID[id];
      const left = H.length - out.length;
      if (!who.some(gone) && left >= (d?.party?.size ?? 0)) continue;
      delete combo.pending[id];
      for (const k of who) if (!gone(k)) H[k].pay(comboCost(d, k) * MOVE_FAIL_COST, [], id, true);
      say(`${d?.name ?? id} thất bại: ${names(out)} ngã xuống / rời trận giữa lúc vận chiêu — người đã ra chiêu bị phản phệ`);
    }
  };
  const shared: PartyShared = {
    comboCheck(i, id) {
      const d = MOVE_BY_ID[id];
      if (!d?.party || id === TAM_TAM_ID) return "Không có sát chiêu này.";
      if (combo.used.has(id)) return "Mỗi trận chỉ dùng một lần.";
      if (H.filter((h) => !h.outcome()).length < d.party.size) return `Cần ít nhất ${d.party.size} người còn trong trận.`;
      if (!H[i].knows(id)) return `Chưa học ${d.name}.`;
      if (H[i].rank < d.minRank) return `Cần từ ${d.minRank} chuyển.`;
      if (H[i].essence() < comboCost(d, i)) return "Không đủ chân nguyên.";
      if ((combo.pending[id] ?? []).includes(i)) return "Đang vận chiêu, chờ đồng đội.";
      return null;
    },
    tryCombo(i, id) {
      const why = shared.comboCheck(i, id);
      if (why) return why;
      combo.pending[id] = [...(combo.pending[id] ?? []), i];
      const d = MOVE_BY_ID[id];
      const n = combo.pending[id].length;
      say(`${H[i].name} vận ${d.name}${n < d.party!.size ? ` — cần thêm ${d.party!.size - n} người ra chiêu khi tới lượt` : ""}`);
      if (n >= d.party!.size) resolveCombo(id); // người cuối cùng: kích hoạt
      return null;
    },
    channeling(i) {
      if (fusion.pending.includes(i)) return "Tam Tâm Hợp Hồn";
      const id = Object.keys(combo.pending).find((k) => combo.pending[k].includes(i));
      return id ? MOVE_BY_ID[id]?.name ?? id : null;
    },
    preview: (n) => atbPreview([...live().flatMap((x) => x.party.units()), foe.E], n).map((u) => ({ name: u.name, side: u.side })),
    track: (i) => [
      ...ss.flatMap((x, k) => (x.done() ? [] : x.party.units().map((u) => markOf(u, k === i, x.party.isMaster(u) && x.waiting())))),
      markOf(foe.E, false, false),
    ],
    comboPending(id, i) { const w = combo.pending[id] ?? []; return { names: w.map((k) => H[k].name), mine: w.includes(i) }; },
    fusion,
    poolTam: () => fusion.members.reduce((n, i) => n + Math.max(0, H[i].tam()), 0),
    spendPool(n) {
      let left = n;
      for (const i of [...fusion.members].sort((a, b) => H[b].tam() - H[a].tam())) {
        const x = Math.min(left, Math.max(0, H[i].tam())); H[i].spendOwn(x); left -= x;
        if (left <= 0) break;
      }
    },
    poolScreen: () => fusion.members.flatMap((i) => H[i].screen()),
    pendingNames: () => fusion.pending.map((k) => H[k].name),
    fuseCheck(i) {
      if (!def?.party) return "Không có sát chiêu này.";
      if (fusion.used) return "Mỗi trận chỉ hợp hồn một lần.";
      if (H.length !== def.party.size) return `Cần đúng ${def.party.size} người trong trận.`;
      if (H.some((h) => h.outcome())) return "Cả ba phải còn trong trận.";
      if (!H.every((h) => h.knows(TAM_TAM_ID))) return "Cả ba phải đã học Tam Tâm Hợp Hồn.";
      if (H.some((h) => h.rank < def.minRank)) return `Cả ba phải từ ${def.minRank} chuyển.`;
      const a = assign();
      if (typeof a === "string") return a;
      if (H[i].essence() < H[i].cap * TAM_TAM_COST) return "Không đủ chân nguyên.";
      if (fusion.pending.includes(i)) return "Đang vận chiêu, chờ đồng đội.";
      return null;
    },
    /** Ra chiêu: đứng vận chiêu chờ hai người kia tới lượt ra chiêu; người cuối cùng ra chiêu thì kích hoạt */
    tryFuse(i) {
      const why = shared.fuseCheck(i);
      if (why) return why;
      fusion.pending = [...fusion.pending, i];
      const rest = H.filter((_, k) => !fusion.pending.includes(k)).map((h) => h.name);
      say(`${H[i].name} vận Tam Tâm Hợp Hồn${rest.length ? ` — chờ ${rest.join(", ")} ra chiêu khi tới lượt` : ""}`);
      if (!rest.length) resolveFuse();
      return null;
    },
    unfuse(i) {
      if (!fusion.on || fusion.leaving > 0) return;
      fusion.leaving = TAM_TAM_LEAVE_TURNS;
      say(`${H[i].name} bắt đầu tách hồn (${TAM_TAM_LEAVE_TURNS} lượt)`);
    },
    groupEscape(i) {
      const speed = Math.max(...fusion.members.map((k) => H[k].speed));
      const chance = escapeChance(speed, foe.E.speed);
      const success = rand() < chance;
      foe.events.push({ type: "escape", success, chance, who: fusion.members.map((k) => H[k].name).join(", ") });
      void i;
      if (success) for (const k of fusion.members) H[k].end("retreat");
    },
  };
  /** Đang hợp hồn mà một người ngã: hai người kia hồn chấn, hợp hồn tan */
  const checkFall = () => {
    if (!fusion.on || !fusion.members.some((k) => H[k].outcome() === "death")) return;
    const dead = fusion.members.filter((k) => H[k].outcome() === "death");
    for (const k of fusion.members) if (!dead.includes(k) && !H[k].outcome()) H[k].shock(TAM_TAM_SHOCK_TURNS);
    fusion.on = false; fusion.members = [];
    say(`${dead.map((k) => H[k].name).join(", ")} ngã xuống — hồn liên kết vỡ, những người còn lại hồn chấn ${TAM_TAM_SHOCK_TURNS} lượt`);
  };
  const ss = members.map((m, idx) => createBattle(m.c, m.p, enemyDef, rand, manual, { foe, idx, shared }));
  H = ss.map((s) => s.party);
  let final: PartyResult | null = null;
  let rounds = 0; // số lượt địch đã qua
  let turns = 0;  // số lượt người đã tới (mỗi lần có người chờ chọn) — chủ phòng tính hạn giờ theo lượt này
  const live = () => ss.filter((s) => !s.done());

  /** Đồng hồ thanh tốc độ của cả trận: mỗi người, mỗi con thú nô dịch và địch một thanh; chạy tới khi cần ai đó chọn hoặc hết trận */
  const pump = () => {
    for (;;) {
      checkFall();
      breakChannels();
      if (foe.E.hp <= 0) { for (const s of ss) s.party.end("win"); return; }
      const act = live();
      if (!act.length || act.some((s) => s.waiting())) return;
      if (rounds >= MAX_TURNS / 2) { for (const s of act) s.party.end("draw"); return; }
      const u = atbNext([...act.flatMap((s) => s.party.units()), foe.E]);
      if (u === foe.E) {
        const skip = act[0].party.foeStart();
        if (foe.E.hp <= 0) continue;
        act[Math.floor(rand() * act.length)].party.foeAttack(skip);
        rounds++;
        if (fusion.on && fusion.leaving > 0 && --fusion.leaving === 0) { fusion.on = false; fusion.members = []; say("Tách hồn xong — mỗi người lại tự lo thân"); }
        continue;
      }
      const s = act.find((x) => x.party.units().includes(u));
      if (!s) continue;
      if (s.party.isMaster(u)) { if (s.party.beginTurn()) turns++; }
      else s.party.allyTurn(u);
    }
  };
  pump();

  return {
    size: ss.length,
    round: () => rounds,
    /** Số lượt người chơi đã tới (đổi số này là có người mới tới lượt) */
    turn: () => turns,
    /** Người thứ i đang chờ chọn hành động */
    waiting: (i: number) => ss[i].waiting(),
    done: () => live().length === 0,
    act(i: number, a: PlayerAction) { ss[i].act(a); pump(); },
    endTurn(i: number) { ss[i].endTurn(); pump(); },
    /** Chủ phòng mất kết nối quá lâu: cả đội rút lui, giữ chiến lợi phẩm đã có */
    retreatAll() { for (const s of ss) s.party.end("retreat"); },
    view: (i: number) => ss[i].view(),
    members: () => ss.map((s) => ({ name: s.party.name, hp: s.party.hp(), maxHp: s.party.maxHp, done: s.done(), waiting: s.waiting() })),
    result(): PartyResult {
      if (final) return final;
      for (const s of live()) s.party.end(foe.E.hp <= 0 ? "win" : "draw");
      const members = ss.map((s) => s.result());
      const os = members.map((r) => r.outcome);
      const outcome: BattleOutcome = foe.E.hp <= 0 ? "win" : os.every((o) => o === "death") ? "death" : os.includes("draw") ? "draw" : "retreat";
      const reward = outcome === "win" ? randInt(foe.enemy.reward[0], foe.enemy.reward[1], rand) : 0;
      const essenceUsed = members.reduce((n, r) => n + r.essenceUsed, 0);
      foe.events.push({ type: "end", winner: outcome === "win" ? "player" : "enemy", outcome, reward, essenceUsed });
      final = { outcome, reward, events: foe.events, members };
      return final;
    },
  };
}
export type PartySession = ReturnType<typeof createPartyBattle>;

/** Mô phỏng tự động toàn trận tổ đội (mọi người đánh theo chiến thuật của mình) */
export function simulatePartyBattle(members: PartyMember[], enemyDef: EnemyDef, rand: () => number = Math.random): PartyResult {
  const s = createPartyBattle(members, enemyDef, rand, false);
  for (let guard = 0; !s.done() && guard < 10000; guard++) {
    for (let i = 0; i < s.size; i++) if (s.waiting(i)) s.act(i, { type: "auto" });
  }
  return s.result();
}
