import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { BEATS, EXAM_PRIZE, EXAM_ROUNDS, RING_ROUNDS, RING_START, RIVAL_OF, SPAR_MAX_RANK, SPAR_PER_DAY, SPAR_STREAK, SPAR_STREAK_CONTRIB, SPAR_WIN_CONTRIB, STANCE_NAME, type Stance } from "../../data/arena";
import { ARENA_BG, STANCE_POSE, boxerArt, boxerFace, type Boxer } from "../../data/arenaArt";
import { essenceShade } from "../../data/realms";
import { RANK_NAMES } from "../../data/gu";
import { playerFighter } from "../../combat/battle";
import {
  applyExamFight, claimExam, closeSpar, examFighter, examFoe, examOf, examOpen, examPrize, joinExam, placeName, resolveStance,
  sparFoes, sparLeft, sparOpen, sparTurn, startSpar,
} from "../../game/arena";
import { updateProgress } from "../../game/gameStore";
import ManualBattle from "./ManualBattle";
import ArenaStage, { Steps, useBout } from "./ArenaStage";
import { HelpTip } from "./Help";

const STANCES: Stance[] = ["danh", "do", "xo"];
const ROUND_NAME = ["Tứ kết", "Bán kết", "Chung kết"];
/** Tên gọn trên võ đài: bỏ họ Cổ Nguyệt cho vừa bảng tên */
const short = (name: string) => name.replace(/^Cổ Nguyệt /, "");

/** Sân đấu võ: Giờ võ (đẩy khỏi vòng) và Khảo hạch tuần (số liệu: data/arena.ts, hình: data/arenaArt.ts) */
export default function ArenaHall({ c, p }: { c: Character; p: Progress }) {
  const [view, setView] = useState<"gio-vo" | "khao-hach">(sparOpen(p) ? "gio-vo" : "khao-hach");
  const View = view === "gio-vo" ? Spar : Exam;
  return (
    <div className="tab-content av">
      <div className="segmented av-tabs" role="tablist">
        <button role="tab" aria-selected={view === "gio-vo"} className={view === "gio-vo" ? "on" : ""} onClick={() => setView("gio-vo")}>Giờ võ</button>
        <button role="tab" aria-selected={view === "khao-hach"} className={view === "khao-hach" ? "on" : ""} onClick={() => setView("khao-hach")}>Khảo hạch</button>
      </div>
      <View c={c} p={p} />
    </div>
  );
}

/** Lời thuật một hiệp: ai thắng thế, ai lùi mấy bước */
function told([mine, theirs]: [Stance, Stance], foe: string) {
  const d = resolveStance(mine, theirs);
  if (mine === theirs) return <>Cùng <b>{STANCE_NAME[mine]}</b> · {d.me ? `cả hai lùi ${d.me} bước` : "không ai lùi"}</>;
  return d.them
    ? <><b>{STANCE_NAME[mine]}</b> thắng <b>{STANCE_NAME[theirs]}</b> · {foe} lùi {d.them} bước</>
    : <>{foe} ra <b>{STANCE_NAME[theirs]}</b>, thắng <b>{STANCE_NAME[mine]}</b> · ta lùi {d.me} bước</>;
}

function Spar({ c, p }: { c: Character; p: Progress }) {
  const a = p.arena, m = a.match, foes = sparFoes(c), left = sparLeft(p);
  const [pick, setPick] = useState(m?.foe ?? 0);
  const bout = useBout(m);
  const mine: Boxer = { who: c }, f = foes[m?.foe ?? pick], rival: Boxer = { who: c, look: f.look }, name = short(f.name);
  if (!sparOpen(p)) return (
    <>
      <ArenaStage me={{ boxer: mine, name: c.name, pose: "thu", left: "50%" }} foe={null} ring />
      <div className="card av-panel"><p className="small">Giờ võ dành cho học viên {RANK_NAMES[1]}, {RANK_NAMES[SPAR_MAX_RANK]}.</p></div>
    </>
  );
  const fight = (i: number) => updateProgress((_c, pp) => startSpar(closeSpar(pp), i));
  const full = a.streak > 0 && a.streak % SPAR_STREAK === 0, run = full ? SPAR_STREAK : a.streak % SPAR_STREAK; // vừa đủ chuỗi thì để đầy tới trận thắng sau
  return (
    <>
      <ArenaStage ring clash={bout.clash} winner={bout.winner} opening={!!m && !m.round}
        danger={[!!m && bout.at[0] === 1, !!m && bout.at[1] === 1]}
        me={{ boxer: mine, name: c.name, ...bout.me, info: <Steps n={bout.at[0]} /> }}
        foe={{ boxer: rival, name, ...bout.them, info: <Steps n={bout.at[1]} /> }}
        center={m && <span className="av-round"><small>Hiệp</small><b>{m.round}</b><small>/ {RING_ROUNDS}</small></span>}
      >
        {bout.over && m && (
          <div className={`av-stamp is-${m.result}`} role="status">
            <b>{{ win: "Thắng", lose: "Thua", draw: "Hòa" }[m.result!]}</b>
            {m.result === "win" && <small>+{SPAR_WIN_CONTRIB + (full ? SPAR_STREAK_CONTRIB : 0)} cống hiến</small>}
          </div>
        )}
      </ArenaStage>
      <div className="card av-panel">
        <div className="row-between">
          <h4>Giờ võ <HelpTip id="gio-vo" vars={{ rounds: RING_ROUNDS, start: RING_START }} /></h4>
          <span className="small muted">còn {left}/{SPAR_PER_DAY} trận hôm nay</span>
        </div>
        {m && (
          <p className="av-say" aria-live="polite">
            {m.last && bout.beat !== "ra" ? told(m.last, name) : m.round ? "…" : <>Ra thế để đẩy <b>{name}</b> khỏi vòng phấn</>}
          </p>
        )}
        {!m ? (
          <>
            <div className="av-foes" role="radiogroup" aria-label="Chọn đối thủ">
              {foes.map((x, i) => (
                <button key={x.name} role="radio" aria-checked={i === pick} className={`av-foe${i === pick ? " on" : ""}`} onClick={() => setPick(i)}>
                  <span className="av-bust"><img src={boxerArt({ who: c, look: x.look }, "thu")} alt="" draggable={false} /></span>
                  <b>{short(x.name)}</b><small>{x.note}</small>
                </button>
              ))}
            </div>
            <button className="btn btn-primary btn-block" disabled={left < 1} onClick={() => fight(pick)}>
              {left < 1 ? "Hôm nay đã đấu đủ, mai quay lại" : `Vào vòng với ${name}`}
            </button>
          </>
        ) : m.result ? (
          <div className="av-after">
            {left > 0 && <button className="btn btn-primary" disabled={!bout.over} onClick={() => fight(m.foe)}>Đấu lại</button>}
            <button className="btn" disabled={!bout.over} onClick={() => updateProgress((_c, pp) => closeSpar(pp))}>{left > 0 ? "Đổi đối thủ" : "Xong"}</button>
          </div>
        ) : (
          <div className="av-stances">
            {STANCES.map((s) => (
              <button key={s} className={`av-stance${bout.beat && m.last?.[0] === s ? " on" : ""}`} disabled={bout.beat === "ra"} onClick={() => updateProgress((cc, pp) => sparTurn(cc, pp, s))}>
                <span className="av-bust"><img src={boxerArt(mine, STANCE_POSE[s])} alt="" draggable={false} /></span>
                <b>{STANCE_NAME[s]}</b><small>thắng {STANCE_NAME[BEATS[s]]}</small>
              </button>
            ))}
          </div>
        )}
        <div className="av-streak">
          <span>Chuỗi thắng <b>{a.streak}</b></span>
          <span className="av-ticks" role="img" aria-label={`${run}/${SPAR_STREAK} trận tới thưởng chuỗi`}>{Array.from({ length: SPAR_STREAK }, (_, i) => <i key={i} className={i < run ? "on" : ""} />)}</span>
          <small className="muted">đủ {SPAR_STREAK} trận +{SPAR_STREAK_CONTRIB} cống hiến · dài nhất {a.best}</small>
        </div>
      </div>
    </>
  );
}

function Exam({ c, p }: { c: Character; p: Progress }) {
  const e = examOf(p);
  const [fight, setFight] = useState<null | "auto" | "manual">(null);
  const mine: Boxer = { who: c };
  if (!examOpen(p)) return (
    <>
      <ArenaStage me={{ boxer: mine, name: c.name, pose: "thu", left: "50%" }} foe={null} />
      <div className="card av-panel"><p className="small">Khảo hạch chỉ dành cho Cổ sư tới {RANK_NAMES[4]}.</p></div>
    </>
  );
  const prize = examPrize(e?.place ?? null);
  // đối thủ các vòng đã đấu và vòng này; vòng sau chưa biết gặp ai
  const seen = e ? Array.from({ length: Math.min(EXAM_ROUNDS, e.round + 1) }, (_, i) => examFoe(c, e.week, e.rank, i)) : [];
  const foe = e && e.place == null ? seen[e.round] : null;
  const boxerOf = (name: string, gender: "nam" | "nu"): Boxer => ({ who: { regionId: c.regionId, gender }, look: RIVAL_OF[name] });
  const me = playerFighter(c, examFighter(c, p));
  const won = e?.place === 1;
  return (
    <>
      <ArenaStage aura={essenceShade(p.rank, p.stage)} winner={won ? 0 : null}
        me={{ boxer: mine, name: c.name, pose: won ? "troi" : "thu", left: foe ? "31%" : "50%" }}
        foe={foe && { boxer: boxerOf(foe.name, foe.human!.gender), name: short(foe.name), pose: "thu", left: "69%" }}
        center={foe && e && <span className="av-round is-word">{ROUND_NAME[e.round]}</span>}
      >
        {e?.place != null && <div className={`av-stamp is-${won ? "win" : "draw"}`} role="status"><b>{placeName(e.place)}</b><small>khảo hạch tuần này</small></div>}
      </ArenaStage>
      <div className="card av-panel">
        <div className="row-between">
          <h4>Khảo hạch tuần <HelpTip id="khao-hach" /></h4>
          <span className="small muted">8 người · {EXAM_ROUNDS} vòng</span>
        </div>
        <ol className="av-bracket">
          {ROUND_NAME.map((r, i) => {
            const x = seen[i], done = !!e && i < e.round, now = !!foe && i === e!.round, lost = !!e && e.place != null && i === e.round && !won;
            return (
              <li key={r} className={done ? "done" : now ? "now" : lost ? "lost" : ""}>
                <span className={`av-node${x && !x.human!.look ? " is-kin" : ""}`}>{x ? <img src={boxerFace(boxerOf(x.name, x.human!.gender))} alt="" draggable={false} /> : "?"}</span>
                <b>{r}</b><small>{x ? short(x.name) : "chưa rõ"}</small>
              </li>
            );
          })}
        </ol>
        {!e ? (
          <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => joinExam(pp))}>Ghi danh ({RANK_NAMES[p.rank]})</button>
        ) : e.place != null ? (
          prize && !e.claimed
            ? <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => claimExam(pp))}>Nhận {prize[0]}◆ · {prize[1]} cống hiến</button>
            : <p className="small muted av-say">Tuần sau ghi danh lại.</p>
        ) : (
          <>
            <div className="av-after">
              <button className="btn btn-primary" onClick={() => setFight("auto")}>Giao chiến</button>
              <button className="btn" onClick={() => setFight("manual")}>Tự thao tác</button>
            </div>
            <p className="small muted av-say">Mỗi vòng đều được chữa lành, đầy chân nguyên. Thua không chết.</p>
          </>
        )}
        {foe && (
          <div className="av-cmp">
            {([["Khí huyết", me.hp, foe.hp], ["Công", me.atk, foe.atk], ["Thủ", me.def, foe.def]] as const).map(([k, x, y]) => (
              <div key={k}><b>{x}</b><i className="me" style={{ ["--v" as string]: x / Math.max(x, y, 1) }} /><span>{k}</span><i className="foe" style={{ ["--v" as string]: y / Math.max(x, y, 1) }} /><b>{y}</b></div>
            ))}
          </div>
        )}
        <div className="av-prizes">
          {([1, 2, 3] as const).map((k) => (
            <span key={k} className={`p${k}${e?.place === k ? " on" : ""}`}><b>{["Nhất", "Nhì", "Ba–tư"][k - 1]}</b>{EXAM_PRIZE[k][0]}◆<small>+{EXAM_PRIZE[k][1]} cống hiến</small></span>
          ))}
        </div>
        {foe && fight && (
          <ManualBattle key={`${e!.round}-${fight}`} c={c} p={examFighter(c, p)} enemy={foe} scene={ARENA_BG} auto={fight === "auto"} onCancel={() => setFight(null)}
            onFinish={(r) => { setFight(null); updateProgress((_cc, pp) => applyExamFight(pp, r)); }} />
        )}
      </div>
    </>
  );
}
