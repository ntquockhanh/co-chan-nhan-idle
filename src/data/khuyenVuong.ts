// Truyền thừa Khuyển Vương (cột vàng, Nô đạo) trên Tam Xoa sơn.
// Nguyên tác (Saga of Gu / truyện, ch. 324, 346–351): muốn vào phải luyện hóa Nô Khuyển Cổ nhất chuyển; 100 vòng, độ khó tăng vọt
// mỗi 10 vòng; vòng 1–30 loại người không chuyên Nô đạo, 30–50 chỉ còn tinh anh, 50–80 người nền tảng sâu, 90–100 thường phải
// ngũ chuyển. Mỗi vòng là một bầy chó có thú vương cầm đầu, được chọn giữa vài bầy, mỗi bầy một phần thưởng (Cẩu Đảm Cổ, Nô Khuyển
// Cổ nhị chuyển…); lối ra chỉ mở theo kỳ. Giống chó nguyên tác: Lôi Văn Khuyển, Thích Khuyển (hedgedog), Cúc Thu Điền Khuyển (bầy
// rất đoàn kết, thú vương nhỏ trốn trong bầy), Cương Giáp Khuyển (giáp da sẫm). Chó sợ hãi đánh dưới sức, phải tốn tâm lực khống
// chế; Cẩu Đảm Cổ (nhị chuyển, phụ trợ Nô đạo) xóa nỗi sợ cho bầy chó trong tầm.
// Game: mọi con số dưới đây do game đặt (chờ người chơi chốt).

export type DogBreed = "loi-van" | "thich" | "cuc-thu" | "cuong-giap";
export interface DogBreedDef { id: DogBreed; name: string; atk: number; hp: number; note: string }
/** Chỉ số một con chó thường (game) */
export const DOG_BREEDS: Record<DogBreed, DogBreedDef> = {
  "loi-van":    { id: "loi-van",    name: "Lôi Văn Khuyển",     atk: 6, hp: 30, note: "Giống phổ biến, đông, dễ hoảng." },
  "thich":      { id: "thich",      name: "Thích Khuyển",       atk: 4, hp: 50, note: "Lông như gai, khó giết." },
  "cuc-thu":    { id: "cuc-thu",    name: "Cúc Thu Điền Khuyển", atk: 7, hp: 34, note: "Bầy rất đoàn kết; thú vương nhỏ trốn trong bầy." },
  "cuong-giap": { id: "cuong-giap", name: "Cương Giáp Khuyển",  atk: 6, hp: 70, note: "Giáp da sẫm màu, thú vương lộ diện." },
};
/** Cúc Thu Điền Khuyển: đủ chừng này con thì cả bầy đánh mạnh thêm */
export const CUC_THU_TEAM_MIN = 20;
export const CUC_THU_TEAM_BONUS = 0.25;
/** Thú vương Cúc Thu trốn trong bầy: chỉ bị đánh tới khi bầy còn dưới tỉ lệ này */
export const CUC_THU_KING_HIDE = 0.3;

/** Bậc thú vương: 1 bách thú vương, 2 thiên thú vương, 3 vạn thú vương (game) */
export type KingTier = 1 | 2 | 3;
export const KING_NAME: Record<KingTier, string> = { 1: "bách thú vương", 2: "thiên thú vương", 3: "vạn thú vương" };
/** Chỉ số thú vương = chó thường giống đó × hệ số; thú vương còn sống thì cả bầy thêm sĩ khí */
export const KING_MULT: Record<KingTier, { atk: number; hp: number }> = { 1: { atk: 12, hp: 25 }, 2: { atk: 60, hp: 150 }, 3: { atk: 300, hp: 900 } };
export const KING_MORALE = 0.15;
/** Thú vương ngã: bầy của nó mất chừng này sĩ khí */
export const KING_FALL_MORALE = 0.3;
/**
 * Thú vương địch bậc cao hơn mọi thú vương của ta: bầy chó của ta khiếp sợ, mất chừng này sĩ khí mỗi bậc chênh.
 * (Muốn đối đầu vạn thú vương ở vòng 90–100 phải có vạn thú vương — tức Nô Khuyển Cổ ngũ chuyển, cần ngũ chuyển như nguyên tác.)
 */
export const KING_FEAR = 0.35;

/**
 * Nô Khuyển Cổ theo chuyển: mỗi con giữ được một nhóm chó (con số) và (từ nhị chuyển) một thú vương bậc tương ứng.
 * Cổ cao hơn chuyển của người chơi thì không dùng được — vì thế vòng 90–100 (vạn thú vương) cần ngũ chuyển như nguyên tác.
 */
export const NO_KHUYEN_CAP: Record<number, { dogs: number; king: KingTier | 0 }> = {
  1: { dogs: 10, king: 0 }, 2: { dogs: 60, king: 1 }, 3: { dogs: 400, king: 2 }, 4: { dogs: 2500, king: 2 }, 5: { dogs: 15000, king: 3 },
};
/** Cẩu Đảm Cổ theo chuyển: số chó trong tầm được xóa nỗi sợ (đánh đủ sức) */
export const CAU_DAM_RANGE: Record<number, number> = { 2: 150, 3: 1200, 4: 8000, 5: 60000 };

/** Sĩ khí chó khi sợ (không được khống chế) */
export const DOG_FEAR_MORALE = 0.55;
/** Mỗi điểm tâm lực tối đa khống chế được chừng này con chó × chuyển người chơi (đánh đủ sức) */
export const DOGS_PER_TAM_LUC = 2;

/** Đội hình: hệ số đánh ra / nhận vào */
export type Formation = "xong" | "giu" | "vay";
export const FORMATIONS: Record<Formation, { name: string; desc: string; atk: number; taken: number }> = {
  xong: { name: "Xông lên", desc: "Đánh mạnh hơn nhưng chịu đòn nặng hơn.", atk: 1.25, taken: 1.25 },
  giu:  { name: "Giữ thế", desc: "Chịu đòn nhẹ hơn, đánh yếu hơn.", atk: 0.85, taken: 0.75 },
  vay:  { name: "Vây đánh", desc: "Đông gấp rưỡi địch thì đánh mạnh; ít người thì vây hở, yếu đi.", atk: 1.2, taken: 1 },
};
export const VAY_MIN_RATIO = 1.5;
export const VAY_WEAK = 0.9;

// ── Vòng đấu ──
export const KV_ROUNDS = 100;
/** Chân truyền cột vàng (người đầu tiên mỗi mùa qua vòng 100): một trong hai khuyển hoàng theo về làm thú nô dịch (nguyên tác ch. 391) */
export const KV_TRUE_DOGS = ["ung-minh", "ba-hoang"];
/** Bầy địch vòng 1 và tăng mỗi vòng trong 10 vòng đầu (vòng 10 ~ 60 con như nguyên tác) */
export const KV_BASE_COUNT = 6;
export const KV_GROWTH_FIRST = 1.29;
/** Mỗi 10 vòng: số chó địch ×, và mỗi vòng trong bậc tăng thêm */
export const KV_TIER_MULT = 2.4;
export const KV_IN_TIER = 0.07;
/** Thú vương địch theo vòng: [từ vòng, bậc] */
export const KV_ENEMY_KING: [number, KingTier][] = [[15, 1], [41, 2], [91, 3]];
/** Mỗi trận tối đa chừng này lượt giao tranh; hết lượt mà chưa phân thắng bại thì bên còn yếu hơn thua */
export const KV_MAX_TICKS = 40;
/** Bầy chó hoang trong truyền thừa không có Cổ Sư chỉ huy: sĩ khí thấp hơn bầy được khống chế (thú vương vẫn cộng thêm) */
export const KV_ENEMY_MORALE = 0.7;
/**
 * Chó có Cổ Sư Nô đạo chỉ huy (bày trận, dồn đòn, rút con bị thương) đánh hiệu quả hơn hẳn bầy hoang; càng tinh thông Nô đạo
 * càng giỏi. Nguyên tác: vòng 10 Phương Nguyên (kiếp trước là Cổ Sư Nô đạo) dùng 28 con, chỉ mất 9 con mà chặn được gần 60 con;
 * vòng 1–30 loại người không chuyên Nô đạo. Hệ số = gốc + mỗi bậc cảnh giới Nô đạo.
 */
export const KV_COMMAND_BASE = 1.2;
export const KV_COMMAND_PER_REALM = 0.8;
/** Thắng: nô dịch được chừng này phần bầy địch còn sống + đã ngã (bầy địch thua chạy tán loạn) */
export const KV_CAPTURE = 0.45;
/** Lối ra mở sau mỗi chừng này vòng (lưu tiến độ ở đó) */
export const KV_EXIT_EVERY = 10;
/** Nô Khuyển Cổ: 10 vòng đầu vòng nào cũng thưởng (nguyên tác: nhận cả chục Nô Khuyển Cổ nhất chuyển), sau đó chỉ vòng chia hết cho số này */
export const KV_NK_EVERY = 5;
/** Vào truyền thừa: thể lực, số lần mỗi ngày (game) */
export const KV_STAMINA = 60;
export const KV_ENTRIES_PER_DAY = 1;
/** Mới vào lần đầu: thiên lực cho nô dịch chừng này Lôi Văn Khuyển hoang (để có bầy mà đánh vòng 1) */
export const KV_START_DOGS = 8;
/** Nguyên thạch mỗi vòng thắng = vòng × hệ số */
export const KV_STONES_PER_ROUND = 3;

/**
 * Lịch mở (chung mọi người chơi, người chơi chốt 2026-12-08): một mùa truyền thừa kéo dài 4 tuần, chia 4 đợt; mỗi đợt mở 4 ngày
 * rồi nghỉ 3 ngày. Tiến độ giữ suốt mùa; sang mùa mới thì truyền thừa làm mới (mọi người làm lại từ vòng 1, bảng xếp hạng mới).
 */
export const KV_OPEN_DAYS = 4;
export const KV_CYCLE_DAYS = 7;
export const KV_SEASON_CYCLES = 4;
/** Mốc tính lịch (00:00 giờ Việt Nam, thứ Hai 7/12/2026) */
export const KV_EPOCH = Date.UTC(2026, 11, 6, 17, 0, 0);

/** Phần thưởng có thể có của một bầy (theo bậc 10 vòng) */
export type KvReward = { kind: "no-khuyen"; rank: number; n: number } | { kind: "cau-dam"; rank: number } | { kind: "stones"; n: number };
