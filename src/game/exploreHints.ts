/**
 * Gợi ý "nên làm gì" cho tab Thám hiểm và chấm báo cho các ô hoạt động (thú triều, tổ đội, sào huyệt, truyền thừa).
 * Hàm thuần: nhận Character / Progress / now, không đụng React.
 */
import { atFork, scoutSight } from "./exploreForks";
import type { Character, Progress } from "./types";
import type { UiIconName } from "../art/uiIcons";
import { capacityOf } from "./progression";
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
  if (p.chanNguyen < capacityOf(c, p) * HINT_LOW_ESSENCE) return { id: "low-essence", icon: "essence", text: "Chân nguyên sắp cạn — Cổ khó thúc khi đánh. Về tu luyện để hồi." };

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
