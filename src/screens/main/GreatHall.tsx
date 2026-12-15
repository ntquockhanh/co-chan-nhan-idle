import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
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

/** Đại điện: Từ đường (nhấn giữ vào hình để thắp hương), phong trưởng lão, bổng lộc (số liệu: data/greatHall.ts) */
export default function GreatHall({ c, p }: { c: Character; p: Progress }) {
  const lit = incensedToday(p);
  const elder = !!p.hall.elderAt;
  const light = useCallback(() => updateProgress((_c, pp) => lightIncense(pp)), []);
  const hold = useHold(INCENSE_HOLD_MS, light);
  const holding = !lit && hold.k > 0;
  // đang giữ: nhang cháy dần; thắp xong: cháy đủ cả ba nén
  const k = lit ? 1 : hold.k;
  return (
    <div className="tab-content">
      <div className="hall-split is-even span-all">
        <div className="card">
          <div className="row-between">
            <h4>Từ đường <HelpTip id="dai-dien" /></h4>
            <StreakMarks n={incenseMarks(p)} />
          </div>
          <figure
            className={`shrine${lit ? " is-lit" : ""}${holding ? " is-holding" : ""}`}
            role={lit ? undefined : "button"}
            tabIndex={lit ? undefined : 0}
            aria-label={lit ? undefined : `Nhấn giữ vào hình Từ đường để thắp hương, nhận ${INCENSE_CONTRIB} cống hiến`}
            {...(lit ? {} : hold.bind)}
          >
            <img className="clan-scene" src={CLAN_ART.tuDuong} alt="" draggable={false} />
            <Incense k={k} lit={lit} />
            {lit ? (
              <figcaption className="clan-cap">{loreOfDay(c)}</figcaption>
            ) : (
              <figcaption className="shrine-hint">
                <span className="shrine-hint-dot" aria-hidden="true" />
                <span>{holding ? "Đang thắp hương…" : `Nhấn giữ vào hình để thắp hương · +${INCENSE_CONTRIB}`}</span>
              </figcaption>
            )}
          </figure>
        </div>

        <div className="card">
          <h4>Trưởng lão</h4>
          <ClanScene
            src={CLAN_ART.truongLao}
            locked={!elder && !canBecomeElder(p)}
            onClick={canBecomeElder(p)
              ? () => updateProgress((_c, pp) => becomeElder(pp))
              : elder && salaryReady(p)
                ? () => updateProgress((_c, pp) => claimSalary(pp))
                : undefined}
            ariaLabel={canBecomeElder(p)
              ? `Chạm vào hình để nhận phong trưởng lão, nhận ${ELDER_GIFT_STONES} nguyên thạch và ${ELDER_GIFT_TOKENS} lệnh bài`
              : elder && salaryReady(p)
                ? `Chạm vào hình để nhận bổng lộc ${ELDER_SALARY} nguyên thạch`
                : undefined}
            hint={canBecomeElder(p)
              ? `Chạm vào hình để nhận phong · ${ELDER_GIFT_STONES}◆ · ${ELDER_GIFT_TOKENS} lệnh bài`
              : elder && salaryReady(p)
                ? `Chạm vào hình để nhận bổng lộc ${ELDER_SALARY}◆`
                : undefined}
            caption={!elder && !canBecomeElder(p)
              ? <><UiIcon name="lock" /> {RANK_NAMES[ELDER_RANK]} · bổng lộc {ELDER_SALARY}◆ mỗi tuần</>
              : elder && !salaryReady(p)
                ? "Tuần này đã nhận bổng lộc"
                : undefined}
          />
          {elder && (
            <div className="chip-row">
              <Stat icon="clan" label="Danh vị">Trưởng lão</Stat>
              <Stat icon="reward" label="Bổng lộc mỗi tuần">{ELDER_SALARY}◆</Stat>
            </div>
          )}
        </div>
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

/** Ba nén nhang vẽ tay cắm vào lư hương trên bàn thờ, hai ngọn nến, và vòng gợi ý / tiến trình nhấn giữ */
function Incense({ k, lit }: { k: number; lit: boolean }) {
  const { incenseBox: b, tips, burner: [cx, cy], candles } = SHRINE_SPOTS;
  const ringR = 10.5;
  const ringC = 2 * Math.PI * ringR;
  return (
    <svg className="incense-fx" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="ember-glow">
          <stop offset="0" stopColor="#ffe4a0" stopOpacity=".95" />
          <stop offset=".45" stopColor="#ef6c2f" stopOpacity=".55" />
          <stop offset="1" stopColor="#b8321a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="candle-glow">
          <stop offset="0" stopColor="#fff0b8" stopOpacity=".85" />
          <stop offset=".5" stopColor="#f29b42" stopOpacity=".35" />
          <stop offset="1" stopColor="#d9542a" stopOpacity="0" />
        </radialGradient>
        <filter id="smoke-blur" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation=".45" />
        </filter>
        <clipPath id="shrine-rim">
          <rect x="0" y="0" width="100" height={b.rimY} />
        </clipPath>
      </defs>

      {/* Hai ngọn nến trên bàn thờ */}
      {candles.map(([x, y], i) => (
        <g key={i} className="candle" style={{ opacity: k > 0 ? Math.min(1, k * 2.5) : 0 }}>
          <circle cx={x} cy={y - 1.8} r="4.2" fill="url(#candle-glow)" />
          <path className="flame" d={`M${x} ${y - 4.1} C ${x + 1.15} ${y - 2.2} ${x + .95} ${y - .4} ${x} ${y} C ${x - .95} ${y - .4} ${x - 1.15} ${y - 2.2} ${x} ${y - 4.1} Z`} />
          <path className="flame-core" d={`M${x} ${y - 2.4} C ${x + .45} ${y - 1.4} ${x + .4} ${y - .35} ${x} ${y - .15} C ${x - .4} ${y - .35} ${x - .45} ${y - 1.4} ${x} ${y - 2.4} Z`} />
        </g>
      ))}

      {/* Ba nén nhang vẽ tay (cắt gọn phần chân ở miệng lư hương) */}
      <image
        href={CLAN_ART.nhang}
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        clipPath="url(#shrine-rim)"
        preserveAspectRatio="none"
      />

      {/* Đốm than hồng và làn khói ở đầu từng nén nhang */}
      {tips.map(([tx, ty], i) => {
        const e = Math.max(0, Math.min(1, k * 3 - i));
        return (
          <g key={i}>
            {e > 0 && (
              <>
                <circle cx={tx} cy={ty} r={2.8} fill="url(#ember-glow)" opacity={e * .9} />
                <circle cx={tx} cy={ty} r=".78" className="ember" style={{ opacity: e }} />
                <circle cx={tx} cy={ty - .1} r=".34" className="ember-core" style={{ opacity: e }} />
              </>
            )}
            {e >= 0.75 && [0, 1].map((j) => (
              <path
                key={j}
                className={`smoke s${j}`}
                filter="url(#smoke-blur)"
                pathLength={100}
                style={{ animationDelay: `${-(i * 1.4 + j * 2.3)}s` }}
                d={`M${tx} ${ty - .7} c ${j ? -2.4 : 2.6} -5.5 ${j ? 3.4 : -3.4} -10.5 ${j ? -.8 : .9} -16.5 s ${j ? -4.2 : 4.2} -10.5 ${j ? .8 : -.9} -17.5`}
              />
            ))}
          </g>
        );
      })}

      {/* Vòng gợi ý nhấn giữ / tiến trình thắp hương quanh lư hương */}
      {!lit && (
        <g className="shrine-ring">
          {k === 0 && (
            <>
              <circle cx={cx} cy={cy} r={ringR} className="shrine-pulse" />
              <circle cx={cx} cy={cy} r={ringR} className="shrine-guide" />
            </>
          )}
          {k > 0 && (
            <>
              <circle cx={cx} cy={cy} r={ringR} className="shrine-track" />
              <circle
                cx={cx}
                cy={cy}
                r={ringR}
                className="shrine-prog"
                strokeDasharray={ringC}
                strokeDashoffset={ringC * (1 - k)}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            </>
          )}
        </g>
      )}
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
    onKeyDown: (e: KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && !t0) { e.preventDefault(); setT0(performance.now()); } },
    onKeyUp: stop,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  };
  return { k, bind };
}
