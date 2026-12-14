import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { LAIR_BY_ID, LAIR_STAMINA, LAIR_WILD_CAPTURE } from "../../data/lairs";
import { applyLairFight, enterLair, isKingStep, lairBlock, lairEnemy, lairsHere, leaveLair, stepName } from "../../game/lair";
import { FirstScene, HelpTip, Stat } from "./Help";
import ManualBattle from "./ManualBattle";
import { openPartyFight } from "./PartyRoom";
import { lairTitle } from "../../game/partyKinds";
import { LAIR_ART } from "../../data/sceneArt";
import { playerTag, worldStore } from "../../game/worldStore";

/** Sào huyệt thú vương: danh sách ở vùng đang đứng + lần vào đang dở */
export default function LairCard({ c, p }: { c: Character; p: Progress }) {
  const [msg, setMsg] = useState("");
  const [manual, setManual] = useState<"auto" | "tay" | null>(null);
  const here = lairsHere(c, p);
  const run = p.lair?.run;
  const l = run ? LAIR_BY_ID[run.id] : undefined;
  if (!here.length && !run) return null;
  const today = new Date().toDateString();

  /** Giao chiến (tự đánh) cũng diễn từng lượt như tự thao tác, xong mới tổng kết */
  const fight = (auto: boolean) => {
    if (!run || !l) return;
    setManual(auto ? "auto" : "tay");
  };

  return (
    <div className="card">
      <FirstScene c={c} p={p} id="lair" />
      <h4>Sào huyệt thú vương <HelpTip id="lair" /></h4>
      {run && l && run.party ? (
        <div className="inh-stage">
          {LAIR_ART[l.id] && <img className="scene-banner" src={LAIR_ART[l.id]} alt="" />}
          <p><b>{l.name}</b> · {stepName(l, run)} · <b>đi cùng tổ</b></p>
          <p className="small muted">Vào phòng tổ đội để đánh tiếp. <Stat icon="hp" label="Khí huyết">{Math.round(p.hp)}</Stat></p>
          <button className="btn btn-danger" onClick={() => { updateProgress((_c, pp) => leaveLair(pp)); setMsg(`Rút khỏi ${l.name}.`); }}>Rút lui</button>
        </div>
      ) : run && l ? (() => {
        const e = lairEnemy(l, run);
        const resting = run.fight === 0 && run.floor > 0;
        return (
          <div className="inh-stage">
            {LAIR_ART[l.id] && <img className="scene-banner" src={LAIR_ART[l.id]} alt="" />}
            <p><b>{l.name}</b> · {stepName(l, run)}</p>
            <p className="small">
              {isKingStep(l, run) ? "♛ " : ""}<b>{e.name}</b> (chuyển {e.rank}) · khí huyết {e.hp} · công {e.atk}
              {isKingStep(l, run) ? ` · có dã Cổ, ${Math.round(LAIR_WILD_CAPTURE * 100)}% bắt được` : ""}
            </p>
            <div className="chip-row">
              <Stat icon="hp" label="Khí huyết của ta">{Math.round(p.hp)}</Stat>
              <Stat icon="essence" label="Chân nguyên">{Math.round(p.chanNguyen)}</Stat>
              {resting ? <span className="stat-chip ok">Nghỉ được</span> : run.fight > 0 ? <span className="stat-chip warn" title="Giữa tầng: khí huyết không hồi">Giữa tầng</span> : null}
            </div>
            <div className="row-gap">
              <button className="btn btn-primary" onClick={() => fight(true)}>Giao chiến</button>
              <button className="btn" onClick={() => fight(false)}>Tự thao tác</button>
              <button className="btn btn-danger" onClick={() => { updateProgress((_c, pp) => leaveLair(pp)); setMsg(`Rút khỏi ${l.name}, giữ đồ đã nhặt.`); }}>Rút lui</button>
            </div>
            {manual && (
              <ManualBattle key={manual} c={c} p={p} enemy={e} auto={manual === "auto"} onCancel={() => setManual(null)}
                onFinish={(r) => {
                  setManual(null);
                  let m = "";
                  updateProgress((_cc, pp) => { const o = applyLairFight(pp, e, r); m = o.message; return o.progress; });
                  setMsg(m);
                }} />
            )}
          </div>
        );
      })() : (
        <>
          <div className="chip-row">
            <Stat icon="stamina" label="Thể lực mỗi lần vào">−{LAIR_STAMINA}</Stat>
            <Stat icon="enter" label="Mỗi sào huyệt vào một lần mỗi ngày">1/ngày</Stat>
          </div>
          {here.map((x) => {
            const block = lairBlock(c, p, x);
            const cleared = p.lair?.cleared.includes(x.id);
            return (
              <div key={x.id} className="home-row" style={{ alignItems: "flex-start" }}>
                {LAIR_ART[x.id] && <img className="lair-thumb" src={LAIR_ART[x.id]} alt="" />}
                <div style={{ flex: 1 }}>
                  <details className="lair-desc">
                    <summary><b>{x.name}</b> <small className="muted">từ {x.minRank} chuyển · {x.floors.length + 1} tầng{cleared ? " · đã phá" : ""}{p.lair?.done[x.id] === today ? " · hôm nay đã vào" : ""}</small></summary>
                    <div className="small">{x.desc}</div>
                  </details>
                  <div className="small muted">{x.advice}</div>
                  {block && <small className="muted">{block}</small>}
                </div>
                <span className="row-gap">
                  <button className="btn btn-sm" disabled={!!block}
                    onClick={() => { updateProgress((cc, pp) => enterLair(cc, pp, x.id)); setMsg(""); }}>Vào</button>
                  {p.party.id && <button className="btn btn-sm" disabled={!!block} onClick={() => {
                    const r0 = { id: x.id, floor: 0, fight: 0, seed: Math.floor(Math.random() * 1e9) };
                    setMsg("");
                    void worldStore().then((s) => openPartyFight(s, { partyId: p.party.id!, c, p, tag: playerTag(c.name), kind: "lair", enemy: lairEnemy(x, r0), ref: { lair: x.id, run: r0 }, title: lairTitle(x.id, r0) }))
                      .then(() => setMsg("Đã mở phòng — chờ tổ viên vào rồi bắt đầu."), (e) => setMsg(e instanceof Error ? e.message : String(e)));
                  }}>Cùng tổ</button>}
                </span>
              </div>
            );
          })}
        </>
      )}
      {msg && <p className="small">{msg}</p>}
    </div>
  );
}
