// Tự đánh xem diễn biến: eventBattle phải chặn y như resolveEvent, và phiên trận tự động (diễn từng lượt) cho cùng kết quả với mô phỏng tức thì
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { eventBattle, resolveEvent } from "../src/game/explore";
import { createBattle, simulateBattle, ENEMIES } from "../src/combat/battle";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const base: any = { ...newProgress(c), activity: "nghi" };
const wolf = ENEMIES.find((e) => e.id === "da-lang") ?? ENEMIES[0];
const p: any = { ...base, pendingEvent: { id: "da-thu", at: 0, enemyId: wolf.id } };

ok(eventBattle(p, "danh")?.id === wolf.id, "Đánh → có trận để xem");
ok(eventBattle(p, "chay") === null, "Bỏ chạy → không có trận");
ok(eventBattle({ ...p, pendingEvent: null }, "danh") === null, "không có sự kiện → không có trận");
// thu phục khi không có Nô đạo Cổ: resolveEvent chặn trước trận → eventBattle cũng không mở trận
const tame = resolveEvent(c, p, "thu-phuc", seeded(1));
ok(tame.progress.pendingEvent && eventBattle(p, "thu-phuc") === null, "thu phục bị chặn trước trận thì không mở trận");
// phiên tự động diễn từng lượt = mô phỏng tức thì (cùng hạt ngẫu nhiên)
for (let k = 1; k <= 20; k++) {
  const a = simulateBattle(c, p, wolf, seeded(k));
  const s = createBattle(c, p, wolf, seeded(k), false);
  while (!s.done()) s.act({ type: "auto" });
  const b = s.result();
  if (a.outcome !== b.outcome || a.hpAfter !== b.hpAfter) { ok(false, `trận ${k} khác kết quả`); break; }
  if (k === 20) ok(true, "20 trận: diễn từng lượt cho cùng kết quả với tổng kết ngay");
}
// tổng kết sau khi xem = tổng kết ngay
const r = simulateBattle(c, p, wolf, seeded(7));
const x1 = resolveEvent(c, p, "danh", seeded(9), r), x2 = resolveEvent(c, p, "danh", seeded(9), r);
ok(x1.message === x2.message && x1.progress.pendingEvent === null, "resolveEvent dùng kết quả trận đã xem");
console.log(fail ? `${fail} LỖI` : "autofight: qua hết");
if (fail) process.exit(1);
