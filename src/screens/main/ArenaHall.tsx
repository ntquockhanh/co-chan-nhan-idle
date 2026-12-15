import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { EXAM_PRIZE, EXAM_ROUNDS, RING_ROUNDS, RING_START, SPAR_MAX_RANK, SPAR_PER_DAY, SPAR_STREAK, SPAR_STREAK_CONTRIB, SPAR_WIN_CONTRIB, STANCE_NAME, type Stance } from "../../data/arena";
import { RANK_NAMES } from "../../data/gu";
import {
  applyExamFight, claimExam, closeSpar, examFighter, examFoe, examOf, examOpen, examPrize, joinExam, placeName,
  sparFoes, sparLeft, sparOpen, sparTurn, startSpar,
} from "../../game/arena";
import { updateProgress } from "../../game/gameStore";
import ManualBattle from "./ManualBattle";
import { HelpTip, Stat } from "./Help";
import { CLAN_ART } from "../../data/clanArt";
import ClanScene from "./ClanScene";

const STANCES: Stance[] = ["danh", "do", "xo"];
const STANCE_GLYPH: Record<Stance, string> = { danh: "拳", do: "擋", xo: "推" };

/** Sân đấu võ: Giờ võ (đẩy khỏi vòng) và Khảo hạch tuần (số liệu: data/arena.ts) */
export default function ArenaHall({ c, p }: { c: Character; p: Progress }) {
  const [view, setView] = useState<"gio-vo" | "khao-hach">(sparOpen(p) ? "gio-vo" : "khao-hach");
  return (
    <div className="tab-content">
      <div className="hall-split span-all">
        <div className="card">
          <ClanScene src={CLAN_ART.sanVo} />
          <div className="segmented" role="tablist" style={{ marginTop: 8 }}>
            <button role="tab" aria-selected={view === "gio-vo"} className={view === "gio-vo" ? "on" : ""} onClick={() => setView("gio-vo")}>Giờ võ</button>
            <button role="tab" aria-selected={view === "khao-hach"} className={view === "khao-hach" ? "on" : ""} onClick={() => setView("khao-hach")}>Khảo hạch</button>
          </div>
        </div>
        {view === "gio-vo" ? <Spar c={c} p={p} /> : <Exam c={c} p={p} />}
      </div>
    </div>
  );
}

/** Vòng tròn: hai chấm cách mép bao nhiêu bước */
function Ring({ me, them }: { me: number; them: number }) {
  // mép trái là mép của ta, mép phải là mép của địch; d = số bước còn cách mép
  const pos = (d: number, side: -1 | 1) => 50 + side * (1 - d / RING_START) * 34 + side * 6;
  return (
    <div className="ring" aria-label={`Ta cách mép ${me}, đối thủ cách mép ${them}`}>
      <i className="ring-dot me" style={{ left: `${pos(me, -1)}%` }}>Ta</i>
      <i className="ring-dot them" style={{ left: `${pos(them, 1)}%` }}>Địch</i>
    </div>
  );
}

function Spar({ c, p }: { c: Character; p: Progress }) {
  const a = p.arena;
  const foes = sparFoes(c);
  const m = a.match;
  if (!sparOpen(p)) return <div className="card"><p className="small">Giờ võ dành cho học viên {RANK_NAMES[1]}, {RANK_NAMES[SPAR_MAX_RANK]}.</p></div>;
  const left = sparLeft(p);
  return (
    <div className="card">
      <div className="row-between">
        <h4>Giờ võ <HelpTip id="gio-vo" /></h4>
        <span className="small muted">còn {left}/{SPAR_PER_DAY} trận hôm nay</span>
      </div>
      <div className="chip-row">
        <Stat icon="fight" label={`Chuỗi thắng (mỗi ${SPAR_STREAK} trận +${SPAR_STREAK_CONTRIB} cống hiến)`}>{a.streak}</Stat>
        <Stat icon="peak" label="Chuỗi dài nhất">{a.best}</Stat>
      </div>
      {m ? (
        <div className="spar">
          <p className="small"><b>{foes[m.foe].name}</b> · hiệp {m.round}/{RING_ROUNDS}</p>
          <Ring me={m.me} them={m.them} />
          {m.last && <p className="small spar-last">Ta <b>{STANCE_NAME[m.last[0]]}</b> · địch <b>{STANCE_NAME[m.last[1]]}</b></p>}
          {m.result ? (
            <>
              <p className={`spar-result r-${m.result}`}>{{ win: `Thắng! +${SPAR_WIN_CONTRIB} cống hiến`, lose: "Thua", draw: "Hòa" }[m.result]}</p>
              <button className="btn btn-block" onClick={() => updateProgress((_c, pp) => closeSpar(pp))}>Xong</button>
            </>
          ) : (
            <div className="stance-row">
              {STANCES.map((s) => (
                <button key={s} className="btn stance" onClick={() => updateProgress((cc, pp) => sparTurn(cc, pp, s))}>
                  <span className="glyph">{STANCE_GLYPH[s]}</span>{STANCE_NAME[s]}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="foe-list">
          {foes.map((f, i) => (
            <button key={f.name} className="foe-card" disabled={left < 1} onClick={() => updateProgress((_c, pp) => startSpar(pp, i))}>
              <b>{f.name}</b><small className="muted">{f.note}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Exam({ c, p }: { c: Character; p: Progress }) {
  const e = examOf(p);
  const [fight, setFight] = useState<null | "auto" | "manual">(null);
  if (!examOpen(p)) return <div className="card"><p className="small">Khảo hạch chỉ dành cho Cổ sư tới {RANK_NAMES[4]}.</p></div>;
  const prize = examPrize(e?.place ?? null);
  const foe = e && e.place == null ? examFoe(c, e.week, e.rank, e.round) : null;
  return (
    <div className="card">
      <div className="row-between">
        <h4>Khảo hạch tuần <HelpTip id="khao-hach" /></h4>
        <span className="small muted">8 người · {EXAM_ROUNDS} vòng</span>
      </div>
      <div className="home-top-bar" style={{ marginTop: 8 }}>
        <div className="chip-row" style={{ margin: 0 }}>
          <Stat icon="reward" label="Giải nhất">{EXAM_PRIZE[1][0]}◆ +{EXAM_PRIZE[1][1]}</Stat>
          <Stat icon="reward" label="Giải nhì">{EXAM_PRIZE[2][0]}◆ +{EXAM_PRIZE[2][1]}</Stat>
          <Stat icon="reward" label="Hạng ba–tư">{EXAM_PRIZE[3][0]}◆ +{EXAM_PRIZE[3][1]}</Stat>
        </div>
        {!e && (
          <button className="btn btn-primary btn-sm" onClick={() => updateProgress((_c, pp) => joinExam(pp))}>Ghi danh ({RANK_NAMES[p.rank]})</button>
        )}
      </div>
      {e && (e.place != null ? (
        <div className="home-top-bar" style={{ marginTop: 10 }}>
          <p className="spar-result" style={{ margin: 0 }}>Tuần này: <b>{placeName(e.place)}</b></p>
          {prize && !e.claimed ? (
            <button className="btn btn-primary btn-sm" onClick={() => updateProgress((_c, pp) => claimExam(pp))}>Nhận {prize[0]}◆ · {prize[1]} cống hiến</button>
          ) : (
            <span className="small muted">Tuần sau ghi danh lại.</span>
          )}
        </div>
      ) : foe && (
        <>
          <div className="bracket">{Array.from({ length: EXAM_ROUNDS }, (_, i) => <span key={i} className={i < e.round ? "done" : i === e.round ? "now" : ""}>{["Tứ kết", "Bán kết", "Chung kết"][i]}</span>)}</div>
          <p className="small"><b>{foe.name}</b> · khí huyết {foe.hp} · công {foe.atk} · thủ {foe.def}</p>
          <p className="small muted">Được chữa lành, đầy chân nguyên trước mỗi vòng. Thua không chết.</p>
          <div className="row-gap">
            <button className="btn btn-primary" onClick={() => setFight("auto")}>Giao chiến</button>
            <button className="btn" onClick={() => setFight("manual")}>Tự thao tác</button>
          </div>
          {fight && (
            <ManualBattle key={`${e.round}-${fight}`} c={c} p={examFighter(c, p)} enemy={foe} auto={fight === "auto"} onCancel={() => setFight(null)}
              onFinish={(r) => { setFight(null); updateProgress((_cc, pp) => applyExamFight(pp, r)); }} />
          )}
        </>
      ))}
    </div>
  );
}
