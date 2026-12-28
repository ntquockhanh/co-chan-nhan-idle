/**
 * Tu luyện theo nguyên tác Cổ Chân Nhân:
 *  - Chân nguyên tự hồi theo thời gian; tư chất (% không khiếu) càng cao, hồi càng nhanh.
 *  - Tu luyện = TIÊU chân nguyên để ôn dưỡng khiếu bích. Ôn dưỡng đủ → khiếu bích vỡ → lên tiểu cảnh giới.
 *  - Nguyên thạch: hấp thu để bổ sung chân nguyên (cần tập trung → chỉ khi không chiến đấu).
 *  - Đỉnh phong: dồn chân nguyên xung kích tinh bích; vết nứt tự lành dần, nên chân nguyên
 *    nạp vào phải nhanh hơn tốc độ lành mới đột phá được đại cảnh giới.
 *  - Mỗi lúc chỉ làm MỘT hoạt động: tu luyện / thám hiểm / nghỉ ngơi.
 */
import { newLairState } from "./lair";
import { newKvState } from "./khuyenVuong";
import { newTvState } from "./tinVuong";
import { newBvState } from "./baoVuong";
import { tickSpring } from "./linhTuyen";
import { newPathState } from "./paths";
import { newHome } from "./home";
import { newPartyLocal, newTideLocal } from "./tidePenalty";
import { newClanState } from "./contrib";
import { newSecretState, springMult, tickWellspring } from "./spring";
import { newLectureState, tickLecture } from "./academyLecture";
import { newTrainingState, tickTraining } from "./training";
import { dailyCultivate } from "./daily";
import { newPvpLocal } from "./pvp";
import { newNpcState } from "./npcs";
import { newArenaState } from "./arena";
import { newHallState } from "./greatHall";
import { maxTamLuc, tickPets } from "./noDao";
import { ENEMIES } from "../combat/battle";
import { cloneMoves, newMoveState, tickDeduce } from "./killerMoves";
import { factionById } from "../data/factions";
import { PATH_IDS, type PathId } from "../data/paths";
import {
  MAX_MORTAL_RANK, STAGES, WALLS, crackRequired, essenceCapacity, wallRequired,
} from "../data/realms";
import { REGIONS } from "../data/regions";
import { grantVitalRecipe, guBonus, tickGu } from "./guSystem";
import { EXPLORE_INTERVAL, EXPLORE_STAMINA, zoneStamina, type ExploreSummary } from "./explore";
import { atFork, autoForkIndex, ensureForks, scoutSight, takeFork } from "./exploreForks";
import { settleOuting } from "./outing";
import { tickJourney } from "./journey";
import { GOAL_EVENT, outingHere } from "./outingRules";
import { areaKeyOf, defaultZoneId } from "../data/exploreZones";
import { newQuestState, questTick } from "./questBoard";
import { DEFAULT_RECIPES, pruneBought, settleAuctions, settleListings } from "./trade";
export { EXPLORE_INTERVAL, EXPLORE_STAMINA };
import type { Activity, Character, Progress } from "./types";
import { INJURED_CULTIVATE_MULT, maxHpOf, maxStaminaOf, rollBody, tickStamina, tickVitality } from "./vitality";
import { regenPenalty, stipendPenalty } from "./tidePenalty";

// ── Hằng số cân bằng (chỉnh ở đây) ──
export const REGEN_FULL_SECONDS = 120;   // chân nguyên tự hồi đầy trong ~2 phút
export const NURTURE_FULL_SECONDS = 40;  // ôn dưỡng tối đa: tiêu hết 1 không khiếu trong ~40 giây
export const STONE_ESSENCE = 50;         // 1 viên nguyên thạch = 50 chân nguyên
export const CRACK_HEAL_RATIO = 0.5;     // vết nứt tự lành bằng 50% tốc độ hồi chân nguyên
export const STIPEND_INTERVAL = 60;      // bổng lộc phe phái mỗi 60 giây
export const OFFLINE_CAP = 8 * 3600;     // tối đa 8 giờ tiến trình offline
const LOG_MAX = 40;

export const ACTIVITY_LABEL: Record<Activity, string> = {
  "tu-luyen": "Bế quan tu luyện",
  "tham-hiem": "Thám hiểm",
  "nghi": "Nghỉ ngơi",
  "luyen-hoa": "Luyện hóa Cổ",
  "suy-dien": "Suy diễn sát chiêu",
  "nghe-giang": "Nghe giảng ở học đường",
  "di-duong": "Đi đường",
  "ren-luyen": "Rèn luyện",
};

export const capacityOf = (c: Character, p: Progress) => essenceCapacity(c.aptitude.percent, p.rank);
/** Tốc độ hồi ∝ %² (dung lượng đã ∝ % × hệ số %/50) → Bính 50% như cũ; Giáp ~4×, Đinh ~0.4× tốc độ Bính */
export const regenOf = (c: Character, p: Progress) =>
  (capacityOf(c, p) / REGEN_FULL_SECONDS) * (c.aptitude.percent / 50);
export const nurtureMaxOf = (c: Character, p: Progress) => capacityOf(c, p) / NURTURE_FULL_SECONDS;
/** Tốc độ ôn dưỡng khi tu luyện, có tính Cổ tu luyện (Tửu Trùng…) */
export const cultivateRateOf = (c: Character, p: Progress) =>
  nurtureMaxOf(c, p) * (1 + guBonus(p).nurture) * (p.injured ? INJURED_CULTIVATE_MULT : 1) * springMult(p);
export const crackHealOf = (c: Character, p: Progress) => regenOf(c, p) * CRACK_HEAL_RATIO;
/** Đã ôn dưỡng xong tinh bích đỉnh phong → đang ở giai đoạn xung kích đại cảnh giới */
export const isAtPeak = (p: Progress) =>
  p.stage === STAGES.length - 1 && p.tuVi >= wallRequired(p.rank, p.stage);
export const isMaxed = (p: Progress) => p.rank >= MAX_MORTAL_RANK && isAtPeak(p);
/** Vì sao chưa ngồi bế quan được (null = được). Không xét đang đứng đâu: ở nhà, trong trại hay ngoài bản đồ đều được (người chơi chốt 2026-12-28) */
export function cultivateBlock(p: Progress): string | null {
  if (isMaxed(p)) return "Đã tới cực hạn phàm nhân";
  if (p.pendingEvent) return "Đang gặp chuyện, xử lý xong đã";
  if (p.travel) return "Đang đi đường, dừng chân rồi hãy bế quan";
  return p.chanNguyen < 1 ? "Chờ hồi chân nguyên…" : null;
}

export function newProgress(c: Character): Progress {
  const p: Progress = {
    rank: 1, stage: 0, tuVi: 0, crack: 0, chanNguyen: 0, nguyenThach: 0, materials: {},
    activity: "nghi",
    exploreTimer: 0, stipendTimer: 0, totalExplores: 0, log: [], exploreLog: [],
    gu: [], items: {}, refiningUid: null, autoFeed: true,
    hp: 0, injured: false, healTimer: 0, deathCount: 0, lastDeath: null,
    stamina: 0, autoExplore: true, autoFight: false, resumeExplore: false, pendingEvent: null, lootDrop: null, exploreForks: null, exploreMode: "tranh", quests: newQuestState(1, areaKeyOf(c)),
    trade: { bought: {}, bids: {}, auctionSession: null, sold: {}, listings: [] }, knownRecipes: [...DEFAULT_RECIPES],
    areaKey: areaKeyOf(c), exploreZone: defaultZoneId(areaKeyOf(c)), visitedZones: [defaultZoneId(areaKeyOf(c))], zoneTurns: 0, zoneFrom: null, track: null, travel: null, villageArrived: false, outing: null, traps: [], beastLore: {}, spawnClaims: [], soloAt: null, soloBeasts: [], soloSeen: [], soloHint: null, boonTurns: { key: "", n: 0 },
    mainQuest: { step: 0, counts: [], seen: false }, seenHelp: [], giftsGot: [], rocks: [], denOffer: null,
    moves: newMoveState(),
    paths: newPathState(),
    pets: [],
    tamLuc: 0,
    body: rollBody(),
    home: newHome(),
    inherit: { list: [] },
    party: newPartyLocal(),
    tide: newTideLocal(),
    clan: newClanState(),
    secret: newSecretState(),
    lecture: newLectureState(),
    arena: newArenaState(),
    hall: newHallState(),
    strength: {},
    training: newTrainingState(),
    daily: null,
    align: "chinh",
    maTam: 0,
    pvp: newPvpLocal(),
    npc: newNpcState(),
    lair: newLairState(),
    khuyenVuong: newKvState(),
    tinVuong: newTvState(),
    baoVuong: newBvState(),
    linhTuyen: null,
    recipeGaps: {},
    soulWound: null,
  };
  p.stamina = maxStaminaOf(p);
  p.tamLuc = maxTamLuc(p);
  p.chanNguyen = capacityOf(c, p);
  p.hp = maxHpOf(p);
  return p;
}

/** Trọng số tìm tài nguyên của từng lưu phái: theo vực × bonus phe phái */
export function resourceWeights(c: Character): Record<PathId, number> {
  const region = REGIONS[c.regionId];
  const faction = factionById(c.factionId);
  const out = {} as Record<PathId, number>;
  for (const id of PATH_IDS) {
    let w = region.resourceWeights[id] ?? 1;
    if (faction?.paths.includes(id)) w *= 1 + faction.bonus.resourceFindRate;
    out[id] = w;
  }
  return out;
}

function pushLog(p: Progress, msg: string) {
  p.log.unshift(msg);
  if (p.log.length > LOG_MAX) p.log.length = LOG_MAX;
}

export interface TickSummary extends ExploreSummary {
  nurtured: number;     // chân nguyên đã ôn dưỡng / xung kích
  stagesGained: number;
  ranksGained: number;
}
export const emptySummary = (): TickSummary => ({
  nurtured: 0, nguyenThach: 0, explores: 0, materials: {}, stagesGained: 0, ranksGained: 0,
  items: {}, wildGu: 0, pendingEvent: null,
});

/** Hấp thu 1 viên nguyên thạch (dùng cho nút bấm tay). Trả về Progress mới. */
export function absorbStone(c: Character, p: Progress): Progress {
  const cap = capacityOf(c, p);
  if (p.nguyenThach < 1 || p.chanNguyen >= cap) return p;
  return { ...p, nguyenThach: p.nguyenThach - 1, chanNguyen: Math.min(cap, p.chanNguyen + STONE_ESSENCE) };
}

/** Một bước mô phỏng (đột biến `p`). Dùng chung cho vòng lặp online và offline.
 *  `offline`: không tăng tu vi (người chơi bỏ tu luyện offline 2026-12-28), không nhận bổng lộc. */
export function tickMut(c: Character, p: Progress, dt: number, sum: TickSummary, log = true, offline = false) {
  const cap = capacityOf(c, p);

  // 1. Chân nguyên tự hồi (mọi hoạt động)
  p.chanNguyen = Math.min(cap, p.chanNguyen + regenOf(c, p) * regenPenalty(p) * springMult(p) * dt);
  tickWellspring(p, dt);
  tickLecture(p, dt);
  tickTraining(p, dt);

  // 2. Hoạt động hiện tại
  if (p.activity === "tu-luyen" && !offline) {
    if (!isMaxed(p)) {
      // 2b. Tiêu chân nguyên ôn dưỡng khiếu bích (hoặc xung kích nếu đã ở đỉnh phong); Cổ tu luyện tăng tốc
      const use = Math.min(cultivateRateOf(c, p) * dt, p.chanNguyen);
      dailyCultivate(p, dt);
      p.chanNguyen -= use;
      sum.nurtured += use;

      if (!isAtPeak(p)) {
        p.tuVi += use;
        let req = wallRequired(p.rank, p.stage);
        while (p.tuVi >= req && p.stage < STAGES.length - 1) {
          p.tuVi -= req;
          p.stage += 1;
          sum.stagesGained += 1;
          if (log) pushLog(p, `${WALLS[p.stage - 1]} vỡ vụn, ${WALLS[p.stage]} hiện ra — Chuyển ${p.rank} ${STAGES[p.stage]}.`);
          req = wallRequired(p.rank, p.stage);
        }
        if (p.stage === STAGES.length - 1 && p.tuVi >= req) {
          p.crack = Math.max(0, p.tuVi - req); // phần dư dồn sang xung kích
          p.tuVi = req;
          if (log) pushLog(p, p.rank < MAX_MORTAL_RANK
            ? `Tinh bích đã ôn dưỡng viên mãn. Bắt đầu xung kích đại cảnh giới.`
            : `Đã tới cực hạn Cổ Sư phàm nhân.`);
        }
      } else {
        // xung kích: vết nứt tăng theo chân nguyên dồn vào, nhưng tự lành dần
        p.crack = Math.max(0, p.crack + use - crackHealOf(c, p) * dt);
        if (p.crack >= crackRequired(p.rank)) {
          p.rank += 1;
          p.stage = 0;
          p.tuVi = 0;
          p.crack = 0;
          sum.ranksGained += 1;
          if (log) pushLog(p, `Tinh bích vỡ tan! Đột phá thành Cổ Sư chuyển ${p.rank}.`);
          grantVitalRecipe(p, log);
        }
      }
      // 2c. Cạn chân nguyên thì ngồi tiếp, ôn dưỡng bằng chân nguyên tự hồi (nhịp như nghỉ đầy rồi bế quan lại, khỏi phải bấm)
    } else {
      // Đã đạt cực hạn phàm nhân → kết thúc tu luyện
      p.activity = "nghi";
      if (log) pushLog(p, "Đã đạt cực hạn Cổ Sư phàm nhân — kết thúc tu luyện.");
    }
  } else {
    // không tu luyện → vết nứt tự lành
    if (p.crack > 0) p.crack = Math.max(0, p.crack - crackHealOf(c, p) * dt);
  }

  // đi đường: đủ giờ thì tới nơi (có thể gặp biến cố ở chặng cuối)
  if (p.travel) tickJourney(c, p, dt, resourceWeights(c), log);

  // chuyến đi có mục tiêu: đổi chỗ thì bỏ; xong sự kiện ở chặng cuối thì kết thúc chuyến
  if (p.outing && !outingHere(p)) p.outing = null;
  settleOuting(p);
  if (p.activity === "tham-hiem" && !p.pendingEvent && !p.lootDrop) {
    // Kiểm tra cạn thể lực ngay lập tức, tránh đếm ngược vô nghĩa rồi mới dừng
    if (!stopIfExhausted(p, log)) {
      // Thám hiểm: mỗi lượt tiêu thể lực, rút một sự kiện ngẫu nhiên (không phát nguyên thạch trực tiếp)
      p.exploreTimer += dt;
      const weights = resourceWeights(c);
      while (p.exploreTimer >= EXPLORE_INTERVAL && p.activity === "tham-hiem" && !p.pendingEvent && !p.lootDrop) {
        if (stopIfExhausted(p, log)) break;
        // tắt tự đi: đứng ở ngã rẽ chờ người chơi chọn lối (chooseFork)
        if (!p.autoExplore) { p.exploreTimer = EXPLORE_INTERVAL; ensureForks(p); break; }
        p.exploreTimer -= EXPLORE_INTERVAL;
        const step = ensureForks(p).steps[0];
        const o = outingHere(p);
        takeFork(c, p, autoForkIndex(step, scoutSight(p), p.exploreMode, Math.random, o && !o.done ? GOAL_EVENT[o.goal.kind] : undefined), sum, weights, log);
        if (stopIfExhausted(p, log)) break;
      }
    }
  }

  // 2b'. Suy diễn sát chiêu; thú nô dịch đói dần, hồi máu
  tickDeduce(c, p, dt, log);
  tickPets(p, dt, ENEMIES, log);

  // 2c. Hệ Cổ: luyện hóa, độ no, độ bền
  tickGu(p, dt, { nurtureMax: nurtureMaxOf(c, p), log });

  // 2d. Khí huyết: hồi theo hoạt động, lành thương, Cổ trị liệu mọc lá; thể lực
  tickVitality(p, dt, log);
  tickStamina(p, dt, log);

  // 3. Bổng lộc phe phái (chỉ khi online)
  if (!offline) p.stipendTimer += dt;
  while (p.stipendTimer >= STIPEND_INTERVAL) {
    p.stipendTimer -= STIPEND_INTERVAL;
    const pay = (p.align ?? "chinh") === "chinh" ? p.rank * stipendPenalty(p) : 0; // rời gia tộc thì hết bổng lộc
    p.nguyenThach += pay;
    sum.nguyenThach += pay;
  }
  // 4. Suối linh (Tuyền Noãn Cổ)
  sum.nguyenThach += tickSpring(p, dt);
}

export const clone = (p: Progress): Progress => ({
  ...p, traps: [...(p.traps ?? [])], materials: { ...p.materials }, log: [...p.log], gu: (p.gu ?? []).map((g) => ({ ...g })), items: { ...(p.items ?? {}) },
  quests: { ...p.quests, board: p.quests.board.map((q) => ({ ...q })) },
  trade: { ...p.trade, bought: { ...p.trade.bought }, bids: { ...p.trade.bids } },
  knownRecipes: [...p.knownRecipes],
  moves: cloneMoves(p.moves),
  paths: { ...p.paths, realm: { ...p.paths.realm }, xp: { ...(p.paths.xp ?? {}) } },
  pets: (p.pets ?? []).map((x) => ({ ...x, gu: { ...x.gu } })),
  body: { ...p.body },
  home: { ...p.home, items: { ...p.home.items }, materials: { ...p.home.materials }, garden: p.home.garden ? [...p.home.garden] : undefined },
});

/** Dừng thám hiểm ngay khi cạn thể lực: bật tự đi thì tạm nghỉ chờ hồi đầy, thủ công thì dừng hẳn về bản đồ */
function stopIfExhausted(p: Progress, log: boolean): boolean {
  if (p.activity !== "tham-hiem" || p.pendingEvent || p.lootDrop || p.outing?.done) return false;
  if (p.stamina >= zoneStamina(p)) return false;
  p.exploreTimer = 0;
  p.activity = "nghi";
  p.resumeExplore = p.autoExplore;
  if (log) pushLog(p, p.autoExplore ? "Thể lực cạn — tạm nghỉ hồi phục, hồi đầy sẽ tự đi tiếp." : "Thể lực cạn — đã dừng thám hiểm để nghỉ ngơi.");
  return true;
}

/** Người chơi chọn lối i ở ngã rẽ (bất biến) */
export function chooseFork(c: Character, p0: Progress, i: number): Progress {
  if (!atFork(p0) || p0.stamina < zoneStamina(p0)) return p0;
  const p = clone(p0);
  p.exploreTimer = 0;
  takeFork(c, p, i, null, resourceWeights(c));
  stopIfExhausted(p, true);
  return p;
}

/** Bước online: trả về Progress mới (bất biến cho React) */
export function tick(c: Character, p: Progress, dt: number): Progress {
  const next = clone(p);
  tickMut(c, next, dt, emptySummary());
  questTick(next);
  settleAuctions(next);
  settleListings(next);
  pruneBought(next);
  return next;
}

/** Tiến trình offline: mô phỏng theo bước 1 giây, tối đa OFFLINE_CAP. Vắng mặt không tăng tu vi (người chơi chốt 2026-12-28):
 *  chân nguyên, thể lực, rèn luyện, suy diễn, đi đường, suối linh vẫn chạy; việc khác (thám hiểm, luyện hóa…) dừng thành nghỉ.
 *  Đang bế quan thì lúc vắng tính là nghỉ (hồi sức như nghỉ, không hao giờ nguyên tuyền), mở lại thì ngồi tiếp chỗ cũ. */
export function simulateOffline(c: Character, p: Progress, seconds: number) {
  const total = Math.min(Math.max(0, Math.floor(seconds)), OFFLINE_CAP);
  const next = clone(p);
  const sum = emptySummary();
  const seated = next.activity === "tu-luyen", spring = next.secret.spring;
  if (seated) next.activity = "nghi";
  for (let i = 0; i < total; i++) {
    if (next.activity !== "suy-dien" && next.activity !== "ren-luyen" && next.activity !== "nghi" && !next.travel) {
      next.activity = "nghi";
      next.refiningUid = null;
      next.exploreTimer = 0;
      next.resumeExplore = false;
    }
    tickMut(c, next, 1, sum, false, true);
  }
  if (seated) { next.activity = "tu-luyen"; next.secret = { ...next.secret, spring }; }
  questTick(next);
  settleAuctions(next);
  settleListings(next);
  pruneBought(next);
  if (total > 0) {
    const parts = [`Vắng mặt ${formatDuration(total)}, không tăng tu vi`];
    if (sum.nguyenThach) parts.push(`+${sum.nguyenThach} nguyên thạch`);
    if (sum.explores) parts.push(`thám hiểm ${sum.explores} lượt`);
    if (sum.pendingEvent) parts.push("gặp sự kiện đang chờ quyết định");
    pushLog(next, parts.join(", ") + ".");
  }
  return { progress: next, summary: sum, seconds: total };
}

export function setActivity(p: Progress, a: Activity): Progress {
  if (p.activity === a || p.travel) return p; // đang đi đường: dừng chân trước đã
  if (a === "tham-hiem" && (p.injured || p.stamina < zoneStamina(p))) return p; // trọng thương / kiệt sức
  if (a === "tu-luyen" && p.pendingEvent) return p; // gặp thú thì phải xử lý, không ngồi xuống bế quan để né
  const next = clone(p);
  next.activity = a;
  next.exploreTimer = 0;
  next.resumeExplore = false;
  if (a !== "luyen-hoa") next.refiningUid = null;
  if (a !== "suy-dien" && next.moves.deduce) { next.moves = { ...next.moves, deduce: null }; pushLog(next, "Bỏ dở suy diễn sát chiêu."); }
  if (a === "suy-dien" && !next.moves.deduce) return p; // chỉ vào suy diễn qua startDeduce
  pushLog(next, a === "tu-luyen" ? "Bế quan tu luyện." : p.activity === "tu-luyen" ? `Xuất quan, chuyển sang ${ACTIVITY_LABEL[a].toLowerCase()}.` : `Chuyển sang ${ACTIVITY_LABEL[a].toLowerCase()}.`);
  return next;
}

export function formatDuration(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  if (h) return `${h} giờ ${m} phút`;
  if (m) return `${m} phút ${sec} giây`;
  return `${sec} giây`;
}
