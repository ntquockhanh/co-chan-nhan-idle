import { useEffect, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { ELDER_GIFT_STONES, ELDER_GIFT_TOKENS, ELDER_SALARY, INCENSE_CONTRIB, INCENSE_HOLD_MS, INCENSE_STREAK, INCENSE_STREAK_CONTRIB } from "../../data/greatHall";
import { ELDER_RANK } from "../../data/secretGround";
import { RANK_NAMES } from "../../data/gu";
import { becomeElder, canBecomeElder, claimSalary, incensedToday, lightIncense, loreOfDay, salaryReady } from "../../game/greatHall";
import { updateProgress } from "../../game/gameStore";
import { HelpTip, Stat } from "./Help";

/** Đại điện: Từ đường (giữ để thắp hương), phong trưởng lão, bổng lộc (số liệu: data/greatHall.ts) */
export default function GreatHall({ c, p }: { c: Character; p: Progress }) {
  const lit = incensedToday(p);
  const elder = !!p.hall.elderAt;
  return (
    <div className="tab-content">
      <div className="card span-all">
        <div className="row-between">
          <h4>Từ đường <HelpTip id="dai-dien" /></h4>
          <span className="small muted">{p.hall.incenseStreak} ngày liền</span>
        </div>
        <div className={`incense ${lit ? "lit" : ""}`} aria-hidden="true"><i /><i /><i /></div>
        {lit ? <p className="small lore">{loreOfDay(c)}</p>
          : <HoldButton label={`Giữ để thắp hương · +${INCENSE_CONTRIB}`} onDone={() => updateProgress((_c, pp) => lightIncense(pp))} />}
        <p className="small muted">Thắp {INCENSE_STREAK} ngày liền thêm +{INCENSE_STREAK_CONTRIB} cống hiến.</p>
      </div>

      <div className="card span-all">
        <h4>Trưởng lão</h4>
        {canBecomeElder(p) ? (
          <>
            <p className="small">Đạt {RANK_NAMES[ELDER_RANK]}: gia tộc mở lễ phong trưởng lão.</p>
            <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => becomeElder(pp))}>
              Nhận phong · {ELDER_GIFT_STONES}◆ · {ELDER_GIFT_TOKENS} lệnh bài
            </button>
          </>
        ) : elder ? (
          <>
            <div className="chip-row"><Stat icon="clan" label="Danh vị">Trưởng lão</Stat><Stat icon="reward" label="Bổng lộc mỗi tuần">{ELDER_SALARY}◆</Stat></div>
            <button className="btn btn-primary btn-block" disabled={!salaryReady(p)} onClick={() => updateProgress((_c, pp) => claimSalary(pp))}>
              {salaryReady(p) ? `Nhận bổng lộc ${ELDER_SALARY}◆` : "Tuần này đã nhận"}
            </button>
          </>
        ) : <p className="small muted">Cổ sư {RANK_NAMES[ELDER_RANK]} được phong trưởng lão, nhận bổng lộc hằng tuần.</p>}
      </div>
    </div>
  );
}

/** Nút giữ: nhấn giữ đủ lâu mới chạy (thanh chạy theo) */
function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const [t0, setT0] = useState(0);
  const [pct, setPct] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!t0) return;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / INCENSE_HOLD_MS);
      setPct(k);
      if (k >= 1) { setT0(0); setPct(0); onDone(); return; }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [t0, onDone]);
  const stop = () => { setT0(0); setPct(0); };
  return (
    <button className="btn btn-primary btn-block hold-btn" style={{ ["--k" as string]: String(pct) }}
      onPointerDown={() => setT0(performance.now())} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !t0) setT0(performance.now()); }} onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()}>
      {label}
    </button>
  );
}
