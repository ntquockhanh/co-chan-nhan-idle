// Phòng trận tổ đội thời gian thực (kho chung, bộ sưu tập "room"; mỗi tổ một phòng `rm-<id tổ>`).
// Chủ phòng chạy trận trên máy mình (createPartyBattle) rồi ghi trạng thái lên phòng; tổ viên theo dõi
// phòng và gửi hành động. Chỉ người đã vào phòng mới tham chiến (vắng mặt = không có trong trận).
// Sau này có máy chủ thật thì máy chủ thay chủ phòng chạy RoomHost, phần còn lại giữ nguyên.
import type { Character, Progress } from "./types";
import { createPartyBattle, type BattleEvent, type BattleOutcome, type BattleResult, type EnemyDef, type PartySession, type PlayerAction } from "../combat/battle";
import { PARTY_MAX } from "../data/tide";
import type { Doc, WorldStore } from "./worldStore";
import type { Bundle } from "./party";

/** Mỗi lượt của ta có 30 giây; hết giờ thì Cổ Sư tự đánh theo chiến thuật của mình */
export const TURN_MS = 30_000;
/** Chủ phòng mất tín hiệu quá 60 giây → cả đội rút lui (giữ chiến lợi phẩm đã có, không chết thêm) */
export const HOST_TIMEOUT_MS = 60_000;
/** Game: tổ viên im lặng quá 15 giây coi như rớt mạng → tự đánh theo chiến thuật ngay, không chờ hết giờ */
export const MEMBER_STALE_MS = 15_000;
/** Nhịp báo còn kết nối (chủ phòng và tổ viên) */
export const BEAT_MS = 5_000;
/** Số dòng nhật ký trận giữ trong phòng */
export const ROOM_LOG = 60;
/** Phòng chờ quá 10 phút không bắt đầu thì coi như bỏ, mở phòng khác được */
export const LOBBY_TTL_MS = 10 * 60_000;

export type RoomStatus = "lobby" | "fight" | "done";
/** Ghế trong phòng: ảnh chụp nhân vật lúc vào phòng (chủ phòng dùng để dựng trận) */
export interface RoomSeat { tag: string; name: string; rank: number; c: Character; p: Progress; seen: number; acked?: boolean }
/** Hành động tổ viên gửi: seq tăng dần; a null + end = chỉ kết thúc lượt (còn tâm lực nhưng không làm thêm) */
export interface RoomAct { seq: number; a: PlayerAction | null; end: boolean }
type SeatPanel = Omit<ReturnType<PartySession["view"]>, "events">;
export interface RoomState {
  round: number;
  deadline: number;               // hết giờ lượt hiện tại của ta
  seats: { tag: string; name: string; hp: number; maxHp: number; done: boolean; waiting: boolean; seq: number }[];
  enemy: SeatPanel["enemy"];
  log: BattleEvent[];             // ROOM_LOG dòng cuối
  panels: Record<string, SeatPanel>; // bảng hành động của từng người
}
export interface RoomResult {
  outcome: BattleOutcome; reward: number; byHostLoss?: boolean; seats: Record<string, BattleResult>;
  dealt?: Record<string, number>;   // sát thương mỗi người (kể cả thú của người đó) gây cho địch
  banked?: boolean;                 // chủ phòng đã cất chiến lợi phẩm vào kho tổ
  loot?: Bundle | null;             // chiến lợi phẩm đã cất (để mọi người xem)
}
/** Kết quả chưa kịp nhận khi phòng sang trận khác (người vắng mặt lúc xong trận) */
export interface RoomPending { key: string; kind: string; ref: Record<string, unknown>; enemy: EnemyDef; result: BattleResult; dealt: number }
export interface Room {
  id: string; partyId: string; host: string; title: string;
  kind: string; ref: Record<string, unknown>;   // nơi mở trận (sào huyệt / đợt sói / thú vương) — nơi gọi tự đọc
  enemy: EnemyDef; status: RoomStatus; createdAt: number; hostBeat: number;
  seats: RoomSeat[]; seatTags: string[];
  acts: Record<string, RoomAct>;
  state: RoomState | null; result: RoomResult | null;
  pending?: Record<string, RoomPending[]>;
}
/** Khóa một trận (để mỗi người chỉ nhận kết quả một lần) */
export const fightKey = (r: Room) => `${r.id}:${r.createdAt}`;

export const roomIdOf = (partyId: string) => `rm-${partyId}`;
const asRoom = (d: Doc | null): Room | null => (d && d.id ? (d as unknown as Room) : null);
/** Phòng còn hiệu lực (chưa xong, chưa bỏ) */
export const roomLive = (r: Room | null, now = Date.now()) =>
  !!r && (r.status === "lobby" ? now - r.createdAt < LOBBY_TTL_MS : r.status === "fight" && now - r.hostBeat < HOST_TIMEOUT_MS);
/** Bớt những phần save không dùng trong trận (nhẹ phòng) */
export function combatSnapshot(p: Progress): Progress {
  return { ...p, log: [], lastExplore: null, pendingEvent: null, lastDeath: null, knownRecipes: [] };
}

async function edit(store: WorldStore, id: string, fn: (r: Room) => void): Promise<Room> {
  let err: unknown = null;
  const d = await store.mutate("room", id, (prev) => {
    const r = asRoom(prev);
    if (!r) { err = new Error("Phòng không còn."); return null; }
    try { fn(r); } catch (e) { err = e; return null; }
    r.seatTags = r.seats.map((s) => s.tag);
    return r as unknown as Doc;
  });
  if (err) throw err;
  return asRoom(d)!;
}

/** Mở phòng cho tổ: người mở là chủ phòng và ngồi ghế đầu */
export async function openRoom(store: WorldStore, o: {
  partyId: string; c: Character; p: Progress; tag: string; enemy: EnemyDef; kind: string; ref?: Record<string, unknown>; title: string; now?: number;
}): Promise<Room> {
  const now = o.now ?? Date.now();
  const id = roomIdOf(o.partyId);
  let err: unknown = null;
  const d = await store.mutate("room", id, (prev) => {
    const old = asRoom(prev);
    if (roomLive(old, now)) { err = new Error("Tổ đang có trận khác."); return null; }
    if (old?.status === "fight") { old.status = "done"; old.result = hostLossResult(old); } // trận bỏ dở: coi như mất chủ phòng
    const seat: RoomSeat = { tag: o.tag, name: o.c.name, rank: o.p.rank, c: o.c, p: combatSnapshot(o.p), seen: now };
    const r: Room = {
      id, partyId: o.partyId, host: o.tag, title: o.title, kind: o.kind, ref: o.ref ?? {}, enemy: o.enemy,
      status: "lobby", createdAt: now, hostBeat: now, seats: [seat], seatTags: [o.tag], acts: {}, state: null, result: null,
      pending: old ? stashUnacked(old) : {},
    };
    return r as unknown as Doc;
  });
  if (err) throw err;
  return asRoom(d)!;
}
/** Vào phòng (chỉ người trong tổ, khi còn ở sảnh) */
export const joinRoom = (store: WorldStore, id: string, partyTags: string[], seat: { tag: string; c: Character; p: Progress }, now = Date.now()) => edit(store, id, (r) => {
  if (r.status !== "lobby" || !roomLive(r, now)) throw new Error("Trận đã bắt đầu hoặc đã đóng.");
  if (!partyTags.includes(seat.tag)) throw new Error("Không phải người trong tổ.");
  if (r.seats.length >= PARTY_MAX) throw new Error("Phòng đã đủ người.");
  const s: RoomSeat = { tag: seat.tag, name: seat.c.name, rank: seat.p.rank, c: seat.c, p: combatSnapshot(seat.p), seen: now };
  r.seats = [...r.seats.filter((x) => x.tag !== seat.tag), s];
});
/** Rời phòng ở sảnh; chủ phòng rời thì đóng phòng */
export const leaveRoom = (store: WorldStore, id: string, tag: string) => edit(store, id, (r) => {
  if (r.status !== "lobby") throw new Error("Trận đã bắt đầu.");
  if (r.host === tag) { r.status = "done"; r.seats = r.seats.map((s) => ({ ...s, acked: true })); return; }
  r.seats = r.seats.filter((s) => s.tag !== tag);
});
/** Chủ phòng bắt đầu: ai đã vào phòng thì tham chiến */
export const startRoom = (store: WorldStore, id: string, tag: string, now = Date.now()) => edit(store, id, (r) => {
  if (r.host !== tag) throw new Error("Chỉ chủ phòng bắt đầu được.");
  if (r.status !== "lobby") throw new Error("Trận đã bắt đầu.");
  r.status = "fight"; r.hostBeat = now; r.acts = {};
});
/** Tổ viên gửi một hành động trong lượt của mình */
export const submitAct = (store: WorldStore, id: string, tag: string, a: PlayerAction | null, end: boolean) => edit(store, id, (r) => {
  if (r.status !== "fight") throw new Error("Trận không còn.");
  if (!r.seatTags.includes(tag)) throw new Error("Không ngồi trong trận.");
  r.acts = { ...r.acts, [tag]: { seq: (r.acts[tag]?.seq ?? 0) + 1, a, end } };
});
/** Báo còn kết nối */
export const beatRoom = (store: WorldStore, id: string, tag: string, now = Date.now()) => edit(store, id, (r) => {
  r.seats = r.seats.map((s) => (s.tag === tag ? { ...s, seen: now } : s));
});
/** Đã nhận kết quả trận (không hiện lại) */
export const ackRoom = (store: WorldStore, id: string, tag: string) => edit(store, id, (r) => {
  r.seats = r.seats.map((s) => (s.tag === tag ? { ...s, acked: true } : s));
});
/**
 * Chủ phòng mất tín hiệu quá HOST_TIMEOUT_MS (hoặc chủ phòng tải lại trang, mất trận): cả đội rút lui.
 * Khí huyết lấy theo lần ghi cuối; không ai chết thêm; trận này không có chiến lợi phẩm.
 */
export const claimHostLoss = (store: WorldStore, id: string, now = Date.now(), force = false) => edit(store, id, (r) => {
  if (r.status !== "fight") return;
  if (!force && now - r.hostBeat < HOST_TIMEOUT_MS) throw new Error("Chủ phòng vẫn còn.");
  r.status = "done";
  r.result = hostLossResult(r);
});
export function hostLossResult(r: Room): RoomResult {
  const seats: Record<string, BattleResult> = {};
  for (const s of r.seats) {
    const st = r.state?.seats.find((x) => x.tag === s.tag);
    const hp = st ? st.hp : s.p.hp;
    seats[s.tag] = {
      player: { name: s.name, rank: s.rank, hp: st?.maxHp ?? hp, atk: 0, def: 0, speed: 0 }, look: { gender: s.c.gender, accent: "#4d6a5c" }, enemy: r.enemy, events: [],
      winner: "enemy", outcome: hp > 0 ? "retreat" : "death", startHp: s.p.hp, hpAfter: hp, reward: 0, essenceUsed: 0,
      guWear: {}, moveUses: {}, itemsUsed: {}, petHp: {}, pathXp: {}, tamUsed: 0,
    };
  }
  return { outcome: "retreat", reward: 0, byHostLoss: true, seats };
}
export const watchRoom = (store: WorldStore, id: string, cb: (r: Room | null) => void) => store.watch("room", id, (d) => cb(asRoom(d)));

/**
 * Bộ chạy trận ở máy chủ phòng. step() áp hành động mới, tự đánh cho người hết giờ / rớt mạng,
 * trả true khi có gì đổi cần ghi lên phòng. Thuần: thời gian và rand truyền vào.
 */
export class RoomHost {
  readonly s: PartySession;
  private tags: string[];
  private processed: Record<string, number> = {};
  private turn = -1;   // lượt người chơi (thanh tốc độ): mỗi lượt mới có hạn giờ riêng
  private deadline = 0;
  constructor(room: Room, rand: () => number = Math.random) {
    this.tags = room.seats.map((x) => x.tag);
    this.s = createPartyBattle(room.seats.map((x) => ({ c: x.c, p: x.p })), room.enemy, rand, true);
  }
  step(room: Room, now: number): boolean {
    let changed = false;
    if (this.s.turn() !== this.turn) { this.turn = this.s.turn(); this.deadline = now + TURN_MS; changed = true; }
    this.tags.forEach((tag, i) => {
      const a = room.acts?.[tag];
      if (!a || a.seq <= (this.processed[tag] ?? 0)) return;
      this.processed[tag] = a.seq; changed = true;
      if (!this.s.waiting(i)) return;
      if (a.a) this.s.act(i, a.a);
      if (a.end && this.s.waiting(i)) this.s.endTurn(i);
    });
    // hết giờ, hoặc tổ viên rớt mạng → tự đánh theo chiến thuật của người đó
    for (let guard = 0; guard < 50 && !this.s.done(); guard++) {
      if (this.s.turn() !== this.turn) { this.turn = this.s.turn(); this.deadline = now + TURN_MS; changed = true; }
      const seen = (tag: string) => room.seats.find((x) => x.tag === tag)?.seen ?? 0;
      const i = this.tags.findIndex((tag, k) => this.s.waiting(k) && (now >= this.deadline || (tag !== room.host && now - seen(tag) > MEMBER_STALE_MS)));
      if (i < 0) break;
      this.s.act(i, { type: "auto" }); changed = true;
    }
    return changed;
  }
  done() { return this.s.done(); }
  state(): RoomState {
    const ms = this.s.members();
    const v0 = this.s.view(0);
    const panels: Record<string, SeatPanel> = {};
    this.tags.forEach((tag, i) => { const { events: _e, ...rest } = this.s.view(i); panels[tag] = rest; });
    return {
      round: this.s.round(), deadline: this.deadline,
      seats: ms.map((m, i) => ({ tag: this.tags[i], name: m.name, hp: m.hp, maxHp: m.maxHp, done: m.done, waiting: m.waiting, seq: this.processed[this.tags[i]] ?? 0 })),
      enemy: v0.enemy, log: v0.events.slice(-ROOM_LOG), panels,
    };
  }
  result(): RoomResult {
    const r = this.s.result();
    const seats: Record<string, BattleResult> = {};
    const dealt: Record<string, number> = {};
    const names = this.s.members().map((m) => m.name);
    this.tags.forEach((tag, i) => { seats[tag] = { ...r.members[i], events: [] }; dealt[tag] = 0; });
    for (const ev of r.events) {
      if (ev.type !== "attack" || ev.actor === "enemy" || ev.toAlly || ev.dodged || !ev.who) continue;
      const i = names.indexOf(ev.who);
      if (i >= 0) dealt[this.tags[i]] += ev.damage;
    }
    return { outcome: r.outcome, reward: r.reward, seats, dealt };
  }
}
/** Chủ phòng ghi trạng thái (không đụng tới hành động / ghế của người khác) */
export const publishRoom = (store: WorldStore, id: string, host: RoomHost, now = Date.now()) => edit(store, id, (r) => {
  if (r.status !== "fight") return;
  r.hostBeat = now;
  r.state = host.state();
  if (host.done()) { r.status = "done"; r.result = host.result(); r.state.log = host.s.result().events.slice(-ROOM_LOG); }
});

/** Chủ phòng đánh dấu đã cất chiến lợi phẩm */
export const markBanked = (store: WorldStore, id: string, loot: Bundle | null) => edit(store, id, (r) => {
  if (!r.result || r.result.banked) throw new Error("Đã cất.");
  r.result.banked = true; r.result.loot = loot;
});
/**
 * Trận sau trong cùng một chuyến (tầng sau của sào huyệt): phòng về sảnh, chủ phòng ngồi lại với ảnh chụp mới;
 * kết quả người chưa nhận được giữ ở `pending` để lần sau mở game nhận.
 */
export const nextRoom = (store: WorldStore, id: string, o: { tag: string; c: Character; p: Progress; enemy: EnemyDef; ref: Record<string, unknown>; title: string; now?: number }) => edit(store, id, (r) => {
  if (r.host !== o.tag) throw new Error("Chỉ chủ phòng.");
  if (r.status !== "done" || !r.result) throw new Error("Trận chưa xong.");
  const now = o.now ?? Date.now();
  r.pending = stashUnacked(r);
  r.status = "lobby"; r.createdAt = now; r.hostBeat = now; r.acts = {}; r.state = null; r.result = null;
  r.enemy = o.enemy; r.ref = o.ref; r.title = o.title;
  r.seats = [{ tag: o.tag, name: o.c.name, rank: o.p.rank, c: o.c, p: combatSnapshot(o.p), seen: now }];
});
/** Gom kết quả người chưa nhận của trận vừa xong vào `pending` */
function stashUnacked(r: Room): Record<string, RoomPending[]> {
  const pending = { ...(r.pending ?? {}) };
  if (r.status === "done" && r.result) for (const st of r.seats) if (!st.acked && r.result.seats[st.tag]) {
    pending[st.tag] = [...(pending[st.tag] ?? []), { key: fightKey(r), kind: r.kind, ref: r.ref, enemy: r.enemy, result: r.result.seats[st.tag], dealt: r.result.dealt?.[st.tag] ?? 0 }];
  }
  return pending;
}
/** Nhận phần kết quả đang chờ của mình (bớt khỏi phòng) */
export async function takePending(store: WorldStore, id: string, tag: string): Promise<RoomPending[]> {
  let got: RoomPending[] = [];
  await edit(store, id, (r) => {
    got = r.pending?.[tag] ?? [];
    if (!got.length) throw new Error("");
    const pending = { ...r.pending }; delete pending[tag]; r.pending = pending;
  }).catch(() => null);
  return got;
}
