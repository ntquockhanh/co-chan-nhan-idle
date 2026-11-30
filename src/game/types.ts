import type { Grade } from "../data/aptitude";
import type { RegionId } from "../data/regions";

export type Gender = "nam" | "nu";

export interface Aptitude {
  grade: Grade;
  percent: number;
}

export interface Character {
  name: string;
  gender: Gender;
  aptitude: Aptitude;
  regionId: RegionId;
  factionId: string;
  createdAt: number;
}

/** Hoạt động hiện tại — chỉ làm được MỘT việc một lúc */
export type Activity = "tu-luyen" | "tham-hiem" | "nghi" | "luyen-hoa";

/** Một con Cổ người chơi sở hữu */
export interface GuInstance {
  uid: string;
  defId: string;          // id trong GU_GAME
  source: "hoc-duong" | "mua" | "hoang" | "hop-luyen";
  refined: boolean;       // đã luyện hóa xong
  will: number;           // ý chí còn lại (chưa luyện hóa)
  willMax: number;
  satiety: number;        // độ no 0–100; về 0 → chết
  durability: number;     // độ bền 0–100; về 0 → bị phá hủy
  vital: boolean;         // bản mệnh Cổ
}

export interface Progress {
  rank: number;        // chuyển 1–5
  stage: number;       // 0–3 (sơ → đỉnh phong)
  tuVi: number;        // chân nguyên đã ôn dưỡng khiếu bích ở tiểu cảnh giới hiện tại
  crack: number;       // vết nứt khiếu bích khi xung kích đại cảnh giới (tự lành dần)
  chanNguyen: number;  // chân nguyên hiện có
  nguyenThach: number; // nguyên thạch (tiền tệ)
  materials: Record<string, number>; // vật liệu luyện Cổ nhặt được (id theo Vật liệu phổ)
  activity: Activity;
  useStones: boolean;  // tự hấp thu nguyên thạch khi tu luyện
  stoneTimer: number;
  exploreTimer: number;
  stipendTimer: number;
  totalExplores: number;
  log: string[];
  gu: GuInstance[];
  items: Record<string, number>; // thức ăn / vật liệu hợp luyện
  refiningUid: string | null;    // Cổ đang luyện hóa
  autoFeed: boolean;
  hp: number;                     // khí huyết hiện tại (giữ lại giữa các trận)
  injured: boolean;               // trọng thương: không thám hiểm / chiến đấu, tu luyện chậm
  healTimer: number;              // tích lũy sinh lá sinh cơ từ Cổ trị liệu
  deathCount: number;
  lastDeath: DeathReport | null;  // báo cáo lần tử vong gần nhất (hiện thông báo khi chưa xem)
  stamina: number;                // thể lực: tiêu khi thám hiểm
  autoExplore: boolean;           // hết thể lực thì nghỉ, hồi đầy tự đi tiếp
  resumeExplore: boolean;         // đang nghỉ vì cạn thể lực (chờ đi tiếp)
  pendingEvent: PendingEvent | null; // sự kiện thám hiểm đang chờ người chơi chọn
  areaKey: string;                // khu vực thám hiểm (exploreZones: Thanh Mao Sơn hoặc vực xuất phát)
  exploreZone: string;            // vùng thám hiểm đang chọn
  lastExplore?: LastExplore | null;
  mainQuest: MainQuestState;      // nhiệm vụ chính tuyến // sự kiện thám hiểm gần nhất (để vẽ hoạt ảnh; không cần lưu lâu)
  quests: QuestState;
  trade: TradeState;
  knownRecipes: string[];         // Cổ phương đã biết (id RECIPES)
}

export interface TradeState {
  bought: Record<string, number>;   // đã mua trong khung hàng luân phiên / thương đoàn hiện tại
  bids: Record<string, number>;     // giá ta đặt cho từng lô đấu giá (đã trừ cọc)
  auctionSession: number | null;    // phiên đấu giá đang tham gia
  sold: Record<string, number>;     // đã bán cho chợ hôm nay: "ngày|kind|id" → số lượng
  listings: Listing[];              // đồ đang ký gửi đấu giá
}

/** Một món ký gửi đấu giá. Hiện người mua là khách NPC; mô hình giữ sẵn người bán / giá sàn / hạn chót
 *  để sau này chuyển thành sàn đấu giá chung giữa người chơi (máy chủ chốt phiên). */
export interface Listing {
  uid: string;
  kind: "item" | "mat" | "gu" | "recipe";
  id: string;
  qty: number;
  gu?: GuInstance;          // Cổ cụ thể đem ký gửi (trả lại nếu không bán được)
  value: number;            // giá trị tham khảo lúc ký gửi
  reserve: number;          // giá sàn người chơi đặt
  createdAt: number;
  endsAt: number;
}

/** Sự kiện thám hiểm cần lựa chọn */
export interface PendingEvent {
  id: string;          // id trong EXPLORE_EVENTS
  at: number;
  enemyId?: string;    // dã thú gặp phải
  offer?: { item: string; qty: number; price: number }; // thương nhân
}

export type QuestKind = "giao" | "tham-hiem" | "san-thu";
export interface Quest {
  uid: string;
  kind: QuestKind;
  target: string;      // id vật liệu / đồ ăn (giao) · id dã thú (săn) · "" (thám hiểm)
  n: number;
  reward: number;      // nguyên thạch
  accepted: boolean;
  progress: number;    // đếm từ lúc nhận (thám hiểm / săn)
}
export interface QuestState {
  board: Quest[];
  refreshAt: number;   // thời điểm (ms) bảng tự làm mới các nhiệm vụ chưa nhận
  done: number;        // tổng số nhiệm vụ đã hoàn thành
}

export interface DeathReport {
  at: number;
  cause: string;
  stageLost: string | null;   // tên tiểu cảnh giới bị mất, null nếu chỉ mất tu vi
  stonesLost: number;
  guLost: string[];
  seen: boolean;
}

export interface SaveData {
  version: 1;
  character: Character;
  progress: Progress;
  lastSaved: number;
}

/** Sự kiện thám hiểm vừa xảy ra — UI dùng để chạy hoạt ảnh */
export interface LastExplore {
  id: string;            // id sự kiện (exploreEvents)
  at: number;            // thời điểm (ms) — khóa để phát hoạt ảnh một lần
  text: string;          // kết quả ngắn
  tone: "good" | "bad" | "neutral" | "wait";
  enemyId?: string;
  outcome?: "win" | "retreat" | "death" | "draw" | "escape" | "caught";
}

/** Nhiệm vụ chính tuyến: bước hiện tại + bộ đếm sự kiện của bước đó */
export interface MainQuestState { step: number; counts: number[] }
