/**
 * Logic chiến đấu thuần TypeScript — KHÔNG phụ thuộc Phaser.
 * Kết quả là danh sách sự kiện; Phaser (hoặc nhật ký chữ) chỉ "diễn lại".
 * Nhờ vậy: tính được combat offline, bỏ qua animation, và sau này server kiểm tra chống hack.
 */
import { factionById } from "../data/factions";
import { PATHS } from "../data/paths";
import type { BeastKind } from "../art/ink";
import { essenceCapacity } from "../data/realms";
import { randInt } from "../game/rng";
import type { Character, Progress } from "../game/types";
import { combatGu, defOf, effectiveness, guBonus } from "../game/guSystem";
import { INJURED_BELOW, maxHpOf, powerOf } from "../game/vitality";

export interface Fighter {
  name: string;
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
  { id: "phi-hung", name: "Phi Hùng", rank: 3, hp: 600, atk: 40, def: 18, speed: 6, reward: [40, 62], color: "#5a3a2a", art: { kind: "boar", tone: "#2f1f15", scale: 1.4 } },
];

/** win: thắng · retreat: thua nhưng thoát thân · death: tử vong · draw: bất phân thắng bại */
export type BattleOutcome = "win" | "retreat" | "death" | "draw";

export type BattleEvent =
  | { type: "attack"; actor: "player" | "enemy"; skill: string; damage: number; crit: boolean; targetHp: number }
  | { type: "escape"; success: boolean; chance: number }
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
  guUses: Record<string, number>; // uid Cổ → số lần dùng (trừ độ bền sau trận)
}

export function playerFighter(c: Character, p: Progress): Fighter {
  const mult = c.aptitude.percent / 40; // tư chất cao → chân nguyên dồi dào, ra đòn mạnh hơn
  const power = powerOf(p);
  const b = guBonus(p); // Cổ bị động (Thỉ Cổ, Ngọc Bì Cổ…), đã nhân hiệu quả theo độ bền
  return {
    name: c.name,
    hp: maxHpOf(p), // khí huyết tối đa
    atk: Math.round(10 * power * (0.9 + mult * 0.1) + b.atk * power),
    def: Math.round(3 * power + b.def * power),
    speed: 5 + p.rank,
  };
}

const MAX_TURNS = 40;

/** Tỉ lệ thoát thân khi khí huyết tụt xuống ngưỡng trọng thương: nhanh hơn đối thủ thì dễ thoát */
export const escapeChance = (playerSpeed: number, enemySpeed: number) =>
  Math.max(0.3, Math.min(0.9, 0.6 + (playerSpeed - enemySpeed) * 0.05));

export function simulateBattle(c: Character, p: Progress, enemyDef: EnemyDef): BattleResult {
  const player = playerFighter(c, p);
  const enemy = { ...enemyDef };
  const startHp = Math.max(1, Math.min(player.hp, Math.round(p.hp ?? player.hp)));
  let php = startHp, ehp = enemy.hp;
  let outcome: BattleOutcome | null = null;
  let triedEscape = false;
  let essence = p.chanNguyen;
  const cap = essenceCapacity(c.aptitude.percent, p.rank);
  const gus = combatGu(p);           // Cổ chiến đấu, mạnh nhất trước
  const moonBoost = guBonus(p).moonBoost;
  const guUses: Record<string, number> = {};
  let essenceUsed = 0;
  const events: BattleEvent[] = [];
  let playerTurn = player.speed >= enemy.speed;

  for (let turn = 0; turn < MAX_TURNS && php > 0 && ehp > 0; turn++) {
    if (playerTurn) {
      // dùng Cổ chiến đấu mạnh nhất còn đủ chân nguyên; không có thì quyền cước
      const g = gus.find((x) => essence >= cap * defOf(x).combat!.costRatio && (guUses[x.uid] ?? 0) * defOf(x).combat!.wear < x.durability);
      let base = player.atk;
      let critBonus = 0;
      if (g) {
        const cb = defOf(g).combat!;
        const boost = defOf(g).path === "nguyet" ? 1 + moonBoost : 1;
        base = player.atk * cb.power * effectiveness(g) * boost;
        const cost = cap * cb.costRatio;
        essence -= cost; essenceUsed += cost;
        guUses[g.uid] = (guUses[g.uid] ?? 0) + 1;
        critBonus = cb.crit ?? 0;
      }
      const crit = Math.random() < 0.12 + critBonus;
      const dmg = Math.max(1, Math.round((base - enemy.def) * (crit ? 1.6 : 1) * (0.9 + Math.random() * 0.2)));
      ehp = Math.max(0, ehp - dmg);
      events.push({ type: "attack", actor: "player", skill: g ? defOf(g).combat!.skill : "Quyền cước", damage: dmg, crit, targetHp: ehp });
    } else {
      const crit = Math.random() < 0.08;
      const dmg = Math.max(1, Math.round((enemy.atk - player.def) * (crit ? 1.5 : 1) * (0.9 + Math.random() * 0.2)));
      php = Math.max(0, php - dmg);
      events.push({ type: "attack", actor: "enemy", skill: "Vồ cắn", damage: dmg, crit, targetHp: php });
      if (php <= 0) { outcome = "death"; break; }
      // khí huyết tụt tới ngưỡng trọng thương → thử thoát thân một lần; thất bại thì phải liều chết
      if (!triedEscape && php <= player.hp * INJURED_BELOW) {
        triedEscape = true;
        const chance = escapeChance(player.speed, enemy.speed);
        const success = Math.random() < chance;
        events.push({ type: "escape", success, chance });
        if (success) { outcome = "retreat"; break; }
      }
    }
    playerTurn = !playerTurn;
  }

  if (!outcome) outcome = ehp <= 0 ? "win" : "draw";
  const winner = outcome === "win" ? "player" : "enemy";
  const reward = winner === "player" ? randInt(enemy.reward[0], enemy.reward[1]) : 0;
  events.push({ type: "end", winner, outcome, reward, essenceUsed });
  const path = factionById(c.factionId)?.paths[0];
  const look = { gender: c.gender, accent: path ? PATHS[path].color : "#2f6f5e" };
  return { player, look, enemy, events, winner, outcome, startHp, hpAfter: php, reward, essenceUsed, guUses };
}
