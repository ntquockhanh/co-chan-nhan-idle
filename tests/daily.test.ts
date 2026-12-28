// Rèn luyện hằng ngày và nhiệm vụ hằng ngày (người chơi chốt 2026-12-27)
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity, simulateOffline, tick } from "../src/game/progression";
import { startTraining, tickTraining, trainBlock, trainCap, trainStep, trainingToday } from "../src/game/training";
import { claimDaily, dailyCultivate, dailyEvent, dailyToday, openDailyChest, rollDaily, taskDone } from "../src/game/daily";
import { mainQuestEvent } from "../src/game/mainQuestEvents";
import { bodyOf, maxHpOf } from "../src/game/vitality";
import { TRAIN_GAIN_MAX, TRAIN_GAIN_MIN, TRAIN_SECONDS, TRAIN_STAMINA } from "../src/data/training";
import { DAILY_COUNT, DAILY_TASK_STONES } from "../src/data/daily";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const now = Date.now(), tomorrow = now + 24 * 3600 * 1000;

// ── Rèn luyện ──
const base: any = newProgress(c);
ok(base.training && base.training.job === null && base.daily === null, "save mới có trạng thái rèn luyện, chưa có việc hằng ngày");
let p: any = startTraining(setActivity(base, "ren-luyen"), "ganh-da", now);
ok(p.activity === "ren-luyen" && p.training.job?.kind === "ganh-da" && p.stamina === base.stamina - TRAIN_STAMINA, "bắt đầu rèn: trừ thể lực, vào hoạt động rèn");
ok(trainBlock(p, "danh-coc", now) === "Đang rèn việc khác", "đang rèn thì không rèn việc khác");
const t1: any = { ...p, training: { ...p.training } }; tickTraining(t1, TRAIN_SECONDS - 1, () => 0.5, now);
ok(t1.activity === "ren-luyen" && t1.training.gained.hp === 0, "chưa đủ giờ thì chưa cộng");
const t2: any = { ...p }; tickTraining(t2, TRAIN_SECONDS, () => 1, now);
const step = trainStep("hp", 1);
ok(t2.activity === "nghi" && Math.abs(t2.training.gained.hp - step * TRAIN_GAIN_MAX) < 1e-9, "đủ giờ: cộng theo khoảng ngẫu nhiên (cao nhất)");
const t3: any = { ...p }; tickTraining(t3, TRAIN_SECONDS, () => 0, now);
ok(Math.abs(t3.training.gained.hp - step * TRAIN_GAIN_MIN) < 1e-9, "thấp nhất của khoảng");
ok(trainBlock(t2, "ganh-da", now) === "Hôm nay đã rèn", "mỗi việc một buổi mỗi ngày");
ok(trainBlock({ ...t2, stamina: 100 }, "ganh-da", tomorrow) === null, "qua ngày thì rèn lại được");
ok(trainBlock({ ...t2, stamina: TRAIN_STAMINA - 1 }, "danh-coc", now) === `Cần ${TRAIN_STAMINA} thể lực`, "thiếu thể lực thì không rèn");
// tới trần
let q: any = { ...base, stamina: 10000 };
for (let d = 0; d < 40; d++) {
  const at = now + d * 24 * 3600 * 1000;
  q = startTraining({ ...q, activity: "ren-luyen" }, "ganh-da", at);
  tickTraining(q, TRAIN_SECONDS, () => 1, at);
}
ok(q.training.gained.hp === trainCap("hp", 1), "không vượt trần chuyển 1");
ok(trainBlock(q, "ganh-da", tomorrow * 2) === "Đã chạm trần của chuyển này", "chạm trần thì khóa tới khi lên chuyển");
ok(trainBlock({ ...q, rank: 2 }, "ganh-da", tomorrow * 2) === null, "lên chuyển thì rèn tiếp");
ok(trainBlock({ ...q, rank: 2, training: { ...q.training, gained: { ...q.training.gained, speed: 1 } } }, "chay-vach", tomorrow * 2) === "Đã chạm trần của chuyển này", "chuyển 2 không thêm trần tốc độ");
ok(maxHpOf(q) === q.body.hp + trainCap("hp", 1) && bodyOf(q).str === q.body.str, "khí huyết rèn được cộng vào thân thể");
// bỏ dở buổi rèn: chuyển việc khác thì buổi đó không giữ, rèn lại được
const quit: any = setActivity(p, "tu-luyen");
ok(trainBlock({ ...quit, stamina: 100 }, "danh-coc", now) === null, "bỏ dở buổi rèn thì không bị khóa");
// vòng tick online và offline
let on: any = tick(c, p, TRAIN_SECONDS + 1);
ok(on.activity === "nghi" && on.training.gained.hp > 0, "vòng tick online: rèn xong");
const off = simulateOffline(c, p, TRAIN_SECONDS + 30).progress;
ok(off.training.gained.hp > 0 && off.activity !== "tu-luyen", "vắng mặt: rèn nốt buổi, không tự vào bế quan");

// ── Nhiệm vụ hằng ngày ──
const day = new Date(now).toDateString();
const a = rollDaily(1, "thanh-mao-son", day), b = rollDaily(1, "thanh-mao-son", day);
ok(JSON.stringify(a) === JSON.stringify(b), "cùng ngày cùng bộ việc");
ok(a.length === DAILY_COUNT && new Set(a.map((t) => t.kind)).size === DAILY_COUNT, "đủ việc, không trùng loại");
let d: any = { ...newProgress(c), daily: { day, tasks: [
  { kind: "kill", n: 2, have: 0, claimed: false }, { kind: "explore", n: 2, have: 0, claimed: false },
  { kind: "train", n: 1, have: 0, claimed: false }, { kind: "cultivate", n: 1, have: 0, claimed: false }], chest: false } };
ok(claimDaily(d, 0, now) === d, "chưa xong thì không trả được");
mainQuestEvent(d, { type: "kill", enemyId: "da-lang", rank: 1 });
dailyEvent(d, { type: "kill" }, now);
ok(taskDone(dailyToday(d, now).tasks[0]), "săn thú đếm qua sự kiện chính tuyến");
const st = d.nguyenThach;
d = claimDaily(d, 0, now);
ok(d.nguyenThach === st + DAILY_TASK_STONES && d.daily.tasks[0].claimed, "trả việc: nhận nguyên thạch");
ok(claimDaily(d, 0, now) === d, "mỗi việc trả một lần");
dailyEvent(d, { type: "kill" }, now);
ok(d.daily.tasks[0].have === 2, "việc đã trả thì không đếm thêm");
dailyCultivate(d, 59, now);
ok(!taskDone(d.daily.tasks[3]), "tu luyện tính theo phút");
dailyCultivate(d, 1, now);
ok(taskDone(d.daily.tasks[3]), "đủ 1 phút bế quan");
ok(openDailyChest(d, () => 0.5, now) === d, "chưa trả đủ thì chưa mở rương");
dailyEvent(d, { type: "explore" }, now); dailyEvent(d, { type: "explore" }, now); dailyEvent(d, { type: "train" }, now);
for (let i = 1; i < 4; i++) d = claimDaily(d, i, now);
const st2 = d.nguyenThach, m0 = Object.values(d.materials as Record<string, number>).reduce((s, n) => s + n, 0);
d = openDailyChest(d, () => 0.5, now);
ok(d.daily.chest && d.nguyenThach > st2 && Object.values(d.materials as Record<string, number>).reduce((s, n) => s + n, 0) > m0, "mở rương: nguyên thạch, vật liệu");
ok(openDailyChest(d, () => 0.5, now) === d, "rương mở một lần mỗi ngày");
ok(dailyToday(d, tomorrow).day !== day && dailyToday(d, tomorrow).tasks.every((t) => !t.claimed && t.have === 0), "qua ngày giao bộ việc mới");
const cul: any = { ...setActivity(newProgress(c), "tu-luyen"), daily: { day: new Date().toDateString(), tasks: [{ kind: "cultivate", n: 1, have: 0, claimed: false }], chest: false } };
ok(tick(c, cul, 30).daily!.tasks[0].have === 30, "vòng tick online đếm giây bế quan");
ok(simulateOffline(c, cul, 120).progress.daily!.tasks[0].have === 0, "vắng mặt không tính vào việc bế quan");
console.log(fail ? `daily: ${fail} lỗi` : "daily: qua hết");
if (fail) process.exit(1);
