import { useCallback, useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { confirmSpend, updateProgress } from "../../game/gameStore";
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
import { HelpTip } from "./Help";
import { lootName } from "../../data/exploreLoot";
import type { GoodKind } from "../../game/trade";
import GoodThumb from "./GoodThumb";
import PartySeats, { type Seat } from "./PartySeats";

export const villageClans = (factionId: string) =>
  villageOf(factionId) === "thanh-mao" ? ["Cổ Nguyệt", "Bạch", "Hùng"] : [FACTIONS.find((f) => f.id === factionId)?.name ?? "Gia tộc"];
const hoursLeft = (t: number) => `${Math.max(0, Math.ceil((t - Date.now()) / 3600_000))} giờ`;

type Tab = "nguoi" | "kho" | "thue";

/** Tổ đội: lập tổ, xin vào, duyệt, đuổi, chuyển tổ trưởng, rời tổ, thuê Cổ Sư gia tộc */
export default function PartyCard({ c, p }: { c: Character; p: Progress }) {
  const [store, setStore] = useState<WorldStore | null>(null);
  const [party, setParty] = useState<Party | null | undefined>(undefined);
  const [list, setList] = useState<Party[]>([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("nguoi");
  const [picked, setPicked] = useState<string | null>(null); // chỗ ngồi đang xem
  const [sure, setSure] = useState<string | null>(null);     // việc đang chờ bấm lần hai (đuổi, giao tổ, rời tổ)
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
  /** Việc khó lấy lại: bấm lần đầu hỏi lại, bấm lần hai mới làm */
  const twice = (key: string, label: string, ask: string, fn: () => Promise<unknown>) => (
    <button type="button" className={`btn btn-sm${sure === key ? " btn-danger" : ""}`} disabled={busy}
      onClick={() => { if (sure !== key) { setSure(key); return; } setSure(null); setPicked(null); void run(fn); }}>{sure === key ? ask : label}</button>
  );
  const head = (title: string) => (
    <div className="party-head">
      <h4>{title} <HelpTip id="party" /></h4>
      <small className="muted">{store?.kind === "chung" ? "kho chung" : "giả lập trên máy"}</small>
    </div>
  );

  if (!party) return (
    <div className="card party-card">
      {head("Tổ đội")}
      {err && <p className="small error" role="alert">{err}</p>}
      {party === undefined ? <p className="small muted">Đang tải…</p> : <>
        <form className="party-new" onSubmit={(e) => { e.preventDefault(); void run(() => createParty(store!, me, name, village)); }}>
          <input value={name} placeholder={`Tổ của ${c.name}`} maxLength={30} onChange={(e) => setName(e.target.value)} aria-label="Tên tổ" />
          <button className="btn btn-primary" disabled={busy || !store}>Lập tổ</button>
        </form>
        <h5 className="party-sub">Các tổ trong làng <small>{list.length}</small></h5>
        {list.length === 0 && <p className="party-none">Chưa có tổ nào. Lập tổ rồi chờ người trong làng xin vào, hoặc thuê Cổ Sư gia tộc.</p>}
        <ul className="party-rows">
          {list.map((pt) => {
            const asked = pt.requests.some((r) => r.tag === tag), n = partySize(pt), full = n >= PARTY_MAX;
            return (
              <li key={pt.id}>
                <div className="party-who">
                  <b>{pt.name}</b>
                  <small>♛ {showWho(pt.leader)}</small>
                  <span className="party-pips" role="img" aria-label={`${n} trên ${PARTY_MAX} người`}>{Array.from({ length: PARTY_MAX }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}</span>
                </div>
                <button className="btn btn-sm" disabled={busy || full || asked} onClick={() => run(() => requestJoin(store!, pt.id, me))}>{asked ? "Đã xin" : full ? "Đã đủ" : "Xin vào"}</button>
              </li>
            );
          })}
        </ul>
      </>}
    </div>
  );

  const hires = (party.hires ?? []).filter((h) => h.until > Date.now());
  const seats: Seat[] = [
    ...party.members.map((m) => ({ key: m.tag, name: m.name, rank: m.rank, crown: party.leader === m.tag, me: m.tag === tag })),
    ...hires.map((h) => ({ key: h.id, name: h.name, rank: h.rank, note: `thuê · ${hoursLeft(h.until)}` })),
  ];
  const who = party.members.find((m) => m.tag === picked), hired = hires.find((h) => h.id === picked);
  const full = partySize(party) >= PARTY_MAX, hireFull = hireCount(party) >= HIRE_MAX_PER_PARTY;
  const asks = leader ? party.requests.length : 0, chest = !bundleEmpty(party.chest);
  const TABS: { id: Tab; label: string; dot: boolean; n?: number }[] = [
    { id: "nguoi", label: "Tổ viên", dot: asks > 0, n: asks || undefined }, { id: "kho", label: "Kho tổ", dot: chest }, { id: "thue", label: "Thuê người", dot: false },
  ];
  return (
    <div className="card party-card">
      {head(party.name)}
      <PartySeats seats={seats} size={PARTY_MAX} picked={picked} emptyText="Thuê" onEmpty={() => { setPicked(null); setTab("thue"); }}
        onPick={(k) => { setSure(null); setPicked(picked === k ? null : k); }} />
      {(who || hired) && (
        <div className="party-pick">
          <p><b>{(who ?? hired)!.name}</b> <small>{(who ?? hired)!.rank} chuyển{hired ? ` · thuê bởi ${showWho(hired.owner)} · còn ${hoursLeft(hired.until)}` : party.leader === who!.tag ? " · tổ trưởng" : " · tổ viên"}</small></p>
          {leader && who && who.tag !== tag && (
            <div className="party-btns">
              {twice(`giao-${who.tag}`, "Giao tổ trưởng", "Bấm lần nữa để giao", () => transfer(store!, party.id, tag, who.tag))}
              {twice(`duoi-${who.tag}`, "Đuổi khỏi tổ", "Bấm lần nữa để đuổi", () => kick(store!, party.id, tag, who.tag))}
            </div>
          )}
        </div>
      )}
      {err && <p className="small error" role="alert">{err}</p>}
      <div className="segmented party-tabs" role="tablist" aria-label="Mục tổ đội">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => { setTab(t.id); setPicked(null); setSure(null); }}>
            {t.label}{t.dot && <i className="party-dot">{t.n ?? ""}</i>}
          </button>
        ))}
      </div>

      {tab === "nguoi" && <>
        {asks > 0 ? <>
          <h5 className="party-sub">Xin vào tổ</h5>
          <ul className="party-rows">
            {party.requests.map((r) => (
              <li key={r.tag}>
                <div className="party-who"><b>{r.name}</b><small>{r.rank} chuyển</small></div>
                <div className="party-btns">
                  <button className="btn btn-sm" disabled={busy} onClick={() => run(() => reject(store!, party.id, tag, r.tag))}>Từ chối</button>
                  <button className="btn btn-sm btn-primary" disabled={busy || full} onClick={() => run(() => approve(store!, party.id, tag, r.tag))}>Nhận</button>
                </div>
              </li>
            ))}
          </ul>
        </> : <p className="party-none">{leader ? "Chưa ai xin vào. Chạm một tổ viên ở trên để giao tổ hoặc đuổi." : "Tổ trưởng duyệt người xin vào và chia đồ trong kho."}</p>}
        <div className="party-foot">
          {twice("roi", "Rời tổ", leader && party.members.length > 1 ? "Rời? Người vào lâu nhất lên thay" : party.members.length > 1 ? "Bấm lần nữa để rời" : "Rời? Tổ sẽ giải tán", () => leave(store!, party.id, tag))}
          {DEBUG_ENABLED && store && (
            <button className="btn btn-sm" disabled={busy} onClick={() => run(() => openPartyFight(store, { partyId: party.id, c, p, tag, enemy: ENEMIES.find((e) => e.id === "gau-nui")!, kind: "thu", ref: {}, title: "Trận thử (debug)" }))}>Trận thử (debug)</button>
          )}
        </div>
      </>}

      {tab === "kho" && <ChestPanel party={party} leader={leader} busy={busy} onGive={(to, b) => run(() => giveFromChest(store!, party.id, tag, to, b))} />}

      {tab === "thue" && <>
        <p className="party-none">Theo tổ 1 ngày · sức {Math.round(HIRE_POWER * 100)}% người cùng chuyển · giữ {Math.round(HIRE_MERIT_CUT * 100)}% công trạng · đã thuê {hireCount(party)}/{HIRE_MAX_PER_PARTY}</p>
        <ul className="party-rows">
          {cands.map((h) => {
            const owned = p.party.hires.some((x) => x.id === h.id && x.until > Date.now()), price = hirePrice(h.rank), poor = p.nguyenThach < price;
            return (
              <li key={h.id}>
                <div className="party-who"><b>{h.name}</b><small>{h.rank} chuyển{!owned && poor ? " · thiếu nguyên thạch" : ""}</small></div>
                <button className="btn btn-sm" disabled={busy || owned || poor || hireFull || full}
                  onClick={() => confirmSpend(price, `Thuê ${h.name} một ngày`, () => run(async () => { const apply = await hire(store!, p, party.id, tag, h); updateProgress((_cc, pp) => apply(pp)); }))}>
                  {owned ? "Đã thuê" : hireFull || full ? "Hết chỗ" : `Thuê ◆ ${price}`}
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
  const opts: { key: string; label: string; max: number; art?: [GoodKind, string]; make: (n: number) => Bundle }[] = [];
  if (ch?.stones) opts.push({ key: "stones", label: "Nguyên thạch", max: ch.stones, make: (n) => ({ stones: n }) });
  for (const [k, n] of Object.entries(ch?.items ?? {})) opts.push({ key: `i:${k}`, label: ITEMS[k]?.name ?? k, max: n, art: ["item", k], make: (x) => ({ items: { [k]: x } }) });
  for (const [k, n] of Object.entries(ch?.materials ?? {})) opts.push({ key: `m:${k}`, label: lootName(k), max: n, art: ["mat", k], make: (x) => ({ materials: { [k]: x } }) });
  const guCount: Record<string, number> = {};
  for (const id of ch?.gu ?? []) guCount[id] = (guCount[id] ?? 0) + 1;
  for (const [k, n] of Object.entries(guCount)) opts.push({ key: `g:${k}`, label: `dã Cổ ${GU_GAME[k]?.name ?? k}`, max: n, art: ["gu", k], make: (x) => ({ gu: Array(x).fill(k) }) });
  const [pick, setPick] = useState("");
  const [to, setTo] = useState("");
  const [qty, setQty] = useState(1);
  const o = opts.find((x) => x.key === pick) ?? opts[0];
  const who = party.members.find((m) => m.tag === to) ?? party.members[0];
  const n = o ? Math.min(qty, o.max) : 1;
  const waiting = Object.entries(party.mail ?? {}).filter(([, b]) => !bundleEmpty(b));
  return (
    <div className="party-chest">
      {!opts.length && <p className="party-none">Kho trống. Chiến lợi phẩm trận tổ đội sẽ vào đây.</p>}
      {opts.length > 0 && (
        <div className="party-goods" role="group" aria-label="Đồ trong kho">{opts.map((x) => (
          <button key={x.key} type="button" className={leader && x === o ? "on" : ""} aria-pressed={leader && x === o} disabled={!leader} onClick={() => { setPick(x.key); setQty(1); }}>
            {x.art ? <GoodThumb kind={x.art[0]} id={x.art[1]} still /> : <span className="party-stone" aria-hidden="true">◆</span>}
            <b>{x.label}</b><small>×{x.max}</small>
          </button>
        ))}</div>
      )}
      {leader && o && who && <>
        <h5 className="party-sub">Chia cho</h5>
        <div className="party-to" role="group" aria-label="Người nhận">{party.members.map((m) => (
          <button key={m.tag} type="button" className={m === who ? "on" : ""} aria-pressed={m === who} onClick={() => setTo(m.tag)}>{m.name}</button>
        ))}</div>
        <div className="party-qty">
          <button type="button" className="btn btn-sm" aria-label="Bớt một" disabled={n <= 1} onClick={() => setQty(n - 1)}>−</button>
          <input type="number" inputMode="numeric" aria-label="Số lượng" min={1} max={o.max} value={n} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
          <button type="button" className="btn btn-sm" aria-label="Thêm một" disabled={n >= o.max} onClick={() => setQty(n + 1)}>+</button>
          <button type="button" className="btn btn-sm" disabled={n >= o.max} onClick={() => setQty(o.max)}>Hết</button>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy} onClick={() => onGive(who.tag, o.make(n))}>Chia {n} {o.label}</button>
      </>}
      {!leader && opts.length > 0 && <p className="party-none">Tổ trưởng chia đồ trong kho.</p>}
      {waiting.length > 0 && <p className="party-none">Đã chia, chờ nhận: {waiting.map(([t, b]) => `${showWho(t)} (${bundleText(b)})`).join("; ")}</p>}
    </div>
  );
}
