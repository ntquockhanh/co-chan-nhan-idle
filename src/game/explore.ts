/**
 * Thám hiểm: mỗi lượt tiêu thể lực, rút một sự kiện ngẫu nhiên (src/data/exploreEvents.ts).
 * Sự kiện tự động xử lý ngay; sự kiện lựa chọn → `p.pendingEvent`, thám hiểm dừng chờ người chơi.
 */
import { EXPLORE_EVENTS, EVENT_BY_ID, type ExploreEventDef } from "../data/exploreEvents";
import { BEAST_LOOT, BEE_HIVE, LOOT_BY_ID, lootName, type LootDef } from "../data/exploreLoot";
import { zoneOf, zonesOf, type ExploreZone } from "../data/exploreZones";
import { GU_GAME, ITEMS } from "../data/guGame";
import { ENEMIES, escapeChance, playerFighter, simulateBattle } from "../combat/battle";
import { applyWear, cloneGuState, newGu } from "./guSystem";
import { questOnExplore, questOnKill } from "./questBoard";
import { mainQuestEvent } from "./mainQuestEvents";
import { randInt, weightedPick } from "./rng";
import { applyBattleHp, dieAndRevive, maxHpOf, maxStaminaOf } from "./vitality";
import type { PathId } from "../data/paths";
import type { Character, Progress } from "./types";

export const EXPLORE_INTERVAL = 10;  // giây mỗi lượt
export const EXPLORE_STAMINA = 10;   // thể lực mỗi lượt (vùng an toàn; vùng hiểm tốn hơn)
/** Vùng thám hiểm hiện tại của người chơi */
export const currentZone = (p: Progress): ExploreZone => zoneOf(p.areaKey, p.exploreZone);
export const zoneStamina = (p: Progress) => currentZone(p).stamina;
/**
 * Hệ số sự kiện theo độ hiểm của vùng [An toàn, Nguy hiểm, Hiểm địa]: vùng càng hiểm càng hay gặp dã thú, tai nạn,
 * tán tu và kho báu (thi thể Cổ Sư, hang tối, nguyên thạch); càng ít yên bình, đồng tộc, thương nhân, hái lượm.
 * Kết quả gần đúng: dã thú ~6% / ~20% / ~33%. Số liệu game tự đặt.
 */
export const DANGER_PROFILE: Record<string, [number, number, number]> = {
  "yen-binh": [1.3, 0.55, 0.2], "dong-toc": [1.3, 0.6, 0.2], "thuong-nhan": [1.2, 0.7, 0.3],
  "nhat-vat-lieu": [1, 0.85, 0.65], "hai-luom": [1.1, 0.7, 0.35], "bui-sinh-co": [1, 1, 1],
  "da-thu": [0.6, 2, 3.6], "to-ong": [0.8, 1.2, 1.5],
  "truot-doc": [0.6, 1.2, 1.5], "ran-doc": [0.6, 1.3, 1.6], "mua-rung": [1, 1, 1], "tan-tu": [0.3, 1, 2],
  "tui-nguyen-thach": [0.7, 1.2, 1.8], "thi-the-co-su": [0.5, 1.3, 2.2], "hang-toi": [0.7, 1.2, 1.6], "co-hoang": [0.8, 1.2, 1.6],
  "ruou-khi": [1, 1, 1],
};

/** Trọng số sự kiện trong vùng */
export function zoneEventWeight(z: ExploreZone, e: ExploreEventDef) {
  let w = e.weight * (z.events?.[e.id] ?? 1);
  w *= DANGER_PROFILE[e.id]?.[z.danger - 1] ?? 1;
  if (e.id === "co-hoang" && !z.wildGu.length) w = 0;
  if (e.id === "hai-luom" && !Object.keys(z.forage).length) w = 0;
  return w;
}

/** Trọng số vật liệu trong vùng (× ưu thế lưu phái của vực/phe) */
export function zoneGatherWeights(z: ExploreZone, weights: Record<PathId, number>): [string, number][] {
  return Object.entries(z.gather).map(([id, w]) => {
    const path = (LOOT_BY_ID[id] as LootDef | undefined)?.path;
    return [id, w * (path ? weights[path] ?? 1 : 1)];
  });
}
const LOG_MAX = 40;

export interface ExploreSummary {
  explores: number;
  nguyenThach: number;
  materials: Record<string, number>;
  items: Record<string, number>;
  wildGu: number;
  pendingEvent: string | null;
}

const log = (p: Progress, msg: string) => { p.log.unshift(msg); if (p.log.length > LOG_MAX) p.log.length = LOG_MAX; };
const addMat = (p: Progress, sum: ExploreSummary | null, id: string, n: number) => {
  p.materials[id] = (p.materials[id] ?? 0) + n;
  if (sum) sum.materials[id] = (sum.materials[id] ?? 0) + n;
};
const addItem = (p: Progress, sum: ExploreSummary | null, id: string, n: number) => {
  p.items[id] = (p.items[id] ?? 0) + n;
  if (sum) sum.items[id] = (sum.items[id] ?? 0) + n;
};
const hurt = (p: Progress, ratio: number) => { p.hp = Math.max(0, p.hp - maxHpOf(p) * ratio); };
const tire = (p: Progress, n: number) => { p.stamina = Math.max(0, p.stamina - n); };

/** Vật liệu theo bảng rơi của vùng × ưu thế vực / phe (resourceWeights) */
function gather(p: Progress, sum: ExploreSummary | null, weights: Record<PathId, number>, rand: () => number = Math.random) {
  const [id] = weightedPick(zoneGatherWeights(currentZone(p), weights), (x) => x[1], rand);
  const value = LOOT_BY_ID[id]?.value ?? 1;
  const n = value >= 6 ? 1 : randInt(1, 2, rand);
  addMat(p, sum, id, n);
  return `${lootName(id)} ×${n}`;
}

/** Dã thú của vùng: cùng chuyển trở xuống là chính, thú mạnh hơn 1 chuyển hiếm gặp */
export function pickEnemy(p: Progress, rand: () => number = Math.random) {
  const z = currentZone(p);
  const zone = Object.entries(z.beasts)
    .map(([id, w]) => [ENEMIES.find((e) => e.id === id)!, w] as const)
    .filter(([e]) => e && e.rank <= p.rank + 1);
  if (!zone.length) return ENEMIES.filter((e) => e.rank <= p.rank).sort((a, b) => a.hp - b.hp)[0] ?? ENEMIES[0];
  return weightedPick(zone, ([e, w]) => w * (e.rank > p.rank ? 0.35 : 1), rand)[0];
}

/** Một lượt thám hiểm (đột biến p). Gọi khi đủ thể lực. */
export function exploreTurn(c: Character, p: Progress, sum: ExploreSummary | null, weights: Record<PathId, number>, doLog = true, forceId?: string) {
  const zone = currentZone(p);
  p.stamina -= zone.stamina;
  p.totalExplores += 1;
  if (sum) sum.explores += 1;
  questOnExplore(p);
  mainQuestEvent(p, { type: "explore", danger: zone.danger });

  void c;
  const ev = (forceId && EVENT_BY_ID[forceId]) || weightedPick(EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank), (e) => zoneEventWeight(zone, e));
  const BAD = new Set(["truot-doc", "mua-rung", "ran-doc"]);
  const say = (m: string) => {
    if (!doLog) return;
    log(p, `${zone.name} · ${ev.name}: ${m}`);
    p.lastExplore = { id: ev.id, at: Date.now(), text: m, tone: BAD.has(ev.id) ? "bad" : "good" };
  };

  switch (ev.id) {
    case "yen-binh": if (doLog) p.lastExplore = { id: ev.id, at: Date.now(), text: "", tone: "neutral" }; return; // không ghi nhật ký cho đỡ rối
    case "nhat-vat-lieu": say(gather(p, sum, weights)); return;
    case "hai-luom": {
      const ids = Object.keys(zone.forage);
      const item = weightedPick(ids, (id) => zone.forage[id]);
      const n = randInt(1, 3);
      addItem(p, sum, item, n);
      say(`${ITEMS[item].name} ×${n}`);
      return;
    }
    case "bui-sinh-co": addItem(p, sum, "sinh-co-diep", 1); say("Lá sinh cơ ×1"); return;
    case "tui-nguyen-thach": {
      const n = randInt(1, 3) * p.rank;
      p.nguyenThach += n; if (sum) sum.nguyenThach += n;
      say(`+${n} nguyên thạch`);
      return;
    }
    case "thi-the-co-su": {
      const n = randInt(3, 8) * p.rank;
      p.nguyenThach += n; if (sum) sum.nguyenThach += n;
      say(`+${n} nguyên thạch, ${gather(p, sum, weights)}`);
      return;
    }
    case "co-hoang": {
      if (!zone.wildGu.length) { say(gather(p, sum, weights)); return; }
      const id = zone.wildGu[randInt(0, zone.wildGu.length - 1)];
      p.gu.push(newGu(id, "hoang", p.rank));
      if (sum) sum.wildGu += 1;
      say(`bắt được ${GU_GAME[id].name}!`);
      return;
    }
    case "truot-doc": { const r = 0.1 + Math.random() * 0.1; hurt(p, r); say(`−${Math.round(r * 100)}% khí huyết`); break; }
    case "mua-rung": tire(p, 15); say("−15 thể lực"); return;
    case "ran-doc": hurt(p, 0.15); tire(p, 10); say("−15% khí huyết, −10 thể lực"); break;
    default: {
      // sự kiện lựa chọn
      const pending: Progress["pendingEvent"] = { id: ev.id, at: Date.now() };
      if (ev.id === "da-thu") pending.enemyId = pickEnemy(p).id;
      if (ev.id === "thuong-nhan") {
        const item = weightedPick(["sinh-co-diep", "thit-heo", "ngoc-thach", "hau-nhi-tuu", "ruou-gao"], (i) => (i === "sinh-co-diep" ? 3 : 1));
        const qty = ITEMS[item].price >= 6 ? randInt(1, 2) : randInt(2, 4);
        pending.offer = { item, qty, price: Math.max(1, Math.ceil(ITEMS[item].price * qty * 0.5)) };
      }
      p.pendingEvent = pending;
      if (sum) sum.pendingEvent = ev.id;
      if (doLog) {
        log(p, `${zone.name} · ${ev.name} — cần quyết định.`);
        p.lastExplore = { id: ev.id, at: Date.now(), text: "", tone: "wait", enemyId: pending.enemyId };
      }
      return;
    }
  }
  // sự kiện gây thương: kiểm tra tử vong / trọng thương
  settleHp(p, `ngã xuống khi thám hiểm (${ev.name.toLowerCase()})`);
}

/** Sau khi mất khí huyết ngoài trận: về 0 → tử vong (hồi sinh), thấp → trọng thương */
function settleHp(p: Progress, cause: string): Progress {
  if (p.hp <= 0) {
    const r = dieAndRevive(p, cause);
    Object.assign(p, r);
    return p;
  }
  applyBattleHp(p, p.hp);
  return p;
}

export interface ChoiceResult { progress: Progress; message: string }

/** Người chơi chọn cách xử lý sự kiện đang chờ (bất biến) */
export function resolveEvent(c: Character, p0: Progress, choiceId: string, rand: () => number = Math.random): ChoiceResult {
  const pe = p0.pendingEvent;
  if (!pe) return { progress: p0, message: "" };
  const ev: ExploreEventDef = EVENT_BY_ID[pe.id];
  let p = cloneGuState({ ...p0, materials: { ...p0.materials }, quests: { ...p0.quests, board: p0.quests.board.map((q) => ({ ...q })) } });
  p.pendingEvent = null;
  let msg = "Không có gì xảy ra.";
  let outcome: NonNullable<Progress["lastExplore"]>["outcome"];

  switch (`${pe.id}:${choiceId}`) {
    case "da-thu:danh": {
      const enemy = ENEMIES.find((e) => e.id === pe.enemyId) ?? ENEMIES[0];
      const r = simulateBattle(c, p, enemy);
      p = applyWear(p, r.guUses);
      p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
      if (r.outcome === "win") {
        const got: string[] = [];
        const meat = randInt(1, 2, rand);
        addItem(p, null, "thit-thu", meat); got.push(`Thịt thú ×${meat}`);
        for (const d of BEAST_LOOT[enemy.id] ?? []) if (rand() < d.chance) { addMat(p, null, d.id, 1); got.push(`${d.name} ×1`); }
        questOnKill(p, enemy.id);
        mainQuestEvent(p, { type: "kill", enemyId: enemy.id, rank: enemy.rank });
        applyBattleHp(p, r.hpAfter);
        msg = `Hạ ${enemy.name} (khí huyết ${r.startHp} → ${r.hpAfter}). Thu: ${got.join(", ")}.`;
        outcome = "win";
      } else if (r.outcome === "death") {
        p = dieAndRevive(p, `bị ${enemy.name} giết`);
        msg = `Bị ${enemy.name} giết chết.`;
        outcome = "death";
      } else {
        applyBattleHp(p, r.hpAfter);
        outcome = r.outcome === "retreat" ? "retreat" : "draw";
        msg = r.outcome === "retreat" ? `Không địch nổi ${enemy.name}, may mắn thoát thân (khí huyết ${r.hpAfter}).` : `Bất phân thắng bại với ${enemy.name}, rút lui.`;
      }
      break;
    }
    case "da-thu:chay": {
      const enemy = ENEMIES.find((e) => e.id === pe.enemyId) ?? ENEMIES[0];
      const chance = escapeChance(playerFighter(c, p).speed, enemy.speed);
      if (rand() < chance) { msg = `Thoát khỏi ${enemy.name}.`; outcome = "escape"; }
      else {
        outcome = "caught";
        const me = playerFighter(c, p);
        const dmg = Math.max(1, Math.round(enemy.atk - me.def));
        p.hp = Math.max(0, p.hp - dmg);
        tire(p, 10);
        msg = `Bỏ chạy thất bại, trúng một đòn −${dmg} khí huyết, −10 thể lực.`;
        settleHp(p, `bị ${enemy.name} đuổi kịp`);
      }
      break;
    }
    case "to-ong:lay":
      addMat(p, null, BEE_HIVE.id, 1);
      if (rand() < 0.5) { hurt(p, 0.2); msg = `Lấy được ${BEE_HIVE.name} nhưng bị ong đốt −20% khí huyết.`; settleHp(p, "bị bầy ong Cuồng Châm đốt"); }
      else msg = `Lấy được ${BEE_HIVE.name}.`;
      break;
    case "hang-toi:vao": {
      const r = rand();
      if (r < 0.6) {
        const n = randInt(2, 5, rand) * p.rank;
        p.nguyenThach += n;
        const w = {} as Record<PathId, number>; // trọng số đều
        msg = `Trong hang có di vật: +${n} nguyên thạch, ${gather(p, null, w, rand)}, ${gather(p, null, w, rand)}.`;
      } else if (r < 0.85) { tire(p, 20); msg = "Lạc đường trong hang, −20 thể lực."; }
      else { hurt(p, 0.3); msg = "Dính bẫy đá, −30% khí huyết."; settleHp(p, "dính bẫy trong hang tối"); }
      break;
    }
    case "thuong-nhan:mua": {
      const o = pe.offer;
      if (!o || p.nguyenThach < o.price) { msg = "Không đủ nguyên thạch."; p.pendingEvent = pe; break; }
      p.nguyenThach -= o.price;
      addItem(p, null, o.item, o.qty);
      msg = `Mua ${ITEMS[o.item].name} ×${o.qty} giá ${o.price} nguyên thạch.`;
      break;
    }
    case "dong-toc:giup": {
      const food = Object.values(ITEMS).filter((i) => i.heal && (p.items[i.id] ?? 0) > 0).sort((a, b) => (a.heal ?? 0) - (b.heal ?? 0))[0];
      if (!food) { msg = "Không có đồ trị thương để chia."; p.pendingEvent = pe; break; }
      p.items[food.id] -= 1;
      const n = randInt(4, 8, rand) * p.rank;
      p.nguyenThach += n;
      msg = `Chia ${food.name} cho đồng tộc, được cảm tạ +${n} nguyên thạch.`;
      break;
    }
    case "ruou-khi:trom":
      if (rand() < 0.6) { const n = randInt(1, 2, rand); addItem(p, null, "hau-nhi-tuu", n); msg = `Trộm được Hầu nhi tửu ×${n}.`; }
      else { hurt(p, 0.15); msg = "Bị bầy khỉ phát hiện, −15% khí huyết."; settleHp(p, "bị bầy khỉ đánh"); }
      break;
    case "tan-tu:nop": {
      const n = Math.min(Math.floor(p.nguyenThach * 0.2), 30 * p.rank);
      p.nguyenThach -= n;
      msg = `Nộp ${n} nguyên thạch lộ phí.`;
      break;
    }
    case "tan-tu:chay":
      if (rand() < 0.5) msg = "Chạy thoát khỏi tán tu.";
      else { hurt(p, 0.4); msg = "Trúng đòn của tán tu khi bỏ chạy, −40% khí huyết."; settleHp(p, "bị tán tu đánh lén"); }
      break;
    default:
      msg = "Rời đi.";
  }
  if (!p.pendingEvent) {
    log(p, `${ev.name}: ${msg}`);
    const gained = p.nguyenThach > p0.nguyenThach || Object.keys(p.materials).some((k) => (p.materials[k] ?? 0) > (p0.materials[k] ?? 0))
      || Object.keys(p.items).some((k) => (p.items[k] ?? 0) > (p0.items[k] ?? 0));
    const hurtNow = p.hp < p0.hp || p.deathCount > p0.deathCount || p.stamina < p0.stamina - 5;
    p.lastExplore = { id: pe.id, at: Date.now(), text: msg, tone: outcome === "win" || (gained && !hurtNow) ? "good" : hurtNow ? "bad" : "neutral", enemyId: pe.enemyId, outcome };
  }
  return { progress: p, message: msg };
}

export const pendingDef = (p: Progress) => (p.pendingEvent ? EVENT_BY_ID[p.pendingEvent.id] : null);
export { lootName, maxStaminaOf };

/** Chọn vùng thám hiểm (bất biến). Không đổi khi đang có sự kiện chờ hoặc chưa đủ cảnh giới. */
export function selectZone(p: Progress, zoneId: string): Progress {
  const z = zonesOf(p.areaKey).find((x) => x.id === zoneId);
  if (!z || p.pendingEvent || z.minRank > p.rank || p.exploreZone === zoneId) return p;
  const next = { ...p, exploreZone: zoneId, exploreTimer: 0, log: [...p.log] };
  log(next, `Chuyển sang thám hiểm ${z.name}.`);
  return next;
}
