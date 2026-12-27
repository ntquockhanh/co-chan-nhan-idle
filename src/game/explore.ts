/**
 * Thám hiểm: mỗi lượt tiêu thể lực, rút một sự kiện ngẫu nhiên (src/data/exploreEvents.ts).
 * Sự kiện tự động xử lý ngay; sự kiện lựa chọn → `p.pendingEvent`, thám hiểm dừng chờ người chơi.
 */
import { EXPLORE_EVENTS, EVENT_BY_ID, type ExploreEventDef } from "../data/exploreEvents";
import { BEAST_LOOT, BEE_HIVE, LOOT_BY_ID, lootName, type LootDef } from "../data/exploreLoot";
import { EXPLORE_ZONES, ROUTE_AREAS, SITE_AREA, TRAVEL_STAMINA, ZONE_BY_ID, areaKeyOf, defaultZoneId, zoneOf, type ExploreZone } from "../data/exploreZones";
import { REGION_GATE_RANK, areaRegion } from "../data/worldMap";
import { LOCAL_AREAS } from "../data/localAreas";
import { REGIONS } from "../data/regions";
import { GU_GAME, ITEMS } from "../data/guGame";
import { ENEMIES, escapeChance, playerFighter, simulateBattle, type BattleResult, type EnemyDef } from "../combat/battle";
import { resolveHit } from "../combat/formulas";
import { KING_CHANCE, KING_EYE_CHANCE } from "../data/beastTraits";
import { rollClue } from "./inheritance";
import { applyPathXp } from "./paths";
import { addPet, applyPetHp, beastStats, enslaveChance, enslaveCheck } from "./noDao";
import { applyWear, cloneGuState, newGu } from "./guSystem";
import { dropLoot } from "./loot";
import { applyMoveUses, fieldBonus } from "./killerMoves";
import { KILLER_MOVES, MOVE_BY_ID, bookId } from "../data/killerMoves";
import { questOnExplore, questOnKill } from "./questBoard";
import { npcOnKill } from "./npcs";
import { mainQuestEvent } from "./mainQuestEvents";
import { randInt, weightedPick } from "./rng";
import { applyBattleHp, dieAndRevive, maxHpOf, maxStaminaOf } from "./vitality";
import type { PathId } from "../data/paths";
import type { Character, Progress } from "./types";
import { dangerPenalty } from "./tidePenalty";
import { tideClock } from "./tide";
import { EYE_BOLD_ITEM, EYE_ITEM, TIDE_WOLF_CHANCE, villageOf } from "../data/tide";
import { PACKS, PACK_LEADER, PACK_RANK, ROUTE_BEAST_MULT, ROUTE_KING_CHANCE } from "../data/packs";
import { groupEnemy, packEnemy, packMember, rollPackSize, routeScale } from "./packs";
import { rollWildGu } from "./wildGuHost";
import { KING_WILD_GU, WILD_GU_CAPTURE } from "../data/wildGuHost";
import { guUtil } from "./guUtil";
import { OBSTACLE_BY_ID, OBSTACLE_CHANCE, OBSTACLE_STR, obstaclesOf, type ObstacleChoice, type ObstacleDef, type ObstacleEffect, type ObstacleNeed } from "../data/obstacles";
import { TRAVEL_SEC_PER_STAMINA, ZONE_ICON } from "../data/zoneLinks";
import { permaStrength } from "./strength";
import { bodyOf } from "./vitality";
import { BOON_LOOT_MULT, BOON_WILD_MULT, NEST_WILD_MULT, boonHere, lootBoonLeft, nestHere } from "./siteBoons";
import { GOAL_GATHER_MULT, TRAP_HP_CUT, addGoal, goalOf, outingEventMult, springTrap } from "./outingRules";

/** Vùng hang động (Cổ chiếu sáng có tác dụng) */
const CAVE_ZONE = /hang|khe-da|bach-cot/;

export const EXPLORE_INTERVAL = 3;   // giây mỗi lượt (rút từ 10s → 3s theo yêu cầu người chơi)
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
  if (e.hint) return 0; // chỉ bốc ở roadEvent khi có chỗ để chỉ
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
  clues?: number;               // manh mối truyền thừa gặp được
}

export const log = (p: Progress, msg: string) => { p.log.unshift(msg); if (p.log.length > LOG_MAX) p.log.length = LOG_MAX; };
/** Số dòng nhật ký đường đi có giờ giữ lại (bảng Nhật ký ở màn lên đường) */
export const EXPLORE_LOG_MAX = 30;
/** Ghi kết quả vừa đặt vào `p.lastExplore` thành một dòng nhật ký có giờ (bỏ qua kết quả rỗng) */
const keepLog = (p: Progress, title: string) => {
  const l = p.lastExplore;
  if (l?.text) p.exploreLog = [{ at: l.at, title, text: l.text, tone: l.tone }, ...(p.exploreLog ?? [])].slice(0, EXPLORE_LOG_MAX);
};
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
function gather(p: Progress, sum: ExploreSummary | null, weights: Record<PathId, number>, rand: () => number = Math.random, mult = 1) {
  // chuyến đi gom vật liệu: nhặt đúng thứ đang tìm, gom kỹ hơn
  const goal = goalOf(p, "vat"), list = zoneGatherWeights(currentZone(p), weights);
  const id = goal && list.some(([g]) => g === goal.id) ? goal.id : weightedPick(list, (x) => x[1], rand)[0];
  if (id === goal?.id) mult *= GOAL_GATHER_MULT;
  const value = LOOT_BY_ID[id]?.value ?? 1;
  // mult: dấu "Bầy thú lớn" (phần lẻ thành xác suất thêm 1)
  const n = Math.floor((value >= 6 ? 1 : randInt(1, 2, rand)) * mult + (mult > 1 ? rand() : 0));
  addMat(p, sum, id, n);
  addGoal(p, "vat", id, n);
  return `${lootName(id)} ×${n}`;
}

/** Dã thú của vùng: cùng chuyển trở xuống là chính, thú mạnh hơn 1 chuyển hiếm gặp */
export function pickEnemy(p: Progress, rand: () => number = Math.random) {
  const z = currentZone(p);
  const zone = Object.entries(z.beasts)
    .map(([id, w]) => [ENEMIES.find((e) => e.id === id)!, w] as const)
    .filter(([e]) => e && e.rank <= p.rank + 1);
  // chuyến đi săn một loài: gặp đúng loài đó
  const goal = goalOf(p, "thu"), want = goal && zone.find(([e]) => e.id === goal.id);
  if (want) return want[0];
  if (!zone.length) return ENEMIES.filter((e) => e.rank <= p.rank && !e.unique).sort((a, b) => a.hp - b.hp)[0] ?? ENEMIES[0];
  const hide = 1 - guUtil(p).stealth; // Cổ che khí tức (Liễm Tức, Lam Diện): ít gặp thú mạnh hơn mình
  return weightedPick(zone, ([e, w]) => w * (e.rank > p.rank ? 0.35 * hide : 1), rand)[0];
}

const BAD = new Set(["truot-doc", "mua-rung", "ran-doc"]);

/** Vùng hiện tại với độ hiểm thực tế */
function effectiveZone(p: Progress): ExploreZone {
  const z0 = currentZone(p);
  // làng bị phá: sói tàn quân lảng vảng, vùng quanh làng nguy hiểm hơn
  const z1 = dangerPenalty(p) ? { ...z0, danger: Math.min(3, z0.danger + dangerPenalty(p)) as 1 | 2 | 3 } : z0;
  // Cổ chiếu sáng (Tinh Huỳnh Cổ): vùng hang động bớt một bậc nguy hiểm
  return guUtil(p).light && CAVE_ZONE.test(z1.id) && z1.danger > 1 ? { ...z1, danger: (z1.danger - 1) as 1 | 2 | 3 } : z1;
}

/** Rút một sự kiện theo vùng (dùng để rút trước các lối ở ngã rẽ) */
export function rollEventId(p: Progress, rand: () => number = Math.random): string {
  const zone = effectiveZone(p);
  // chướng ngại vật: đi tới đâu gặp tới đó (đường farm gặp nhiều hơn điểm lớn)
  const obs = obstaclesOf(zone.id, ZONE_ICON[zone.id]);
  if (obs.length && rand() < OBSTACLE_CHANCE[zone.kind]) return obs[Math.floor(rand() * obs.length)].id;
  const util = guUtil(p);
  // Cổ trinh sát: dễ gặp vật liệu, tránh tai nạn
  const findAdd = util.scoutFind + fieldBonus(p).scoutFind; // + sát chiêu ngoài trận (Bách Lý Nhãn)
  const scoutMult = (e: ExploreEventDef) => (e.id === "nhat-vat-lieu" || e.id === "hai-luom" ? 1 + findAdd : BAD.has(e.id) ? 1 - util.scoutAvoid : 1);
  // dấu "Dã Cổ lộ diện" ở địa danh: dễ gặp dã Cổ hơn
  const wildMult = (boonHere(p, Date.now())?.kind === "da-co" ? BOON_WILD_MULT : 1) * (nestHere(p, Date.now()) ? NEST_WILD_MULT : 1);
  return weightedPick(EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank), (e) => zoneEventWeight(zone, e) * scoutMult(e) * (e.id === "co-hoang" ? wildMult : 1) * outingEventMult(p, e.id), rand).id;
}

/** Một lượt thám hiểm (đột biến p). Gọi khi đủ thể lực. forceId: sự kiện đã rút trước (lối người chơi chọn ở ngã rẽ) */
export function exploreTurn(c: Character, p: Progress, sum: ExploreSummary | null, weights: Record<PathId, number>, doLog = true, forceId?: string) {
  const zone = effectiveZone(p);
  const util = guUtil(p);
  p.stamina -= zone.stamina;
  p.totalExplores += 1;
  // đường farm: đếm lượt, đủ thì báo đã vượt (người chơi chốt 2026-12-15)
  p.zoneTurns = (p.zoneTurns ?? 0) + 1;
  if (zone.kind === "duong" && p.zoneTurns === zone.cross) log(p, `Đã vượt qua ${zone.name} — có thể sang đầu bên kia.`);
  if (sum) sum.explores += 1;
  // dấu "Bầy thú lớn" ở địa danh: vật liệu nhiều hơn trong số lượt đầu của khung giờ
  const boon = boonHere(p, Date.now());
  const lootMult = lootBoonLeft(p, Date.now()) > 0 ? BOON_LOOT_MULT : 1;
  if (boon && lootMult > 1) p.boonTurns = { key: boon.key, n: (p.boonTurns.key === boon.key ? p.boonTurns.n : 0) + 1 };
  questOnExplore(p);
  mainQuestEvent(p, { type: "explore", danger: zone.danger });
  const clue = rollClue(p, zone.danger);
  if (clue) { log(p, `${zone.name}: ${clue}`); if (sum) sum.clues = (sum.clues ?? 0) + 1; }

  void c;
  const ev = EVENT_BY_ID[forceId ?? ""] ?? EVENT_BY_ID[rollEventId(p)];
  const say = (m: string) => {
    if (!doLog) return;
    log(p, `${zone.name} · ${ev.name}: ${m}`);
    p.lastExplore = { id: ev.id, at: Date.now(), text: m, tone: BAD.has(ev.id) ? "bad" : "good" };
    keepLog(p, ev.name);
  };

  switch (ev.id) {
    case "yen-binh": if (doLog) p.lastExplore = { id: ev.id, at: Date.now(), text: "", tone: "neutral" }; return; // không ghi nhật ký cho đỡ rối
    case "nhat-vat-lieu": say(gather(p, sum, weights, Math.random, lootMult)); return;
    case "hai-luom": {
      const ids = Object.keys(zone.forage);
      const item = weightedPick(ids, (id) => zone.forage[id]);
      const n = Math.floor(randInt(1, 3) * lootMult + (lootMult > 1 ? Math.random() : 0));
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
      const book = rollBook(p, BOOK_CHANCE_CORPSE);
      // Sưu Hồn Cổ: đọc ký ức còn sót của người chết → manh mối truyền thừa
      let first = true;
      const soul = util.soulClue && Math.random() < util.soulClue ? rollClue(p, zone.danger, () => (first ? ((first = false), 0) : Math.random())) : null;
      if (soul && sum) sum.clues = (sum.clues ?? 0) + 1;
      say(`+${n} nguyên thạch, ${gather(p, sum, weights, Math.random, lootMult)}${book ? `, nhặt được ${ITEMS[book].name}!` : ""}${soul ? ` Sưu Hồn: ${soul}` : ""}`);
      return;
    }
    case "co-hoang": {
      if (!zone.wildGu.length) { say(gather(p, sum, weights, Math.random, lootMult)); return; }
      // tổ dã Cổ: gặp đúng loài của tổ
      const id = nestHere(p, Date.now())?.gu ?? zone.wildGu[randInt(0, zone.wildGu.length - 1)];
      p.gu.push(newGu(id, "hoang", p.rank));
      if (sum) sum.wildGu += 1;
      say(`bắt được ${GU_GAME[id].name}!`);
      return;
    }
    case "truot-doc": { const r = 0.1 + Math.random() * 0.1; hurt(p, r); say(`−${Math.round(r * 100)}% khí huyết`); break; }
    case "mua-rung": tire(p, 15); say("−15 thể lực"); return;
    case "ran-doc": hurt(p, 0.15); tire(p, 10); say("−15% khí huyết, −10 thể lực"); break;
    default: {
      // chướng ngại khi đang tự đi: tự chọn cách vượt ít thiệt nhất, không dừng chờ
      const obs = OBSTACLE_BY_ID[ev.id];
      if (obs && p.autoExplore) {
        const ch = autoObstacleChoice(p, obs);
        const r = applyObstacle(p, obs, ch, Math.random, weights)!;
        if (doLog) {
          log(p, `${zone.name} · ${obs.name}: ${ch.label} — ${r.msg}`);
          p.lastExplore = { id: ev.id, at: Date.now(), text: `${ch.label.replace(/ \(.*\)$/, "")} — ${r.msg}`, tone: r.bad ? "bad" : "neutral" };
          keepLog(p, obs.name);
        }
        settleHp(c, p, `gặp nạn khi vượt ${obs.name.toLowerCase()}`);
        return;
      }
      // sự kiện lựa chọn
      const pending: Progress["pendingEvent"] = { id: ev.id, at: Date.now() };
      if (ev.id === "da-thu") {
        pending.enemyId = pickEnemy(p).id;
        // bẫy đã chín ở đây: thú mồi dụ tới, sa bẫy mất máu
        const trapped = springTrap(p, currentZone(p).id, Date.now());
        if (trapped) { pending.enemyId = trapped; pending.trapped = true; }
        // lang triều / báo động: Điện Lang tràn khắp núi
        if (p.areaKey === areaKeyOf(c) && tideClock(villageOf(c.factionId)).phase !== "binh" && Math.random() < TIDE_WOLF_CHANCE) pending.enemyId = Math.random() < 0.15 ? "dung-dien-lang" : "dien-lang";
        const route = !!ROUTE_AREAS[p.areaKey];
        if (route) pending.mult = ROUTE_BEAST_MULT; // đường thương đội: thú mạnh hơn
        const pk = rollPackSize(pending.enemyId!, route); // Lôi Quan Lang không đi lẻ; ở đường thương đội Ảnh Báo, Phi Hùng cũng đi bầy
        if (pk) pending.pack = pk;
        else if (Math.random() < (route ? ROUTE_KING_CHANCE : KING_CHANCE[zone.danger] ?? 0)) pending.king = true; // thú vương dẫn đàn
        // nguyên tác: thú vương có một hai con dã Cổ cộng sinh trong người (Lôi Quan Lang dẫn bầy cũng vậy)
        if (pending.king || pending.enemyId === PACK_LEADER) { const b = enemyDefOf(pending.enemyId); pending.wildGu = rollWildGu(b.id, pending.pack ? PACK_RANK : b.rank, KING_WILD_GU); }
      }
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
  settleHp(c, p, `ngã xuống khi thám hiểm (${ev.name.toLowerCase()})`);
}

/** Chết khi thám hiểm (đột biến p): hồn phách bị kéo về sơn trại, hồi sinh trong trại như vừa đi bộ về (người chơi chốt 2026-12-18) */
export function deathHome(c: Pick<Character, "factionId" | "regionId">, p: Progress): Progress {
  const home = areaKeyOf(c);
  return Object.assign(p, { areaKey: home, exploreZone: defaultZoneId(home), soloAt: null, travel: null, zoneTurns: 0, zoneFrom: null,
    exploreTimer: 0, resumeExplore: false, villageArrived: true });
}

/** Sau khi mất khí huyết ngoài trận: về 0 → tử vong (hồi sinh ở sơn trại), thấp → trọng thương */
function settleHp(c: Character, p: Progress, cause: string): Progress {
  if (p.hp <= 0) {
    const r = dieAndRevive(p, cause, Math.random, true);
    Object.assign(p, r);
    return deathHome(c, p);
  }
  applyBattleHp(p, p.hp);
  return p;
}

export interface ChoiceResult { progress: Progress; message: string }

/** Người chơi chọn cách xử lý sự kiện đang chờ (bất biến) */
/** `pre`: kết quả trận đã đánh sẵn (chế độ tự thao tác) — dùng thay cho trận tự động */
/**
 * Lựa chọn này có dẫn tới trận đánh tự động không — có thì trả về kẻ địch để giao diện cho xem diễn biến trận,
 * rồi gọi resolveEvent(..., pre = kết quả trận). null: không đánh, hoặc bị chặn trước trận (y như các điều kiện trong resolveEvent).
 */
export function eventBattle(p: Progress, choiceId: string): EnemyDef | null {
  const pe = p.pendingEvent;
  if (!pe || pe.id !== "da-thu" || (choiceId !== "danh" && choiceId !== "thu-phuc")) return null;
  const enemy = encounterEnemy(pe);
  if (choiceId === "thu-phuc") {
    const tame = enslaveCheck(p, enemy, !!pe.king, ENEMIES);
    if (!tame || pe.pack || !tame.ok) return null;
  }
  return enemy;
}

export function resolveEvent(c: Character, p0: Progress, choiceId: string, rand: () => number = Math.random, pre?: BattleResult): ChoiceResult {
  const pe = p0.pendingEvent;
  if (!pe) return { progress: p0, message: "" };
  const ev: ExploreEventDef = EVENT_BY_ID[pe.id];
  let p = cloneGuState({ ...p0, materials: { ...p0.materials }, quests: { ...p0.quests, board: p0.quests.board.map((q) => ({ ...q })) } });
  p.pendingEvent = null;
  let msg = "Không có gì xảy ra.";
  let outcome: NonNullable<Progress["lastExplore"]>["outcome"];

  const obs = OBSTACLE_BY_ID[pe.id];
  const och = obs?.choices.find((x) => x.id === choiceId);
  if (obs && och) {
    const r = applyObstacle(p, obs, och, rand, {} as Record<PathId, number>);
    if (!r) { msg = canUseObstacle(p, och.need) ? "Không có đồ ăn để nộp." : "Không đủ điều kiện cho cách này."; p.pendingEvent = pe; }
    else { msg = r.msg; settleHp(c, p, `gặp nạn khi vượt ${obs.name.toLowerCase()}`); }
  } else switch (`${pe.id}:${choiceId}`) {
    case "da-thu:danh":
    case "da-thu:danh-tay":
    case "da-thu:ne-don":
    case "da-thu:ban-co":
    case "da-thu:thu-phuc": {
      const enemy = encounterEnemy(pe);
      const tame = choiceId === "thu-phuc" ? enslaveCheck(p, enemy, !!pe.king, ENEMIES) : null;
      if (tame && pe.pack) { msg = "Cả bầy vây quanh thủ lĩnh, không thể nô dịch giữa trận."; p.pendingEvent = pe; break; }
      if (tame && !tame.ok) { msg = tame.gu ? "Hồn lực không đủ để nô dịch thêm." : "Không có Nô đạo Cổ hợp với con thú này."; p.pendingEvent = pe; break; }
      const r = pre ?? simulateBattle(c, p, enemy, rand);
      p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
      applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
      p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
      if (r.outcome === "win") {
        applyBattleHp(p, r.hpAfter);
        // bầy: mỗi con đều tính (người chơi chốt 2026-12-18): đầu đàn theo loài của nó, con theo theo loài con theo
        const member = packMember(enemy.id) ?? enemy.id;
        for (const [id, rank] of [[enemy.id, enemy.rank], ...Array.from({ length: pe.pack ?? 0 }, () => [member, enemyDefOf(member).rank])] as [string, number][]) {
          questOnKill(p, id);
          npcOnKill(p, id);
          p.beastLore = { ...p.beastLore, [id]: (p.beastLore[id] ?? 0) + 1 };
          addGoal(p, "thu", id, 1);
          mainQuestEvent(p, { type: "kill", enemyId: id, rank });
        }
        if (tame?.gu && rand() < enslaveChance(tame.gu, enemy, !!pe.king)) {
          addPet(p, enemyDefOf(enemy.id), !!pe.king, tame.gu, `pet-${Date.now().toString(36)}-${Math.floor(rand() * 1e6)}`);
          msg = `Đánh gục rồi nô dịch được ${enemy.name} bằng ${GU_GAME[tame.gu.defId].name}!${movesText(r)}`;
          outcome = "win";
          break;
        }
        // đồ rơi ra chờ người chơi chọn (game/loot.ts); nguyên thạch vào túi ngay
        const got: string[] = [];
        const items: Record<string, number> = {}, mats: Record<string, number> = {}, wild: string[] = [];
        const bump = (box: Record<string, number>, id: string, n: number) => { box[id] = (box[id] ?? 0) + n; };
        if (tideClock(villageOf(c.factionId)).phase !== "binh" && (enemy.id === "dien-lang" || enemy.id === "dung-dien-lang")) {
          const eye = enemy.id === "dien-lang" ? EYE_ITEM : EYE_BOLD_ITEM;
          bump(items, eye, 1); got.push(`${ITEMS[eye].name} ×1`);
        }
        const meat = randInt(1, 2, rand) * (pe.king ? 3 : 1);
        bump(items, "thit-thu", meat); got.push(`Thịt thú ×${meat}`);
        for (const d of BEAST_LOOT[enemy.id] ?? []) if (rand() < Math.min(1, d.chance * (pe.king ? 3 : 1))) { bump(mats, d.id, 1); got.push(`${d.name} ×1`); }
        if (pe.king && enemy.rank >= 3 && rand() < KING_EYE_CHANCE) { bump(mats, "mat-bach-thu-vuong", 1); got.push("Mắt Bách Thú Vương ×1"); }
        // bầy sói: nhặt thêm từ những con Điện Lang bị hạ
        const fromPack: Record<string, number> = {};
        for (let i = 0; i < (pe.pack ?? 0); i++) for (const d of BEAST_LOOT[packMember(enemy.id) ?? enemy.id] ?? []) if (rand() < d.chance * 0.5) fromPack[d.id] = (fromPack[d.id] ?? 0) + 1;
        for (const [id, n] of Object.entries(fromPack)) { bump(mats, id, n); got.push(`${lootName(id)} ×${n}`); }
        // thú chết, dã Cổ ký sinh bay tán loạn — nhanh tay thì bắt được một con (chưa luyện hóa)
        if (pe.wildGu?.length && rand() < WILD_GU_CAPTURE) {
          const id = pe.wildGu[Math.floor(rand() * pe.wildGu.length)];
          wild.push(id);
          got.push(`dã Cổ ${GU_GAME[id].name}`);
        }
        dropLoot(p, `Hạ ${enemy.name}`, { items, materials: mats, gu: wild });
        // nguyên tác: thú không mang nguyên thạch (nguyên thạch đào từ mỏ) → thú vương không rơi nguyên thạch (người chơi chốt 2026-12-20)
        msg = `${tame ? "Thu phục thất bại, đành hạ" : "Hạ"} ${enemy.name} (khí huyết ${r.startHp} → ${r.hpAfter}). Rơi: ${got.join(", ")} — chọn món muốn lấy.${movesText(r)}`;
        outcome = "win";
      } else if (r.outcome === "death") {
        p = deathHome(c, dieAndRevive(p, `bị ${enemy.name} giết`, rand, true));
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
      const enemy = encounterEnemy(pe);
      const chance = escapeChance(playerFighter(c, p).speed, enemy.speed);
      if (rand() < chance) { msg = `Thoát khỏi ${enemy.name}.`; outcome = "escape"; }
      else {
        outcome = "caught";
        const me = playerFighter(c, p);
        const dmg = resolveHit({ base: enemy.atk, def: me.def, attackerRank: enemy.rank, defenderRank: p.rank, critChance: 0, atkSpeed: enemy.speed, defSpeed: 0 }, () => 0.5).damage;
        p.hp = Math.max(0, p.hp - dmg);
        tire(p, 10);
        msg = `Bỏ chạy thất bại, trúng một đòn −${dmg} khí huyết, −10 thể lực.`;
        settleHp(c, p, `bị ${enemy.name} đuổi kịp`);
      }
      break;
    }
    case "to-ong:lay":
      addMat(p, null, BEE_HIVE.id, 1);
      if (rand() < 0.5) { hurt(p, 0.2); msg = `Lấy được ${BEE_HIVE.name} nhưng bị ong đốt −20% khí huyết.`; settleHp(c, p, "bị bầy ong Cuồng Châm đốt"); }
      else msg = `Lấy được ${BEE_HIVE.name}.`;
      break;
    case "hang-toi:vao": {
      const r = rand();
      if (r < 0.6) {
        const n = randInt(2, 5, rand) * p.rank;
        p.nguyenThach += n;
        const w = {} as Record<PathId, number>; // trọng số đều
        const book = rollBook(p, BOOK_CHANCE_CAVE, rand);
        msg = `Trong hang có di vật: +${n} nguyên thạch, ${gather(p, null, w, rand)}, ${gather(p, null, w, rand)}${book ? `, và ${ITEMS[book].name}` : ""}.`;
      } else if (r < 0.85) { tire(p, 20); msg = "Lạc đường trong hang, −20 thể lực."; }
      else { hurt(p, 0.3); msg = "Dính bẫy đá, −30% khí huyết."; settleHp(c, p, "dính bẫy trong hang tối"); }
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
    case "co-su-chi-duong:bat-chuyen":
      if (!pe.hint) { msg = "Người ấy lắc đầu, chẳng biết gì thêm."; break; }
      p.soloHint = { ...pe.hint, t: Date.now() };
      msg = `Người ấy chỉ cho một vùng gần ${ZONE_BY_ID[pe.hint.id]?.name ?? "đây"}, đã đánh dấu trên bản đồ.`;
      break;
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
      else { hurt(p, 0.15); msg = "Bị bầy khỉ phát hiện, −15% khí huyết."; settleHp(c, p, "bị bầy khỉ đánh"); }
      break;
    case "tan-tu:nop": {
      const n = tollOf(p);
      p.nguyenThach -= n;
      msg = `Nộp ${n} nguyên thạch lộ phí.`;
      break;
    }
    case "tan-tu:chay":
      if (rand() < 0.5) msg = "Chạy thoát khỏi tán tu.";
      else { hurt(p, 0.4); msg = "Trúng đòn của tán tu khi bỏ chạy, −40% khí huyết."; settleHp(c, p, "bị tán tu đánh lén"); }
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
    keepLog(p, ev.name);
  }
  return { progress: p, message: msg };
}

/** " Sát chiêu: A ×2 (1 thất bại)." cho nhật ký thám hiểm */
function movesText(r: { moveUses: Record<string, { ok: number; fail: number }> }) {
  const parts = Object.entries(r.moveUses).map(([id, u]) => `${MOVE_BY_ID[id]?.name ?? id} ×${u.ok + u.fail}${u.fail ? ` (${u.fail} thất bại)` : ""}`);
  return parts.length ? ` Sát chiêu: ${parts.join(", ")}.` : "";
}

/** Lộ phí nộp cho tán tu chặn đường: 20% nguyên thạch mang theo, tối đa 30 × chuyển */
export const tollOf = (p: Progress) => Math.min(Math.floor(p.nguyenThach * 0.2), 30 * p.rank);

/** Có dùng được lựa chọn cần Cổ / sức này không */
export function canUseObstacle(p: Progress, need: ObstacleNeed | undefined): boolean {
  if (!need) return true;
  const u = guUtil(p);
  if (need === "light") return u.light;
  if (need === "scout") return u.scoutFind > 0;
  return bodyOf(p).str + permaStrength(p) >= OBSTACLE_STR;
}

/** Thiệt hại kỳ vọng của một lựa chọn (để tự đi chọn): 1 điểm = 1 thể lực; 1% khí huyết = 1,5; 1 lượt = 6 (game đặt) */
const effectCost = (e: ObstacleEffect | undefined) => !e ? 0 : (e.stamina ?? 0) + (e.hpPct ?? 0) * 150 - (e.turns ?? 0) * 6 + (e.food ?? 0) * 5;
const choiceCost = (ch: ObstacleChoice) => effectCost(ch.cost) + (ch.risk ? ch.risk.chance * effectCost(ch.risk.hit) : 0);

/** Tự đi: chọn cách vượt dùng được, ít thiệt nhất */
export function autoObstacleChoice(p: Progress, o: ObstacleDef): ObstacleChoice {
  const usable = o.choices.filter((ch) => canUseObstacle(p, ch.need) && !(ch.cost?.food && !cheapestFood(p)));
  return usable.reduce((a, b) => (choiceCost(b) < choiceCost(a) ? b : a), usable[0] ?? o.choices[o.choices.length - 1]);
}

const cheapestFood = (p: Progress) => Object.values(ITEMS).filter((i) => i.heal && (p.items[i.id] ?? 0) > 0).sort((a, b) => a.price - b.price)[0];

/** Áp một hiệu ứng chướng ngại (đột biến p), trả lời kể phần vật phẩm */
function applyEffect(p: Progress, e: ObstacleEffect, rand: () => number, weights: Record<PathId, number>): string {
  const bits: string[] = [];
  if (e.stamina) tire(p, e.stamina);
  if (e.hpPct) hurt(p, e.hpPct);
  if (e.turns) p.zoneTurns = Math.max(0, (p.zoneTurns ?? 0) + e.turns);
  if (e.food) { const f = cheapestFood(p)!; p.items[f.id] -= 1; bits.push(`mất ${f.name} ×1`); }
  if (e.loot) bits.push(gather(p, null, weights, rand));
  return bits.join(", ");
}

/** Vượt chướng ngại bằng lựa chọn `ch` (đột biến p). null: không đủ điều kiện (thiếu Cổ / sức / đồ ăn) */
export function applyObstacle(p: Progress, o: ObstacleDef, ch: ObstacleChoice, rand: () => number = Math.random, weights: Record<PathId, number> = {} as Record<PathId, number>): { msg: string; bad: boolean } | null {
  if (!canUseObstacle(p, ch.need) || (ch.cost?.food && !cheapestFood(p))) return null;
  void o;
  const extra = ch.cost ? applyEffect(p, ch.cost, rand, weights) : "";
  const hit = !!ch.risk && rand() < ch.risk.chance;
  const extra2 = hit ? applyEffect(p, ch.risk!.hit, rand, weights) : "";
  const msg = (hit ? ch.bad ?? ch.ok : ch.ok) + [extra, extra2].filter(Boolean).map((x) => ` (${x})`).join("");
  return { msg, bad: hit };
}

export const BOOK_CHANCE_CORPSE = 0.1; // thi thể Cổ Sư mang chiêu thư (game)
export const BOOK_CHANCE_CAVE = 0.06;   // di vật trong hang tối
/** Thử rơi một chiêu thư hợp cảnh giới (chiêu rẻ dễ gặp hơn); thêm vào túi, trả id hoặc null */
function rollBook(p: Progress, chance: number, rand: () => number = Math.random) {
  if (rand() >= chance) return null;
  const pool = KILLER_MOVES.filter((m) => m.bookPrice && m.minRank <= p.rank + 1);
  if (!pool.length) return null;
  const m = weightedPick(pool, (x) => 1000 / x.bookPrice!, rand);
  const id = bookId(m.id);
  p.items[id] = (p.items[id] ?? 0) + 1;
  return id;
}

const enemyDefOf = (id?: string) => ENEMIES.find((e) => e.id === id) ?? ENEMIES[0];
/** Dã thú đang gặp (có tính thú vương) */
export function encounterEnemy(pe: { enemyId?: string; king?: boolean; pack?: number; wildGu?: string[]; mult?: number; trapped?: boolean }): EnemyDef {
  // bầy: loài có thủ lĩnh riêng (data/packs) theo bảng đó; loài khác là bầy cùng loài, giữ chuyển của loài (bầy trên bản đồ riêng)
  const one = enemyDefOf(pe.enemyId);
  const e = routeScale(pe.pack ? (PACKS[one.id] ? packEnemy(pe.pack, pe.enemyId) : groupEnemy(one, one, pe.pack, one.rank)) : beastStats(one, !!pe.king), pe.mult ?? 1);
  return { ...e, hp: pe.trapped ? Math.round(e.hp * (1 - TRAP_HP_CUT)) : e.hp, wildGu: pe.wildGu };
}

export const pendingDef = (p: Progress) => (p.pendingEvent ? EVENT_BY_ID[p.pendingEvent.id] : null);
export { lootName, maxStaminaOf };

/** Chọn vùng thám hiểm (bất biến). Không đổi khi đang có sự kiện chờ hoặc chưa đủ cảnh giới. */
/** Đang ở vùng đi xa (theo thương đội) hay vùng nhà */
export const awayFromHome = (c: Character, p: Progress) => p.areaKey !== areaKeyOf(c);

/**
 * Vào sơn trại nhà mình (gia tộc, nhà, chợ…): người chơi chốt 2026-12-16 — không về nhà từ bất cứ đâu,
 * chỉ khi đang đứng ở nơi xuất phát (vùng đầu của khu nhà, vd. Cổng sơn trại) và không đang đi đường. null = vào được
 */
export function villageBlock(c: Character, p: Progress): string | null {
  const home = areaKeyOf(c), start = defaultZoneId(home);
  if (p.travel) return "Đang đi đường.";
  if (p.areaKey === home && p.exploreZone === start) return null;
  return `Phải về tới ${zoneOf(home, start).name} mới vào được sơn trại.`;
}

/** Lý do chưa đi / về được (null = được) */
export function travelBlock(c: Character, p: Progress, dest: string): string | null {
  const home = areaKeyOf(c);
  if (dest === p.areaKey) return "Đang ở đây rồi.";
  const isKnown = dest === home || !!ROUTE_AREAS[dest] || (dest !== SITE_AREA && !!EXPLORE_ZONES[dest]);
  if (!isKnown) return "Không có đường tới nơi này.";
  const destRegion = areaRegion(dest, c.regionId);
  if (dest !== home && destRegion !== c.regionId && p.rank < REGION_GATE_RANK) {
    return `Vực bích ngăn đường sang ${REGIONS[destRegion].name}: cần đạt ${REGION_GATE_RANK} chuyển.`;
  }
  if (dest !== home && ROUTE_AREAS[dest] && p.rank < ROUTE_AREAS[dest].minRank) return `Cần đạt ${ROUTE_AREAS[dest].minRank} chuyển.`;
  if (p.travel) return "Đang đi đường.";
  if (p.activity === "tham-hiem" || p.pendingEvent) return "Đang thám hiểm — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  if (p.stamina < TRAVEL_STAMINA) return `Cần ${TRAVEL_STAMINA} thể lực.`;
  return null;
}

/** Theo thương đội đi xa / trở về vùng nhà */
export function travelTo(c: Character, p: Progress, dest: string): Progress {
  if (travelBlock(c, p, dest)) return p;
  const destName = ROUTE_AREAS[dest]?.name ?? LOCAL_AREAS.find((a) => a.id === dest)?.name ?? REGIONS[dest as keyof typeof REGIONS]?.name ?? dest;
  // đi đường tốn thời gian thật (2026-12-16): TRAVEL_STAMINA phút, tới nơi do vòng tick lo (journey.ts)
  const next: Progress = {
    ...p, activity: "di-duong", refiningUid: null, exploreTimer: 0, resumeExplore: false, stamina: p.stamina - TRAVEL_STAMINA, log: [...p.log],
    travel: {
      mode: "bo", path: [p.exploreZone, defaultZoneId(dest)], areas: [p.areaKey, dest], legSec: [TRAVEL_STAMINA * TRAVEL_SEC_PER_STAMINA], legCost: [TRAVEL_STAMINA],
      partial: false, event: false, t: 0, back: "nghi",
    },
  };
  log(next, dest === areaKeyOf(c) ? "Theo thương đội trở về núi nhà." : `Theo thương đội lên đường: ${destName}.`);
  return next;
}
