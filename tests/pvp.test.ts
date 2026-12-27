// Ma tâm, truy nã, PvP (người chơi chốt 2026-12-27)
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, tick } from "../src/game/progression";
import { addMaTam, bountyOf, canAttack, demonHuntBlock, inSafeZone, isWanted, leaveClan, markAttacked, settlePvp, takeBountyOrder, type PvpTarget } from "../src/game/pvp";
import { atVillage } from "../src/game/home";
import { villageEnterBlock } from "../src/game/worldTravel";
import { loadSave } from "../src/game/save";
import { MA_TAM_ATTACK, MA_TAM_EXPEL, MA_TAM_KILL, MA_TAM_WANTED, PVP_SHIELD_MS } from "../src/data/pvp";
import { areaKeyOf, defaultZoneId } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const now = Date.now();
const home = areaKeyOf(c), gate = defaultZoneId(home);
const base: any = newProgress(c);
ok(base.align === "chinh" && base.maTam === 0 && base.pvp.order === false, "nhân vật mới: chính đạo, ma tâm 0");
ok(atVillage(c, base), "chính đạo ở sơn trại");

// ── ma tâm, truy nã, trục xuất ──
let p: any = addMaTam({ ...base, maTam: 25 }, 10, "thử");
ok(p.maTam === 35 && isWanted(p) && !isWanted({ maTam: 29 }), "từ 30 điểm thì bị truy nã");
ok(bountyOf(29, 1) === 0 && bountyOf(31, 1) > bountyOf(30, 1) && bountyOf(100, 2) === bountyOf(150, 2), "tiền thưởng tăng dần, dừng ở 100");
ok(demonHuntBlock(p, "thiet-gia-thanh") && !demonHuntBlock(base, "thiet-gia-thanh") && !demonHuntBlock(p, "thuong-gia-thanh"), "bị truy nã không vào được Thiết gia thành");
const withHome: any = { ...base, maTam: 95, home: { ...base.home, items: { "thit-thu": 3 }, materials: { "arrow-bamboo": 2 }, stones: 40 } };
p = addMaTam(withHome, 10, "thử");
ok(p.maTam === MA_TAM_EXPEL && p.align === "ma", "tới 100 thì bị trục xuất, thành ma đạo");
ok(Object.keys(p.home.items).length === 0 && Object.keys(p.home.materials).length === 0 && p.home.stones === 0, "đồ trong nhà chưa lấy ra mất hết");
ok(!atVillage(c, p) && villageEnterBlock(c, p) !== null, "ma đạo không còn vào sơn trại");
ok(addMaTam(p, 5, "thử") .align === "ma" && leaveClan(p, "tan-tu", "thử") === p, "không quay đầu được");
const st = p.nguyenThach, t2 = tick(c, { ...p, stipendTimer: 59 }, 2);
ok(t2.nguyenThach === st, "ma đạo không nhận bổng lộc");
const st0 = base.nguyenThach, t3 = tick(c, { ...base, stipendTimer: 59 }, 2);
ok(t3.nguyenThach > st0, "chính đạo vẫn nhận bổng lộc");
ok(leaveClan(base, "tan-tu", "Gia tộc bị diệt.").align === "tan-tu", "tán tu: rời gia tộc khi gia tộc bị diệt");

// ── ai đánh được ai ──
const me = { id: "a", areaKey: "thanh-mao-son", zone: "tms-rung-truc", homeArea: home };
const T = (o: Partial<PvpTarget> = {}): PvpTarget => ({ id: "b", name: "Ất", rank: 1, factionId: "bach", align: "chinh", maTam: 0, areaKey: me.areaKey, zone: me.zone, homeArea: "thanh-mao-son", online: true, shieldUntil: 0, ...o });
ok(canAttack(base, me, T({ online: false }), now).ok === false, "không đánh người offline");
ok(canAttack(base, me, T({ zone: "tms-dinh-nui" }), now).ok === false, "phải cùng vùng");
ok(!canAttack(base, me, T({ zone: gate, homeArea: home }), now).ok && inSafeZone(T({ zone: gate, homeArea: home })), "sơn trại là vùng an toàn");
ok(inSafeZone(T({ areaKey: "thuong-gia-thanh" })) && !inSafeZone(T({ areaKey: "thiet-gia-thanh", maTam: 40 })) && inSafeZone(T({ areaKey: "thiet-gia-thanh" })), "trong thành an toàn, trừ kẻ bị truy nã ở Thiết gia thành");
ok(!canAttack(base, me, T({ shieldUntil: now + 1000 }), now).ok, "người vừa thua được miễn PvP");
ok(!canAttack({ ...base, rank: 3 }, me, T({ rank: 1 }), now).ok, "chênh từ 2 chuyển thì không đánh được");
ok(canAttack({ ...base, rank: 3, pvp: { ...base.pvp, order: true } }, me, T({ rank: 1, maTam: 40 }), now).ok, "trừ khi người thấp hơn đang bị truy nã");
let a = canAttack(base, me, T(), now);
ok(a.ok && a.maTam === MA_TAM_ATTACK, "chính đạo chủ động đánh người vô tội: được, nhưng mang ma tâm");
ok(!canAttack(base, me, T({ maTam: 40 }), now).ok, "săn kẻ bị truy nã phải cầm lệnh");
a = canAttack({ ...base, pvp: { ...base.pvp, order: true } }, me, T({ maTam: 40 }), now);
ok(a.ok && a.maTam === 0, "cầm lệnh săn kẻ bị truy nã: không mang ma tâm");
const hit = markAttacked(base, "b", now);
a = canAttack(hit, me, T(), now);
ok(a.ok && a.maTam === 0, "đánh trả kẻ vừa tấn công mình: không mang ma tâm");
a = canAttack({ ...base, align: "ma", maTam: 100 }, me, T(), now);
ok(a.ok, "ma đạo đánh được người ngoài vùng an toàn");

// ── lệnh truy nã ──
ok(takeBountyOrder(base, "thiet-gia-thanh").pvp.order && !takeBountyOrder(base, "thuong-gia-thanh").pvp.order, "nhận lệnh truy nã ở Thiết gia thành");
ok(!takeBountyOrder({ ...base, maTam: 40 }, "thiet-gia-thanh").pvp.order, "kẻ bị truy nã không nhận lệnh");

// ── kết quả trận ──
const lost = settlePvp(c, { ...base, stage: 2 }, { won: false, foe: T(), attacker: false }, now, () => 0);
ok(lost.deathCount === 1 && lost.stage === 1 && lost.pvp.shieldUntil === now + PVP_SHIELD_MS, "thua: tử vong theo luật chết, được miễn PvP");
const hunter: any = { ...base, pvp: { ...base.pvp, order: true } };
const w1 = settlePvp(c, hunter, { won: true, foe: T({ maTam: 50 }), stonesTaken: 7, attacker: true }, now);
ok(w1.nguyenThach === base.nguyenThach + 7 + bountyOf(50, 1) && w1.maTam === 0, "thắng kẻ bị truy nã khi cầm lệnh: nhận nguyên thạch, tiền thưởng, không ma tâm");
const w2 = settlePvp(c, w1, { won: true, foe: T({ maTam: 50 }), attacker: true }, now);
ok(w2.nguyenThach === w1.nguyenThach, "mỗi người chỉ lĩnh thưởng một lần mỗi ngày");
const w3 = settlePvp(c, base, { won: true, foe: T(), attacker: true }, now);
ok(w3.maTam === MA_TAM_KILL, "ra tay hạ người vô tội: thêm ma tâm");
const w4 = settlePvp(c, base, { won: true, foe: T({ factionId: "co-nguyet" }), attacker: true }, now);
ok(w4.align === "ma" && w4.maTam === MA_TAM_EXPEL, "giết người cùng gia tộc: trục xuất ngay");
const w5 = settlePvp(c, hit, { won: true, foe: T(), attacker: true }, now);
ok(w5.maTam === 0, "thắng khi đánh trả: không ma tâm");

// ── save cũ ──
const old: any = { ...newProgress(c) }; delete old.align; delete old.maTam; delete old.pvp; delete old.training; delete old.daily;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const ld: any = loadSave();
ok(ld && ld.progress.align === "chinh" && ld.progress.maTam === 0 && ld.progress.pvp && ld.progress.training && ld.progress.daily === null, "save cũ: chính đạo, ma tâm 0, có trạng thái rèn luyện");
console.log(fail ? `pvp: ${fail} lỗi` : "pvp: qua hết");
if (fail) process.exit(1);
