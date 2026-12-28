import type { TvState } from "./tinVuong";
import type { BvState } from "./baoVuong";
import type { KvState } from "./khuyenVuong";
import type { Grade } from "../data/aptitude";
import type { RegionId } from "../data/regions";
import type { Spawn } from "./spawns";

export type Gender = "nam" | "nu";

export interface Aptitude {
  grade: Grade;
  percent: number;
}

export interface Character {
  name: string;
  firstName?: string; // tên lúc tạo, chỉ có sau khi đổi tên: giữ mã người chơi (playerTag) để không rơi khỏi tổ đội, xếp hạng
  pid?: number;       // ID 6 chữ số máy chủ cấp cho tài khoản, hiện dạng Tên#ID (docs/supabase-players.sql)
  gender: Gender;
  aptitude: Aptitude;
  regionId: RegionId;
  factionId: string;
  createdAt: number;
}

/** Mục tiêu chuyến đi: bắt một loài dã Cổ, gom một loại vật liệu, săn một loài thú */
export interface OutingGoal { kind: "vat" | "thu"; id: string; need: number }
/** Chuyến đi ở nơi `zone` ("areaKey:zoneId"): đã đi `step` chặng, được `got` / goal.need; `extra` = số chặng đi thêm; `done` = hết chặng, chờ về / đi thêm */
export interface Outing { zone: string; goal: OutingGoal; step: number; got: number; extra: number; done: boolean }
/** Bẫy thú đặt ở một nơi: thịt dụ thú `target`; chín lúc `readyAt`, lần gặp dã thú kế tiếp ở đó là nó, đã mất máu */
export interface Trap { area: string; zone: string; kind: "thu"; target: string; setAt: number; readyAt: number }

/** Hoạt động hiện tại — chỉ làm được MỘT việc một lúc */
export type Activity = "tu-luyen" | "tham-hiem" | "nghi" | "luyen-hoa" | "suy-dien" | "nghe-giang" | "di-duong" | "ren-luyen";

/** Đang đi đường (người chơi chốt 2026-12-16: đi lại tốn thời gian thật, 1 thể lực = 1 phút). Thể lực / chân nguyên trừ lúc khởi hành */
export interface Journey {
  mode: "bo" | "bay";
  path: string[];    // các chặng từ chỗ xuất phát tới chỗ sẽ dừng
  areas: string[];   // khu của từng chặng
  legSec: number[];  // số giây mỗi đoạn (dài path.length − 1)
  legCost: number[]; // thể lực (đi bộ) / chân nguyên (bay) mỗi đoạn, đã trừ lúc đi
  partial: boolean;  // dừng giữa tuyến vì hết sức
  event: boolean;    // gặp biến cố khi tới chặng cuối
  t: number;         // số giây đã đi
  back: Activity;    // hoạt động trước khi đi (thám hiểm thì tới nơi đi tiếp)
  from?: [number, number]; // bản đồ riêng: điểm xuất phát trên tranh (đang đứng ở hình thú / vật phẩm)
  to?: [number, number];   // bản đồ riêng: điểm tới (hình thú / vật phẩm); không có thì đứng ở chặng cuối
}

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
  brood?: number;         // Cổ mẹ (Tiêu Lôi Thổ Đậu Mẫu…): số giây đã nuôi quả hiện tại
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
  autoFight?: boolean;            // tự động chiến đấu ngay khi gặp dã thú
  resumeExplore: boolean;         // đang nghỉ vì cạn thể lực (chờ đi tiếp)
  pendingEvent: PendingEvent | null; // sự kiện thám hiểm đang chờ người chơi chọn
  lootDrop: LootDrop | null;      // đồ rơi sau trận với thú, chờ người chơi chọn lấy (game/loot.ts)
  exploreForks: { zone: string; steps: string[][] } | null; // ngã rẽ rút trước: steps[0] là bước sắp tới, mỗi lối một id sự kiện
  exploreMode: "tranh" | "danh";  // tự đi có Cổ điều tra: tránh chiến hay tìm dã thú mà đánh
  areaKey: string;                // khu vực thám hiểm (exploreZones: Thanh Mao Sơn hoặc vực xuất phát)
  exploreZone: string;            // vùng thám hiểm đang chọn
  visitedZones: string[];         // vùng đã đặt chân tới (bản đồ: chưa tới phủ sương, đã tới có ấn son)
  zoneTurns: number;              // số lượt đã đi trong vùng hiện tại lần này (đường farm: đủ `cross` mới sang đầu bên kia)
  zoneFrom: string | null;        // vùng vừa đi từ đó tới (quay lại đầu này không cần vượt); null = không rõ (save cũ)
  track: { zone: string; enemyId: string; left: number } | null; // đang lần dấu thú vương ở vùng `zone` ("areaKey:zoneId"), còn `left` bước
  travel: Journey | null;         // đang đi đường (null = đang đứng một chỗ)
  villageArrived: boolean;        // vừa đi bộ tới sơn trại: giao diện mở màn trại rồi xoá cờ
  outing: Outing | null;          // chuyến đi có mục tiêu đang dở ở một nơi (null = dạo tự do)
  traps: Trap[];                  // bẫy đang đặt (tối đa TRAP_MAX)
  beastLore: Record<string, number>; // hiểu biết loài: số lần thắng mỗi loài dã thú
  spawnClaims: SpawnClaim[]; // thú / Cổ trên bản đồ đã lấy trong khung giờ hiện tại (game/spawns.ts)
  soloAt: [number, number] | null; // bản đồ riêng: chỗ đứng trên tranh khi đi tới hình thú / vật phẩm (null = đứng ở chặng)
  soloBeasts: Spawn[]; // bản đồ riêng: thú đang ở quanh mình và chỗ nó đứng sau các bước đi (hết lượt thì bỏ) — game/hexWalk.ts
  soloSeen: [number, number][]; // bản đồ riêng: các điểm mình đã đi qua, quanh đó tan sương mãi — game/worldTravel.ts (trod)
  soloHint: { id: string; at: [number, number]; t: number } | null; // bản đồ riêng: chỗ Cổ Sư qua đường chỉ cho (id = địa điểm, t = lúc được chỉ); tới gần thì xoá — game/soloHint.ts
  boonTurns: { key: string; n: number }; // số lượt đã hưởng "Bầy thú lớn" ở dấu hiện tại (key = khung giờ:địa danh)
  giftsGot: number[];             // thư quà của admin đã nhận (id trong bảng gifts trên máy chủ, game/adminGift.ts)
  seenHelp: string[];             // hướng dẫn lần đầu đã xem (id trong data/helpTexts.ts) — đi theo tài khoản
  rocks: DenRock[];               // đá mua ở sòng đổ thạch, chưa mở (nội dung chốt lúc mua)
  denOffer: { gu: string; price: number } | null; // chủ quán đang trả giá mua lại Cổ vừa mở (nhờ sòng mở)
  lastExplore?: LastExplore | null;
  exploreLog: ExploreLogEntry[];   // nhật ký đường đi có giờ (bảng Nhật ký ở màn lên đường), mới nhất trước
  mainQuest: MainQuestState;      // nhiệm vụ chính tuyến // sự kiện thám hiểm gần nhất (để vẽ hoạt ảnh; không cần lưu lâu)
  quests: QuestState;
  trade: TradeState;
  knownRecipes: string[];         // Cổ phương đã biết (id RECIPES)
  moves: MoveState;               // sát chiêu
  paths: PathState;               // cảnh giới lưu phái, bí pháp trộn lưu phái
  pets: Pet[];                    // dã thú đã nô dịch (Nô đạo)
  tamLuc: number;                 // tâm lực điều khiển thú nô dịch (riêng, không dùng chân nguyên)
  body: Body;                     // thân thể phàm nhân (ngẫu nhiên lúc tạo nhân vật; không tăng theo chuyển)
  home: HomeState;                // đồ cất ở nhà (an toàn khi chết lúc thám hiểm)
  inherit: InheritState;          // truyền thừa / bí cảnh
  party: PartyLocal;              // tổ đội (dữ liệu tổ nằm ở kho chung)
  tide: TideLocal;                // thú triều: công trạng, hình phạt
  clan: ClanState;                // cống hiến gia tộc, lệnh bài đặc cách (kho gia tộc)
  secret: SecretState;            // bí địa: lượt vào Tàng phương, nguyên tuyền
  lecture: LectureState;          // giảng đường học đường
  arena: ArenaState;              // sân đấu võ
  hall: HallState;                // đại điện
  strength: Record<string, StrengthTrain>; // sức lực vĩnh viễn tập bằng Thỉ Cổ (khóa = id Cổ)
  training: TrainingState;        // rèn luyện hằng ngày (chỉ số thân thể vĩnh viễn, có trần theo chuyển)
  daily: DailyState | null;       // nhiệm vụ hằng ngày (null = chưa giao bộ việc nào)
  align: Align;                   // chính đạo / ma đạo / tán tu
  maTam: number;                  // điểm ma tâm 0–100: từ 30 bị truy nã, 100 bị trục xuất
  pvp: PvpLocal;                  // PvP và truy nã phía người chơi
  npc: NpcState;                  // việc NPC ngoài bản đồ nhờ hôm nay — game/npcs.ts
  lair: LairState;                 // sào huyệt thú vương
  khuyenVuong: KvState;            // truyền thừa Khuyển Vương (Tam Xoa sơn)
  tinVuong: TvState;               // truyền thừa Tín Vương (Tam Xoa sơn)
  baoVuong: BvState;               // truyền thừa Bạo Vương (Tam Xoa sơn)
  linhTuyen: { timer: number; made: number } | null; // suối linh từ Tuyền Noãn Cổ
  recipeGaps: Record<string, number[]>; // cổ phương tàn: id → chỉ số bước còn ẩn
  soulWound: { v: number; at: number } | null; // hồn thương do phản phệ hợp luyện (tự lành theo giờ)
}

/** Sào huyệt thú vương: ngày vào gần nhất mỗi sào huyệt, những sào huyệt đã phá, lần vào đang dở */
export interface LairState { done: Record<string, string>; cleared: string[]; run: LairRun | null }
export interface LairRun { id: string; floor: number; fight: number; seed: number; party?: string /* id phòng trận tổ đội (đi cùng tổ) */ }

/** Phe của người chơi: chính đạo (trong gia tộc), ma đạo (bị trục xuất), tán tu (gia tộc bị diệt) */
export type Align = "chinh" | "ma" | "tan-tu";
/** PvP phía người chơi: cầm lệnh truy nã, miễn PvP tới lúc nào, đã lĩnh thưởng truy nã ai hôm nào, được đánh trả ai tới lúc nào */
/** Việc NPC nhờ trong ngày: việc đang nhận (theo id NPC) và NPC đã trả việc */
export interface NpcState { day: string; jobs: Record<string, Quest>; done: string[] }
export interface PvpLocal { order: boolean; shieldUntil: number; claimed: Record<string, string>; revenge: Record<string, number> }

/** Rèn luyện hằng ngày: chỉ số đã rèn (cộng vào thân thể), ngày, việc đã rèn hôm nay, buổi đang rèn */
export interface TrainingState {
  gained: { hp: number; str: number; def: number; speed: number };
  day: string;
  done: string[];                                  // id việc (data/training.ts) đã rèn hôm nay
  job: { kind: string; left: number } | null;      // buổi đang rèn: id việc, giây còn lại
}

/** Một việc hằng ngày: loại, số cần, đã làm (tu luyện tính bằng giây), đã trả chưa */
export interface DailyTask { kind: "kill" | "explore" | "feed" | "family" | "train" | "cultivate"; n: number; have: number; claimed: boolean }
/** Nhiệm vụ hằng ngày: ngày, các việc, đã mở rương chưa */
export interface DailyState { day: string; tasks: DailyTask[]; chest: boolean }

/** Tập sức bằng một loài Thỉ Cổ: sức đã tăng (thuộc về thân thể) và ngày tập gần nhất */
export interface StrengthTrain { gained: number; day: string }

/** Đồ cất ở nhà: không mang theo người nên không mất khi tử vong lúc thám hiểm */
export interface HomeState {
  items: Record<string, number>;
  materials: Record<string, number>;
  stones: number;
  house: number;                  // 0: nhà nhỏ cấp sẵn (chỉ chứa đồ) · 1–4: bậc trúc lâu đã mua
  rent: { kind: string; until: number } | null; // đang thuê phòng khách điếm (tăng hồi thể lực, không cất đồ)
  rest: boolean;                  // đang nghỉ ngơi ở nhà (tăng hồi thể lực; tự tắt khi làm việc khác)
  garden?: GardenPlot[];          // vườn (trúc lâu có sân trở lên)
  fence?: number;                 // hàng rào xây riêng: 0 chưa có · 1 rào tre · 2 rào tre thương xanh
  rentAt?: number;                // mốc tính tiền cho thuê phòng (trúc lâu ba tầng)
  leafDay?: string;               // ngày thúc lá sinh cơ gần nhất
  leafCount?: number;             // số lá đã thúc trong ngày đó
}

export type DoorKind = "safe" | "hurt" | "poison" | "death";
export interface InhStage {
  kind: "suc" | "chien" | "bay" | "khoa";
  guards?: string[];     // ải thủ vệ: id dã thú, đánh lần lượt
  king?: boolean;        // ải cuối: thêm thú vương
  doors?: DoorKind[];    // ải bẫy: 3 cửa
  keyGu?: string;        // ải chìa khóa: cần Cổ này (đã luyện hóa)
  giveGu?: string;       // phần thưởng chắc chắn: Cổ này (chìa khóa / tăng sức cho ải sau)
}
/** Một truyền thừa (riêng hoặc đợt chung) */
export interface Inheritance {
  id: string;
  ownerRank: number;
  path: string;          // PathId lưu phái của chủ nhân truyền thừa
  demonic: boolean;      // truyền thừa ma đạo (bẫy) — chỉ lộ khi đã vào
  stages: InhStage[];
  cleared: number;       // số ải đã phá
  nextAt: number;        // mốc được vào lại
  revealed?: boolean;    // đã vào ít nhất một lần
}
/** Cổ Sư gia tộc thuê vào tổ */
export interface Hire { id: string; name: string; rank: number; until: number }
export interface PartyLocal { id: string | null; hires: Hire[] }
/** Đại điện: thắp hương, phong trưởng lão, bổng lộc */
export interface HallState {
  incenseDay: string;               // ngày thắp hương gần nhất
  incenseStreak: number;            // số ngày thắp liền
  elderAt: number;                  // lúc được phong trưởng lão (0: chưa)
  salaryWeek: number;               // tuần đã nhận bổng lộc
}

/** Sân đấu võ: Giờ võ trong ngày, chuỗi thắng, khảo hạch tuần */
export interface ArenaState {
  day: string;                      // ngày tính lượt Giờ võ
  fights: number;                   // số trận Giờ võ hôm nay
  streak: number;                   // chuỗi thắng hiện tại
  best: number;                     // chuỗi thắng dài nhất
  /** trận Giờ võ đang đấu: khoảng cách tới mép vòng của mỗi bên, thế vừa ra [mình, đối thủ] */
  match: { foe: number; me: number; them: number; round: number; last: ["danh" | "do" | "xo", "danh" | "do" | "xo"] | null; result?: "win" | "lose" | "draw" } | null;
  /** khảo hạch tuần: vòng đang tới, hạng chung cuộc (null: còn đấu), đã nhận giải */
  exam: { week: number; rank: number; round: number; place: number | null; claimed: boolean } | null;
}

/** Giảng đường học đường: buổi giảng hôm nay, vấn đáp, Cổ kinh trong tuần */
export interface LectureState {
  day: string;                      // ngày của buổi giảng
  path: string | null;              // lưu phái được giảng hôm nay
  left: number;                     // giây nghe giảng còn lại
  heard: boolean;                   // đã nghe xong
  answers: number[];                // đáp án đã chọn (vấn đáp)
  bookWeek: number;                 // tuần tính Cổ kinh
  books: number;                    // số lần đọc Cổ kinh trong tuần
}

/** Bí địa gia tộc: lượt vào Tàng phương thất, tu luyện ở nguyên tuyền */
export interface SecretState {
  passUntil: number;                // nhất, nhị chuyển: hạn lượt vào Tàng phương thất (ms)
  spring: boolean;                  // đang tu luyện cạnh nguyên tuyền
  springDay: string;                // ngày tính giới hạn nguyên tuyền
  springUsed: number;               // số giây đã dùng nguyên tuyền trong ngày
}

/** Cống hiến gia tộc (tách riêng với công trạng Lang triều) */
export interface ClanState {
  contrib: number;                  // cống hiến đang có
  earned: number;                   // tổng từng kiếm được (tính mốc ban lệnh bài)
  tokens: number;                   // lệnh bài đặc cách đang giữ
  bought: Record<string, number>;   // đã đổi: "once:<id>" hoặc "r2:<tuần>"
  donated: Record<string, number>;  // đã nộp hôm nay: "<ngày>|<kind>|<id>"
}

export interface TideLocal {
  merit: number;                    // điểm công trạng đang có (tiêu ở bảng tài nguyên)
  earned: number;                   // công trạng kiếm trong đợt hiện tại (bảng chiến công)
  cycle: string | null;             // đợt thú triều đang tính
  fights: Record<string, number>;   // số trận đã đánh trong từng đợt sói
  hiredWave: string[];              // đợt sói tổ máy thuê đã góp
  bossDmg: number;                  // sát thương đã gây cho Lôi Quan Lang trong đợt
  applied: string[];                // hậu quả (thủ làng thất bại / làng bị phá) đã áp
  bought: Record<string, number>;   // số lần đổi món có giới hạn
  penalty?: { until: number; ids: string[] };
}
export interface InheritState {
  list: Inheritance[];
  shared?: { runId: string; cleared: number };
}

export interface GardenPlot { kind: "item" | "mat"; id: string; readyAt: number }

/** Nguyên tác: thân thể Cổ Sư không dùng Cổ cải tạo thì không khác người thường → chỉ số gốc không tăng theo chuyển */
export interface Body {
  hp: number;     // khí huyết gốc
  str: number;    // sức lực (quyền cước)
  def: number;    // da thịt chịu đòn
  speed: number;  // nhanh nhẹn
}

export interface PathState {
  realm: Record<string, number>;  // lưu phái → bậc cảnh giới (0 Bình thường, 1 Chuẩn đại sư…); nhiều lưu phái cùng lúc
  xp: Record<string, number>;     // lưu phái → điểm lĩnh ngộ (đường thường, tới Chuẩn đại sư)
  mix: number;                    // số lưu phái tối đa được trộn trong một sát chiêu (1 = chưa lĩnh ngộ bí pháp trộn)
}

/** Dã thú đã nô dịch: cùng chiến đấu, cần ăn; Nô đạo Cổ trói buộc theo nó */
export interface Pet {
  uid: string;
  enemyId: string;
  king: boolean;
  hp: number;
  satiety: number;
  gu: GuInstance;
}

/** Sát chiêu đã học, mang theo, chiến thuật và việc suy diễn đang làm */
export interface MoveState {
  known: Record<string, number>;   // id sát chiêu → thuần thục 0–100
  equipped: string[];              // mang vào trận (giới hạn theo chuyển)
  tactic: "toan-luc" | "tiet-kiem" | "thu-vung";
  insight: Record<string, number>; // suy diễn đúng hướng nhưng thất bại → cộng tỉ lệ lần sau
  deduce: DeduceJob | null;
  lastDeduce: { hint: string; learned?: string } | null; // kết quả suy diễn chưa xem (hiện hộp kết quả, kể cả khi thất bại)
}

/** Đồ rơi sau trận với thú: vật phẩm, vật liệu, dã Cổ bắt được (id) — chưa vào túi cho tới khi người chơi chọn */
export interface LootDrop {
  from: string;                    // nguồn, để ghi nhật ký (vd. "Hạ Dã Lang")
  items: Record<string, number>;
  materials: Record<string, number>;
  gu: string[];
}

export interface DeduceJob {
  bonus?: number;        // Cổ suy diễn (Linh Quang Nhất Hiện, Chiến Niệm): cộng tỉ lệ thành công
  core: string;          // uid Cổ hạch tâm
  supports: string[];    // uid Cổ phụ
  elapsed: number;
  need: number;          // giây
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
/** Một viên đá mua ở sòng đổ thạch (data/doThach.ts) */
export interface DenRock {
  uid: string;
  counter: "thuong" | "tu-kim" | "cao";
  boughtAt: number;
  gu: string | null;   // Cổ sống bên trong (id GU_GAME), null nếu đá đặc / Cổ chết
  dead?: boolean;      // có Cổ nhưng đã chết
}

export interface PendingEvent {
  id: string;          // id trong EXPLORE_EVENTS
  at: number;
  enemyId?: string;    // dã thú gặp phải
  king?: boolean;      // là thú vương
  pack?: number;       // Lôi Quan Lang dẫn bầy: số Điện Lang theo cùng
  wildGu?: string[];   // dã Cổ ký sinh trong thú vương / thủ lĩnh bầy
  mult?: number;       // thú ở vùng đi xa: hệ số máu / công
  trapped?: boolean;   // thú sa bẫy: mất TRAP_HP_CUT khí huyết
  offer?: { item: string; qty: number; price: number }; // thương nhân
  hint?: { id: string; at: [number, number] }; // Cổ Sư qua đường: chỗ sẽ chỉ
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
  /** chết khi thám hiểm: mất sạch đồ mang theo (vật phẩm, vật liệu: tổng số món) */
  carriedLost?: number;
}

export interface SaveData {
  version: 1;
  epoch?: number; // đợt chơi (game/save.ts, SAVE_EPOCH); thiếu = save trước lần reset 2026-12-22
  character: Character;
  progress: Progress;
  lastSaved: number;
}

/** Sự kiện thám hiểm vừa xảy ra — UI dùng để chạy hoạt ảnh */
/** Một dòng nhật ký đường đi: giờ, tên việc gặp, kết quả */
export interface ExploreLogEntry { at: number; title: string; text: string; tone: LastExplore["tone"] }

export interface LastExplore {
  id: string;            // id sự kiện (exploreEvents)
  at: number;            // thời điểm (ms) — khóa để phát hoạt ảnh một lần
  text: string;          // kết quả ngắn
  tone: "good" | "bad" | "neutral" | "wait";
  enemyId?: string;
  outcome?: "win" | "retreat" | "death" | "draw" | "escape" | "caught";
}

/** Nhiệm vụ chính tuyến: bước hiện tại + bộ đếm sự kiện của bước đó */
export interface MainQuestState { step: number; counts: number[];
  /** đã xem cảnh của bước này (data/mainScenes.ts); sang bước mới thì về chưa xem */
  seen?: boolean }

/** Một lần lấy thú / Cổ trên bản đồ: ai tới trước được trước, máy chủ sau này chốt theo `at` */
export interface SpawnClaim { id: string; window: number; at: number }
