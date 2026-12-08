let ms = 9; Math.random = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
import { newProgress, capacityOf } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
import { ENEMIES, createPartyBattle, armedMoves } from "../src/combat/battle";
import { TAM_TAM_ID, TAM_TAM_COST, MOVE_BY_ID } from "../src/data/killerMoves";
import { learnMove, toggleEquip } from "../src/game/killerMoves";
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
ok(!A.p.moves.equipped.includes(TAM_TAM_ID) && toggleEquip(A.p, TAM_TAM_ID) === A.p, "học xong không chiếm ô mang theo");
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
// chỉ hai người ra chiêu trong lượt → thất bại
s = createPartyBattle([A, B, C], big, rand);
const ess = s.view(0).essence;
s.act(0, { type: "fuse" }); s.endTurn(0);
ok(s.view(1).fuse?.waiting.join() === "Giáp" && s.view(0).fuse?.mine, "Giáp ra chiêu, chờ đồng đội");
s.act(1, { type: "fuse" }); s.endTurn(1); s.act(2, { type: "fist" }); s.endTurn(2);
ok(!s.view(0).fuse?.on && s.view(0).events.some((e: any) => String(e.text).includes("thất bại: Bính không cùng ra chiêu")), "Bính không cùng ra chiêu → thất bại");
ok(Math.abs(ess - s.view(0).essence - s.view(0).cap * TAM_TAM_COST * 0.5) < 1 && s.view(2).essence === s.view(2).cap, "người đã ra mất nửa chân nguyên; người không ra không mất");
ok(s.view(0).fuse?.why === null && s.view(0).fuse?.waiting.length === 0, "lượt sau thử lại được");
// đủ điều kiện
s = createPartyBattle([A, B, C], big, rand);
ok(s.view(2).fuse?.why === null, "đủ ba người, đủ bốn Cổ → hợp được");
const e0 = s.view(1).essence;
for (const i of [2, 0, 1]) { s.act(i, { type: "fuse" }); s.endTurn(i); }
ok(s.view(0).fuse?.on && s.view(1).essence < e0 - s.view(1).cap * TAM_TAM_COST + 1, "cả ba cùng ra chiêu một lượt: hợp hồn, mỗi người trả chân nguyên");
ok(s.round() === 1, "sang lượt 2");
ok(s.view(0).fuse?.why === null && s.view(0).fuse?.on, "đang hợp hồn");
// tách hồn: 2 lượt
s.act(0, { type: "unfuse" }); s.endTurn(0); for (const i of [1, 2]) { s.act(i, { type: "fist" }); s.endTurn(i); }
ok(s.view(0).fuse?.on && s.view(0).fuse?.leaving === 1, "tách hồn: còn 1 lượt");
for (const i of [0, 1, 2]) { s.act(i, { type: "fist" }); s.endTurn(i); }
ok(!s.view(0).fuse?.on, "sau 2 lượt tách xong");
ok(s.view(0).fuse?.why === "Mỗi trận chỉ hợp hồn một lần.", "mỗi trận một lần");
s.retreatAll();
const r = s.result();
ok(r.members.every((m) => m.moveUses[TAM_TAM_ID]?.ok === 1), "cả ba +thuần thục");
ok(Object.keys(r.members[1].guWear).length === 2 && Object.keys(r.members[0].guWear).length === 1, "Cổ người nào giữ thì người đó hao độ bền");
// rút lui cùng nhau
s = createPartyBattle([A, B, C], big, rand);
for (const i of [0, 1, 2]) { s.act(i, { type: "fuse" }); s.endTurn(i); }
let tries = 0;
while (!s.done() && tries++ < 20) { if (s.waiting(1)) { s.act(1, { type: "escape" }); } for (const i of [0, 2]) if (s.waiting(i)) { s.act(i, { type: "fist" }); s.endTurn(i); } }
const r2 = s.result(); ok(r2.members.every((m) => m.outcome === "retreat"), "một người bỏ chạy thành công → cả ba rút lui");
// thú nô dịch chung tâm lực
const pet = (uid: string) => ({ uid, enemyId: "dien-lang", hp: 90, king: false, name: "Điện Lang" });
const A2 = { ...A, p: { ...A.p, pets: [pet("p1"), pet("p2")], tamLuc: 0 } };
const B2 = { ...B, p: { ...B.p, tamLuc: 100 } };
s = createPartyBattle([A2, B2, C], big, rand);
for (const i of [0, 1, 2]) { s.act(i, { type: "fist" }); s.endTurn(i); }
const before = s.view(0).events.filter((e: any) => e.type === "attack" && e.actor === "ally").length;
ok(before === 0, "chưa hợp hồn: Giáp cạn tâm lực, thú không đánh");
for (let k = 0; k < 6 && !s.view(0).fuse?.on; k++) for (const i of [0, 1, 2]) if (s.waiting(i)) { s.act(i, { type: "fuse" }); s.endTurn(i); } // ai bị choáng mất lượt thì thử lại
for (const i of [0, 1, 2]) if (s.waiting(i)) { s.act(i, { type: "fist" }); s.endTurn(i); }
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
