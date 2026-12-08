// Hợp luyện mô phỏng (thay mini game cũ).
// Nguyên tác (Saga of Gu, ch. 98, 121, 320, 389, 494, 829): Cổ thành phần phải đã thuộc về mình; người luyện phân ý niệm dung hợp song song,
// chân nguyên bao quanh, liên tục ném nguyên thạch vào luồng sáng tới khi Cổ mới thành hình. Buông ý niệm → sáng tắt, Cổ văng ra, thất bại;
// thất bại thì vật liệu mất, Cổ thành phần có thể chết; người luyện bị phản phệ (thân thể; linh hồn do phân tâm, khó chữa hơn), Cổ càng
// cao chuyển phản phệ càng nặng; làm đúng hết vẫn có thể hỏng. Cổ phương chuyển hóa nhiều bước, hỏa hầu và thời điểm phải chính xác;
// nguyên tác có phép luyện bằng lửa, khói, băng. Bản mệnh Cổ không mất khi thất bại. Cổ phương tàn: giá trị tùy mức hoàn chỉnh.
// Game: mọi con số dưới đây do game đặt (người chơi đã chốt bảng tỉ lệ mục tiêu 2026-12-08).

/** Nhịp mô phỏng (giây) */
export const FS_TICK = 0.1;

/** Tỉ lệ thành công mục tiêu khi thao tác tốt: [chuyển Cổ kết quả][không chuyên, đại sư, chuẩn tông sư].
 *  Bậc Luyện đạo 0 = không chuyên, 2 = đại sư, 3 = chuẩn tông sư (trần phàm); bậc 1 nội suy.
 *  Nguyên tác: hợp luyện tứ – ngũ chuyển thường không tới 1/10 (ch. 121); hiểu Cổ càng sâu tỉ lệ càng cao (ch. 99); chuyển càng
 *  cao càng khó (ch. 106); đại tông sư luyện Cổ phàm tam – ngũ chuyển liền tay (ch. 1440); chuẩn chí tôn đại tông sư luyện Tiên Cổ
 *  được 50% đã là đáng sợ (ch. 1569). → Người thường tứ chuyển < 10%, bậc cao luyện Cổ phàm khá chắc tay.
 *  Game: con số cụ thể do game đặt (chỉnh 2026-12-08 theo yêu cầu người chơi: chuẩn tông sư phải trên 50%). */
export const FS_TARGET: Record<number, [number, number, number]> = {
  1: [0.8, 0.95, 0.98],
  2: [0.6, 0.9, 0.96],
  3: [0.3, 0.75, 0.9],
  4: [0.08, 0.45, 0.75],
  5: [0.01, 0.2, 0.5],
};
/** Tỉ lệ cuối = mục tiêu × (độ hoàn thiện)^FS_QUALITY_POW */
export const FS_QUALITY_POW = 1.5;

/** Số sợi ý niệm tối thiểu theo chuyển (Cổ phương ít Cổ thì phải bao thêm vật liệu chính) */
export const FS_MIN_THREADS: Record<number, number> = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3 };
/** Ý niệm: khởi đầu, trần; tụt mỗi giây theo chuyển (×(0,5–1,5) ngẫu nhiên); mỗi lần củng cố + */
export const FS_THREAD_START = 80;
export const FS_THREAD_MAX = 100;
export const FS_DRIFT: Record<number, number> = { 1: 7, 2: 10, 3: 14, 4: 15, 5: 18 };
export const FS_REINFORCE = 30;
/** Sợi ý niệm yếu (dưới mức này) làm dược tính hao dần (phần bước mỗi giây); chạm 0 quá FS_DROP_GRACE giây thì buông hẳn */
export const FS_WEAK_THREAD = 25;
export const FS_WEAK_LOSS = 0.04;
export const FS_DROP_GRACE = 1;
/** Cổ giãy: mỗi giây có xác suất một sợi bị giật mạnh */
export const FS_JOLT_CHANCE: Record<number, number> = { 1: 0.03, 2: 0.05, 3: 0.08, 4: 0.12, 5: 0.16 };
export const FS_JOLT = 22;
/** Mỗi bậc Luyện đạo giảm tốc tụt ý niệm 12% */
export const FS_SKILL_DRIFT = 0.12;
/** Cổ kết quả cao hơn chuyển người luyện: tụt ý niệm và hao chân nguyên ×1,25 mỗi chuyển chênh lệch */
export const FS_RANK_GAP = 1.25;

/** Luồng sáng 0–100: vùng vừa đủ; tự yếu mỗi giây; mỗi viên nguyên thạch +; quá sáng thì Cổ bị thiêu (ý niệm tụt thêm mỗi giây) */
export const FS_LIGHT_START = 55;
export const FS_LIGHT_BAND: [number, number] = [35, 75];
export const FS_LIGHT_DECAY: Record<number, number> = { 1: 5, 2: 6, 3: 8, 4: 10, 5: 12 };
export const FS_STONE_LIGHT = 16;
export const FS_OVERLIGHT = 90;
export const FS_OVERLIGHT_BURN = 12;
/** Nguyên thạch mỗi lần ném = nguyên thạch cổ phương / số lần ném dự kiến theo chuyển (đo bằng bot chơi tốt) → tổng xấp xỉ giá cổ phương */
export const FS_THROWS_EXPECTED: Record<number, number> = { 1: 16, 2: 24, 3: 40, 4: 58, 5: 75 };

/** Chân nguyên bao quanh: hao mỗi giây = % dung lượng không khiếu (theo chuyển Cổ kết quả) */
export const FS_ESSENCE_DRAIN: Record<number, number> = { 1: 0.004, 2: 0.005, 3: 0.006, 4: 0.007, 5: 0.008 };

/** Tiến độ dung hợp mỗi giây khi luồng sáng trong vùng (100 = xong) → 50–110 giây */
export const FS_PROGRESS_RATE: Record<number, number> = { 1: 2, 2: 1.6, 3: 1.3, 4: 1.1, 5: 0.9 };
/** Số bước cổ phương theo chuyển (tứ chuyển 6–8 tùy cổ phương) */
export const FS_STEPS: Record<number, [number, number]> = { 1: [2, 2], 2: [3, 3], 3: [4, 5], 4: [6, 8], 5: [10, 10] };
/** Thời gian kịp làm một bước (giây) theo bậc Luyện đạo 0–3 (gồm đổi hỏa hầu + đẩy vật liệu tới khi tan) */
export const FS_STEP_WINDOW = [6, 6.5, 7, 8];
/** Đổi hỏa hầu: mất chừng này giây lửa mới ổn định (chưa ổn định tính như sai hỏa hầu) */
export const FS_FIRE_SWITCH = 1;
/** Vật liệu tan như nến (nguyên tác ch. 2232): giữ đẩy vào chừng này giây theo chuyển; bước điều hỏa: giữ hỏa hầu ổn định chừng ấy */
export const FS_MELT_TIME: Record<number, number> = { 1: 1.2, 2: 1.4, 3: 1.6, 4: 1.8, 5: 2 };
/** Khuyết điểm trong lúc tan (phần bước, nếu sai suốt cả lúc tan): sai hỏa hầu; luồng sáng ngoài vùng. Bỏ nhầm vật liệu: hỏng trọn bước.
 *  Mỗi bước mất tối đa trọn 1 phần. Trễ bước: mất trọn bước, vật liệu chưa bỏ vào thành phế, mọi sợi ý niệm bị giật. */
export const FS_WRONG_FIRE_LOSS = 0.6;
export const FS_OFFBAND_LOSS = 0.4;
export const FS_WRONG_MAT_LOSS = 1;
export const FS_LATE_JOLT = 15;

/** Hỏa hầu — nguyên tác: luyện bằng lửa, khói, băng */
export type FireMode = "lua" | "khoi" | "bang";
export const FIRE_MODES: Record<FireMode, { name: string; icon: string }> = {
  lua: { name: "Lửa", icon: "🔥" },
  khoi: { name: "Khói", icon: "💨" },
  bang: { name: "Băng", icon: "❄" },
};

/** Phản phệ khi thất bại: % khí huyết tối đa; hồn thương (từ tam chuyển) làm ý niệm tụt nhanh hơn ở lần sau, tự lành theo giờ */
export const FS_BACKLASH_HP: Record<number, number> = { 1: 0.05, 2: 0.1, 3: 0.2, 4: 0.35, 5: 0.5 };
export const FS_SOUL_WOUND: Record<number, number> = { 1: 0, 2: 0, 3: 0.15, 4: 0.3, 5: 0.5 };
export const FS_SOUL_WOUND_MAX = 0.8;
export const FS_SOUL_HEAL_PER_HOUR = 0.1;
/** Dừng giữa chừng: phản phệ còn một nửa; chuẩn tông sư (bậc 3) cảm được thất bại sắp tới, dừng thì giữ lại nửa vật liệu, không phản phệ */
export const FS_ABORT_BACKLASH = 0.5;
export const FS_SENSE_REALM = 3;
export const FS_SENSE_REFUND = 0.5;
/** Đại sư trở lên (bậc 2) thấy trước bước kế tiếp */
export const FS_FORESEE_REALM = 2;

/** Xử lý vật liệu (nguyên tác ch. 1440, 1569, 1645, 926: luyện bỏ tạp chất trước; xử lý kém để lại khuyết điểm, tổn hại thì mất đạo ngân).
 *  Giữ để nung, nhiệt tăng đều; thả tay trong vùng vừa độ. Mỗi vật liệu nhân thẳng vào tỉ lệ thành công (càng nhiều vật liệu càng khó).
 *  Phẩm giảm dần từng 2% theo khoảng cách tới tâm: mỗi "nấc" nhiệt lệch khỏi tâm −2% (100 → 98 → 96 → 94 → …).
 *  Non lửa: −2% mỗi nấc, thấp nhất = không xử lý (80%). Quá lửa hại gấp đôi: −2% mỗi nửa nấc, thấp nhất 60% (tổn hại).
 *  Nấc = nửa bề rộng vùng × FS_PURITY_NOTCH → vùng hiển thị (tâm − nửa rộng … tâm + nửa rộng/2) là phần còn ≥ 96%;
 *  Luyện đạo cao vùng rộng hơn nên nấc thưa hơn.
 *  Nhiệt chạm 100 thì vật liệu cháy, tính quá lửa. */
export const FS_PROC_SPEED: Record<number, number> = { 1: 22, 2: 26, 3: 30, 4: 35, 5: 40 };
export const FS_PROC_HALF_WIDTH: Record<number, number> = { 1: 12, 2: 10, 3: 8, 4: 6, 5: 5 };
/** Mỗi bậc Luyện đạo nới vùng vừa độ thêm 15% */
export const FS_PROC_REALM_WIDEN = 0.15;
export const FS_PROC_CENTER: [number, number] = [55, 80];
export const FS_PURITY_STEP = 0.02;
export const FS_PURITY_NOTCH = 0.5;
export const FS_PURITY_OVER_MULT = 2;
/** Không xử lý (hoặc non lửa tới cùng) = vật liệu thô */
export const FS_PURITY_RAW = 0.8;
export const FS_PURITY_BURNT = 0.6;

/** Cổ phương tàn (thưởng Tín Vương): ẩn nửa số bước (làm tròn lên); mỗi lần luyện lộ ra các bước đã đi tới */
export const FS_REMNANT_HIDE = 0.5;
