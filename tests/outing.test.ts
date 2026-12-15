const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { currentZone, encounterEnemy, exploreTurn, rollEventId } from "../src/game/explore";
import { autoForkIndex, takeFork } from "../src/game/exploreForks";
import { zonesOf } from "../src/data/exploreZones";
import { TRAP_BEAST_BAIT, TRAP_MAX, TRAP_MS, endOuting, extendOuting, goalsOf, placeTrap, settleOuting, startOuting, trapBlock } from "../src/game/outing";
import { GATHER_NEED, OUTING_EXTRA, OUTING_STEPS, TRAP_HP_CUT, TRAP_SPOIL_MS, outingHere } from "../src/game/outingRules";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const W = {} as any;
const base = (): any => ({ ...newProgress(c), rank: 3, stamina: 1000, hp: 1e6, autoExplore: false, activity: "tham-hiem" });

// ── save ──
ok(newProgress(c).outing === null && newProgress(c).traps.length === 0, "save mới: không có chuyến, không có bẫy");
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.outing; delete old.progress.traps;
LS["ccn-save-v1"] = JSON.stringify(old);
const ld = loadSave()!.progress;
ok(ld.outing === null && Array.isArray(ld.traps) && ld.traps.length === 0, "save cũ: mặc định outing, traps");

// ── mục tiêu ──
const p0 = base();
const goals = goalsOf(p0), z = currentZone(p0);
ok(!goals.some((g) => (g.kind as string) === "co") && goals.some((g) => g.kind === "vat" && g.need === GATHER_NEED) && goals.some((g) => g.kind === "thu"), "vùng nhà: có gom và săn, không có mục tiêu bắt Cổ");
const gVat = goals.find((g) => g.kind === "vat")!, gThu = goals.find((g) => g.kind === "thu")!;
// thẻ khớp mục tiêu ra nhiều hơn
const count = (p: any, id: string) => { let n = 0, s = 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 4000; i++) if (rollEventId(p, r) === id) n++; return n; };
ok(count(startOuting(p0, gVat), "nhat-vat-lieu") > count(p0, "nhat-vat-lieu") * 1.5, "mục tiêu gom: lối nhặt vật liệu ra nhiều hơn");
// gom đúng thứ cần tìm, đếm vào mục tiêu
const pv: any = startOuting(p0, gVat); pv.materials = { ...pv.materials };
exploreTurn(c, pv, null, W, false, "nhat-vat-lieu");
ok(outingHere(pv)!.got >= 2 && pv.materials[gVat.id] === outingHere(pv)!.got + (p0.materials[gVat.id] ?? 0), "nhặt vật liệu: đúng thứ cần tìm, gấp đôi, đếm vào mục tiêu");
// săn thú: gặp đúng loài
const pt: any = startOuting(p0, gThu);
exploreTurn(c, pt, null, W, false, "da-thu");
ok(pt.pendingEvent?.enemyId === gThu.id, "săn thú: gặp đúng loài mục tiêu");

ok(autoForkIndex(["yen-binh", "nhat-vat-lieu", "tui-nguyen-thach"], 1, "tranh", Math.random, "nhat-vat-lieu") === 1 && autoForkIndex(["yen-binh", "tui-nguyen-thach"], 1, "tranh") === 1, "tự đi có Cổ điều tra: chọn lối khớp mục tiêu trước");

// ── hết chuyến ──
const run: any = { ...startOuting(p0, gVat), materials: { ...p0.materials } };
for (let i = 0; i < OUTING_STEPS; i++) { takeFork(c, run, 0, null, W, false); if (run.pendingEvent) run.pendingEvent = null, settleOuting(run); }
const o = run.outing;
ok(o.done && o.step === OUTING_STEPS && run.activity === "nghi", "tự chọn: đi đủ 5 chặng thì dừng, chờ về / đi thêm");
const ext: any = setActivity(extendOuting(run), "tham-hiem");
ok(ext.outing.extra === OUTING_EXTRA && !ext.outing.done && ext.activity === "tham-hiem", "đi thêm 3 chặng");
ok(extendOuting({ ...run, outing: { ...o, extra: OUTING_EXTRA } }).outing.extra === OUTING_EXTRA && extendOuting(ext) === ext, "chỉ đi thêm được một lần, khi đã hết chuyến");
ok(endOuting(run).outing === null, "về: bỏ chuyến");
// xong mục tiêu: thưởng thêm
const fin: any = { ...startOuting(p0, gVat), materials: { ...p0.materials }, log: [] };
fin.outing = { ...fin.outing, step: OUTING_STEPS, got: GATHER_NEED };
const before = fin.materials[gVat.id] ?? 0;
settleOuting(fin, () => 0);
ok(fin.materials[gVat.id] === before + GATHER_NEED / 2 && /xong/.test(fin.log.at(-1).text ?? fin.log.at(-1)), "xong mục tiêu gom 8: thưởng thêm 4");
// tự đi: hết chuyến tự mở chuyến mới
const au: any = { ...startOuting(p0, gVat), autoExplore: true, log: [] };
au.outing = { ...au.outing, step: OUTING_STEPS };
settleOuting(au);
ok(au.outing.step === 0 && !au.outing.done && au.activity === "tham-hiem", "tự đi: hết chuyến tự bắt đầu chuyến mới cùng mục tiêu");
// chờ xong sự kiện mới kết thúc
const pend: any = { ...startOuting(p0, gThu), pendingEvent: { id: "da-thu", at: 0 } };
pend.outing = { ...pend.outing, step: OUTING_STEPS };
settleOuting(pend);
ok(!pend.outing.done, "đang dở trận ở chặng cuối: chờ xong mới hết chuyến");

// ── bẫy: chỉ làm thú mất máu ──
const now = Date.now();
const bait = TRAP_BEAST_BAIT;
ok(!!trapBlock({ ...p0, items: {} }, gThu.id, now), "thiếu thịt thú: không đặt được");
const rich: any = { ...p0, items: { ...p0.items, [bait.item]: 99 } };
const t1 = placeTrap(rich, gThu.id, now);
ok(t1.traps.length === 1 && t1.items[bait.item] === 99 - bait.n && rich.traps.length === 0, "đặt bẫy: trừ mồi, bất biến");
ok(!!trapBlock(t1, gThu.id, now), "một nơi chỉ một bẫy");
// chưa chín: thú gặp như thường, bẫy còn
const early: any = { ...t1, traps: [{ ...t1.traps[0], readyAt: now + TRAP_MS }] };
exploreTurn(c, early, null, W, false, "da-thu");
ok(!early.pendingEvent?.trapped && early.traps.length === 1, "chưa chín: không sa bẫy, bẫy còn");
// chín: gặp đúng thú mồi dụ, mất máu, bẫy dùng xong
const ripe: any = { ...t1, traps: [{ ...t1.traps[0], readyAt: now - 1 }] };
exploreTurn(c, ripe, null, W, false, "da-thu");
const pe = ripe.pendingEvent;
ok(pe?.enemyId === gThu.id && pe.trapped && ripe.traps.length === 0, "chín: thú mồi dụ tới, sa bẫy, bẫy dùng xong");
const full0 = encounterEnemy({ ...pe, trapped: false }).hp;
ok(encounterEnemy(pe).hp === Math.round(full0 * (1 - TRAP_HP_CUT)) && encounterEnemy(pe).atk === encounterEnemy({ ...pe, trapped: false }).atk, `sa bẫy: mất ${TRAP_HP_CUT * 100}% khí huyết, công giữ nguyên`);
ok(ripe.gu.length === t1.gu.length && ripe.items["thit-thu"] === t1.items["thit-thu"], "bẫy không tự cho Cổ hay thịt");
// hỏng: bỏ bẫy, thú thường
const rot: any = { ...t1, traps: [{ ...t1.traps[0], readyAt: now - TRAP_SPOIL_MS - 1 }] };
exploreTurn(c, rot, null, W, false, "da-thu");
ok(!rot.pendingEvent?.trapped && rot.traps.length === 0, "quá 24 giờ: bẫy hỏng, bỏ đi");
ok(!trapBlock({ ...rot, traps: [{ ...t1.traps[0], readyAt: now - TRAP_SPOIL_MS - 1 }] }, gThu.id, now), "bẫy hỏng không chiếm chỗ");
// ở nơi khác: không sa bẫy
const moved: any = { ...ripe, traps: [{ ...t1.traps[0], readyAt: now - 1 }], exploreZone: zonesOf(t1.areaKey).find((x) => x.id !== currentZone(t1).id && Object.keys(x.beasts).length)!.id };
exploreTurn(c, moved, null, W, false, "da-thu");
ok(!moved.pendingEvent?.trapped && moved.traps.length === 1, "nơi khác: bẫy không tác dụng");
const full: any = { ...rich, traps: Array.from({ length: TRAP_MAX }, () => ({ area: "x", zone: "y", kind: "thu", target: gThu.id, setAt: now, readyAt: now })) };
ok(!!trapBlock(full, gThu.id, now), `tối đa ${TRAP_MAX} bẫy`);
// save cũ có mục tiêu bắt Cổ / bẫy dã Cổ: bỏ
const old2: any = { version: 1, character: c, progress: { ...newProgress(c), outing: { zone: "a:b", goal: { kind: "co", id: "x", need: 1 }, step: 0, got: 0, extra: 0, done: false },
  traps: [{ area: "a", zone: "b", kind: "co", target: "x", setAt: 0, readyAt: 0 }, { area: "a", zone: "c", kind: "thu", target: "y", setAt: 0, readyAt: 0 }] } };
LS["ccn-save-v1"] = JSON.stringify(old2);
const ld2 = loadSave()!.progress;
ok(ld2.outing === null && ld2.traps.length === 1 && ld2.traps[0].kind === "thu", "save cũ: bỏ mục tiêu bắt Cổ và bẫy dã Cổ");

console.log(fail ? `${fail} LỖI` : "outing: qua hết");
if (fail) process.exit(1);
