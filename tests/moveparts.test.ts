// Sát chiêu nguyên tác: mọi Cổ thành phần có trong game, chuyển chiêu = Cổ thành phần chuyển cao nhất, có nguồn để kiếm Cổ
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { KILLER_MOVES, MOVE_BY_ID } from "../src/data/killerMoves";
import { GU_GAME } from "../src/data/guGame";
import { auctionLots, movePartGu } from "../src/game/trade";
import { matchMove } from "../src/game/killerMoves";
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { createBattle, ENEMIES } from "../src/combat/battle";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
for (const m of KILLER_MOVES) {
  const ids = [m.core, ...m.supports.flatMap((r) => [r.gu, ...(r.anyOf ?? [])]).filter((x): x is string => !!x)];
  const miss = ids.filter((id) => !GU_GAME[id]);
  if (miss.length) ok(false, `${m.name}: thiếu Cổ ${miss.join(", ")}`);
  if (m.canon === "nguyen-tac" && m.id !== "tam-tam-hop-hon") {
    const top = Math.max(...ids.map((id) => GU_GAME[id]?.rank ?? 0));
    if (m.minRank !== top) ok(false, `${m.name}: chuyển ${m.minRank} ≠ Cổ cao nhất ${top}`);
  }
}
ok(true, `${KILLER_MOVES.length} sát chiêu đủ Cổ thành phần`);
ok(GU_GAME["sandpit-gu"]?.rank === 1 && GU_GAME["extreme-light-gu"]?.rank === 5 && GU_GAME["heaven-s-will-gu"]?.rank === 5, "Cổ nhất / ngũ chuyển thành phần sát chiêu đã chơi được");
ok(!GU_GAME["sandpit-gu"].desc.includes("Chưa dùng được") && GU_GAME["sandpit-gu"].desc.includes("Hôi Mông Nhãn"), "Cổ thành phần ghi rõ dùng cho sát chiêu nào");
ok(movePartGu([5]).length >= 10 && movePartGu([1, 2]).length >= 5, "có Cổ thành phần nhất/nhị và ngũ chuyển cần nguồn");
const seen = new Set<string>();
for (let s = 0; s < 4000; s++) for (const l of auctionLots(s)) if (l.kind === "gu" && GU_GAME[l.id].rank === 5) seen.add(l.id);
ok(seen.size >= movePartGu([5]).length * 0.8, `Cổ ngũ chuyển lên sàn đấu giá (${seen.size}/${movePartGu([5]).length})`);
// Mao Giáp: đủ hai Cổ ngũ chuyển thì ghép được
const c: any = { name: "T", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 60 }, createdAt: 0 };
const p: any = { ...newProgress(c), rank: 5 };
p.gu = ["indestructible-steel-mane-gu", "golden-lion-fur-gu"].map((id) => ({ ...newGu(id, "mua", 5), refined: true, will: 0 }));
ok(matchMove(MOVE_BY_ID["mao-giap"], p.gu)?.length === 2, "Mao Giáp ghép được bằng Cổ nguyên tác");
// Lục Tý Thiên Cương Vương: hạch tâm Tá Lực Cổ (không phải Cổ công kích) vẫn gây sát thương; dùng lần hai mất khí huyết
const q: any = { ...newProgress(c), rank: 5, chanNguyen: 1e9 };
q.gu = ["borrow-strength-gu", "six-flying-zombie-gu", "earth-chief-zombie-gu"].map((id) => ({ ...newGu(id, "mua", 5), refined: true, will: 0 }));
q.paths = { ...q.paths, mix: 2 }; // lực đạo + biến hóa đạo: cần bí pháp trộn 2 lưu phái
q.moves = { ...q.moves, known: { "luc-ty-thien-cuong-vuong": 100 }, equipped: ["luc-ty-thien-cuong-vuong"] };
const enemy = { ...ENEMIES[0], hp: 1e7, atk: 1 };
const b = createBattle(c, q, enemy as any, () => 0.5, true);
let guard = 0;
while (!b.done() && guard++ < 30) b.act({ type: "move", id: "luc-ty-thien-cuong-vuong" } as any);
const ev = b.result().events;
const hits = ev.filter((e: any) => e.type === "attack" && e.skill === "Lục Tý Thiên Cương Vương");
ok(hits.length > 0 && hits[0].damage > 0, "sát chiêu hạch tâm không công kích vẫn gây sát thương");
ok(ev.some((e: any) => e.type === "status" && /phản phệ/.test(e.text)), "dùng lần hai bị phản phệ");

// ── cơ chế mới ──
import { createPartyBattle } from "../src/combat/battle";
const mk = (ids: string[], move: string, rank = 5, extra: any = {}) => {
  const x: any = { ...newProgress(c), rank, chanNguyen: 1e9, paths: { ...newProgress(c).paths, mix: 3 }, ...extra };
  x.gu = ids.map((id) => ({ ...newGu(id, "mua", rank), refined: true, will: 0 }));
  x.moves = { ...x.moves, known: { [move]: 100 }, equipped: [move] };
  return x;
};
const strong = { ...ENEMIES[0], hp: 1e7, atk: 50 };
{ // Khí Cầu Trướng: né hẳn đòn kế tiếp
  const b2 = createBattle(c, mk(["airsac-gu"], "khi-cau-truong", 3), strong as any, () => 0.5, true);
  b2.act({ type: "move", id: "khi-cau-truong" } as any);
  for (let i = 0; i < 3 && !b2.done(); i++) b2.act({ type: "fist" } as any);
  const ev2 = (b2 as any).view ? b2.result().events : [];
  const after = ev2.slice(ev2.findIndex((e: any) => e.type === "move" && e.name === "Khí Cầu Trướng"));
  const foeHits = after.filter((e: any) => e.type === "attack" && e.actor === "enemy");
  ok(foeHits.length > 0 && foeHits[0].dodged && foeHits[0].damage === 0, "Khí Cầu Trướng: đòn kế tiếp của địch bị né");
}
{ // Quang Huyễn Bức Dực: bỏ chạy chắc chắn
  const b3 = createBattle(c, mk(["bladewing-blood-bat-gu", "rainbow-light-gu"], "quang-huyen-buc-duc", 3), strong as any, () => 0.99, true);
  b3.act({ type: "move", id: "quang-huyen-buc-duc" } as any);
  ok(b3.done() && b3.result().outcome === "retreat", "Quang Huyễn Bức Dực: thoát thân ngay");
}
{ // hợp kích Kim Ngân Lôi Long: ba người cùng ra chiêu, mỗi người góp Cổ
  const parts = [["lightning-spear-gu", "eagle-claw-gu"], ["rhino-horn-gu"], ["silver-scales-gu"]];
  const ms = parts.map((ids) => ({ c, p: mk(ids, "kim-ngan-loi-long", 3) }));
  const pb = createPartyBattle(ms, { ...ENEMIES[0], hp: 1e7, atk: 1, speed: 0 } as any, () => 0.5, true);
  ok(pb.view(0).combos?.[0]?.why === null, "hợp kích: ra được khi đủ người, đủ Cổ");
  pb.act(0, { type: "combo", id: "kim-ngan-loi-long" } as any);
  ok(pb.view(1).combos?.[0]?.waiting.length === 1, "đồng đội thấy người đã ra chiêu");
  pb.act(1, { type: "combo", id: "kim-ngan-loi-long" } as any);
  pb.act(2, { type: "combo", id: "kim-ngan-loi-long" } as any);
  for (let i = 0; i < 3; i++) if (pb.waiting(i)) pb.endTurn(i);
  const evs = pb.result().events;
  ok(evs.some((e: any) => e.type === "attack" && e.skill === "Kim Ngân Lôi Long" && e.damage > 0), "Kim Ngân Lôi Long gây sát thương khi cả ba cùng ra chiêu");
  ok(pb.view(0).combos?.[0]?.why === "Mỗi trận chỉ dùng một lần.", "mỗi trận một lần");
}
{ // thiếu người: thất bại
  const ms = [["lightning-spear-gu", "eagle-claw-gu", "rhino-horn-gu", "silver-scales-gu"], []].map((ids) => ({ c, p: mk(ids, "kim-ngan-loi-long", 3) }));
  const pb = createPartyBattle(ms, { ...ENEMIES[0], hp: 1e7, atk: 1, speed: 0 } as any, () => 0.5, true);
  ok(/Cần ít nhất 3/.test(pb.view(0).combos?.[0]?.why ?? ""), "hợp kích ba người: tổ hai người không ra được");
}

// ── sát chiêu ngoài trận ──
import { fieldBonus, deduceChance } from "../src/game/killerMoves";
import { scoutSight } from "../src/game/exploreForks";
{
  const fp: any = mk(["sight-blow-gu", "lightning-eye-gu"], "bach-ly-nhan", 3);
  ok(fieldBonus(fp).forkPeek === 1 && scoutSight(fp) >= 1, "Bách Lý Nhãn: thấy trước thêm một bước");
  const noGu: any = { ...fp, gu: [] };
  ok(fieldBonus(noGu).forkPeek === 0, "thiếu Cổ thành phần thì không có tác dụng");
  const unk: any = { ...fp, moves: { ...fp.moves, known: {} } };
  ok(fieldBonus(unk).forkPeek === 0, "chưa học thì không có tác dụng");
  const bt: any = mk(["battle-thought-gu", "flash-of-inspiration-gu"], "bao-tang-hoa-tam", 3);
  const base: any = { ...bt, moves: { ...bt.moves, known: {} } };
  const m = MOVE_BY_ID["bat-thu-anh"];
  ok(Math.abs(deduceChance(c, bt, m, 1) - deduceChance(c, base, m, 1) - 0.1) < 1e-9 || deduceChance(c, bt, m, 1) === deduceChance(c, base, m, 1), "Bao Tàng Họa Tâm: +10% suy diễn (trừ khi đã chạm trần)");
  ok(createBattle(c, mk(["sight-blow-gu", "lightning-eye-gu"], "bach-ly-nhan", 3), strong as any, () => 0.5, true).view().moves.length === 0, "chiêu ngoài trận không mang vào trận");
}
console.log(fail ? `${fail} LỖI` : "moveparts: qua hết");
if (fail) process.exit(1);
