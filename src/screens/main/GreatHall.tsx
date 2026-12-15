import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import type { Character, Progress } from "../../game/types";
import { ELDER_GIFT_STONES, ELDER_GIFT_TOKENS, ELDER_SALARY, INCENSE_CONTRIB, INCENSE_HOLD_MS, INCENSE_STREAK, INCENSE_STREAK_CONTRIB } from "../../data/greatHall";
import { ELDER_RANK } from "../../data/secretGround";
import { RANK_NAMES } from "../../data/gu";
import { CLAN_ART, SHRINE_SPOTS } from "../../data/clanArt";
import { becomeElder, canBecomeElder, claimSalary, incenseMarks, incensedToday, lightIncense, loreOfDay, salaryReady } from "../../game/greatHall";
import { updateProgress } from "../../game/gameStore";
import { UiIcon } from "../../art/uiIcons";
import { HelpTip, Stat } from "./Help";
import ClanScene from "./ClanScene";

/** Đại điện: Từ đường (giữ để thắp hương), phong trưởng lão, bổng lộc (số liệu: data/greatHall.ts) */
export default function GreatHall({ c, p }: { c: Character; p: Progress }) {
  const lit = incensedToday(p);
  const elder = !!p.hall.elderAt;
  const light = useCallback(() => updateProgress((_c, pp) => lightIncense(pp)), []);
  const hold = useHold(INCENSE_HOLD_MS, light);
  // đang giữ: nhang cháy dần; thắp xong: cháy đủ cả ba nén
  const k = lit ? 1 : hold.k;
  return (
    <div className="tab-content">
      <div className="card span-all">
        <div className="row-between">
          <h4>Từ đường <HelpTip id="dai-dien" /></h4>
          <StreakMarks n={incenseMarks(p)} />
        </div>
        <figure className={`shrine${lit ? " is-lit" : ""}`} {...(lit ? {} : hold.bind)}>
          <img className="clan-scene" src={CLAN_ART.tuDuong} alt="" draggable={false} />
          <Incense k={k} />
          <figcaption className="clan-cap">{lit ? loreOfDay(c) : "Giữ để thắp ba nén nhang"}</figcaption>
        </figure>
        {!lit && (
          <button className="btn btn-primary btn-block hold-btn" style={{ "--k": String(hold.k) } as CSSProperties} {...hold.bind}>
            Giữ để thắp hương · +{INCENSE_CONTRIB}
          </button>
        )}
      </div>

      <div className="card span-all">
        <h4>Trưởng lão</h4>
        <ClanScene src={CLAN_ART.truongLao} locked={!elder && !canBecomeElder(p)}
          caption={!elder && !canBecomeElder(p) && <><UiIcon name="lock" /> {RANK_NAMES[ELDER_RANK]} · bổng lộc {ELDER_SALARY}◆ mỗi tuần</>} />
        {canBecomeElder(p) ? (
          <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => becomeElder(pp))}>
            Nhận phong · {ELDER_GIFT_STONES}◆ · {ELDER_GIFT_TOKENS} lệnh bài
          </button>
        ) : elder ? (
          <>
            <div className="chip-row"><Stat icon="clan" label="Danh vị">Trưởng lão</Stat><Stat icon="reward" label="Bổng lộc mỗi tuần">{ELDER_SALARY}◆</Stat></div>
            <button className="btn btn-primary btn-block" disabled={!salaryReady(p)} onClick={() => updateProgress((_c, pp) => claimSalary(pp))}>
              {salaryReady(p) ? `Nhận bổng lộc ${ELDER_SALARY}◆` : "Tuần này đã nhận"}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Chuỗi ngày thắp hương: mỗi ngày một chấm mực, chấm cuối là ấn son kèm phần thưởng thêm */
function StreakMarks({ n }: { n: number }) {
  return (
    <span className="streak" role="img" aria-label={`Đã thắp ${n}/${INCENSE_STREAK} ngày liền, đủ thì thêm ${INCENSE_STREAK_CONTRIB} cống hiến`}>
      {Array.from({ length: INCENSE_STREAK }, (_, i) => (
        <i key={i} className={`${i < n ? "on" : ""}${i === INCENSE_STREAK - 1 ? " last" : ""}`} />
      ))}
      <small>+{INCENSE_STREAK_CONTRIB}</small>
    </span>
  );
}

/** Ba nén nhang cắm vào lư hương trong tranh, hai ngọn nến; k = 0..1: nén thứ i bắt lửa trong khoảng [i/3, (i+1)/3] */
function Incense({ k }: { k: number }) {
  return (
    <svg className="incense-fx" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="ember-glow"><stop offset="0" stopColor="#ffb060" stopOpacity=".9" /><stop offset="1" stopColor="#d9542a" stopOpacity="0" /></radialGradient>
      </defs>
      {SHRINE_SPOTS.candles.map(([x, y], i) => (
        <g key={i} className="candle" style={{ opacity: k > 0 ? Math.min(1, k * 3) : 0 }}>
          <circle cx={x} cy={y - 1.6} r="3.2" fill="url(#ember-glow)" opacity=".55" />
          <path className="flame" d={`M${x} ${y - 3.6} C ${x + 1.1} ${y - 2} ${x + .9} ${y - .4} ${x} ${y} C ${x - .9} ${y - .4} ${x - 1.1} ${y - 2} ${x} ${y - 3.6} Z`} />
        </g>
      ))}
      {SHRINE_SPOTS.sticks.map(({ base: [bx, by], tip: [tx, ty] }, i) => {
        const e = Math.max(0, Math.min(1, k * 3 - i));
        // thân nhang: gốc đỏ son (phần cắm), phần trên phủ bột hương nâu
        const mx = bx + (tx - bx) * .28, my = by + (ty - by) * .28;
        return (
          <g key={i}>
            <line x1={bx} y1={by} x2={mx} y2={my} className="stick-foot" />
            <line x1={mx} y1={my} x2={tx} y2={ty} className="stick" />
            <circle cx={tx} cy={ty} r={2.6} fill="url(#ember-glow)" opacity={e * .8} />
            <circle cx={tx} cy={ty} r=".7" className="ember" style={{ opacity: .25 + e * .75 }} />
            {e >= 1 && [0, 1].map((j) => (
              <path key={j} className={`smoke s${j}`} pathLength={100} style={{ animationDelay: `${-(i * 1.3 + j * 2.1)}s` }}
                d={`M${tx} ${ty - .6} c ${j ? -3 : 3} -6 ${j ? 4 : -4} -12 ${j ? -1 : 1} -18 s ${j ? -5 : 5} -12 ${j ? 1 : -1} -20`} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** Giữ chuột / ngón tay (hoặc Enter, Space) đủ `ms` thì gọi onDone; k chạy 0..1 theo lúc giữ */
function useHold(ms: number, onDone: () => void) {
  const [t0, setT0] = useState(0);
  const [k, setK] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!t0) return;
    const step = () => {
      const v = Math.min(1, (performance.now() - t0) / ms);
      setK(v);
      if (v >= 1) { setT0(0); setK(0); onDone(); return; }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [t0, ms, onDone]);
  const stop = () => { setT0(0); setK(0); };
  const bind = {
    onPointerDown: () => setT0(performance.now()), onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onKeyDown: (e: KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && !t0) setT0(performance.now()); },
    onKeyUp: stop,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  };
  return { k, bind };
}
