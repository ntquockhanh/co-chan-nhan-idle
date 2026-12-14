// Ngã rẽ khi thám hiểm: chọn lối, Cổ điều tra, tự đi tránh / đánh, save cũ
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { chooseFork, newProgress, setActivity, tick } from "../src/game/progression";
import { atFork, autoForkIndex, ensureForks, FORK_AHEAD, FORK_SIZE, scoutSight } from "../src/game/exploreForks";
import { EXPLORE_INTERVAL } from "../src/game/explore";
import { newGu } from "../src/game/guSystem";
import { loadSave } from "../src/game/save";
import { marketFixed } from "../src/game/trade";
import { zonesOf } from "../src/data/exploreZones";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };

const base = () => { const p: any = newProgress(c); p.stamina = 999; return p; };

// rút sẵn đủ bước, mỗi bước 2–3 lối
const p0 = base(); const f = ensureForks(p0);
ok(f.steps.length === FORK_AHEAD && f.steps.every((s) => s.length >= FORK_SIZE[0] && s.length <= FORK_SIZE[1]), "rút sẵn 2 bước, mỗi bước 2–3 lối");
const again = ensureForks(p0); ok(again === f, "cùng vùng thì giữ ngã rẽ cũ");
p0.exploreZone = zonesOf(p0.areaKey).find((z) => z.id !== p0.exploreZone)!.id; ok(ensureForks(p0) !== f, "đổi vùng thì rút lại");

// tắt tự đi: đi đủ một lượt thì đứng ở ngã rẽ, không tự rút sự kiện
let p: any = base(); p.autoExplore = false; p = setActivity(p, "tham-hiem");
const n0 = p.totalExplores; p = tick(c, p, EXPLORE_INTERVAL + 5);
ok(atFork(p) && p.totalExplores === n0, "tắt tự đi: dừng ở ngã rẽ chờ chọn");
p = tick(c, p, 60); ok(atFork(p) && p.totalExplores === n0, "đứng chờ bao lâu cũng không tự đi");
const want = p.exploreForks.steps[0][1], next = p.exploreForks.steps[1];
const q = chooseFork(c, p, 1);
ok(q.totalExplores === n0 + 1 && !atFork(q), "chọn lối thì đi một lượt");
ok(q.exploreForks!.steps[0] === next || JSON.stringify(q.exploreForks!.steps[0]) === JSON.stringify(next), "bước sau dồn lên thành bước sắp tới");
ok(q.lastExplore?.id === want || q.pendingEvent?.id === want || want === "yen-binh", `đúng sự kiện của lối đã chọn (${want})`);
ok(p.exploreForks.steps[0][1] === want, "không sửa Progress cũ");
const low = { ...p, stamina: 0 }; ok(chooseFork(c, low, 0) === low, "thiếu thể lực thì không đi");

// bật tự đi: vẫn tự rút như trước
let a: any = base(); a = setActivity(a, "tham-hiem"); a = tick(c, a, EXPLORE_INTERVAL * 3 + 1);
ok(a.totalExplores >= 1 && !atFork(a), "bật tự đi: tự chọn lối");

// tầm nhìn theo chuyển Cổ điều tra
const s: any = base(); ok(scoutSight(s) === 0, "không có Cổ điều tra: mù");
s.gu.push({ ...newGu("fire-eye-gu", "mua", 3), refined: false }); ok(scoutSight(s) === 0, "chưa luyện hoá thì chưa thấy");
s.gu[0].refined = true; ok(scoutSight(s) === 2, "tam chuyển: thấy 2 bước");
const e: any = base(); const ear = { ...newGu("earth-communication-ear-grass", "mua", 2), refined: true, satiety: 0 }; e.gu.push(ear);
ok(scoutSight(e) === 1, "Địa Thính Nhĩ Thảo (nhị chuyển): thấy 1 bước");
e.materials["ginseng-roots"] = 3; const fed = tick(c, e, 1);
ok(fed.materials["ginseng-roots"] < 3 && fed.gu[0].satiety > 50, "ăn rễ nhân sâm trong túi vật liệu");
const shop = marketFixed(c, Date.now()); ok(shop.some((g) => g.kind === "gu" && g.id === "earth-communication-ear-grass"), "bán ở chợ làng");

// tự chọn: tránh / đánh / mù
const r0 = () => 0;
ok(autoForkIndex(["da-thu", "truot-doc", "nhat-vat-lieu"], 1, "tranh", r0) === 2, "tránh chiến: chọn vật liệu, bỏ dã thú");
ok(autoForkIndex(["nhat-vat-lieu", "da-thu"], 1, "danh", r0) === 1, "chiến đấu: tìm dã thú");
ok(autoForkIndex(["ran-doc", "da-thu"], 1, "tranh", r0) === 0, "tránh chiến: thà rắn độc còn hơn dã thú");
const pick = new Set<number>(); for (let i = 0; i < 50; i++) pick.add(autoForkIndex(["thi-the-co-su", "da-thu", "ran-doc"], 0, "tranh"));
ok(pick.size === 3, "không có Cổ: chọn bừa cả lối xấu");

// save cũ: thiếu hai trường mới
const old: any = { ...newProgress(c) }; delete old.exploreForks; delete old.exploreMode;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const ld: any = loadSave(); ok(ld && ld.progress.exploreForks === null && ld.progress.exploreMode === "tranh", "save cũ: không có ngã rẽ, chế độ tránh chiến");

console.log(fail ? `${fail} LỖI` : "forks: qua hết"); process.exit(fail ? 1 : 0);
