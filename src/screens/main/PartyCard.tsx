import { useCallback, useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, showWho, worldStore, type WorldStore } from "../../game/worldStore";
import {
  approve, createParty, hire, hireCandidates, hireCount, hirePrice, kick, leave, myParty, partySize, reject, requestJoin, syncHires,
  transfer, villageParties, type Member, type Party,
} from "../../game/party";
import { HIRE_MAX_PER_PARTY, HIRE_MERIT_CUT, HIRE_POWER, PARTY_MAX, villageOf } from "../../data/tide";
import { FACTIONS } from "../../data/factions";
import { ENEMIES } from "../../combat/battle";
import { DEBUG_ENABLED } from "../../debug/debugState";
import { openPartyFight } from "./PartyRoom";
import { bundleEmpty, bundleText, giveFromChest, type Bundle } from "../../game/party";
import { ITEMS, GU_GAME } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";

export const villageClans = (factionId: string) =>
  villageOf(factionId) === "thanh-mao" ? ["Cổ Nguyệt", "Bạch", "Hùng"] : [FACTIONS.find((f) => f.id === factionId)?.name ?? "Gia tộc"];
const hoursLeft = (t: number) => `${Math.max(0, Math.ceil((t - Date.now()) / 3600_000))} giờ`;

/** Tổ đội: lập tổ, xin vào, duyệt, đuổi, chuyển tổ trưởng, rời tổ, thuê Cổ Sư gia tộc */
export default function PartyCard({ c, p }: { c: Character; p: Progress }) {
  const [store, setStore] = useState<WorldStore | null>(null);
  const [party, setParty] = useState<Party | null | undefined>(undefined);
  const [list, setList] = useState<Party[]>([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const tag = playerTag(c.name);
  const village = villageOf(c.factionId);
  const me: Member = { tag, name: c.name, rank: p.rank, at: Date.now() };

  const reload = useCallback(async (s: WorldStore) => {
    const mine = await myParty(s, tag).catch(() => null);
    setParty(mine);
    if (!mine) setList(await villageParties(s, village).catch(() => []));
    if ((mine?.id ?? null) !== p.party.id) updateProgress((_cc, pp) => ({ ...pp, party: { ...pp.party, id: mine?.id ?? null } }));
  }, [tag, village, p.party.id]);
  useEffect(() => {
    let live = true;
    void worldStore().then((s) => { if (!live) return; setStore(s); void reload(s); });
    const t = setInterval(() => { void worldStore().then((s) => reload(s)); }, 30_000);
    return () => { live = false; clearInterval(t); };
  }, [reload]);
  // tổ viên thuê tử trận / hết hạn → cập nhật lên tổ
  const myHireIds = p.party.hires.filter((h) => h.until > Date.now()).map((h) => h.id).join(",");
  useEffect(() => {
    if (!store || !party) return;
    const onParty = (party.hires ?? []).filter((h) => h.owner === tag && h.until > Date.now()).map((h) => h.id).join(",");
    if (onParty !== myHireIds) void syncHires(store, party.id, tag, p.party.hires).then((x) => x && setParty(x)).catch(() => {});
  }, [store, party, myHireIds, tag, p.party.hires]);

  async function run(fn: () => Promise<unknown>) {
    if (!store) return;
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    await reload(store); setBusy(false);
  }

  const leader = party?.leader === tag;
  const cands = hireCandidates(p, villageClans(c.factionId));
  return (
    <div className="card party-card">
      <div className="row-between">
        <h4>Tổ đội</h4>
        <small className="muted">{store?.kind === "chung" ? "kho chung" : "giả lập trên máy"}</small>
      </div>
      {err && <p className="small error">{err}</p>}
      {party === undefined && <p className="small muted">Đang tải…</p>}

      {party === null && <>
        <p className="small muted">Tiểu tổ {PARTY_MAX} người là đơn vị tính chiến công khi có lang triều. Ai giết sói người đó nhận công trạng; bảng chiến công cộng điểm cả tổ.</p>
        <div className="row-gap">
          <input value={name} placeholder="Tên tổ" maxLength={30} onChange={(e) => setName(e.target.value)} aria-label="Tên tổ" />
          <button className="btn btn-sm btn-primary" disabled={busy || !store} onClick={() => run(() => createParty(store!, me, name, village))}>Lập tổ</button>
        </div>
        <h4 className="help-sub">Các tổ trong làng</h4>
        {list.length === 0 && <p className="small muted">Chưa có tổ nào.</p>}
        <ul className="inh-list">
          {list.map((pt) => (
            <li key={pt.id} className="inh-item row-between">
              <span><b>{pt.name}</b> <small className="muted">· tổ trưởng {showWho(pt.leader)} · {partySize(pt)}/{PARTY_MAX}</small></span>
              <button className="btn btn-sm" disabled={busy || partySize(pt) >= PARTY_MAX || pt.requests.some((r) => r.tag === tag)}
                onClick={() => run(() => requestJoin(store!, pt.id, me))}>
                {pt.requests.some((r) => r.tag === tag) ? "Đã xin" : "Xin vào"}
              </button>
            </li>
          ))}
        </ul>
      </>}

      {party && <>
        <p className="small"><b>{party.name}</b> · {partySize(party)}/{PARTY_MAX} người · thuê {hireCount(party)}/{HIRE_MAX_PER_PARTY}</p>
        <ul className="inh-list">
          {party.members.map((m) => (
            <li key={m.tag} className="inh-item row-between">
              <span>{party.leader === m.tag ? "♛ " : ""}<b>{m.name}</b> <small className="muted">· {m.rank} chuyển{m.tag === tag ? " · ta" : ""}</small></span>
              {leader && m.tag !== tag && (
                <span className="row-gap">
                  <button className="btn btn-sm" disabled={busy} onClick={() => run(() => transfer(store!, party.id, tag, m.tag))}>Giao tổ trưởng</button>
                  <button className="btn btn-sm" disabled={busy} onClick={() => run(() => kick(store!, party.id, tag, m.tag))}>Đuổi</button>
                </span>
              )}
            </li>
          ))}
          {(party.hires ?? []).filter((h) => h.until > Date.now()).map((h) => (
            <li key={h.id} className="inh-item row-between">
              <span><b>{h.name}</b> <small className="muted">· {h.rank} chuyển · thuê bởi {showWho(h.owner)} · còn {hoursLeft(h.until)}</small></span>
            </li>
          ))}
        </ul>
        {leader && party.requests.length > 0 && <>
          <h4 className="help-sub">Xin vào tổ</h4>
          <ul className="inh-list">
            {party.requests.map((r) => (
              <li key={r.tag} className="inh-item row-between">
                <span><b>{r.name}</b> <small className="muted">· {r.rank} chuyển</small></span>
                <span className="row-gap">
                  <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => run(() => approve(store!, party.id, tag, r.tag))}>Nhận</button>
                  <button className="btn btn-sm" disabled={busy} onClick={() => run(() => reject(store!, party.id, tag, r.tag))}>Từ chối</button>
                </span>
              </li>
            ))}
          </ul>
        </>}
        <ChestPanel party={party} leader={leader} busy={busy} onGive={(to, b) => run(() => giveFromChest(store!, party.id, tag, to, b))} />
        {DEBUG_ENABLED && store && (
          <button className="btn btn-sm" disabled={busy} onClick={() => run(() => openPartyFight(store, { partyId: party.id, c, p, tag, enemy: ENEMIES.find((e) => e.id === "gau-nui")!, kind: "thu", ref: {}, title: "Trận thử (debug)" }))}>
            Mở trận thử tổ đội (debug)
          </button>
        )}
        <div className="row-gap">
          <button className="btn btn-sm" disabled={busy} onClick={() => run(() => leave(store!, party.id, tag))}>Rời tổ{leader && party.members.length > 1 ? " (người vào lâu nhất lên thay)" : ""}</button>
        </div>

        <h4 className="help-sub">Thuê Cổ Sư gia tộc (1 ngày)</h4>
        <p className="small muted">
          Sức chiến đấu bằng {Math.round(HIRE_POWER * 100)}% người cùng chuyển, giữ {Math.round(HIRE_MERIT_CUT * 100)}% công trạng tự kiếm làm tiền công.
          Theo ta ra thủ làng khi lang triều; có thể tử trận, không hoàn tiền.
        </p>
        <ul className="inh-list">
          {cands.map((h) => {
            const owned = p.party.hires.some((x) => x.id === h.id && x.until > Date.now());
            return (
              <li key={h.id} className="inh-item row-between">
                <span><b>{h.name}</b> <small className="muted">· {h.rank} chuyển</small></span>
                <button className="btn btn-sm" disabled={busy || owned || p.nguyenThach < hirePrice(h.rank) || hireCount(party) >= HIRE_MAX_PER_PARTY || partySize(party) >= PARTY_MAX}
                  onClick={() => run(async () => { const apply = await hire(store!, p, party.id, tag, h); updateProgress((_cc, pp) => apply(pp)); })}>
                  {owned ? "Đã thuê" : `Thuê · ◆ ${hirePrice(h.rank)}`}
                </button>
              </li>
            );
          })}
        </ul>
      </>}
    </div>
  );
}

/** Kho tổ: chiến lợi phẩm trận tổ đội; tổ trưởng chọn món, số lượng, người nhận */
function ChestPanel({ party, leader, busy, onGive }: { party: Party; leader: boolean; busy: boolean; onGive: (to: string, b: Bundle) => void }) {
  const ch = party.chest;
  const opts: { key: string; label: string; max: number; make: (n: number) => Bundle }[] = [];
  if (ch?.stones) opts.push({ key: "stones", label: "Nguyên thạch", max: ch.stones, make: (n) => ({ stones: n }) });
  for (const [k, n] of Object.entries(ch?.items ?? {})) opts.push({ key: `i:${k}`, label: ITEMS[k]?.name ?? k, max: n, make: (x) => ({ items: { [k]: x } }) });
  for (const [k, n] of Object.entries(ch?.materials ?? {})) opts.push({ key: `m:${k}`, label: lootName(k), max: n, make: (x) => ({ materials: { [k]: x } }) });
  const guCount: Record<string, number> = {};
  for (const id of ch?.gu ?? []) guCount[id] = (guCount[id] ?? 0) + 1;
  for (const [k, n] of Object.entries(guCount)) opts.push({ key: `g:${k}`, label: `dã Cổ ${GU_GAME[k]?.name ?? k}`, max: n, make: (x) => ({ gu: Array(x).fill(k) }) });
  const [pick, setPick] = useState("");
  const [to, setTo] = useState("");
  const [qty, setQty] = useState(1);
  const o = opts.find((x) => x.key === pick) ?? opts[0];
  const who = to || party.members[0]?.tag || "";
  const waiting = Object.entries(party.mail ?? {}).filter(([, b]) => !bundleEmpty(b));
  if (bundleEmpty(ch) && !waiting.length) return null;
  return (
    <div className="inh-item">
      <b>Kho tổ</b>
      <p className="small">{bundleEmpty(ch) ? "Trống." : bundleText(ch!)}</p>
      {waiting.length > 0 && <p className="small muted">Đã chia, chờ nhận: {waiting.map(([t, b]) => `${showWho(t)} (${bundleText(b)})`).join("; ")}</p>}
      {leader && o ? (
        <div className="chest-give">
          <select aria-label="Món" value={o.key} onChange={(e) => { setPick(e.target.value); setQty(1); }}>
            {opts.map((x) => <option key={x.key} value={x.key}>{x.label} (còn {x.max})</option>)}
          </select>
          <input type="number" aria-label="Số lượng" min={1} max={o.max} value={Math.min(qty, o.max)} style={{ width: 72 }} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
          <select aria-label="Người nhận" value={who} onChange={(e) => setTo(e.target.value)}>
            {party.members.map((m) => <option key={m.tag} value={m.tag}>{m.name}</option>)}
          </select>
          <button className="btn btn-sm btn-primary" disabled={busy || !who} onClick={() => onGive(who, o.make(Math.min(qty, o.max)))}>Chia</button>
        </div>
      ) : !leader && !bundleEmpty(ch) ? <p className="small muted">Tổ trưởng chia đồ trong kho.</p> : null}
    </div>
  );
}
