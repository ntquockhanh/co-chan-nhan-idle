import type { SaveData } from "./types";
import { maxHpOf, maxStaminaOf } from "./vitality";
import { newQuestState } from "./questBoard";
import { DEFAULT_RECIPES } from "./trade";
import { grantVitalRecipe } from "./guSystem";
import { newMainQuest } from "./mainQuest";
import { areaKeyOf, defaultZoneId } from "../data/exploreZones";
import type { RegionId } from "../data/regions";

const KEY = "ccn-save-v1";
let memoryFallback: string | null = null; // khi trình duyệt chặn localStorage

export function loadSave(): SaveData | null {
  try {
    const raw = (() => {
      try { return localStorage.getItem(KEY); } catch { return memoryFallback; }
    })();
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (data.version !== 1 || !data.character || !data.progress) return null;
    // nâng cấp bản lưu cũ (trước khi có hệ hoạt động)
    const p = data.progress as SaveData["progress"] & { exploring?: boolean };
    if (!p.activity) p.activity = "tu-luyen";
    if (p.useStones === undefined) p.useStones = true;
    p.crack ??= 0;
    p.stoneTimer ??= 0;
    delete p.exploring;
    p.gu ??= [];
    p.items ??= {};
    p.refiningUid ??= null;
    p.autoFeed ??= true;
    p.injured ??= false;
    p.healTimer ??= 0;
    p.deathCount ??= 0;
    p.lastDeath ??= null;
    p.hp ??= maxHpOf(p);
    p.stamina ??= maxStaminaOf(p);
    p.autoExplore ??= true;
    p.resumeExplore ??= false;
    p.pendingEvent ??= null;
    // phe phái đã đổi/bỏ sau khi đối chiếu Saga of Gu
    const RENAMED: Record<string, string> = { "dien-tin": "son-xuyen", "linh-diep": "linh-duyen", "ha-dh": "nam-cung" };
    const ch = data.character as { factionId: string; regionId: RegionId };
    if (RENAMED[ch.factionId]) ch.factionId = RENAMED[ch.factionId];
    // vùng thám hiểm lân cận (bản cập nhật thám hiểm theo vùng)
    p.areaKey ??= areaKeyOf(ch);
    p.exploreZone ??= defaultZoneId(p.areaKey);
    p.quests ??= newQuestState(p.rank, p.areaKey);
    p.trade ??= { bought: {}, bids: {}, auctionSession: null, sold: {}, listings: [] };
    p.trade.sold ??= {};
    p.trade.listings ??= [];
    p.knownRecipes ??= [...DEFAULT_RECIPES];
    // Cổ phương chỉ có khi sở hữu: bỏ Nguyệt Mang (trước đây ai cũng biết sẵn) nếu không dính tới Nguyệt Quang Cổ;
    // ai đã nhị chuyển trở lên nhận Cổ phương thăng luyện bản mệnh của mình
    if (!(p.gu ?? []).some((g) => g.defId === "moonlight-gu" || g.defId === "moonglow-gu")) p.knownRecipes = p.knownRecipes.filter((r) => r !== "moonglow");
    grantVitalRecipe(p, false);
    // nhiệm vụ chính tuyến: save cũ bắt đầu từ bước phù hợp cảnh giới hiện tại
    p.mainQuest ??= newMainQuest(p);
    // nguyên thạch chỉ có một loại: "tinh thạch lưu phái" cũ đổi 1:1 thành nguyên thạch
    const PATH_KEYS = ["luc","phong","thuy","viem","bang","kim","tho","moc","nguyet","tri","hon","no","luyen","tin","quang","am","mong","van","tru","huyet","cot","tinh","vu","nhan","loi","khi","kiem","bien","doc","vandao"];
    const mats = (p.materials ?? {}) as Record<string, number>;
    let converted = 0;
    for (const k of PATH_KEYS) if (mats[k]) { converted += mats[k]; delete mats[k]; }
    p.materials = mats;
    if (converted) {
      p.nguyenThach += converted;
      p.log = [`Tinh thạch lưu phái cũ đã đổi thành ${converted} nguyên thạch (nguyên thạch chỉ có một loại).`, ...(p.log ?? [])];
    }
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData) {
  const raw = JSON.stringify(data);
  try { localStorage.setItem(KEY, raw); } catch { memoryFallback = raw; }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  memoryFallback = null;
}
