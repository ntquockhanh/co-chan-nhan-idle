import { useEffect, useState } from "react";
import type { Character, Inheritance, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { ENTER_STAMINA, MAX_CLUES, STAGE_NAME, strengthNeed, type SharedTier } from "../../data/inheritance";
import { GU_GAME } from "../../data/guGame";
import { PATHS, type PathId } from "../../data/paths";
import {
  applyGuardFight, chooseDoor, clearGuardStage, enterBlock, firstClaims, payEntry, rivalClaims, runClosed, sharedCleared, sharedRun,
  setTestMode, sharedTiers, stageGuards, stageIndex, staticCheck, testMode, tryStatic, type Claim, type SharedRun,
} from "../../game/inheritance";
import { playerTag, showWho, worldStore, type Doc, type WorldStore } from "../../game/worldStore";
import { playerFighter } from "../../combat/battle";
import ManualBattle from "./ManualBattle";

const pathName = (x: string) => PATHS[x as PathId]?.name ?? x;
const clock = (t: number) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const mins = (ms: number) => (ms >= 3600_000 ? `${Math.floor(ms / 3600_000)} giờ ${Math.ceil((ms % 3600_000) / 60000)} phút` : `${Math.max(1, Math.ceil(ms / 60000))} phút`);

const myTag = (c: Character) => playerTag(c.name);
const toClaim = (d: Doc): Claim => ({ stage: Number(d.stage), who: String(d.who).slice(0, 60), at: Number(d.at) });
const loadClaims = (store: WorldStore, runId: string) => store.query("inherit", "run", "==", runId).then((x) => x.map(toClaim));
async function claimStage(store: WorldStore, runId: string, c: Claim): Promise<Claim> {
  const d = await store.mutate("inherit", `${runId}_${c.stage}`, (prev) => (prev ? null : { run: runId, stage: c.stage, who: c.who, at: c.at }));
  return d ? toClaim(d) : c;
}

function stageHint(c: Character, p: Progress, inh: Inheritance, idx: number) {
  const st = inh.stages[idx];
  if (st.kind === "suc") return `Tảng đá chắn đường — cần sức ${strengthNeed(inh.ownerRank)} (hiện ${playerFighter(c, p).atk}).`;
  if (st.kind === "khoa") return `Cửa đá có khe hình ${GU_GAME[st.keyGu!].name} — cần con Cổ này đã luyện hóa.`;
  if (st.kind === "bay") return "Ba cửa đá giống hệt nhau. Chọn sai sẽ trúng bẫy.";
  return `Thủ vệ: ${stageGuards(inh, idx).map((e) => (e.king ? "♛ " : "") + e.name).join(" → ")} (đánh liên tiếp, khí huyết không hồi).`;
}

interface RunCtx { inh: Inheritance; shared?: { run: SharedRun; store: WorldStore; me: string } }

/** Một lần vào ải (đã trả thể lực) */
function StageRunner({ c, p, ctx, onDone }: { c: Character; p: Progress; ctx: RunCtx; onDone: (msg: string) => void }) {
  const { inh, shared } = ctx;
  const idx = stageIndex(p, inh, !!shared);
  const [startIdx] = useState(idx);
  const st = inh.stages[startIdx];
  const guards = st.kind === "chien" ? stageGuards(inh, startIdx) : [];
  const [g, setG] = useState(0);
  const [fighting, setFighting] = useState(false);
  const [busy, setBusy] = useState(false);

  /** Đợt chung: ghi nhận phá ải → có phải người phá đầu tiên không */
  async function isFirst(): Promise<{ full: boolean; by?: Claim }> {
    if (!shared) return { full: true };
    const now = Date.now();
    const mine: Claim = { stage: startIdx, who: shared.me, at: now };
    const got = await claimStage(shared.store, shared.run.inh.id, mine);
    const real = await loadClaims(shared.store, shared.run.inh.id);
    const first = firstClaims(shared.run, [...real, got], now)[startIdx];
    return first && first.who === shared.me && !first.rival ? { full: true } : { full: false, by: first };
  }
  /** Qua ải: (đợt chung) xem ai phá trước rồi áp phần thưởng. `apply` tự cập nhật save và trả thông báo */
  async function finish(apply: (full: boolean) => string) {
    setBusy(true);
    const { full, by } = await isFirst().catch((): { full: boolean; by?: Claim } => ({ full: true }));
    const m = apply(full);
    onDone((by && !full ? `${showWho(by.who)} đã phá ải này trước. ` : "") + m);
  }

  const opt = (full: boolean) => ({ full, shared: !!shared });
  const fail = (m: string) => onDone(m);

  if (st.kind === "suc" || st.kind === "khoa") {
    const why = staticCheck(c, p, inh, startIdx);
    return (
      <div className="inh-stage">
        <p>{stageHint(c, p, inh, startIdx)}</p>
        <button className="btn btn-primary" disabled={busy} onClick={() => {
          if (why) return fail(why);
          void finish((full) => { let m = ""; updateProgress((cc, pp) => { const r = tryStatic(cc, pp, inh, Math.random, opt(full)); m = r.message; return r.progress; }); return m; });
        }}>{st.kind === "suc" ? "Dồn sức đẩy đá" : "Đặt Cổ vào khe"}</button>
      </div>
    );
  }
  if (st.kind === "bay") {
    return (
      <div className="inh-stage">
        <p>{stageHint(c, p, inh, startIdx)}</p>
        <div className="row-gap">
          {[0, 1, 2].map((d) => (
            <button key={d} className="btn" disabled={busy} onClick={() => {
              const safe = st.doors![d] === "safe";
              if (!safe) { let m = ""; updateProgress((_cc, pp) => { const r = chooseDoor(pp, inh, d, Math.random, opt(true)); m = r.message; return r.progress; }); return fail(m); }
              void finish((full) => { let m = ""; updateProgress((_cc, pp) => { const r = chooseDoor(pp, inh, d, Math.random, opt(full)); m = r.message; return r.progress; }); return m; });
            }}>Cửa {["trái", "giữa", "phải"][d]}</button>
          ))}
        </div>
      </div>
    );
  }
  // ải thủ vệ
  const enemy = guards[g];
  return (
    <div className="inh-stage">
      <p>{stageHint(c, p, inh, startIdx)}</p>
      <p className="small">Thủ vệ {g + 1}/{guards.length}: <b>{enemy.king ? "♛ " : ""}{enemy.name}</b> (chuyển {enemy.rank}) · khí huyết của ta {Math.round(p.hp)}</p>
      <button className="btn btn-primary" disabled={busy} onClick={() => setFighting(true)}>Giao chiến</button>
      {fighting && (
        <ManualBattle key={g} c={c} p={p} enemy={enemy} onCancel={() => setFighting(false)}
          onFinish={(r) => {
            setFighting(false);
            let outcome = "";
            updateProgress((_cc, pp) => { const x = applyGuardFight(pp, enemy, r); outcome = x.outcome; return x.progress; });
            if (outcome === "death") return fail(`Bị ${enemy.name} giết trong bí cảnh — mất sạch đồ mang theo.`);
            if (outcome !== "win") return fail(`Không hạ nổi ${enemy.name}, đành lui ra khỏi truyền thừa.`);
            if (g + 1 < guards.length) { setG(g + 1); return; }
            void finish((full) => { let m = ""; updateProgress((_cc, pp) => { const x = clearGuardStage(pp, inh, Math.random, opt(full)); m = x.message; return x.progress; }); return m; });
          }} />
      )}
    </div>
  );
}

function SharedTierRow({ c, p, tier, store, onEnter }: { c: Character; p: Progress; tier: SharedTier; store: WorldStore | null; onEnter: (ctx: RunCtx) => void }) {
  const now = Date.now();
  const run = sharedRun(tier, now);
  const [real, setReal] = useState<Claim[]>([]);
  useEffect(() => {
    if (!store) return;
    let live = true;
    const load = () => loadClaims(store, run.inh.id).then((x) => { if (live) setReal(x); }).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => { live = false; clearInterval(t); };
  }, [store, run.inh.id]);
  const first = firstClaims(run, real, now);
  const closed = runClosed(run, first, now);
  const mine = sharedCleared(p, run);
  const block = enterBlock(p, { ...run.inh, cleared: mine }, now, tier);
  const upcoming = rivalClaims(run).length;
  return (
    <li className="inh-item">
      <div className="row-between">
        <b>{tier.name}</b>
        <small className="muted">{tier.minRank}–{tier.maxRank} chuyển vào được</small>
      </div>
      {now < run.openAt ? <p className="small muted">Mở lúc {clock(run.openAt)} (còn {mins(run.openAt - now)}).</p>
        : closed ? <p className="small muted">{first[run.inh.stages.length - 1] ? `Đã đóng — ${showWho(first[run.inh.stages.length - 1].who)} phá ải cuối.` : "Đợt này đã hết giờ."} Đợt sau: {clock(sharedRun(tier, run.closeAt + 1).openAt)}.</p>
        : <p className="small">Đang mở tới {clock(run.closeAt)} · {pathName(run.inh.path)} · {run.inh.stages.length} ải · {upcoming > 0 ? "có Cổ Sư gia tộc khác đang tranh" : ""}</p>}
      {now >= run.openAt && (
        <ol className="inh-feed small">
          {run.inh.stages.map((s, i) => (
            <li key={i} className={i < mine ? "done" : ""}>
              {STAGE_NAME[s.kind]}{first[i] ? ` — ${showWho(first[i].who)} phá trước (${clock(first[i].at)})` : ""}{i < mine ? " · ta đã qua" : ""}
            </li>
          ))}
        </ol>
      )}
      {!closed && now >= run.openAt && (
        <button className="btn btn-sm btn-primary" disabled={!!block} title={block ?? ""}
          onClick={() => { updateProgress((_cc, pp) => payEntry(pp, run.inh.id)); onEnter({ inh: run.inh, shared: { run, store: store!, me: myTag(c) } }); }}>
          Vào ải {mine + 1}: {STAGE_NAME[run.inh.stages[mine].kind]} · {ENTER_STAMINA} thể lực{block ? ` — ${block}` : ""}
        </button>
      )}
    </li>
  );
}

/** Bí cảnh: truyền thừa riêng (từ manh mối khi thám hiểm) + truyền thừa chung theo lịch */
export default function InheritanceCard({ c, p }: { c: Character; p: Progress }) {
  const [ctx, setCtx] = useState<RunCtx | null>(null);
  const [msg, setMsg] = useState("");
  const [store, setStore] = useState<WorldStore | null>(null);
  const [, tick] = useState(0);
  useEffect(() => { void worldStore().then(setStore); const t = setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(t); }, []);
  const now = Date.now();
  const list = p.inherit.list;
  const live = ctx && (ctx.shared ? ctx.inh : list.find((x) => x.id === ctx.inh.id));

  return (
    <div className="card inh-card">
      <div className="row-between">
        <h4>Bí cảnh · Truyền thừa</h4>
        <small className="muted">Manh mối {list.length}/{MAX_CLUES}</small>
      </div>
      <p className="small muted">
        Cổ Sư trước khi chết để lại truyền thừa: nhiều ải nối nhau, ải trước cho đồ để qua ải sau. Mỗi lần vào chỉ phá một ải rồi phải ra.
        Có truyền thừa là cạm bẫy ma đạo. Chết trong bí cảnh mất sạch đồ mang theo.
      </p>
      {msg && <p className="small event-result">{msg}</p>}

      <h4 className="help-sub">Truyền thừa riêng</h4>
      {list.length === 0 && <p className="small muted">Chưa có manh mối. Thám hiểm vùng càng hiểm càng dễ gặp.</p>}
      <ul className="inh-list">
        {list.map((inh) => {
          const block = enterBlock(p, inh, now);
          return (
            <li key={inh.id} className="inh-item">
              <div className="row-between">
                <b>Cổ Sư {inh.ownerRank} chuyển · {pathName(inh.path)}</b>
                <small className="muted">Ải {inh.cleared + 1}/{inh.stages.length}</small>
              </div>
              <p className="small">{inh.revealed ? `${STAGE_NAME[inh.stages[inh.cleared].kind]}: ${stageHint(c, p, inh, inh.cleared)}` : "Chưa vào lần nào."}</p>
              <button className="btn btn-sm btn-primary" disabled={!!block}
                onClick={() => { setMsg(""); updateProgress((_cc, pp) => payEntry(pp, inh.id)); setCtx({ inh }); }}>
                Vào ải · {ENTER_STAMINA} thể lực{block ? ` — ${block}` : ""}
              </button>
            </li>
          );
        })}
      </ul>

      <h4 className="help-sub">Truyền thừa chung {store?.kind === "chung" ? "· kho chung" : "· giả lập trên máy"}{testMode() ? " · chế độ thử" : ""}</h4>
      <label className="small row-gap">
        <input type="checkbox" checked={testMode()} onChange={(e) => { setTestMode(e.target.checked); tick((n) => n + 1); }} />
        Chế độ thử: luôn có đợt mở (mỗi 2 giờ một đợt). Người cùng test phải cùng bật.
      </label>
      <p className="small muted">Mở 08:00 và 20:00 mỗi ngày, mỗi đợt 2 giờ. Người phá ải trước lấy phần thưởng chính, người sau chỉ nhận 30% nguyên thạch. Ai phá ải cuối trước thì truyền thừa đóng với mọi người.</p>
      <ul className="inh-list">
        {sharedTiers().map((t) => <SharedTierRow key={t.id} c={c} p={p} tier={t} store={store} onEnter={(x) => { setMsg(""); setCtx(x); }} />)}
      </ul>

      {ctx && live && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-label="Truyền thừa">
            <h4>{ctx.shared ? ctx.shared.run.tier.name : `Truyền thừa Cổ Sư ${ctx.inh.ownerRank} chuyển`} · {pathName(ctx.inh.path)}</h4>
            <p className="small muted">Ải {stageIndex(p, live, !!ctx.shared) + 1}/{ctx.inh.stages.length}: {STAGE_NAME[ctx.inh.stages[stageIndex(p, live, !!ctx.shared)].kind]}</p>
            <StageRunner c={c} p={p} ctx={{ ...ctx, inh: live }} onDone={(m) => { setMsg(m); setCtx(null); }} />
            <button className="btn btn-sm" onClick={() => { setMsg("Đã lui ra (thể lực đã tiêu)."); setCtx(null); }}>Lui ra</button>
          </div>
        </div>
      )}
    </div>
  );
}
