const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { applyExamFight, claimExam, closeSpar, examFighter, examFoe, examOf, foeStance, joinExam, resolveStance, sparLeft, sparTurn, startSpar } from "../src/game/arena";
import { EXAM_MULT, EXAM_PRIZE, RING_ROUNDS, SPAR_FOES_CO_NGUYET, SPAR_PER_DAY, SPAR_STREAK, SPAR_STREAK_CONTRIB, SPAR_WIN_CONTRIB } from "../src/data/arena";
import { createBattle } from "../src/combat/battle";
import { spotOf, subSpotOf } from "../src/data/navMap";
import { loadSave } from "../src/game/save";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const now = Date.now();
const base: any = newProgress(c);
// luật thế
ok(JSON.stringify(resolveStance("danh", "do")) === JSON.stringify({ me: 1, them: 0 }), "Đánh thua Đỡ: người đánh lùi 1");
ok(JSON.stringify(resolveStance("do", "xo")) === JSON.stringify({ me: 2, them: 0 }), "Đỡ thua Xô: lùi 2");
ok(JSON.stringify(resolveStance("xo", "danh")) === JSON.stringify({ me: 1, them: 0 }), "Xô thua Đánh: lùi 1");
ok(JSON.stringify(resolveStance("danh", "xo")) === JSON.stringify({ me: 0, them: 1 }), "Đánh thắng Xô: địch lùi 1");
ok(JSON.stringify(resolveStance("danh", "danh")) === JSON.stringify({ me: 1, them: 1 }) && resolveStance("do", "do").me === 0 && resolveStance("xo", "xo").them === 1, "cùng thế");
// đối thủ đoán thế: khắc thế vừa ra
ok(foeStance(SPAR_FOES_CO_NGUYET[0], "danh", () => 0) === "do", "đoán thế: Đánh → ra Đỡ");
// trận
let p: any = startSpar(base, 0, now);
ok(p.arena.match && sparLeft(p, now) === SPAR_PER_DAY - 1, "vào trận tính một lượt");
ok(startSpar(p, 1, now) === p, "đang đấu không vào trận khác");
// đối thủ luôn Xô (rand → 0.99 không đoán, thế cuối), ta Đánh → thắng
const alwaysXo = () => 0.99;
for (let i = 0; i < 3; i++) p = sparTurn(c, p, "danh", now, alwaysXo);
ok(p.arena.match.result === "win" && p.clan.contrib === SPAR_WIN_CONTRIB && p.arena.streak === 1, "đẩy địch ra khỏi vòng: thắng, +cống hiến");
ok(sparTurn(c, p, "danh", now, alwaysXo) === p, "hết trận không ra thế nữa");
p = closeSpar(p, now);
ok(p.arena.match === null, "đóng trận");
// thua
let q: any = startSpar(p, 0, now);
for (let i = 0; i < 3; i++) q = sparTurn(c, q, "do", now, alwaysXo);
ok(q.arena.match.result === "lose" && q.arena.streak === 0, "thua: mất chuỗi");
// hết hiệp: đứng Đỡ–Đỡ → hòa
let d: any = closeSpar(q, now); d = startSpar(d, 1, now);
const alwaysDo = () => 0.5; // Xích Thành: 0.2 Đánh, 0.4 Đỡ → 0.5 rơi vào Đỡ
for (let i = 0; i < RING_ROUNDS; i++) d = sparTurn(c, d, "do", now, alwaysDo);
ok(d.arena.match.result === "draw" && d.arena.match.round === RING_ROUNDS, "hết hiệp bằng nhau: hòa");
// giới hạn ngày + chuỗi thưởng
let s: any = { ...base, arena: { ...base.arena, streak: SPAR_STREAK - 1 } };
s = startSpar(s, 0, now); for (let i = 0; i < 3; i++) s = sparTurn(c, s, "danh", now, alwaysXo);
ok(s.clan.contrib === SPAR_WIN_CONTRIB + SPAR_STREAK_CONTRIB, "đủ chuỗi thắng: thưởng thêm");
let lim: any = base; for (let i = 0; i < SPAR_PER_DAY + 2; i++) { lim = startSpar(lim, 0, now); lim = sparTurn(c, lim, "danh", now, alwaysXo); lim = sparTurn(c, lim, "danh", now, alwaysXo); lim = sparTurn(c, lim, "danh", now, alwaysXo); lim = closeSpar(lim, now); }
ok(sparLeft(lim, now) === 0 && lim.clan.contrib === SPAR_WIN_CONTRIB * SPAR_PER_DAY, `tối đa ${SPAR_PER_DAY} trận mỗi ngày`);
ok(sparLeft(lim, now + 86400_000) === SPAR_PER_DAY, "qua ngày đấu lại");
ok(startSpar({ ...base, rank: 3 }, 0, now).arena.match === null, "tam chuyển không vào Giờ võ");
// khảo hạch
let e: any = joinExam(base, now);
ok(examOf(e, now)?.round === 0, "ghi danh");
ok(joinExam(e, now) === e, "một tuần ghi danh một lần");
const f0 = examFoe(c, examOf(e, now)!.week, 1, 0), f2 = examFoe(c, examOf(e, now)!.week, 1, 2);
ok(f0.human && f0.hp < f2.hp && JSON.stringify(f0) === JSON.stringify(examFoe(c, examOf(e, now)!.week, 1, 0)), "đối thủ là người, mạnh dần, cố định theo tuần");
const fp = examFighter(c, { ...e, hp: 1, chanNguyen: 0 });
ok(fp.hp > 1 && fp.chanNguyen > 0 && fp.pets.length === 0, "vào vòng được chữa lành, đầy chân nguyên");
const res = (outcome: string, enemy = f0): any => ({ outcome, enemy, guWear: {}, moveUses: {}, itemsUsed: {}, pathXp: {}, hpAfter: 0 });
const hp0 = e.hp;
let w: any = applyExamFight(e, res("win"), now);
ok(examOf(w, now)!.round === 1 && examOf(w, now)!.place === null, "thắng vòng 1");
let lose: any = applyExamFight(w, res("death"), now);
ok(examOf(lose, now)!.place === 3 && lose.hp === hp0 && !lose.dead, "thua bán kết: hạng ba–tư, không chết, không mất khí huyết");
ok(applyExamFight(lose, res("win"), now) === lose, "đã xếp hạng không đấu tiếp");
const before = lose.nguyenThach;
const cl = claimExam(lose, now);
ok(cl.nguyenThach === before + EXAM_PRIZE[3][0] && cl.clan.contrib === EXAM_PRIZE[3][1], "nhận giải hạng ba–tư");
ok(claimExam(cl, now) === cl, "nhận một lần");
let champ: any = e; for (let i = 0; i < 3; i++) champ = applyExamFight(champ, res("win"), now);
ok(examOf(champ, now)!.place === 1, "thắng cả 3 vòng: hạng nhất");
const out = applyExamFight(e, res("retreat"), now);
ok(examOf(out, now)!.place === 5 && examOf(claimExam(out, now), now)!.claimed === false, "thua tứ kết: không có giải");
ok(examOf(e, now + 8 * 86400_000) === null, "tuần sau ghi danh lại");
// trận thật chạy được với đối thủ người
const b = createBattle(c, examFighter(c, e), f0, () => 0.5, false);
ok(b.result() || b.view(), "createBattle chạy với đối thủ người");
// điều hướng, save cũ
ok(spotOf("san-dau").id === "gia-toc" && subSpotOf("san-dau")?.id === "san-dau", "Sân đấu võ mở tab");
const old: any = { ...newProgress(c) }; delete old.arena;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
ok((loadSave() as any)?.progress.arena?.streak === 0, "save cũ: sân đấu mặc định");
ok(EXAM_MULT.length === 3, "3 vòng");
console.log(fail ? `${fail} LỖI` : "arena: qua hết");
if (fail) process.exit(1);
