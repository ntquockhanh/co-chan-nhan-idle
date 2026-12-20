let ms = 9; Math.random = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
import { newProgress, capacityOf } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
import { ENEMIES, createPartyBattle, armedMoves } from "../src/combat/battle";
import { TAM_TAM_ID, TAM_TAM_COST, MOVE_BY_ID } from "../src/data/killerMoves";
import { learnMove } from "../src/game/killerMoves";
import { GU_GAME } from "../src/data/guGame";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
let seed = 3; const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const mk = (name: string, gus: string[], learn = true) => {
  const c: any = { name, gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };
  let p: any = newProgress(c); p.rank = 3; p.stage = 0; p.body = { hp: 80, str: 10, def: 1, speed: 6 };
  p.gu = ["moonglow-gu", ...gus].map((id) => ({ ...newGu(id, "mua", 3), refined: true })); p.hp = maxHpOf(p); p.chanNguyen = capacityOf(c, p);
  if (learn) p = learnMove(p, TAM_TAM_ID, "test", false);
  return { c, p };
};
ok(["soul-combination-gu", "soul-chain-gu", "flying-soul-gu", "heart-sound-gu", "harmony-gu", "djinn-heart-gu"].every((id) => GU_GAME[id]), "đủ 6 Cổ trong game");
ok(GU_GAME["flying-soul-gu"].desc.includes("Tam Tâm Hợp Hồn") && !GU_GAME["flying-soul-gu"].desc.includes("Chưa dùng được"), "Phi Hồn Cổ: ghi rõ dùng trong hợp kích");
const A = mk("Giáp", ["soul-combination-gu"]), B = mk("Ất", ["soul-chain-gu", "flying-soul-gu"]), C = mk("Bính", ["heart-sound-gu"]);
ok(!A.p.moves.equipped.includes(TAM_TAM_ID), "học xong không chiếm ô mang theo");
ok(!armedMoves(A.p).some((m) => m.def.id === TAM_TAM_ID), "không ra chiêu khi đánh một mình");
const big = { ...ENEMIES.find((e) => e.id === "phi-hung")!, hp: 50000, atk: 5 };
// 2 người
let s = createPartyBattle([A, B], big, rand);
ok(s.view(0).fuse?.why === "Cần đúng 3 người trong trận.", "2 người: không hợp hồn được");
// chưa học
s = createPartyBattle([A, B, mk("Bính", ["heart-sound-gu"], false)], big, rand);
ok(s.view(0).fuse?.why === "Cả ba phải đã học Tam Tâm Hợp Hồn.", "một người chưa học");
s = createPartyBattle([A, B, mk("Bính", [])], big, rand);
ok(s.view(0).fuse?.why === "Cả nhóm thiếu Tâm Âm Cổ.", "thiếu Tâm Âm Cổ");
// một người giữ cả bốn Cổ, người thứ ba không giữ con nào → mỗi người phải dùng Cổ của mình
s = createPartyBattle([mk("Giáp", ["soul-combination-gu", "soul-chain-gu"]), mk("Ất", ["flying-soul-gu", "heart-sound-gu"]), mk("Bính", [])], big, rand);
ok(String(s.view(0).fuse?.why).startsWith("Bính không giữ Cổ thành phần nào"), "người không có Cổ thành phần: không hợp được");
// thanh tốc độ: mỗi người ra chiêu khi tới lượt mình, người cuối cùng ra chiêu thì kích hoạt
const turn = (x: any) => [0, 1, 2].find((i) => x.waiting(i));
/** người đang tới lượt làm một việc (rồi hết lượt) */
const play = (x: any, f: (i: number) => any) => { const i = turn(x); if (i == null) return -1; x.act(i, f(i)); if (x.waiting(i)) x.endTurn(i); return i; };
// đang vận chiêu mà một người rời trận → thất bại, người đã ra chiêu bị phản phệ
s = createPartyBattle([A, B, C], big, rand);
const ess = s.view(0).essence, hp0 = s.members()[0].hp;
const fused0: number[] = [];
for (let k = 0; k < 10 && fused0.length < 2; k++) play(s, (i) => (fused0.includes(i) || fused0.length >= 2 ? { type: "fist" } : (fused0.push(i), { type: "fuse" })));
ok(s.view(fused0[1]).fuse?.waiting.length === 2 && s.view(fused0[0]).fuse?.mine, "hai người ra chiêu, đứng chờ người thứ ba");
const third = [0, 1, 2].find((i) => !fused0.includes(i))!;
for (let k = 0; k < 40 && !s.members()[third].done; k++) play(s, (i) => (i === third ? { type: "escape" } : { type: "fist" }));
ok(s.members()[third].done && !s.view(fused0[0]).fuse?.on && s.view(fused0[0]).events.some((e: any) => String(e.text).includes("Tam Tâm Hợp Hồn thất bại")), "người thứ ba rời trận giữa lúc vận chiêu → thất bại");
const lost = s.view(0).cap * TAM_TAM_COST * 0.5;
ok(fused0.includes(0) ? ess - s.view(0).essence >= lost - 1 && s.members()[0].hp < hp0 : true, "người đã ra chiêu bị phản phệ: mất nửa chân nguyên, mất khí huyết");
ok(s.view(fused0[0]).fuse?.why === "Cả ba phải còn trong trận.", "thiếu người thì không hợp hồn được nữa");
// đủ điều kiện
s = createPartyBattle([A, B, C], big, rand);
ok(s.view(2).fuse?.why === null, "đủ ba người, đủ bốn Cổ → hợp được");
const e0 = [0, 1, 2].map((i) => s.view(i).essence);
const done: number[] = [];
for (let k = 0; k < 12 && done.length < 3; k++) play(s, (i) => (done.includes(i) ? { type: "fist" } : (done.push(i), { type: "fuse" })));
ok(s.view(0).fuse?.on && [0, 1, 2].every((i) => s.view(i).essence < e0[i] - s.view(i).cap * TAM_TAM_COST + 1), "người thứ ba ra chiêu: hợp hồn ngay, mỗi người trả chân nguyên");
ok(s.view(0).fuse?.why === null && s.view(0).fuse?.on, "đang hợp hồn");
// tách hồn: 2 lượt địch
play(s, () => ({ type: "unfuse" }));
const r0 = s.round();
for (let k = 0; k < 20 && s.round() < r0 + 1; k++) play(s, () => ({ type: "fist" }));
ok(s.view(0).fuse?.on && s.view(0).fuse?.leaving === 1, "tách hồn: còn 1 lượt");
for (let k = 0; k < 20 && s.round() < r0 + 2; k++) play(s, () => ({ type: "fist" }));
ok(!s.view(0).fuse?.on, "sau 2 lượt tách xong");
ok(s.view(0).fuse?.why === "Mỗi trận chỉ hợp hồn một lần.", "mỗi trận một lần");
s.retreatAll();
const r = s.result();
ok(r.members.every((m) => m.moveUses[TAM_TAM_ID]?.ok === 1), "cả ba +thuần thục");
ok(Object.keys(r.members[1].guWear).length === 2 && Object.keys(r.members[0].guWear).length === 1, "Cổ người nào giữ thì người đó hao độ bền");
// rút lui cùng nhau
s = createPartyBattle([A, B, C], big, rand);
const d2: number[] = [];
for (let k = 0; k < 12 && d2.length < 3; k++) play(s, (i) => (d2.includes(i) ? { type: "fist" } : (d2.push(i), { type: "fuse" })));
let tries = 0;
while (!s.done() && tries++ < 40) play(s, (i) => (i === 1 ? { type: "escape" } : { type: "fist" }));
const r2 = s.result(); ok(r2.members.every((m) => m.outcome === "retreat"), "một người bỏ chạy thành công → cả ba rút lui");
// thú nô dịch chung tâm lực
const pet = (uid: string) => ({ uid, enemyId: "dien-lang", hp: 90, king: false, name: "Điện Lang" });
const A2 = { ...A, p: { ...A.p, pets: [pet("p1"), pet("p2")], tamLuc: 0 } };
const B2 = { ...B, p: { ...B.p, tamLuc: 100 } };
s = createPartyBattle([A2, B2, C], big, rand);
for (let k = 0; k < 3; k++) play(s, () => ({ type: "fist" }));
const before = s.view(0).events.filter((e: any) => e.type === "attack" && e.actor === "ally").length;
ok(before === 0, "chưa hợp hồn: Giáp cạn tâm lực, thú không đánh");
const d3: number[] = [];
for (let k = 0; k < 20 && !s.view(0).fuse?.on; k++) play(s, (i) => (d3.includes(i) ? { type: "fist" } : (d3.push(i), { type: "fuse" })));
for (let k = 0; k < 6; k++) play(s, () => ({ type: "fist" }));
const after = s.view(0).events.filter((e: any) => e.type === "attack" && e.actor === "ally").length;
s.retreatAll(); const r3 = s.result();
ok(after > 0 && r3.members[1].tamUsed > 0 && r3.members[0].tamUsed === 0, `hợp hồn: thú của Giáp đánh bằng tâm lực của Ất (${after} đòn)`);
// một người ngã
const C3 = { ...C, p: { ...C.p, hp: 1 } };
const hard = { ...big, atk: 400 };
s = createPartyBattle([A, B, C3], hard, () => 0.99);
for (const i of [0, 1, 2]) { s.act(i, { type: "fuse" }); s.endTurn(i); }
for (let k = 0; k < 30 && !s.done(); k++) for (const i of [0, 1, 2]) if (s.waiting(i)) { s.act(i, { type: "fist" }); s.endTurn(i); }
const ev = s.view(0).events.map((e: any) => e.text ?? "").join("|");
ok(ev.includes("hồn liên kết vỡ"), "một người ngã khi hợp hồn → cả nhóm hồn chấn");
ok(MOVE_BY_ID[TAM_TAM_ID].canon === "nguyen-tac", "đánh dấu nguyên tác");
console.log(fail ? `${fail} FAIL` : "TẤT CẢ OK");
