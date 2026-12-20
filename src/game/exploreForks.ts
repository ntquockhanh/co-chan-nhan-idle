/**
 * Ngã rẽ khi thám hiểm (người chơi chốt 2026-12-14): mỗi bước có 2–3 lối, mỗi lối dẫn tới một sự kiện đã rút trước.
 * Không có Cổ điều tra thì mọi lối đều úp (chọn mù); có thì thấy trước 1 bước (nhị chuyển) hoặc 2 bước (tam chuyển trở lên).
 * Tự đi: không có Cổ điều tra thì chọn bừa; có thì chọn theo chế độ tránh chiến / tìm dã thú.
 * Game: ngã rẽ, số lối, tầm nhìn theo chuyển và bảng điểm tự chọn là tự chế.
 */
import { GU_GAME } from "../data/guGame";
import { fieldBonus } from "./killerMoves";
import { OBSTACLE_BY_ID, OBSTACLE_FORK_SCORE } from "../data/obstacles";
import { EXPLORE_INTERVAL, currentZone, exploreTurn, log, pickEnemy, rollEventId, type ExploreSummary } from "./explore";
import { ENEMIES } from "../combat/battle";
import { KING_WILD_GU } from "../data/wildGuHost";
import { rollWildGu } from "./wildGuHost";
import { randInt } from "./rng";
import { settleOuting, stepOuting } from "./outing";
import type { PathId } from "../data/paths";
import type { Character, Progress } from "./types";

export const FORK_SIZE: [number, number] = [2, 3]; // số lối mỗi bước (tự chế)
export const FORK_AHEAD = 2;                       // số bước rút sẵn = tầm nhìn xa nhất
/** Điểm tự chọn lối khi đã thấy (tự chế): của quý cao, tai nạn / cướp đường thấp. Dã thú tính theo chế độ. */
export const FORK_SCORE: Record<string, number> = {
  "thi-the-co-su": 6, "tui-nguyen-thach": 5, "co-hoang": 5, "nhat-vat-lieu": 3, "hang-toi": 2, "hai-luom": 2, "bui-sinh-co": 2,
  "to-ong": 1, "thuong-nhan": 1, "dong-toc": 1, "ruou-khi": 1, "yen-binh": 0,
  "mua-rung": -3, "truot-doc": -4, "ran-doc": -5, "tan-tu": -6,
};
export const FORK_BEAST_SCORE = { tranh: -10, danh: 10 } as const;

/** Tầm nhìn: số bước thấy trước nhờ Cổ điều tra (Cổ có tác dụng trinh sát, đã luyện hoá) */
export function scoutSight(p: Progress): number {
  let best = 0;
  for (const g of p.gu ?? []) {
    const d = g.refined ? GU_GAME[g.defId] : undefined;
    if (d?.util?.scout) best = Math.max(best, d.rank >= 3 ? 2 : 1);
  }
  return best + fieldBonus(p).forkPeek; // sát chiêu ngoài trận (Bách Lý Nhãn): thêm bước nhìn
}

/**
 * Lần dấu thú vương (người chơi chốt hướng 2026-12-15; học cách lần dấu của game săn thú, số liệu tự chế).
 * Nguyên tác: thú vương cầm đầu bầy, trong người có dã Cổ cộng sinh. Game: ở vùng có thú vương (độ hiểm từ 2),
 * lối "Gặp dã thú" có TRACK_CHANCE thành "Dấu chân thú vương"; lần theo đủ số bước thì gặp đúng con thú vương đó.
 * Số bước = TRACK_STEPS, bớt 1 mỗi bậc Cổ điều tra và mỗi mốc hiểu biết loài (LORE_TIERS), ít nhất 1.
 */
export const TRACK_CHANCE = 0.15;
export const TRACK_STEPS = 4;
/** Hiểu biết loài = số lần thắng loài đó; đủ mỗi mốc thì lần dấu loài đó bớt 1 bước */
export const LORE_TIERS = [10, 30] as const;
export const TRACK_START = "dau-thu-vuong";
export const TRACK_FOLLOW = "theo-dau";

export const forkKey = (p: Progress) => `${p.areaKey}:${currentZone(p).id}`;
export const loreTier = (p: Progress, enemyId: string) => LORE_TIERS.filter((n) => (p.beastLore[enemyId] ?? 0) >= n).length;
/** Đang lần dấu ở vùng này */
export const trackHere = (p: Progress) => (p.track && p.track.zone === forkKey(p) ? p.track : null);

const rollStep = (p: Progress, rand: () => number) => {
  const step = Array.from({ length: randInt(FORK_SIZE[0], FORK_SIZE[1], rand) }, () => rollEventId(p, rand));
  return currentZone(p).danger >= 2 ? step.map((id) => (id === "da-thu" && rand() < TRACK_CHANCE ? TRACK_START : id)) : step;
};
/** Đang lần dấu: bước sắp tới luôn có một lối "theo dấu" (thay lối cuối) */
const withTrack = (p: Progress, step: string[]) =>
  trackHere(p) && !step.includes(TRACK_FOLLOW) ? [...step.slice(0, -1).filter((id) => id !== TRACK_START), TRACK_FOLLOW] : step;

/** Ngã rẽ của vùng hiện tại (rút lại khi đổi vùng). Đột biến p. */
export function ensureForks(p: Progress, rand: () => number = Math.random) {
  if (p.exploreForks?.zone === forkKey(p) && p.exploreForks.steps.length === FORK_AHEAD) {
    const now = withTrack(p, p.exploreForks.steps[0]);
    if (now !== p.exploreForks.steps[0]) p.exploreForks = { ...p.exploreForks, steps: [now, ...p.exploreForks.steps.slice(1)] };
    return p.exploreForks;
  }
  const steps = Array.from({ length: FORK_AHEAD }, () => rollStep(p, rand));
  p.exploreForks = { zone: forkKey(p), steps: [withTrack(p, steps[0]), ...steps.slice(1)] };
  return p.exploreForks;
}

/** Tự chọn lối: không thấy thì bừa, thấy thì lấy lối điểm cao nhất (hoà thì bừa). `goalEvent`: lối khớp mục tiêu chuyến đi luôn chọn trước */
export function autoForkIndex(step: string[], sight: number, mode: Progress["exploreMode"], rand: () => number = Math.random, goalEvent?: string) {
  if (sight <= 0) return randInt(0, step.length - 1, rand);
  const score = (id: string) => (id === goalEvent ? 100 : id === "da-thu" ? FORK_BEAST_SCORE[mode] : FORK_SCORE[id] ?? (OBSTACLE_BY_ID[id] ? OBSTACLE_FORK_SCORE : 0));
  const top = Math.max(...step.map(score));
  const best = step.map((id, i) => [id, i] as const).filter(([id]) => score(id) === top);
  return best[randInt(0, best.length - 1, rand)][1];
}

/** Đi lối i của bước sắp tới (đột biến p): rút thêm một bước mới ở cuối rồi diễn sự kiện của lối đó */
export function takeFork(c: Character, p: Progress, i: number, sum: ExploreSummary | null, weights: Record<PathId, number>, doLog = true, rand: () => number = Math.random) {
  const f = ensureForks(p, rand);
  const step = f.steps[0];
  const id = step[Math.min(Math.max(0, i), step.length - 1)];
  const rest = [...f.steps.slice(1), rollStep(p, rand)];
  if (id === TRACK_START) {
    // bắt gặp dấu chân: chọn con thú vương sẽ lần theo; một lượt đi (tốn thể lực như lượt thường)
    const enemyId = pickEnemy(p, rand).id;
    const left = Math.max(1, TRACK_STEPS - scoutSight(p) - loreTier(p, enemyId));
    exploreTurn(c, p, sum, weights, false, "yen-binh");
    p.track = { zone: f.zone, enemyId, left };
    if (doLog) log(p, `Thấy dấu chân thú vương ${ENEMIES.find((e) => e.id === enemyId)?.name ?? ""} — lần theo ${left} bước nữa.`);
  } else if (id === TRACK_FOLLOW && trackHere(p)) {
    const t = trackHere(p)!;
    if (t.left > 1) {
      exploreTurn(c, p, sum, weights, false, "yen-binh");
      p.track = { ...t, left: t.left - 1 };
      if (doLog) log(p, `Lần theo dấu — còn ${t.left - 1} bước.`);
    } else {
      // tới hang: gặp đúng con thú vương đã lần theo
      p.track = null;
      exploreTurn(c, p, sum, weights, doLog, "da-thu");
      if (p.pendingEvent?.id === "da-thu") {
        const b = ENEMIES.find((e) => e.id === t.enemyId) ?? ENEMIES[0];
        p.pendingEvent = { id: "da-thu", at: p.pendingEvent.at, enemyId: b.id, king: true, wildGu: rollWildGu(b.id, b.rank, KING_WILD_GU, rand) };
      }
    }
  } else exploreTurn(c, p, sum, weights, doLog, id);
  stepOuting(p);
  settleOuting(p, rand);
  p.exploreForks = { zone: f.zone, steps: [withTrack(p, rest[0]), ...rest.slice(1)] };
}

/** Đang đứng ở ngã rẽ chờ người chơi chọn (tắt tự đi) */
export const atFork = (p: Progress) => p.activity === "tham-hiem" && !p.pendingEvent && !p.lootDrop && !p.autoExplore && p.exploreTimer >= EXPLORE_INTERVAL;

