const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, capacityOf } from "../src/game/progression";
import { actAlerts, exploreHint } from "../src/game/exploreHints";
import { maxHpOf, maxStaminaOf } from "../src/game/vitality";
import { zonesOf } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
/** Nhân vật khoẻ, đầy thể lực, đã xem cảnh, đã tới mọi vùng — không có gì phải nhắc gấp */
function mk() {
  const p: any = newProgress(c);
  p.rank = 2; p.activity = "nghi"; p.hp = maxHpOf(p); p.stamina = maxStaminaOf(p); p.chanNguyen = capacityOf(c, p);
  p.mainQuest = { ...p.mainQuest, step: 999, seen: true };
  p.visitedZones = zonesOf(p.areaKey).map((z) => z.id);
  return p;
}
const id = (p: any) => exploreHint(c, p)?.id;

ok(id(mk()) === "go", "rảnh, đã tới hết vùng → nhắc Lên đường");
ok(id({ ...mk(), visitedZones: [] }) === "fog", "còn vùng chưa tới → nhắc chạm vùng mờ");
ok(id({ ...mk(), pendingEvent: { id: "da-thu" } }) === "event", "đang gặp sự kiện → ưu tiên cao nhất");
const inj = { ...mk(), injured: true, hp: 1, pendingEvent: null };
ok(id(inj) === "injured" && /phút/.test(exploreHint(c, inj)!.text), "trọng thương → nhắc nghỉ, có số phút");
ok(!/ăn đồ/.test(exploreHint(c, { ...inj, items: {} })!.text), "không có đồ trị thương → không nhắc ăn");
ok(/ăn đồ/.test(exploreHint(c, { ...inj, items: { "thit-thu": 1 } })!.text), "có thịt thú → nhắc ăn ở tab Nhân vật");
ok(id({ ...mk(), activity: "tu-luyen" }) === "busy", "đang bế quan → nhắc xuất quan");
ok(id({ ...mk(), stamina: 0 }) === "stamina", "hết thể lực → nhắc nghỉ");
ok(/Bật nút tự đi/.test(exploreHint(c, { ...mk(), stamina: 0, autoExplore: false })!.text), "chưa bật tự đi → nhắc bật");
ok(id({ ...mk(), hp: 1 }) === "low-hp", "khí huyết thấp (chưa trọng thương) → nhắc nghỉ");
ok(id({ ...mk(), chanNguyen: 0 }) === "low-essence", "chân nguyên cạn → nhắc tu luyện");
ok(id({ ...mk(), activity: "tham-hiem", autoExplore: false }) === "auto", "đang đi, chưa bật tự đi → gợi ý bật");
ok(exploreHint(c, { ...mk(), activity: "tham-hiem", autoExplore: true }) === null, "đang đi, mọi thứ ổn → không nhắc");
const fresh: any = newProgress(c); fresh.rank = 1; fresh.hp = maxHpOf(fresh); fresh.stamina = maxStaminaOf(fresh); fresh.chanNguyen = capacityOf(c, fresh);
ok(id(fresh) === "scene", "save mới: có cảnh chương I chưa xem → nhắc chạm dấu thoại");

// chấm báo
const a0 = actAlerts(c, mk());
ok(!a0.party, "chưa vào tổ → không chấm tổ đội");
ok(actAlerts(c, { ...mk(), party: { id: "x", hires: [] } }).party, "đang trong tổ → chấm tổ đội");
ok(a0.lair, "Cổ Nguyệt ở nhà (Thanh Mao sơn) → có sào huyệt gần → chấm");
ok(actAlerts(c, { ...mk(), inherit: { list: [{ id: "i", ownerRank: 2, path: "luc", demonic: false, stages: [{ kind: "suc" }], cleared: 0, nextAt: 0 }] } }, 1e13).inherit,
  "truyền thừa riêng chưa phá xong, tới giờ vào → chấm");
ok(typeof a0.tide === "boolean", "thú triều trả về đúng / sai");

console.log(fail ? `${fail} lỗi` : "hints: qua hết");
if (fail) process.exit(1);
