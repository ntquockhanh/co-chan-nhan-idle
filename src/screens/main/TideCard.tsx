import { claimTideToken } from "../../game/clanVault";
import { TIDE_TOKEN_TOP } from "../../data/clanVault";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore, type Doc, type WorldStore } from "../../game/worldStore";
import {
  addWaveKills, applyBossFight, applyBreach, applyWaveFail, applyWaveFight, board, bossEnemy, bossPool, breachPenalties, exchange,
  exchangeLeft, exchangeName, hiresJoinWave, npcBossDmg, npcGroups, npcWaves, setBossDmg, setMerit, setTideTest, syncCycle, tideClock,
  tideTest, turnIn, waveEnemy, waveKey, waveThreshold,
} from "../../game/tide";
import { myParty } from "../../game/party";
import {
  BOSS_MIN_RANK, BOSS_STAMINA, EXCHANGE, EYE_BOLD_ITEM, EYE_ITEM, MERIT_EYE, MERIT_LEAF, PENALTY_TEXT, WAVE_MAX_FIGHTS, WAVE_MIN_RANK,
  WAVE_PACK, WAVE_STAMINA, villageOf,
} from "../../data/tide";
import { FACTIONS } from "../../data/factions";
import { activePenalties } from "../../game/tidePenalty";
import type { EnemyDef } from "../../combat/battle";
import ManualBattle from "./ManualBattle";
import { openPartyFight } from "./PartyRoom";
import { Countdown, FirstScene, HelpTip, Stat } from "./Help";
import { TIDE_ART } from "../../data/sceneArt";

const left = (ms: number) => (ms >= 86400_000 ? `${Math.floor(ms / 86400_000)} ngày ${Math.floor((ms % 86400_000) / 3600_000)} giờ`
  : ms >= 3600_000 ? `${Math.floor(ms / 3600_000)} giờ ${Math.ceil((ms % 3600_000) / 60000)} phút` : `${Math.max(1, Math.ceil(ms / 60000))} phút`);

interface Shared { waves: Record<string, { kills: number; byTag: Record<string, number> }>; bossPlayers: number; merit: Doc[] }

/** Thú triều (lang triều): đợt sói công làng, Lôi Quan Lang, bảng chiến công, bảng tài nguyên */
export default function TideCard({ c, p }: { c: Character; p: Progress }) {
  const [store, setStore] = useState<WorldStore | null>(null);
  const [sh, setSh] = useState<Shared>({ waves: {}, bossPlayers: 0, merit: [] });
  const [fight, setFight] = useState<{ kind: "wave" | "boss"; enemy: EnemyDef; wk?: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [, tick] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const reload = () => setTimeout(() => setRefresh((n) => n + 1), 400);
  const now = Date.now();
  const tag = playerTag(c.name);
  const village = villageOf(c.factionId);
  const villageName = village === "thanh-mao" ? "Thanh Mao sơn (Cổ Nguyệt · Bạch · Hùng)" : FACTIONS.find((f) => f.id === c.factionId)?.name ?? "Làng";
  const cl = tideClock(village, now);
  const groups = useMemo(() => npcGroups(cl, villageName), [cl.cycleId, villageName]); // eslint-disable-line react-hooks/exhaustive-deps
  const waves = useMemo(() => npcWaves(cl, groups), [cl.cycleId, groups]); // eslint-disable-line react-hooks/exhaustive-deps
  const { pool, npcTotal } = bossPool(groups, waves);
  const active = cl.phase !== "binh" || (now >= cl.tideStart && now < cl.nextStart);

  // đồng bộ đợt
  useEffect(() => { if (p.tide.cycle !== cl.cycleId && now >= cl.start) updateProgress((_cc, pp) => syncCycle(pp, cl)); });
  // tải dữ liệu chung
  useEffect(() => {
    let live = true;
    const load = async () => {
      const s = await worldStore(); if (!live) return; setStore(s);
      if (now < cl.tideStart) return;
      const wv = await s.query("tidewave", "cycle", "==", cl.cycleId).catch(() => [] as Doc[]);
      const w: Shared["waves"] = {};
      for (const d of wv) { const k = String(d.wave); const x = w[k] ??= { kills: 0, byTag: {} }; const n = (Number(d.kills) || 0) + (Number(d.hires) || 0); x.kills += n; x.byTag[String(d.tag)] = n; }
      const bossDocs = await s.query("tideboss", "cycle", "==", cl.cycleId).catch(() => [] as Doc[]);
      const merit = await s.query("tidemerit", "cycle", "==", cl.cycleId).catch(() => [] as Doc[]);
      if (live) setSh({ waves: w, bossPlayers: bossDocs.reduce((a, d) => a + (Number(d.dmg) || 0), 0), merit });
    };
    void load();
    const t = setInterval(() => { void load(); tick((n) => n + 1); }, 30_000);
    return () => { live = false; clearInterval(t); };
  }, [cl.cycleId, cl.tideStart, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // ghi công trạng lên bảng khi đổi
  const lastMerit = useRef(-1);
  useEffect(() => {
    if (!store || p.tide.cycle !== cl.cycleId || p.tide.earned === lastMerit.current || p.tide.earned <= 0) return;
    lastMerit.current = p.tide.earned;
    void myParty(store, tag).then((pt) => setMerit(store, cl.cycleId, tag, c.name, pt?.id ?? null, pt?.name ?? "", p.tide.earned)).then(reload).catch(() => {});
  }, [store, p.tide.earned, p.tide.cycle, cl.cycleId, tag, c.name]);

  // hậu quả: đợt sói thua → nhà bị cướp phá; hết lang triều mà Lôi Quan Lang còn sống → làng bị phá
  const results = waves.map((nw, w) => {
    const wk = waveKey(cl, w);
    const end = cl.tideStart + (w + 1) * cl.t.wave;
    const players = sh.waves[wk]?.kills ?? 0;
    return { wk, end, done: now >= end, total: nw.kills + players, need: waveThreshold(nw), npc: nw.kills, players, mine: sh.waves[wk]?.byTag[tag] ?? 0 };
  });
  const bossDone = npcBossDmg(cl, npcTotal, now) + sh.bossPlayers;
  const bossDead = bossDone >= pool;
  const loaded = !!store;
  useEffect(() => {
    if (!loaded || p.tide.cycle !== cl.cycleId) return;
    for (const r of results) if (r.done && r.total < r.need && !p.tide.applied.includes(`fail:${r.wk}`)) updateProgress((_cc, pp) => applyWaveFail(pp, r.wk));
    if (now >= cl.tideEnd && !bossDead && !p.tide.applied.includes(`breach:${cl.cycleId}`)) updateProgress((_cc, pp) => applyBreach(pp, cl));
  });

  const pens = activePenalties(p, now);
  const cur = cl.wave != null ? results[cl.wave] : null;
  const myFights = cur ? p.tide.fights[cur.wk] ?? 0 : 0;
  const canWave = cur && p.rank >= WAVE_MIN_RANK && p.stamina >= WAVE_STAMINA && myFights < WAVE_MAX_FIGHTS && !p.injured && p.activity !== "tham-hiem";
  const canBoss = cl.boss && !bossDead && p.rank >= BOSS_MIN_RANK && p.stamina >= BOSS_STAMINA && !p.injured && p.activity !== "tham-hiem";
  const rows = board(cl, sh.merit, groups, waves, p.party.id, tag, now);
  const myRow = rows.findIndex((r) => r.mine);

  return (
    <div className="card tide-card">
      <FirstScene c={c} p={p} id="tide" />
      {(() => { const art = TIDE_ART[cl.phase === "trieu" ? (cl.boss ? "vuong" : "trieu") : "bao-dong"]; return art && <img className="scene-banner" src={art} alt="" />; })()}
      <div className="row-between">
        <h4>Thú triều · {villageName} <HelpTip id="tide" /></h4>
        <small className="muted">{store?.kind === "chung" ? "kho chung" : "giả lập trên máy"}{tideTest() ? " · chế độ thử" : ""}</small>
      </div>
      {pens.length > 0 && (
        <div className="notice-inline tide-penalty">
          <span><b>Làng bị Lôi Quan Lang tàn phá</b> (còn {left(p.tide.penalty!.until - now)}): {pens.map((x) => PENALTY_TEXT[x]).join(" · ")}.</span>
        </div>
      )}
      {cl.phase === "binh" && now >= cl.tideEnd && now < cl.nextStart && (
        <p className="small">{bossDead ? "Lang triều đã qua — Lôi Quan Lang bị đánh lui." : pens.length ? "Lang triều đã qua — Lôi Quan Lang tràn vào làng!" : `Lang triều đã qua — Lôi Quan Lang tràn vào làng! (${breachPenalties(cl).map((x) => PENALTY_TEXT[x]).join(" · ")})`}</p>
      )}
      {/* tổ lọt top bảng công trạng sau đợt: nhận lệnh bài đặc cách (mỗi đợt một lần) */}
      {cl.phase === "binh" && now >= cl.tideEnd && now < cl.nextStart && myRow >= 0 && myRow < TIDE_TOKEN_TOP && !p.tide.applied.includes(`token:${cl.cycleId}`) && (
        <button className="btn btn-primary" onClick={() => updateProgress((_cc, pp) => claimTideToken(pp, cl.cycleId, myRow))}>
          Tổ hạng {myRow + 1} · nhận lệnh bài đặc cách
        </button>
      )}
      <div className="chip-row">
        {cl.phase === "binh" && <><span className="stat-chip ok">Bình yên</span><Countdown to={now < cl.start ? cl.start : cl.nextStart} label="Báo động đợt kế sau" prefix="báo động sau" /></>}
        {cl.phase === "bao-dong" && <><span className="stat-chip warn">Báo động!</span><Countdown to={cl.tideStart} label="Lang triều ập tới sau" prefix="lang triều sau" /></>}
        {cl.phase === "trieu" && !cl.boss && cur && <><span className="stat-chip warn">Đợt sói {cl.wave! + 1}/{cl.waves}</span><Countdown to={cur.end} label="Đợt này còn" prefix="còn" /><Countdown to={cl.bossStart} label="Lôi Quan Lang xuất hiện sau" prefix="vương sau" /></>}
        {cl.boss && <><span className="stat-chip warn">Lôi Quan Lang xuất hiện!</span><Countdown to={cl.tideEnd} label="Còn trước khi nó tràn vào làng" prefix="còn" /></>}
      </div>
      {msg && <p className="small event-result">{msg}</p>}

      {cur && (
        <div className="inh-item">
          <b>Thủ làng</b>
          <div className="chip-row">
            <Stat icon="fight" label="Số sói phải diệt">cần {cur.need}</Stat>
            <Stat icon="party" label="Người chơi đã diệt">{cur.players}</Stat>
            <Stat icon="fight" label="Ta đã diệt">ta {cur.mine}</Stat>
          </div>
          {p.rank < WAVE_MIN_RANK
            ? <p className="small">Nhất chuyển: tổ hậu cần — nộp lá sinh cơ ({MERIT_LEAF}/lá).</p>
            : <button className="btn btn-sm btn-primary" disabled={!canWave}
                onClick={() => {
                  setMsg("");
                  // tổ viên thuê theo ra trận (một lần mỗi đợt)
                  let joined = { kills: 0, msg: "" };
                  updateProgress((_cc, pp) => { const x = hiresJoinWave(pp, cur.wk); joined = x; return x.progress; });
                  if (joined.kills && store) void addWaveKills(store, cur.wk, tag, c.name, 0, joined.kills).then(reload).catch(() => {});
                  if (joined.msg) setMsg(joined.msg);
                  updateProgress((_cc, pp) => ({ ...pp, stamina: pp.stamina - WAVE_STAMINA }));
                  setFight({ kind: "wave", enemy: waveEnemy(), wk: cur.wk });
                }}>
                Ra tuyến đầu · {WAVE_STAMINA} thể lực · {myFights}/{WAVE_MAX_FIGHTS} trận
              </button>}
          {p.rank >= WAVE_MIN_RANK && p.party.id && store && (
            <button className="btn btn-sm" disabled={!canWave} onClick={() => {
              setMsg("");
              void openPartyFight(store, { partyId: p.party.id!, c, p, tag, kind: "wave", enemy: waveEnemy(), ref: { wk: cur.wk }, title: `Thủ làng · đợt sói ${cl.wave! + 1}` })
                .then(() => setMsg("Đã mở phòng — chờ tổ viên vào rồi bắt đầu."), (e) => setMsg(e instanceof Error ? e.message : String(e)));
            }}>Cùng tổ ra tuyến đầu</button>
          )}
        </div>
      )}

      {cl.boss && (
        <div className="inh-item">
          <b>Lôi Quan Lang</b>
          <div className="bar"><div className="bar-fill" style={{ width: `${Math.max(0, 100 - (bossDone / pool) * 100)}%`, background: "#3f4a8a" }} /></div>
          <div className="chip-row">
            <Stat icon="hp" label="Máu Lôi Quan Lang còn">{Math.max(0, pool - bossDone).toLocaleString("vi-VN")}/{pool.toLocaleString("vi-VN")}</Stat>
            <Stat icon="party" label="Tổ máy đã gây">{npcBossDmg(cl, npcTotal, now).toLocaleString("vi-VN")}</Stat>
            <Stat icon="party" label="Người chơi đã gây">{sh.bossPlayers.toLocaleString("vi-VN")}</Stat>
            <Stat icon="fight" label="Ta đã gây">ta {p.tide.bossDmg.toLocaleString("vi-VN")}</Stat>
          </div>
          {bossDead ? <p className="small">Lôi Quan Lang trọng thương bỏ chạy!</p>
            : <button className="btn btn-sm btn-primary" disabled={!canBoss}
                onClick={() => { setMsg(""); updateProgress((_cc, pp) => ({ ...pp, stamina: pp.stamina - BOSS_STAMINA })); setFight({ kind: "boss", enemy: bossEnemy(cl.cycleId) }); }}>
                Xông lên đánh · {BOSS_STAMINA} thể lực{p.rank < BOSS_MIN_RANK ? " (cần tam chuyển)" : ""}
              </button>}
          {!bossDead && p.party.id && store && (
            <button className="btn btn-sm" disabled={!canBoss} onClick={() => {
              setMsg("");
              void openPartyFight(store, { partyId: p.party.id!, c, p, tag, kind: "boss", enemy: bossEnemy(cl.cycleId), ref: { cycleId: cl.cycleId }, title: "Lôi Quan Lang (vạn thú vương)" })
                .then(() => setMsg("Đã mở phòng — chờ tổ viên vào rồi bắt đầu."), (e) => setMsg(e instanceof Error ? e.message : String(e)));
            }}>Cùng tổ xông lên</button>
          )}
        </div>
      )}

      {now >= cl.tideStart && results.some((r) => r.done) && (
        <details className="small">
          <summary>Kết quả các đợt: giữ được {results.filter((r) => r.done && r.total >= r.need).length}/{results.filter((r) => r.done).length}</summary>
          <ol className="inh-feed small">
          {results.filter((r) => r.done).map((r, i) => (
            <li key={r.wk} className={r.total >= r.need ? "done" : "fail"}>
              <span title={`Tổ máy ${r.npc}, người chơi ${r.players}`}>Đợt {i + 1}: {r.total}/{r.need} — {r.total >= r.need ? "giữ được làng" : "sói tràn qua tường"}</span>
            </li>
          ))}
          </ol>
        </details>
      )}

      {active && rows.length > 0 && <>
        <h4 className="help-sub">Bảng chiến công</h4>
        <ol className="tide-board small">
          {rows.slice(0, 10).map((r) => <li key={r.key} className={r.mine ? "mine" : ""}>{r.name}{r.npc ? "" : ` (${r.members} người)`} — {r.earned.toLocaleString("vi-VN")}</li>)}
        </ol>
        {myRow >= 10 && <p className="small">Tổ ta hạng {myRow + 1}: {rows[myRow].earned.toLocaleString("vi-VN")}</p>}
      </>}

      <h4 className="help-sub">Bảng tài nguyên · công trạng {Math.floor(p.tide.merit).toLocaleString("vi-VN")}</h4>
      <div className="row-gap">
        <button className="btn btn-sm" disabled={!((p.items[EYE_ITEM] ?? 0) + (p.items[EYE_BOLD_ITEM] ?? 0))} onClick={() => { let m = ""; updateProgress((_cc, pp) => { const x = turnIn(pp, "mat"); m = x.msg; return x.progress; }); setMsg(m); }}>
          Nộp mắt sói ({(p.items[EYE_ITEM] ?? 0) + (p.items[EYE_BOLD_ITEM] ?? 0)}) · {MERIT_EYE}/mắt
        </button>
        <button className="btn btn-sm" disabled={!(p.items["sinh-co-diep"] ?? 0)} onClick={() => { let m = ""; updateProgress((_cc, pp) => { const x = turnIn(pp, "la"); m = x.msg; return x.progress; }); setMsg(m); }}>
          Nộp lá sinh cơ ({p.items["sinh-co-diep"] ?? 0}) · {MERIT_LEAF}/lá
        </button>
      </div>
      <ul className="home-list">
        {EXCHANGE.map((e) => {
          const lf = exchangeLeft(p, e);
          return (
            <li key={e.id} className="home-row">
              <span>{exchangeName(e)}{e.qty > 1 ? ` ×${e.qty}` : ""} <small className="muted">· {e.cost} công trạng{lf !== Infinity ? ` · còn ${lf}` : ""}</small></span>
              <button className="btn btn-sm" disabled={p.tide.merit < e.cost || lf <= 0} onClick={() => updateProgress((_cc, pp) => exchange(pp, e.id))}>Đổi</button>
            </li>
          );
        })}
      </ul>

      <label className="small row-gap">
        <input type="checkbox" checked={tideTest()} onChange={(e) => { setTideTest(e.target.checked); tick((n) => n + 1); }} />
        Chế độ thử
      </label>

      {fight && (
        <ManualBattle c={c} p={p} enemy={fight.enemy} onCancel={() => setFight(null)}
          onFinish={(r) => {
            const f = fight; setFight(null);
            if (f.kind === "wave") {
              let res = { kill: false, msg: "" };
              updateProgress((_cc, pp) => { const x = applyWaveFight(pp, f.wk!, f.enemy, r); res = x; return x.progress; });
              if (res.kill && store) void addWaveKills(store, f.wk!, tag, c.name, WAVE_PACK, 0).then(reload).catch(() => {});
              setMsg((m) => (m ? m + " " : "") + res.msg);
            } else {
              let res = { dmg: 0, msg: "", total: 0 };
              updateProgress((_cc, pp) => { const x = applyBossFight(pp, r); res = { ...x, total: x.progress.tide.bossDmg }; return x.progress; });
              if (store) void setBossDmg(store, cl.cycleId, tag, res.total).then(reload).catch(() => {});
              setMsg(res.msg);
            }
          }} />
      )}
    </div>
  );
}
