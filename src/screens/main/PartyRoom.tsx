import { useEffect, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import type { BattleResult, EnemyDef, PlayerAction } from "../../combat/battle";
import type { WorldStore } from "../../game/worldStore";
import { addToChest, bundleEmpty, bundleText, type Party } from "../../game/party";
import {
  ackRoom, beatRoom, claimHostLoss, fightKey, joinRoom, leaveRoom, markBanked, nextRoom, openRoom, publishRoom, roomIdOf, roomLive, startRoom, submitAct, takePending, watchRoom,
  BEAT_MS, HOST_TIMEOUT_MS, RoomHost, type Room,
} from "../../game/partyRoom";
import { PARTY_KINDS, type FightInfo } from "../../game/partyKinds";
import { updateProgress } from "../../game/gameStore";
import { ActionPanel, HpBar, describe, statusText } from "./ManualBattle";

/** Một lần quét vòng chủ phòng (áp hành động, kiểm hết giờ) */
const HOST_TICK_MS = 1000;
const OUTCOME = { win: "Thắng", retreat: "Rút lui", draw: "Bất phân thắng bại", death: "Tử vong" } as const;

// ── Nhận kết quả đúng một lần (lưu trên máy, cạnh save) ──
const APPLIED_KEY = "ccn-room-applied";
const CLOSED_KEY = "ccn-room-closed";
const loadKeys = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) ?? "[]"); } catch { return []; } };
const addKey = (k: string, v: string) => { try { localStorage.setItem(k, JSON.stringify([...loadKeys(k).filter((x) => x !== v), v].slice(-40))); } catch { /* bỏ qua */ } };
/** Áp kết quả trận tổ đội của mình vào save (một lần); trả lời nhắn */
function applyMine(store: WorldStore, tag: string, key: string, f: FightInfo, mine: BattleResult, dealt: number): string {
  if (loadKeys(APPLIED_KEY).includes(key)) return "";
  addKey(APPLIED_KEY, key);
  const kind = PARTY_KINDS[f.kind];
  if (!kind) return "";
  let msg = "", after: import("../../game/types").Progress | null = null;
  updateProgress((cc, pp) => { const o = kind.apply(cc, pp, f, mine, dealt); msg = o.msg; after = o.progress; return o.progress; });
  if (after && kind.afterApply) void kind.afterApply(store, f, tag, after).catch(() => {});
  return msg;
}

/** Mở trận tổ đội ở một nơi (người mở là chủ phòng, tự trả thể lực / lượt như tổ viên) */
export async function openPartyFight(store: WorldStore, o: { partyId: string; c: Character; p: Progress; tag: string; kind: string; enemy: EnemyDef; ref: Record<string, unknown>; title: string }) {
  const kind = PARTY_KINDS[o.kind];
  const block = kind.joinBlock(o.c, o.p, { id: roomIdOf(o.partyId), kind: o.kind, ref: o.ref, enemy: o.enemy });
  if (block) throw new Error(block);
  const r = await openRoom(store, o);
  updateProgress((cc, pp) => kind.join(cc, pp, { id: r.id, kind: r.kind, ref: r.ref, enemy: r.enemy }));
  return r;
}

/**
 * Phòng trận tổ đội thời gian thực: sảnh chờ (ai vào phòng thì tham chiến) → trận (30 giây mỗi lượt) → kết quả.
 * Chủ phòng chạy trận trên máy mình. `onFinish` nhận kết quả của chính mình để áp vào save (một lần).
 */
export default function PartyRoom({ store, party, c, p, tag, onFinish }: {
  store: WorldStore; party: Party; c: Character; p: Progress; tag: string;
  onFinish: (room: Room, mine: BattleResult | null) => void;
}) {
  const id = roomIdOf(party.id);
  const [room, setRoom] = useState<Room | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [, setNow] = useState(0);
  const hostRef = useRef<RoomHost | null>(null);
  const roomRef = useRef<Room | null>(null);
  const sent = useRef(0);       // seq hành động mình đã gửi
  const lastPub = useRef(0);
  const starting = useRef(false);
  const banking = useRef("");
  const [closedKeys, setClosedKeys] = useState<string[]>(() => loadKeys(CLOSED_KEY)); // trận đã đóng bảng kết quả
  const setClosed = (k: string) => { addKey(CLOSED_KEY, k); setClosedKeys(loadKeys(CLOSED_KEY)); };
  const [note, setNote] = useState(""); // đang bấm bắt đầu: chưa kịp dựng trận thì đừng tưởng mất trận
  roomRef.current = room;

  useEffect(() => watchRoom(store, id, setRoom), [store, id]);
  const seated = !!room?.seatTags?.includes(tag);
  const isHost = room?.host === tag;
  const status = room?.status;

  // đồng hồ đếm ngược + nhịp báo còn kết nối
  useEffect(() => {
    if (status !== "fight" && status !== "lobby") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    const b = seated && !isHost ? setInterval(() => { void beatRoom(store, id, tag).catch(() => {}); }, BEAT_MS) : null;
    return () => { clearInterval(t); if (b) clearInterval(b); };
  }, [status, seated, isHost, store, id, tag]);

  // vòng chủ phòng
  useEffect(() => {
    if (status !== "fight" || !isHost) return;
    if (!hostRef.current) { if (starting.current) return; void claimHostLoss(store, id, Date.now(), true).catch(() => {}); return; } // tải lại trang: trận đã mất
    let busyPub = false;
    const t = setInterval(() => {
      const r = roomRef.current, h = hostRef.current;
      if (!r || !h || busyPub || r.status !== "fight") return;
      const now = Date.now();
      if (!h.step(r, now) && now - lastPub.current < BEAT_MS) return;
      busyPub = true; lastPub.current = now;
      void publishRoom(store, id, h, now).catch(() => {}).finally(() => { busyPub = false; });
    }, HOST_TICK_MS);
    return () => clearInterval(t);
  }, [status, isHost, store, id]);

  // tổ viên: chủ phòng im quá lâu → cả đội rút lui
  const hostLost = status === "fight" && !isHost && !!room && Date.now() - room.hostBeat > HOST_TIMEOUT_MS;
  useEffect(() => { if (hostLost) void claimHostLoss(store, id).catch(() => {}); }, [hostLost, store, id]);

  // xong trận: tự nhận kết quả của mình vào save (một lần), rồi báo đã nhận
  const key = room ? fightKey(room) : "";
  const myRes = room?.status === "done" ? room.result?.seats[tag] ?? null : null;
  const myAcked = !!room?.seats.find((s) => s.tag === tag)?.acked;
  useEffect(() => {
    if (!room || room.status !== "done" || !myRes || myAcked) return;
    const m = applyMine(store, tag, key, room, myRes, room.result?.dealt?.[tag] ?? 0);
    if (m) setNote(m);
    void ackRoom(store, id, tag).catch(() => {});
  }, [room?.status, key, myRes, myAcked]); // eslint-disable-line react-hooks/exhaustive-deps
  // kết quả trận cũ còn treo (vắng mặt lúc trận xong)
  const hasPending = !!room?.pending?.[tag]?.length;
  useEffect(() => {
    if (!hasPending) return;
    void takePending(store, id, tag).then((list) => {
      const msgs = list.map((x) => applyMine(store, tag, x.key, { id, kind: x.kind, ref: x.ref, enemy: x.enemy }, x.result, x.dealt)).filter(Boolean);
      if (msgs.length) setNote(msgs.join(" "));
    });
  }, [hasPending, store, id, tag]);
  // chủ phòng: cất chiến lợi phẩm vào kho tổ (một lần)
  useEffect(() => {
    if (!room || !isHost || room.status !== "done" || !room.result || room.result.banked || room.result.byHostLoss || banking.current === key) return;
    banking.current = key;
    const kind = PARTY_KINDS[room.kind];
    const loot = kind?.loot(room) ?? null;
    void (async () => {
      if (loot && !bundleEmpty(loot)) await addToChest(store, party.id, loot);
      if (kind?.afterBank) await kind.afterBank(store, room).catch(() => {});
      await markBanked(store, id, loot && !bundleEmpty(loot) ? loot : null);
    })().catch(() => { banking.current = ""; });
  }, [room, isHost, key, store, id, party.id]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }
  const start = () => run(async () => {
    starting.current = true;
    try {
      const r = await startRoom(store, id, tag);
      hostRef.current = new RoomHost(r);
      hostRef.current.step(r, Date.now());
      await publishRoom(store, id, hostRef.current);
    } finally { starting.current = false; }
  });
  const info: FightInfo | null = room ? { id, kind: room.kind, ref: room.ref, enemy: room.enemy } : null;
  const joinBlock = info && PARTY_KINDS[info.kind] ? PARTY_KINDS[info.kind].joinBlock(c, p, info) : null;
  const join = () => run(async () => {
    if (!info) return;
    const kind = PARTY_KINDS[info.kind];
    const b = kind.joinBlock(c, p, info);
    if (b) throw new Error(b);
    await joinRoom(store, id, party.memberTags, { tag, c, p });
    updateProgress((cc, pp) => kind.join(cc, pp, info));
  });
  const nxt = room?.status === "done" && isHost && !room.result?.byHostLoss ? PARTY_KINDS[room.kind]?.next?.(room) ?? null : null;
  const nextBlock = nxt && info ? PARTY_KINDS[info.kind].joinBlock(c, p, { ...info, ref: nxt.ref, enemy: nxt.enemy }) : null;
  const goNext = () => run(async () => {
    if (!nxt || !room) return;
    const kind = PARTY_KINDS[room.kind];
    const f = { id, kind: room.kind, ref: nxt.ref, enemy: nxt.enemy };
    const b = kind.joinBlock(c, p, f);
    if (b) throw new Error(b);
    await nextRoom(store, id, { tag, c, p, enemy: nxt.enemy, ref: nxt.ref, title: nxt.title });
    updateProgress((cc, pp) => kind.join(cc, pp, f));
    setClosed(key);
  });
  const send = (a: PlayerAction | null, end: boolean) => run(async () => {
    const r = await submitAct(store, id, tag, a, end);
    sent.current = r.acts[tag].seq;
  });

  const noteBox = note ? <div className="room-box room-dock small" role="status"><span>{note}</span> <button className="btn btn-sm" onClick={() => setNote("")}>Đóng</button></div> : null;
  if (!room || (room.status === "done" && (!seated || closedKeys.includes(key) || (myAcked && !myRes))) || (room.status === "lobby" && !roomLive(room))) return noteBox;

  // ── sảnh chờ ──
  if (room.status === "lobby") return (
    <div className="room-box room-dock" role="region" aria-label="Phòng trận tổ đội">
      <p className="small"><b>{room.title}</b> · {room.enemy.king ? "♛ " : ""}{room.enemy.name} (chuyển {room.enemy.rank})</p>
      <p className="small">Trong phòng: {room.seats.map((s) => `${s.tag === room.host ? "♛ " : ""}${s.name} (${s.rank} chuyển)${s.tag === tag ? " · ta" : ""}`).join(", ")}</p>
      {!seated && joinBlock && <p className="small muted">{joinBlock}</p>}
      <p className="small muted">Ai vào phòng mới tham chiến; mỗi lượt 30 giây, hết giờ Cổ Sư tự đánh theo chiến thuật. Chiến lợi phẩm về tay tổ trưởng chia.</p>
      {err && <p className="small error">{err}</p>}
      <div className="row-gap">
        {!seated && <button className="btn btn-sm btn-primary" disabled={busy || !!joinBlock} onClick={join}>Vào trận</button>}
        {isHost && <button className="btn btn-sm btn-primary" disabled={busy} onClick={start}>Bắt đầu ({room.seats.length} người)</button>}
        {seated && <button className="btn btn-sm" disabled={busy} onClick={() => run(() => leaveRoom(store, id, tag))}>{isHost ? "Hủy phòng" : "Rời phòng"}</button>}
      </div>
    </div>
  );

  // ── trận / kết quả ──
  const st = room.state;
  const panel = st?.panels?.[tag];
  const mine = st?.seats.find((s) => s.tag === tag);
  const pending = sent.current > (mine?.seq ?? 0);
  const left = st ? Math.max(0, Math.ceil((st.deadline - Date.now()) / 1000)) : 0;
  const lines = (st?.log ?? []).map((ev) => describe(ev, c.name, room.enemy.name)).filter(Boolean) as string[];
  const done = room.status === "done";
  if (!seated && !done) return <p className="small muted room-box room-dock">Tổ đang đánh {room.enemy.name}{st ? ` · ${st.enemy.name} ${Math.max(0, st.enemy.hp)}/${st.enemy.maxHp}` : ""}.</p>;
  const res = room.result?.seats[tag] ?? null;
  return (
    <div className="modal-backdrop">
      <div className="modal manual-battle" role="dialog" aria-label={`Trận tổ đội với ${room.enemy.name}`}>
        <div className="mb-sides">
          <div className="mb-side">
            {(st?.seats ?? []).map((s) => (
              <div key={s.tag}>
                <small><b>{s.name}</b>{s.tag === tag ? " (ta)" : ""}{done ? "" : s.done ? " · rời trận" : s.waiting ? " · đang chọn" : " · xong lượt"}</small>
                <HpBar hp={s.hp} max={s.maxHp} color="#4d6a5c" />
              </div>
            ))}
            {panel && <small className="muted">Chân nguyên {Math.round(panel.essence)}/{Math.round(panel.cap)} · tâm lực {Math.round(panel.tam)}/{panel.tamMax}</small>}
            {panel && statusText(panel.player.st) && <small className="mb-status">{statusText(panel.player.st)}</small>}
            {panel?.fuse?.on && <small className="mb-status">Đang hợp hồn{panel.fuse.leaving > 0 ? ` · tách sau ${panel.fuse.leaving} lượt` : ""}</small>}
          </div>
          <div className="mb-side right">
            {st && <>
              <b>{st.enemy.king ? "♛ " : ""}{st.enemy.name}</b>
              <HpBar hp={st.enemy.hp} max={st.enemy.maxHp} shield={st.enemy.shield} color="#ad4336" />
              <small className="muted">Chuyển {st.enemy.rank} · {st.enemy.skill}</small>
              {statusText(st.enemy.st) && <small className="mb-status">{statusText(st.enemy.st)}</small>}
              {!done && <small className={left <= 5 ? "error" : "muted"}>Lượt {st.round + 1} · còn {left} giây</small>}
            </>}
          </div>
        </div>
        <div className="mb-log">
          {!st && <p className="muted small">Đang dựng trận…</p>}
          {lines.map((l, i) => <p key={i} className="small">{l}</p>)}
        </div>
        {err && <p className="small error">{err}</p>}
        {done ? (
          <div className="mb-end">
            <h4>{room.result ? OUTCOME[room.result.outcome] : "Trận kết thúc"}{room.result?.byHostLoss ? " — chủ phòng mất kết nối" : ""}</h4>
            {res && <p className="small">Ta: {OUTCOME[res.outcome]} · khí huyết còn {Math.max(0, Math.round(res.hpAfter))}</p>}
            {note && <p className="small">{note}</p>}
            {room.result?.loot && <p className="small">Vào kho tổ (tổ trưởng chia): {bundleText(room.result.loot)}.</p>}
            {nxt && <button className="btn btn-primary btn-block" disabled={busy || !!nextBlock} onClick={goNext}>Đánh tiếp: {nxt.title}</button>}
            {nxt && nextBlock && <p className="small muted">{nextBlock}</p>}
            <button className="btn btn-block" disabled={busy} onClick={() => { onFinish(room, res); setClosed(key); setNote(""); }}>{nxt ? "Dừng ở đây" : "Xong"}</button>
          </div>
        ) : mine?.done ? (
          <p className="small muted">Ta đã rời trận — chờ đồng đội đánh xong.</p>
        ) : panel && mine?.waiting ? (
          <div className="mb-actions">
            {pending && <p className="small muted">Đang gửi…</p>}
            <ActionPanel v={panel} disabled={busy || pending} onAct={(a) => send(a, false)} onEnd={() => send(null, true)} />
          </div>
        ) : (
          <p className="small muted">Chờ đồng đội{st?.seats.filter((s) => s.waiting).map((s) => ` ${s.name}`).join(",")}…</p>
        )}
      </div>
    </div>
  );
}
