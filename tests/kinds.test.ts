let ms = 5; Math.random = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
const store0: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => store0[k] ?? null, setItem: (k: string, v: string) => { store0[k] = v; }, removeItem: (k: string) => { delete store0[k]; } };
import { newProgress, capacityOf } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
import { PARTY_KINDS, lairTitle } from "../src/game/partyKinds";
import { lairEnemy } from "../src/game/lair";
import { LAIR_BY_ID, LAIR_STAMINA } from "../src/data/lairs";
import { openRoom, joinRoom, startRoom, publishRoom, RoomHost, roomIdOf, nextRoom, takePending, ackRoom, markBanked, type Room } from "../src/game/partyRoom";
import { addToChest, giveFromChest, claimMail, applyBundle, takeBundle, mergeBundle, bundleText, leave, type Party } from "../src/game/party";
import { WAVE_STAMINA, EYE_ITEM } from "../src/data/tide";
import { tideClock, waveKey, waveEnemy } from "../src/game/tide";
import { setTideTest } from "../src/game/tide";
import type { WorldStore, Doc } from "../src/game/worldStore";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const db: Record<string, Doc> = {};
const store: WorldStore = { kind: "may",
  async get(col, id) { return db[col + "/" + id] ? JSON.parse(JSON.stringify(db[col + "/" + id])) : null; },
  async mutate(col, id, fn) { const k = col + "/" + id; const n = fn(db[k] ? JSON.parse(JSON.stringify(db[k])) : null); if (n) db[k] = JSON.parse(JSON.stringify(n)); return db[k] ?? null; },
  async query() { return []; }, watch() { return () => {}; } };
const mk = (name: string, rank = 2) => { const c: any = { name, gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 }; const p: any = newProgress(c); p.rank = rank; p.stage = 3; p.body = { hp: 80, str: 10, def: 1, speed: 6 }; p.stamina = 100;
  p.gu = ["moonglow-gu", "water-drill-gu", "white-jade-gu"].map((id) => ({ ...newGu(id, "mua", 2), refined: true })); p.hp = maxHpOf(p); p.chanNguyen = capacityOf(c, p); return { c, p, tag: name + "#x" }; };
(async () => {
  // ── kho tổ ──
  const b = mergeBundle({ stones: 10, materials: { a: 2 } }, { stones: 5, items: { x: 1 }, gu: ["moonglow-gu"] });
  ok(b.stones === 15 && b.materials!.a === 2 && b.items!.x === 1 && b.gu!.length === 1, "gộp gói đồ");
  ok(takeBundle(b, { stones: 16 }) === null && takeBundle(b, { gu: ["water-drill-gu"] }) === null, "kho không đủ thì không chia");
  const t = takeBundle(b, { stones: 5, gu: ["moonglow-gu"] })!; ok(t.stones === 10 && t.gu!.length === 0, "bớt khỏi kho");
  const A = mk("Giáp"), B = mk("Ất"), C = mk("Bính");
  const pt: Party = { id: "pt1", name: "T", village: "thanh-mao", leader: A.tag, members: [A, B, C].map((x) => ({ tag: x.tag, name: x.c.name, rank: 2, at: 1 })), memberTags: [A.tag, B.tag, C.tag], requests: [], hires: [] };
  await store.mutate("party", "pt1", () => pt as any);
  await addToChest(store, "pt1", { stones: 30, materials: { "da-thu-bi": 3 } });
  await giveFromChest(store, "pt1", B.tag, C.tag, { stones: 5 }).then(() => ok(false, ""), () => ok(true, "chỉ tổ trưởng chia"));
  await giveFromChest(store, "pt1", A.tag, B.tag, { stones: 50 }).then(() => ok(false, ""), () => ok(true, "chia quá kho bị chặn"));
  await giveFromChest(store, "pt1", A.tag, B.tag, { stones: 20 });
  let got = await claimMail(store, "pt1", B.tag);
  ok(got?.stones === 20 && (await claimMail(store, "pt1", B.tag)) === null, "Ất nhận 20 nguyên thạch đúng một lần");
  const s0 = B.p.nguyenThach; ok(applyBundle(B.p, got!).nguyenThach === s0 + 20, "vào save");
  await giveFromChest(store, "pt1", A.tag, C.tag, { stones: 10 }); await leave(store, "pt1", C.tag);
  let P = (await store.get("party", "pt1")) as any as Party; ok(P.chest!.stones === 10 && !P.mail?.[C.tag], "rời tổ chưa nhận → trả lại kho");
  await store.mutate("party", "pt1", () => pt as any); // trả Bính về

  // ── sào huyệt cùng tổ ──
  const l = LAIR_BY_ID["thach-hau-vuong"]; const K = PARTY_KINDS.lair;
  const run0 = { id: l.id, floor: 0, fight: 0, seed: 777 };
  const ref = { lair: l.id, run: run0 };
  const f0 = { id: roomIdOf("pt1"), kind: "lair", ref, enemy: lairEnemy(l, run0) };
  ok(K.joinBlock(A.c, A.p, f0) === null, "Giáp vào được");
  const low = { ...C.p, stamina: 10 }; ok(K.joinBlock(C.c, low, f0) === `Cần ${LAIR_STAMINA} thể lực.`, "thiếu thể lực thì không vào");
  let pa = K.join(A.c, A.p, f0); ok(pa.stamina === 100 - LAIR_STAMINA && pa.lair.run?.party === f0.id && pa.lair.done[l.id], "vào: trừ thể lực, khóa ngày, ghi chuyến đi cùng tổ");
  ok(K.joinBlock(A.c, pa, f0) === null && K.join(A.c, pa, f0).stamina === pa.stamina, "đã trong chuyến: vào lại không tốn thêm");
  let pb = K.join(B.c, B.p, f0);
  ok(K.joinBlock(A.c, { ...A.p, lair: { ...pa.lair, run: null } }, f0) !== null, "rút rồi thì hôm nay không vào lại");
  // đánh trận 1
  await store.mutate("room", f0.id, () => null as any); delete db["room/" + f0.id];
  await openRoom(store, { partyId: "pt1", c: A.c, p: pa, tag: A.tag, enemy: f0.enemy, kind: "lair", ref, title: lairTitle(l.id, run0) });
  await joinRoom(store, f0.id, pt.memberTags, { tag: B.tag, c: B.c, p: pb });
  let r = await startRoom(store, f0.id, A.tag);
  const h = new RoomHost(r); let now = Date.now();
  for (let k = 0; k < 300 && !h.done(); k++) { now += 31_000; h.step((await store.get("room", f0.id)) as any, now); }
  await publishRoom(store, f0.id, h, now); r = (await store.get("room", f0.id)) as any;
  ok(r.result!.outcome === "win", `thắng trận 1 tầng 1 (${r.result!.outcome})`);
  const loot = K.loot(r, () => 0.01)!; ok(loot && Object.keys(loot.materials ?? {}).length > 0 && !loot.stones, `chiến lợi phẩm tầng thường: ${bundleText(loot)}`);
  await markBanked(store, f0.id, loot);
  // Giáp nhận kết quả; Ất vắng
  const ra = K.apply(A.c, pa, r, r.result!.seats[A.tag], 0); pa = ra.progress;
  ok(pa.lair.run?.fight === 1 && pa.lair.run.party === f0.id && Object.keys(pa.materials).length === Object.keys(A.p.materials).length, "Giáp sang trận 2, không tự nhặt đồ");
  ok(K.apply(A.c, pa, r, r.result!.seats[A.tag], 0).progress === pa, "áp lại lần nữa không đổi gì (sai bước)");
  await ackRoom(store, f0.id, A.tag);
  const nx = K.next!(r)!; ok(nx && (nx.ref as any).run.fight === 1, "trận kế tiếp: " + nx.title);
  await nextRoom(store, f0.id, { tag: A.tag, c: A.c, p: pa, enemy: nx.enemy, ref: nx.ref, title: nx.title });
  r = (await store.get("room", f0.id)) as any;
  ok(r.status === "lobby" && r.seats.length === 1 && r.pending?.[B.tag]?.length === 1, "phòng về sảnh, kết quả của Ất treo chờ");
  const pend = await takePending(store, f0.id, B.tag);
  pb = K.apply(B.c, pb, { id: f0.id, ...pend[0] } as any, pend[0].result, 0).progress;
  ok(pb.lair.run?.fight === 1 && (await takePending(store, f0.id, B.tag)).length === 0, "Ất mở lại game: nhận kết quả treo, sang trận 2");
  // ── đợt sói ──
  setTideTest(true);
  const now2 = Math.floor(Date.now() / 10_800_000) * 10_800_000 + 12 * 60_000; const cl = tideClock("thanh-mao", now2);
  const W = PARTY_KINDS.wave;
  if (cl.wave != null) {
    const fw = { id: "rm-pt1", kind: "wave", ref: { wk: waveKey(cl, cl.wave) }, enemy: waveEnemy(() => 0.9) };
    ok(W.joinBlock(A.c, A.p, fw, now2) === null && W.join(A.c, A.p, fw).stamina === 100 - WAVE_STAMINA, "đợt sói: vào trừ thể lực");
    const fake = { kind: "wave", ref: fw.ref, enemy: fw.enemy, host: A.tag, seats: [{ tag: A.tag, name: "Giáp" }], result: { outcome: "win" } } as any as Room;
    ok(W.loot(fake)!.items![EYE_ITEM] === 3, "thắng: mắt sói vào kho tổ");
    const res: any = { outcome: "win", hpAfter: 50, guWear: {}, moveUses: {}, itemsUsed: {}, pathXp: {}, petHp: {}, tamUsed: 0, essenceUsed: 0, events: [], enemy: fw.enemy };
    const pw = W.apply(A.c, A.p, fw, res, 0).progress; ok(!(pw.items[EYE_ITEM] ?? 0) && pw.tide.fights[fw.ref.wk] === 1, "người đánh không tự nhặt mắt, tính 1 trận");
  } else console.log("(bỏ qua đợt sói: không trong giờ thử)");
  ok(W.joinBlock(A.c, A.p, { id: "x", kind: "wave", ref: { wk: "cu-w0" }, enemy: waveEnemy() }) === "Đợt sói này đã qua.", "đợt sói cũ không vào được");
  const Bo = PARTY_KINDS.boss;
  const res2: any = { outcome: "retreat", hpAfter: 40, guWear: {}, moveUses: {}, itemsUsed: {}, pathXp: {}, petHp: {}, tamUsed: 0, essenceUsed: 0, events: [], enemy: waveEnemy() };
  const pB = Bo.apply(A.c, mk("Đinh", 3).p, { id: "x", kind: "boss", ref: { cycleId: "c" }, enemy: res2.enemy }, res2, 250).progress;
  ok(pB.tide.bossDmg === 250 && pB.tide.merit > 0, `vạn thú vương: tính đúng sát thương riêng (250 → +${pB.tide.merit} công trạng)`);
  console.log(fail ? `${fail} FAIL` : "TẤT CẢ OK");
})();
