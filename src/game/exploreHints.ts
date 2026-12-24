/**
 * Gợi ý "nên làm gì" cho tab Thám hiểm và chấm báo cho các ô hoạt động (thú triều, tổ đội, sào huyệt, truyền thừa).
 * Hàm thuần: nhận Character / Progress / now, không đụng React.
 */
import { atFork, scoutSight } from "./exploreForks";
import type { Character, Progress } from "./types";
import type { UiIconName } from "../art/uiIcons";
import { capacityOf, formatDuration } from "./progression";
import { currentZone } from "./explore";
import { hpRegenOf, maxHpOf, maxStaminaOf, staminaRegenOf, INJURED_CLEAR_AT } from "./vitality";
import { currentScene, questZone, stepReady } from "./mainQuest";
import { zonesOf } from "../data/exploreZones";
import { ITEMS } from "../data/guGame";
import { tideClock } from "./tide";
import { villageOf } from "../data/tide";
import { lairsHere } from "./lair";
import { sharedCleared, sharedRun, sharedTiers } from "./inheritance";

export interface ExploreHint { id: string; icon: UiIconName; text: string }

/** Khí huyết dưới mức này (chưa trọng thương) thì nhắc nghỉ trước khi đánh thú */
export const HINT_LOW_HP = 0.5;
/** Chân nguyên dưới mức này thì nhắc tu luyện (Cổ thúc bằng chân nguyên) */
export const HINT_LOW_ESSENCE = 0.2;

/** Số phút (làm tròn lên, ít nhất 1) để `need` đơn vị hồi với tốc độ `perSec` */
const mins = (need: number, perSec: number) => Math.max(1, Math.ceil(need / Math.max(perSec, 1e-9) / 60));

/** Gợi ý quan trọng nhất lúc này (null = không có gì cần nhắc) */
export function exploreHint(c: Character, p: Progress): ExploreHint | null {
  const zone = currentZone(p);
  const resting = { ...p, activity: "nghi" as const };
  if (p.pendingEvent) return { id: "event", icon: "fight", text: "Đang gặp chuyện trên đường — chọn cách xử lý ở thẻ sự kiện." };
  if (atFork(p)) return { id: "fork", icon: "hint", text: scoutSight(p) ? "Ngã rẽ — Cổ điều tra đã dò trước, chọn một lối." : "Ngã rẽ — sương che, không biết lối nào dẫn tới đâu. Có Cổ điều tra sẽ thấy trước." };

  const maxHp = maxHpOf(p);
  if (p.injured) {
    const food = Object.entries(p.items).some(([id, n]) => n > 0 && ITEMS[id]?.heal);
    const m = mins(maxHp * INJURED_CLEAR_AT - p.hp, hpRegenOf(resting));
    return { id: "injured", icon: "hp", text: `Trọng thương: nghỉ ~${m} phút cho khí huyết hồi ${INJURED_CLEAR_AT * 100}%${food ? ", hoặc ăn đồ trị thương ở tab Nhân vật" : ""}.` };
  }
  if (p.activity === "tu-luyen" || p.activity === "luyen-hoa" || p.activity === "suy-dien")
    return { id: "busy", icon: "hint", text: p.activity === "tu-luyen" ? "Đang bế quan — xuất quan mới lên đường được." : "Đang luyện hoá / suy diễn — dừng lại mới lên đường được." };

  const maxSta = maxStaminaOf(p);
  if (p.stamina < zone.stamina) {
    const m = mins(maxSta - p.stamina, staminaRegenOf(resting));
    return { id: "stamina", icon: "stamina", text: `Hết thể lực: nghỉ ~${m} phút sẽ đầy${p.autoExplore ? ", rồi tự đi tiếp" : ". Bật nút tự đi để tự lên đường lại"}.` };
  }
  if (p.hp < maxHp * HINT_LOW_HP) return { id: "low-hp", icon: "hp", text: "Khí huyết thấp — gặp thú dễ trọng thương. Nghỉ một lát cho hồi." };
  if (p.chanNguyen < capacityOf(c, p) * HINT_LOW_ESSENCE) return { id: "low-essence", icon: "essence", text: "Chân nguyên sắp cạn — Cổ khó thúc khi đánh. Nghỉ một lát cho hồi." };

  // cốt truyện: dấu trên bản đồ
  const scene = currentScene(p);
  if (scene && !p.mainQuest.seen) return { id: "scene", icon: "talk", text: p.exploreZone === questZone(p) ? "Có cảnh cốt truyện ở đây — chạm dấu thoại trên bản đồ." : "Có cảnh cốt truyện — chạm dấu thoại trên bản đồ để đi tới." };
  if (stepReady(p)) return { id: "reward", icon: "reward", text: "Đã đủ mục tiêu chính tuyến — chạm dấu quà trên bản đồ để nhận thưởng." };

  const unseen = zonesOf(p.areaKey).filter((z) => (z.minRank ?? 1) <= p.rank && !p.visitedZones.includes(z.id));
  if (p.activity !== "tham-hiem") {
    if (unseen.length) return { id: "fog", icon: "hint", text: `Còn ${unseen.length} vùng chưa tới — chạm vùng mờ trên bản đồ để đi.` };
    return { id: "go", icon: "hint", text: "Bấm Lên đường để thám hiểm vùng này; đổi vùng bằng cách chạm trên bản đồ." };
  }
  if (!p.autoExplore) return { id: "auto", icon: "auto", text: "Bật nút tự đi: hết thể lực thì nghỉ, hồi đầy tự đi tiếp." };
  return null;
}

export type ActId = "tide" | "party" | "lair" | "inherit";

/** Ô hoạt động nào đang có việc (để hiện chấm báo) */
export function actAlerts(c: Character, p: Progress, now = Date.now()): Record<ActId, boolean> {
  const cl = tideClock(villageOf(c.factionId), now);
  const tide = cl.phase !== "binh" || (now >= cl.tideStart && now < cl.nextStart);
  const party = !!p.party.id;
  const lair = !!p.lair?.run || lairsHere(c, p).length > 0;
  const own = p.inherit.list.some((h) => h.cleared < h.stages.length && h.nextAt <= now);
  const shared = sharedTiers().some((t) => {
    if (p.rank < t.minRank || p.rank > t.maxRank) return false;
    const run = sharedRun(t, now);
    return now >= run.openAt && now < run.closeAt && sharedCleared(p, run) < run.inh.stages.length;
  });
  return { tide, party, lair, inherit: own || shared };
}

/** Dòng trạng thái kèm mốc thời gian của từng hoạt động (bảng Hoạt động). `live` = đang diễn ra / vào được ngay */
export interface ActStatus { text: string; live: boolean }
const left = (ms: number) => {
  const s = Math.max(1, Math.ceil(ms / 1000));
  return s >= 86400 ? `${Math.floor(s / 86400)} ngày ${Math.floor((s % 86400) / 3600)} giờ` : formatDuration(s);
};

export function actStatus(c: Character, p: Progress, now = Date.now()): Record<ActId, ActStatus> {
  // thú triều: báo động → triều (cuối là thú vương) → yên, lặp theo chu kỳ
  const cl = tideClock(villageOf(c.factionId), now);
  const tide: ActStatus = cl.phase === "bao-dong" ? { text: `Báo động · triều tới sau ${left(cl.tideStart - now)}`, live: true }
    : cl.phase === "trieu" ? { text: `${cl.boss ? "Thú vương đang công" : "Đang công"} · còn ${left(cl.tideEnd - now)}`, live: true }
    : { text: `Yên ổn · báo động sau ${left((now < cl.start ? cl.start : cl.nextStart) - now)}`, live: false };

  const hire = p.party.hires.filter((h) => h.until > now).sort((a, b) => a.until - b.until)[0];
  const party: ActStatus = { text: `${p.party.id ? "Đang trong tổ" : "Chưa vào tổ"}${hire ? ` · thuê ${hire.name} còn ${left(hire.until - now)}` : ""}`, live: !!p.party.id };

  // sào huyệt: mỗi hang vào một lần mỗi ngày (theo ngày máy), qua nửa đêm mở lại
  let lair: ActStatus;
  const here = lairsHere(c, p), today = new Date(now).toDateString();
  if (p.lair?.run) lair = { text: `Đang trong sào huyệt · tầng ${p.lair.run.floor + 1}`, live: true };
  else if (!here.length) lair = { text: "Khu này không có sào huyệt", live: false };
  else {
    const open = here.filter((l) => p.lair?.done[l.id] !== today).length;
    const midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
    lair = open ? { text: `${open} sào huyệt vào được hôm nay`, live: true } : { text: `Đã vào hết · mở lại sau ${left(midnight.getTime() - now)}`, live: false };
  }

  // truyền thừa: riêng (mốc vào lại) và bí cảnh chung (mở theo khung giờ)
  const parts: ActStatus[] = [];
  // nhiều bậc bí cảnh cùng hợp cảnh giới → chỉ báo cái gần nhất (đang mở trước, rồi sắp mở sớm nhất)
  const runs = sharedTiers().filter((t) => p.rank >= t.minRank && p.rank <= t.maxRank).map((t) => sharedRun(t, now))
    .map((run) => ({ run, live: now >= run.openAt && now < run.closeAt && sharedCleared(p, run) < run.inh.stages.length }))
    .filter((x) => x.live || x.run.openAt > now).sort((a, b) => Number(b.live) - Number(a.live) || a.run.openAt - b.run.openAt);
  if (runs[0]) parts.push(runs[0].live ? { text: `Bí cảnh chung mở · còn ${left(runs[0].run.closeAt - now)}`, live: true }
    : { text: `Bí cảnh chung mở sau ${left(runs[0].run.openAt - now)}`, live: false });
  const own = p.inherit.list.filter((h) => h.cleared < h.stages.length);
  if (own.some((h) => h.nextAt <= now)) parts.push({ text: "Truyền thừa riêng vào được", live: true });
  else if (own.length) parts.push({ text: `Truyền thừa riêng vào lại sau ${left(Math.min(...own.map((h) => h.nextAt)) - now)}`, live: false });
  parts.sort((a, b) => Number(b.live) - Number(a.live));
  const inherit: ActStatus = parts.length ? { text: parts.slice(0, 2).map((x) => x.text).join(" · "), live: parts[0].live } : { text: "Chưa có truyền thừa nào", live: false };

  return { tide, party, lair, inherit };
}
