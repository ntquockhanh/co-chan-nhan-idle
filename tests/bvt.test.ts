const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, tickMut } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { loadSave } from "../src/game/save";
import { bvEnter, bvEnterBlock, bvRound, bvCanExit, bvExit, bvPower, eggPower, isEmpress, bvOdds } from "../src/game/baoVuong";
import { tvRound } from "../src/game/tinVuong";
import { springBlock, plantSpringEgg, tickSpring } from "../src/game/linhTuyen";
import { fusionCommit, fsStart, fsRate, hasSureGu } from "../src/game/fusionSim";
import { KV_EPOCH } from "../src/data/khuyenVuong";
import { BV_DOOR_MULT, BV_EMPRESS_ROUNDS, BV_HP, BV_CHECKPOINT_HEAL, BV_STAMINA, BV_TRUE_GU } from "../src/data/baoVuong";
import { LT_INTERVAL, LT_STONES } from "../src/data/linhTuyen";
import { GU_GAME, RECIPES } from "../src/data/guGame";
import { marketFixed, cityGu } from "../src/game/trade";
import { settleTrueClaim, claimTrue } from "../src/game/tamVuongTrue";
import { kvFight } from "../src/game/khuyenVuong";
import { localStore } from "../src/game/worldStore";
import { KV_TRUE_DOGS } from "../src/data/khuyenVuong";
import { ENEMIES } from "../src/combat/battle";
import { petSoulCost, soulCap } from "../src/game/noDao";
const questPoolHasUnique = () => ENEMIES.filter((e) => e.unique).length !== 2;
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = KV_EPOCH + 3600_000;
function mk(rank = 4, viem = 1) {
  const p: any = newProgress(c); p.rank = rank; p.areaKey = "tam-xoa"; p.stamina = 300; p.activity = "nghi";
  p.gu = [{ ...newGu("exploding-egg-gu", "mua", 1), refined: true }];
  p.paths = { ...p.paths, realm: { ...p.paths.realm, viem } };
  return p;
}
const inside = (p: any, round = 0, hp = BV_HP) => ({ ...p, baoVuong: { ...p.baoVuong, inside: true, round, hp, season: 0, cycle: 0 } });

// chìa khóa, chợ
ok(GU_GAME["exploding-egg-gu"]?.rank === 1 && GU_GAME["exploding-egg-gu"].path === "viem", "Bạo Đản Cổ: nhất chuyển Viêm đạo");
ok(marketFixed(c, Date.now(), "thuong-doi").some((g: any) => g.id === "exploding-egg-gu"), "chợ thành Thương gia bán Bạo Đản Cổ");
ok(!cityGu(T).includes("spring-egg-gu") && !cityGu(T).includes("undefeated-hundred-battles-gu"), "chân truyền không bày ở chợ");
const noKey = { ...mk(), gu: [] };
ok(/Bạo Đản Cổ/.test(bvEnterBlock(noKey, T) ?? ""), "không có Bạo Đản Cổ: không vào được");
ok(bvEnterBlock(mk(), T) === null, "đủ điều kiện thì vào được");
const e1 = bvEnter(mk(), T, () => 0.5);
ok(e1.baoVuong.inside && e1.baoVuong.hp === BV_HP && e1.stamina === 300 - BV_STAMINA, "vào: khí huyết đầy, trừ thể lực");
ok(/Hôm nay/.test(bvEnterBlock({ ...bvExit(e1), stamina: 300 }, T) ?? ""), "mỗi ngày vào một lần");
ok(/cột lam/.test(bvEnterBlock({ ...mk(), tinVuong: { ...mk().tinVuong, inside: true } }, T) ?? ""), "đang ở cột lam thì không vào cột đỏ");

// sức, Đản Hậu, cửa đá
ok(bvPower(mk(4, 3)) > bvPower(mk(4, 1)) && bvPower(mk(4, 1)) > bvPower(mk(4, 0)), "cảnh giới Viêm đạo tăng sức phá");
ok(BV_EMPRESS_ROUNDS.length === 8 && BV_EMPRESS_ROUNDS.every((r) => r < 100), "tám vòng Đản Hậu, không trùng cửa đá");
ok(isEmpress(11) && !isEmpress(12) && eggPower(11) > eggPower(12) * 1.3, "vòng Đản Hậu mạnh gấp bội bầy thường");
ok(eggPower(100) > eggPower(99) * 1.2, `cửa đá ×${BV_DOOR_MULT}`);

// một vòng
const pw = inside(mk(4, 3), 0);
const w = bvRound(pw, "xa", () => 0.5);
ok(w.result.win && w.progress.baoVuong.round === 1 && w.progress.baoVuong.hp < BV_HP && w.progress.nguyenThach > pw.nguyenThach, "thắng: sang vòng, mất ít khí huyết, có nguyên thạch");
const weak = inside(mk(4, 0), 59, 90);
const l = bvRound(weak, "xa", () => 0.5);
ok(!l.result.win && l.progress.baoVuong.round === 59 && l.progress.baoVuong.hp < 90 && l.progress.baoVuong.inside, "thua: mất khí huyết, ở lại vòng đó");
const dead = bvRound(inside(mk(4, 0), 59, 3), "du", () => 0.5);
ok(dead.result.out && dead.progress.baoVuong.round === 0 && dead.progress.baoVuong.checkpoint === 0 && !dead.progress.baoVuong.inside, "khí huyết về 0: bị đẩy ra, làm lại từ vòng 1");
const cp = bvRound(inside(mk(5, 3), 9, 50), "xa", () => 0.5);
ok(cp.result.win && Math.abs(cp.progress.baoVuong.hp - (50 - cp.result.hp + BV_CHECKPOINT_HEAL)) < 1e-9, "qua mốc 10 vòng: hồi thêm khí huyết");
ok(bvCanExit(cp.progress.baoVuong, T) && bvExit(cp.progress).baoVuong.checkpoint === 10, "ra ở mốc: lưu vòng 10");
const o = bvOdds(mk(4, 1), 60, "xa"), o2 = bvOdds(mk(4, 1), 60, "du");
ok(o2.win > o.win && o2.hpWin > o.hpWin && o2.hpLose > o.hpLose, "dụ nổ: cửa thắng cao hơn nhưng mất nhiều khí huyết hơn");

// thưởng
const emp = bvRound(inside(mk(5, 3), 10), "du", () => 0.5);
ok(emp.result.win && emp.result.gu && GU_GAME[emp.result.gu].path === "viem" && GU_GAME[emp.result.gu].rank === 3, "hạ Đản Hậu vòng 11: Cổ Viêm đạo tam chuyển");
const emp2 = bvRound(inside(mk(5, 3), 54), "du", () => 0.5);
ok(emp2.result.win && GU_GAME[emp2.result.gu!].rank === 4, "Đản Hậu từ vòng 55: Cổ Viêm đạo tứ chuyển");
const door = bvRound({ ...inside(mk(5, 3), 99), rank: 9 }, "du", () => 0.5);
ok(door.result.win && door.progress.baoVuong.claim === "cho" && !door.progress.gu.some((g: any) => g.defId === "spring-egg-gu"), "phá cửa đá vòng 100: chờ kho chung chốt chân truyền, chưa nhận ngay");
const dw = settleTrueClaim(door.progress, "bao", true, () => 0.5);
ok(dw.reward === BV_TRUE_GU && dw.progress.gu.some((g: any) => g.defId === "spring-egg-gu") && dw.progress.baoVuong.claim === "nhan", "người đầu tiên: nhận Tuyền Noãn Cổ");
const dl = settleTrueClaim(door.progress, "bao", false);
ok(!dl.reward && !dl.progress.gu.some((g: any) => g.defId === "spring-egg-gu") && dl.progress.baoVuong.claim === "truot", "người đến sau: không nhận chân truyền");
ok(settleTrueClaim(dw.progress, "bao", true).progress === dw.progress, "đã chốt rồi thì không nhận lần nữa");
ok(/100 vòng/.test(bvEnterBlock({ ...bvExit(door.progress), stamina: 300, baoVuong: { ...bvExit(door.progress).baoVuong, entryDay: "" } }, T) ?? ""), "qua đủ 100 vòng thì không vào lại trong mùa");
const ns = bvEnter({ ...bvExit(door.progress), stamina: 300 }, KV_EPOCH + 28.1 * 86400_000, () => 0.3);
ok(ns.baoVuong.round === 0 && ns.baoVuong.best === 0 && ns.baoVuong.season === 1, "mùa mới: làm lại từ đầu");

// Tín Vương vòng 100: Bách Chiến Bất Bại Cổ
const ptv: any = { ...newProgress(c), rank: 9 }; ptv.paths = { ...ptv.paths, realm: { luyen: 3 } };
ptv.tinVuong = { ...ptv.tinVuong, inside: true, round: 99, mats: 99, season: 0 };
const t100 = tvRound(ptv, 30, "binh-thuong", false, () => 0.5);
ok(t100.result.win && t100.progress.tinVuong.claim === "cho", "Tín Vương vòng 100: chờ chốt chân truyền");
ok(settleTrueClaim(t100.progress, "tin", true).progress.gu.some((g: any) => g.defId === "undefeated-hundred-battles-gu"), "Tín Vương: người đầu tiên nhận Bách Chiến Bất Bại Cổ");

// Khuyển Vương: khuyển hoàng làm thú nô dịch
const pk: any = { ...newProgress(c), rank: 4 }; pk.khuyenVuong = { ...pk.khuyenVuong, round: 100, claim: "cho" };
const kw = settleTrueClaim(pk, "khuyen", true, () => 0.1);
const pet = kw.progress.pets.find((x: any) => KV_TRUE_DOGS.includes(x.enemyId));
const edef = ENEMIES.find((e) => e.id === pet?.enemyId)!;
ok(pet && kw.reward === edef.name && pet.hp === edef.hp && !pet.king && pet.gu.defId === "dog-enslave-gu", "Khuyển Vương: người đầu tiên nhận một khuyển hoàng làm thú nô dịch (đủ khí huyết)");
ok(petSoulCost(edef.rank, false) <= soulCap(pk), "khuyển hoàng vừa hồn lực tứ chuyển");
ok(!questPoolHasUnique(), "khuyển hoàng không xuất hiện ngoài hoang dã, nhiệm vụ, thủ vệ");

// Bách Chiến Bất Bại Cổ khi hợp luyện
const r4 = RECIPES.find((r) => r.minRank === 4)!;
const pf: any = { ...newProgress(c), rank: 4, chanNguyen: 1000, gu: [{ ...newGu("undefeated-hundred-battles-gu", "hoang", 4), refined: true }] };
ok(hasSureGu(pf) && !hasSureGu({ ...pf, gu: [{ ...pf.gu[0], refined: false }] }), "phải luyện hóa Bách Chiến Bất Bại Cổ mới dùng được");
const pc = fusionCommit(pf, r4, true);
ok(!pc.gu.some((g: any) => g.defId === "undefeated-hundred-battles-gu"), "dùng khi đặt lò: Cổ mất ngay");
ok(fusionCommit(pf, r4, false).gu.length === 1, "không dùng thì Cổ còn nguyên");
const fs = { ...fsStart(pf, r4, 1000, 1, 0), sure: true, loss: 3 };
ok(fsRate(fs) === 1, "dung hợp xong là chắc thành (kể cả khi có khuyết điểm)");

// Tuyền Noãn Cổ — suối linh
const egg = { ...newGu("spring-egg-gu", "hoang", 4), refined: true };
const ps: any = { ...newProgress(c), rank: 4, chanNguyen: 500, gu: [egg] };
ok(/đầy/.test(springBlock(ps, egg.uid, 800) ?? ""), "chân nguyên chưa đầy: chưa chôn được");
ok(/tứ chuyển/.test(springBlock({ ...ps, rank: 3 }, egg.uid, 500) ?? ""), "dưới tứ chuyển: chưa chôn được");
ok(/luyện hóa/.test(springBlock({ ...ps, gu: [{ ...egg, refined: false }] }, egg.uid, 500) ?? ""), "chưa luyện hóa: chưa chôn được");
const planted = plantSpringEgg(ps, egg.uid, 500, 123);
ok(planted.linhTuyen?.made === 123 && planted.chanNguyen === 0 && planted.gu.length === 0, "chôn: mất Cổ, vét cạn chân nguyên, có suối linh");
ok(/một/.test(springBlock({ ...planted, chanNguyen: 500, gu: [egg] }, egg.uid, 500) ?? ""), "mỗi người chỉ một suối linh");
const pt: any = { ...planted, nguyenThach: 0 };
const got1 = tickSpring(pt, LT_INTERVAL - 1);
ok(got1 === 0 && pt.nguyenThach === 0, "chưa đủ một chu kỳ: chưa có");
const got2 = tickSpring(pt, 1 + LT_INTERVAL * 2);
ok(got2 === LT_STONES * 3 && pt.nguyenThach === LT_STONES * 3, "mỗi chu kỳ cho nguyên thạch (cộng dồn khi vắng mặt)");
const sum: any = { nguyenThach: 0, tuVi: 0, chanNguyen: 0, crack: 0, explores: 0, events: [] };
const pm: any = { ...planted, nguyenThach: 0, stipendTimer: -1e9 };
tickMut(c, pm, LT_INTERVAL, sum, false);
ok(pm.nguyenThach >= LT_STONES, "vòng tick thường cũng cộng suối linh");

// save cũ
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.baoVuong; delete old.progress.linhTuyen;
LS["ccn-save-v1"] = JSON.stringify(old);
const ld = loadSave()!.progress;
ok(ld.baoVuong?.round === 0 && ld.baoVuong.hp === BV_HP && ld.linhTuyen === null, "save cũ: có trạng thái cột đỏ mặc định, chưa có suối linh");
// Khuyển Vương vòng 100: chờ chốt
const pk2: any = { ...newProgress(c), rank: 5 }; pk2.paths = { ...pk2.paths, realm: { no: 3 } };
pk2.khuyenVuong = { ...pk2.khuyenVuong, inside: true, round: 99, dogs: { "loi-van": 1e6 }, kings: [{ breed: "loi-van", tier: 3 }], season: 0 };
const kf = kvFight(pk2, 0, "xong", () => 0.5);
ok(kf.fight.win && kf.progress.khuyenVuong.claim === "cho" && !kf.progress.pets?.length, "Khuyển Vương vòng 100: chờ chốt chân truyền, chưa nhận ngay");
(async () => {
// kho chung: chỉ người đầu tiên
const st = localStore;
const w1 = await claimTrue(st, 7, "bao", "a", "A", 1), w2 = await claimTrue(st, 7, "bao", "b", "B", 2), w1b = await claimTrue(st, 7, "bao", "a", "A", 3);
ok(w1 && !w2 && w1b, "kho chung chốt người đầu tiên mỗi mùa; báo lại vẫn là người đó");
ok(await claimTrue(st, 7, "tin", "b", "B", 4) && await claimTrue(st, 8, "bao", "b", "B", 5), "mỗi cột, mỗi mùa chốt riêng");

  console.log(fail ? `${fail} LỖI` : "TẤT CẢ OK");
})();
