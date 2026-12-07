import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { LAIR_BY_ID, LAIR_STAMINA, LAIR_WILD_CAPTURE } from "../../data/lairs";
import { applyLairFight, enterLair, isKingStep, lairBlock, lairEnemy, lairsHere, leaveLair, stepName } from "../../game/lair";
import { simulateBattle } from "../../combat/battle";
import ManualBattle from "./ManualBattle";
import { openPartyFight } from "./PartyRoom";
import { lairTitle } from "../../game/partyKinds";
import { playerTag, worldStore } from "../../game/worldStore";

/** Sào huyệt thú vương: danh sách ở vùng đang đứng + lần vào đang dở */
export default function LairCard({ c, p }: { c: Character; p: Progress }) {
  const [msg, setMsg] = useState("");
  const [manual, setManual] = useState(false);
  const here = lairsHere(c, p);
  const run = p.lair?.run;
  const l = run ? LAIR_BY_ID[run.id] : undefined;
  if (!here.length && !run) return null;
  const today = new Date().toDateString();

  const fight = (auto: boolean) => {
    if (!run || !l) return;
    if (!auto) { setManual(true); return; }
    let m = "";
    updateProgress((cc, pp) => {
      const r2 = pp.lair?.run; if (!r2) return pp;
      const e = lairEnemy(LAIR_BY_ID[r2.id], r2);
      const o = applyLairFight(pp, e, simulateBattle(cc, pp, e));
      m = o.message; return o.progress;
    });
    setMsg(m);
  };

  return (
    <div className="card">
      <h4>Sào huyệt thú vương</h4>
      {run && l && run.party ? (
        <div className="inh-stage">
          <p><b>{l.name}</b> · {stepName(l, run)} · <b>đi cùng tổ</b></p>
          <p className="small muted">Trận do phòng tổ đội điều khiển: chủ phòng mở trận kế tiếp thì vào phòng để đánh tiếp. Khí huyết {Math.round(p.hp)}.</p>
          <button className="btn btn-danger" onClick={() => { updateProgress((_c, pp) => leaveLair(pp)); setMsg(`Rút khỏi ${l.name}.`); }}>Rút lui</button>
        </div>
      ) : run && l ? (() => {
        const e = lairEnemy(l, run);
        const resting = run.fight === 0 && run.floor > 0;
        return (
          <div className="inh-stage">
            <p><b>{l.name}</b> · {stepName(l, run)}</p>
            <p className="small">
              {isKingStep(l, run) ? "♛ " : ""}<b>{e.name}</b> (chuyển {e.rank}) · khí huyết {e.hp} · công {e.atk}
              {isKingStep(l, run) ? ` · trong người có dã Cổ (chưa rõ loại) — hạ được thì ${Math.round(LAIR_WILD_CAPTURE * 100)}% bắt một con` : ""}
            </p>
            <p className="small muted">
              Khí huyết của ta {Math.round(p.hp)} · chân nguyên {Math.round(p.chanNguyen)}.
              {resting ? " Đã qua một tầng — có thể nghỉ lấy sức trước khi đi tiếp." : run.fight > 0 ? " Đang giữa tầng: không có lúc ngơi tay, khí huyết không hồi." : ""}
            </p>
            <div className="row-gap">
              <button className="btn btn-primary" onClick={() => fight(true)}>Giao chiến</button>
              <button className="btn" onClick={() => fight(false)}>Tự thao tác</button>
              <button className="btn btn-danger" onClick={() => { updateProgress((_c, pp) => leaveLair(pp)); setMsg(`Rút khỏi ${l.name}, giữ đồ đã nhặt.`); }}>Rút lui</button>
            </div>
            {manual && (
              <ManualBattle c={c} p={p} enemy={e} onCancel={() => setManual(false)}
                onFinish={(r) => {
                  setManual(false);
                  let m = "";
                  updateProgress((_cc, pp) => { const o = applyLairFight(pp, e, r); m = o.message; return o.progress; });
                  setMsg(m);
                }} />
            )}
          </div>
        );
      })() : (
        <>
          <p className="small muted">
            Bầy thú lớn sinh ra thú vương; thú vương chuyển cao nô dịch cả bầy thú thấp hơn, trong người có dã Cổ cộng sinh.
            Mỗi sào huyệt vào một lần mỗi ngày (−{LAIR_STAMINA} thể lực); qua từng tầng rồi mới tới thú vương. Rút lui giữa chừng vẫn giữ đồ đã nhặt; chết thì mất đồ mang theo.
          </p>
          {here.map((x) => {
            const block = lairBlock(c, p, x);
            const cleared = p.lair?.cleared.includes(x.id);
            return (
              <div key={x.id} className="home-row" style={{ alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <b>{x.name}</b> <small className="muted">từ {x.minRank} chuyển · {x.floors.length + 1} tầng{cleared ? " · đã phá" : ""}{p.lair?.done[x.id] === today ? " · hôm nay đã vào" : ""}</small>
                  <div className="small">{x.desc}</div>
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
