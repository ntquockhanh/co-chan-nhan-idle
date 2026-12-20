let ms = 3; Math.random = () => { ms = (ms * 1103515245 + 12345) % 2147483648; return ms / 2147483648; };
import { newProgress, capacityOf } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
import { ENEMIES } from "../src/combat/battle";
import { openRoom, joinRoom, startRoom, submitAct, beatRoom, publishRoom, claimHostLoss, leaveRoom, ackRoom, RoomHost, roomIdOf, TURN_MS, MEMBER_STALE_MS, HOST_TIMEOUT_MS, type Room } from "../src/game/partyRoom";
import type { WorldStore, Doc } from "../src/game/worldStore";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const db: Record<string, Doc> = {};
const store: WorldStore = {
  kind: "may",
  async get(_c, id) { return db[id] ? JSON.parse(JSON.stringify(db[id])) : null; },
  async mutate(_c, id, fn) { const n = fn(db[id] ? JSON.parse(JSON.stringify(db[id])) : null); if (n) db[id] = JSON.parse(JSON.stringify(n)); return db[id] ?? null; },
  async query() { return []; }, watch() { return () => {}; },
};
const mk = (name: string) => { const c: any = { name, gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 }; const p: any = newProgress(c); p.rank = 2; p.stage = 1; p.body = { hp: 80, str: 10, def: 1, speed: 6 };
  p.gu = ["moonglow-gu", "water-drill-gu", "white-jade-gu"].map((id) => ({ ...newGu(id, "mua", 2), refined: true })); p.hp = maxHpOf(p); p.chanNguyen = capacityOf(c, p); return { c, p, tag: name + "#x" }; };
const A = mk("Giáp"), B = mk("Ất"), C = mk("Bính");
const party = ["Giáp#x", "Ất#x", "Bính#x"];
const id = roomIdOf("pt1");
const gau = { ...ENEMIES.find((e) => e.id === "gau-nui")!, hp: 3000, atk: 3 };
(async () => {
  let t = 1_000_000;
  let r = await openRoom(store, { partyId: "pt1", c: A.c, p: A.p, tag: A.tag, enemy: gau, kind: "thu", title: "Thử", now: t });
  ok(r.status === "lobby" && r.seats.length === 1, "mở phòng");
  await openRoom(store, { partyId: "pt1", c: B.c, p: B.p, tag: B.tag, enemy: gau, kind: "thu", title: "x", now: t }).then(() => ok(false, "mở trùng"), () => ok(true, "đang có phòng thì không mở trùng"));
  await joinRoom(store, id, ["Giáp#x"], B, t).then(() => ok(false, "người ngoài"), () => ok(true, "người ngoài tổ không vào được"));
  r = await joinRoom(store, id, party, B, t);
  ok(r.seats.length === 2, "Ất vào phòng (Bính vắng)");
  console.log("kích thước phòng ~", JSON.stringify(db[id]).length, "byte");
  await startRoom(store, id, B.tag, t).then(() => ok(false, ""), () => ok(true, "chỉ chủ phòng bắt đầu"));
  r = await startRoom(store, id, A.tag, t);
  await joinRoom(store, id, party, C, t).then(() => ok(false, ""), () => ok(true, "trận bắt đầu rồi thì không vào"));
  const host = new RoomHost(r);
  host.step(r, t); await publishRoom(store, id, host, t);
  r = (await store.get("room", id)) as any as Room;
  // thanh tốc độ: mỗi lúc một người tới lượt, mỗi lượt có hạn riêng
  const who = () => r.state!.seats.findIndex((x) => x.waiting);
  ok(r.state!.seats.length === 2 && r.state!.seats.filter((x) => x.waiting).length === 1, "2 người tham chiến, một người tới lượt");
  ok(r.state!.deadline === t + TURN_MS, "hạn lượt 30 giây");
  const P = [A, B];
  // người tới lượt đánh xong → tới lượt người kia (hoặc gấu rồi tới người kia), hạn giờ mới
  const first = who();
  await submitAct(store, id, P[first].tag, { type: "fist" }, true);
  r = (await store.get("room", id)) as any; host.step(r, t + 1000); await publishRoom(store, id, host, t + 1000);
  r = (await store.get("room", id)) as any;
  const second = who();
  ok(second >= 0 && r.state!.deadline === t + 1000 + TURN_MS, "xong lượt → người tiếp theo tới lượt, có hạn mới");
  await beatRoom(store, id, P[second].tag, t + 2000);
  r = (await store.get("room", id)) as any; host.step(r, t + 10_000);
  ok(host.s.waiting(second), "còn kết nối, chưa hết giờ → vẫn chờ");
  const turn0 = host.s.turn();
  host.step(r, t + 1000 + TURN_MS + 1);
  ok(host.s.turn() > turn0, "hết 30 giây → tự đánh, sang lượt sau");
  await publishRoom(store, id, host, t + 1000 + TURN_MS + 1); r = (await store.get("room", id)) as any;
  ok(r.state!.deadline === t + 1000 + TURN_MS + 1 + TURN_MS, "lượt mới có hạn mới");
  // Ất rớt mạng: im lặng quá 15 giây → tới lượt Ất là tự đánh ngay (Giáp là chủ phòng, không tính rớt)
  const t2 = t + 2000 + MEMBER_STALE_MS + 1;
  let neverWaitsB = true;
  for (let k = 0; k < 8 && !host.done(); k++) {
    if (host.s.waiting(0)) await submitAct(store, id, A.tag, { type: "fist" }, true);
    r = (await store.get("room", id)) as any; host.step(r, t2 + k);
    if (host.s.waiting(1)) neverWaitsB = false;
  }
  ok(neverWaitsB, "Ất rớt mạng → tới lượt tự đánh ngay, không chờ hết giờ");
  // hành động cũ không bị áp lại
  const rd = host.s.turn(); host.step(r, t2 + 8); ok(host.s.turn() === rd, "hành động đã xử lý không áp lại");
  // đánh tới hết
  let now = t2 + 8;
  for (let k = 0; k < 200 && !host.done(); k++) { now += TURN_MS; host.step((await store.get("room", id)) as any, now); }
  await publishRoom(store, id, host, now); r = (await store.get("room", id)) as any;
  ok(r.status === "done" && r.result && Object.keys(r.result.seats).length === 2, `xong trận: ${r.result?.outcome}, nguyên thạch ${r.result?.reward}`);
  ok(r.result!.seats[A.tag].events.length === 0 && typeof r.result!.seats[B.tag].hpAfter === "number", "kết quả từng người (không kèm nhật ký)");
  r = await ackRoom(store, id, A.tag); ok(r.seats[0].acked, "nhận kết quả");
  // phòng mới sau khi xong; chủ phòng mất tín hiệu
  r = await openRoom(store, { partyId: "pt1", c: B.c, p: B.p, tag: B.tag, enemy: gau, kind: "thu", title: "Lần 2", now: now + 1 });
  ok(r.host === B.tag, "trận cũ xong thì mở được phòng mới");
  await joinRoom(store, id, party, C, now + 1); await startRoom(store, id, B.tag, now + 1);
  const h2 = new RoomHost((await store.get("room", id)) as any); h2.step((await store.get("room", id)) as any, now + 2); await publishRoom(store, id, h2, now + 2);
  await claimHostLoss(store, id, now + 30_000).then(() => ok(false, ""), () => ok(true, "chủ phòng mới im 30 giây: chưa tính mất"));
  r = await claimHostLoss(store, id, now + 2 + HOST_TIMEOUT_MS);
  ok(r.status === "done" && r.result!.outcome === "retreat" && r.result!.byHostLoss && r.result!.reward === 0 && Object.values(r.result!.seats).every((s) => s.outcome === "retreat" && s.hpAfter > 0), "chủ phòng mất >60 giây → cả đội rút lui, không chết thêm");
  r = await openRoom(store, { partyId: "pt1", c: C.c, p: C.p, tag: C.tag, enemy: gau, kind: "thu", title: "3", now: now + 100_000 });
  r = await leaveRoom(store, id, C.tag); ok(r.status === "done", "chủ phòng rời sảnh → đóng phòng");
  console.log(fail ? `${fail} FAIL` : "TẤT CẢ OK");
})();
