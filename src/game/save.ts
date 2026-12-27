import { DEV_SKIP } from "./devSkip";
import { newLairState } from "./lair";
import { newKvState } from "./khuyenVuong";
import { newTvState } from "./tinVuong";
import { newBvState } from "./baoVuong";
import { migrateVitalMoves, newMoveState } from "./killerMoves";
import { newPathState } from "./paths";
import { RENTS, newHome } from "./home";
import { newPartyLocal, newTideLocal } from "./tidePenalty";
import { newClanState } from "./contrib";
import { newSecretState } from "./spring";
import { newLectureState } from "./academyLecture";
import { newTrainingState } from "./training";
import { newPvpLocal } from "./pvp";
import { newNpcState } from "./npcs";
import { newArenaState } from "./arena";
import { newHallState } from "./greatHall";
import { maxTamLuc } from "./noDao";
import { MAIN_STEPS } from "../data/mainQuest";
import type { SaveData } from "./types";
import { maxHpOf, maxStaminaOf, rollBody } from "./vitality";
import { newQuestState } from "./questBoard";
import { DEFAULT_RECIPES } from "./trade";
import { VITAL_FIRST_WILL_MULT, grantVitalRecipe } from "./guSystem";
import { newMainQuest } from "./mainQuest";
import { soloSeenOf } from "./worldTravel";
import { MOVED_SITES, SITE_AREA, SITE_AT, areaKeyOf, defaultZoneId } from "../data/exploreZones";
import { GU_GAME, OLD_SAVE_STRENGTH, PERMA_STRENGTH } from "../data/guGame";
import type { RegionId } from "../data/regions";

const KEY = DEV_SKIP ? "ccn-save-v1-dev" : "ccn-save-v1"; // ván riêng khi chạy thử không đăng nhập
/** Bản sao save bị bỏ khi reset, để còn cứu được nếu cần */
const OLD_KEY = "ccn-save-v1-truoc-reset";
/** Đợt chơi: tăng số này là mọi người chơi phải tạo lại nhân vật (người chơi chốt reset 2026-12-22) */
export const SAVE_EPOCH = 1;
/** Bản sao ván bị bỏ khi người chơi chọn ván kia lúc hai máy lệch nhau (game/cloudSync.ts) */
const SYNC_BACKUP_KEY = "ccn-save-v1-truoc-dong-bo";
let memoryFallback: string | null = null; // khi trình duyệt chặn localStorage

/** Gọi một lần lúc mở game, trước loadSave: save của đợt chơi cũ thì cất bản sao rồi bỏ. true = vừa bỏ save cũ */
export function dropOldSave(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || (JSON.parse(raw) as SaveData).epoch === SAVE_EPOCH) return false;
    localStorage.setItem(OLD_KEY, raw);
    localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}

export function loadSave(): SaveData | null {
  try {
    const raw = readRaw();
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (data.version !== 1 || !data.character || !data.progress) return null;
    // nâng cấp bản lưu cũ (trước khi có hệ hoạt động)
    const p = data.progress as SaveData["progress"] & { exploring?: boolean; useStones?: boolean; stoneTimer?: number };
    if (!p.activity) p.activity = "tu-luyen";
    p.crack ??= 0;
    delete p.exploring;
    delete p.useStones; // bỏ tự hấp thu nguyên thạch (2026-12-20)
    delete p.stoneTimer;
    p.gu ??= [];
    // bản mệnh Cổ chưa luyện hóa của save cũ: giảm còn nửa ý chí như nhân vật mới (2026-12-20)
    for (const g of p.gu) {
      const full = GU_GAME[g.defId]?.will;
      if (g.vital && !g.refined && full && g.willMax >= full) {
        g.willMax = Math.round(g.willMax * VITAL_FIRST_WILL_MULT);
        g.will = Math.min(g.will, g.willMax);
      }
    }
    p.items ??= {};
    p.refiningUid ??= null;
    p.autoFeed ??= true;
    p.injured ??= false;
    p.healTimer ??= 0;
    p.deathCount ??= 0;
    p.lastDeath ??= null;
    p.lootDrop ??= null; // đồ rơi chờ chọn (2026-12-20)
    p.body ??= rollBody(); // save cũ: thân thể ngẫu nhiên một lần
    p.home ??= newHome();
    p.inherit ??= { list: [] };
    p.party ??= newPartyLocal();
    p.tide ??= newTideLocal();
    p.clan ??= newClanState();
    p.secret ??= newSecretState();
    p.lecture ??= newLectureState();
    p.training ??= newTrainingState();
    p.daily ??= null;
    p.align ??= "chinh";
    p.maTam ??= 0;
    p.pvp ??= newPvpLocal();
    p.npc ??= newNpcState();
    p.arena ??= newArenaState();
    p.hall ??= newHallState();
    p.lair ??= newLairState();
    p.khuyenVuong ??= newKvState();
    p.tinVuong ??= newTvState();
    p.baoVuong ??= newBvState();
    p.linhTuyen ??= null;
    p.recipeGaps ??= {};        // save cũ: mọi cổ phương đã biết coi là hoàn chỉnh
    p.soulWound ??= null;
    // Thỉ Cổ đổi sang tăng sức vĩnh viễn: Cổ đã luyện hóa từ bản cũ được tính sẵn một nửa tiến độ
    p.strength ??= Object.fromEntries(Object.keys(PERMA_STRENGTH)
      .filter((id) => p.gu?.some((g) => g.defId === id && g.refined))
      .map((id) => [id, { gained: PERMA_STRENGTH[id] * OLD_SAVE_STRENGTH, day: "" }]));
    p.home.house ??= 0;
    p.home.rent ??= null;
    if (p.home.rent && !RENTS[p.home.rent.kind]) p.home.rent = null; // phòng trọ đã bỏ (2026-12-14)
    p.home.rest ??= false;
    p.hp ??= maxHpOf(p);
    p.hp = Math.min(p.hp, maxHpOf(p)); // khí huyết không còn nhân theo chuyển
    p.stamina ??= maxStaminaOf(p);
    p.autoExplore ??= true;
    p.autoFight ??= false;
    p.resumeExplore ??= false;
    p.pendingEvent ??= null;
    p.exploreForks ??= null;
    p.travel ??= null;
    p.villageArrived ??= false;
    p.outing ??= null;
    p.traps ??= [];
    // 2026-12-16: bỏ mục tiêu bắt Cổ và bẫy dã Cổ (Cổ chỉ rơi từ thú)
    if ((p.outing?.goal.kind as string) === "co") p.outing = null;
    p.traps = p.traps.filter((t) => t.kind === "thu");
    p.exploreMode ??= "tranh";
    // phe phái đã đổi/bỏ sau khi đối chiếu Saga of Gu
    const RENAMED: Record<string, string> = { "dien-tin": "son-xuyen", "linh-diep": "linh-duyen", "ha-dh": "nam-cung" };
    const ch = data.character as { factionId: string; regionId: RegionId };
    if (RENAMED[ch.factionId]) ch.factionId = RENAMED[ch.factionId];
    // vùng thám hiểm lân cận (bản cập nhật thám hiểm theo vùng)
    p.areaKey ??= areaKeyOf(ch);
    p.exploreZone ??= defaultZoneId(p.areaKey);
    p.visitedZones ??= [p.exploreZone];
    p.zoneTurns ??= 0;      // thám hiểm theo tuyến (2026-12-15)
    p.zoneFrom ??= null;
    // đang đi chuyến xa / đi bộ kiểu cũ (bỏ 2026-12-15, giờ đi đường tới ngay): coi như đã tới nơi
    const old = p as unknown as { trip?: { site?: string } | null; pos?: unknown };
    if (old.trip?.site && SITE_AT[old.trip.site]) Object.assign(p, { areaKey: SITE_AREA, exploreZone: old.trip.site, visitedZones: [...new Set([...p.visitedZones, old.trip.site])] });
    delete old.trip; delete old.pos;
    // địa danh nhỏ thành khu lớn (2026-12-16): đứng / đã tới / đang đi qua chỗ cũ thì chuyển sang vùng tương ứng của khu mới
    if (p.areaKey === SITE_AREA && MOVED_SITES[p.exploreZone]) [p.areaKey, p.exploreZone] = MOVED_SITES[p.exploreZone];
    p.visitedZones = [...new Set(p.visitedZones.map((id) => MOVED_SITES[id]?.[1] ?? id))];
    if (p.travel?.path.some((id) => MOVED_SITES[id])) {
      p.travel.areas = p.travel.path.map((id, i) => MOVED_SITES[id]?.[0] ?? p.travel!.areas[i]);
      p.travel.path = p.travel.path.map((id) => MOVED_SITES[id]?.[1] ?? id);
    }
    p.track ??= null;      // lần dấu thú vương (2026-12-15)
    p.beastLore ??= {};
    p.boonTurns ??= { key: "", n: 0 };
    p.spawnClaims ??= [];
    p.soloAt ??= null;
    p.soloBeasts ??= []; // đi theo ô (2026-12-22)
    p.soloSeen ??= soloSeenOf(ch, p.visitedZones); // nơi đã đi qua tan sương mãi (2026-12-22)
    p.soloHint ??= null; // Cổ Sư chỉ đường (2026-12-22)
    p.seenHelp ??= [];
    p.giftsGot ??= []; // thư quà của admin (2026-12-27)
    p.rocks ??= [];
    p.denOffer ??= null;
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
    p.mainQuest.seen ??= false;
    // sát chiêu: save cũ đã qua bước "Săn dã thú" / "Thăng luyện bản mệnh" thì nhận sát chiêu nhập môn tương ứng
    if (!p.moves) {
      p.moves = newMoveState();
      const at = (id: string) => MAIN_STEPS.findIndex((s) => s.id === id);
      migrateVitalMoves(p, p.mainQuest.step > at("san-thu"), p.mainQuest.step > at("thang-luyen"));
    }
    p.paths ??= newPathState();
    p.paths.realm ??= {};
    p.paths.xp ??= {};
    p.paths.mix ??= 1;
    p.pets ??= [];
    p.exploreLog ??= [];
    p.tamLuc ??= maxTamLuc(p);
    p.moves.insight ??= {};
    p.moves.deduce ??= null;
    p.moves.lastDeduce ??= null; // hộp kết quả suy diễn (2026-12-20)
    if (p.activity === "suy-dien" && !p.moves.deduce) p.activity = "nghi";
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
  const raw = JSON.stringify({ ...data, epoch: SAVE_EPOCH });
  try { localStorage.setItem(KEY, raw); } catch { memoryFallback = raw; }
}

/** Chuỗi save nguyên vẹn, để gửi lên máy chủ */
export function readRaw(): string | null {
  try { return localStorage.getItem(KEY); } catch { return memoryFallback; }
}

/** Ghi nguyên chuỗi tải từ máy chủ, giữ nguyên lastSaved để tính đúng thời gian vắng mặt */
export function writeRaw(raw: string) {
  try { localStorage.setItem(KEY, raw); } catch { memoryFallback = raw; }
}

export function backupRaw(raw: string) {
  try { localStorage.setItem(SYNC_BACKUP_KEY, raw); } catch { /* đầy bộ nhớ */ }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  memoryFallback = null;
}
