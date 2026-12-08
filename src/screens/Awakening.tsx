import { useEffect, useRef, useState } from "react";
import { GRADES, GRADE_BY_ID, stepsFromPercent } from "../data/aptitude";
import { rollAptitude } from "../game/aptitude";
import type { Aptitude, Gender } from "../game/types";
import seaArt from "../assets/art/bien-hoa-nguyet-lan.jpg";
import walkerNam from "../assets/sprites/walker-nam.png";
import walkerNu from "../assets/sprites/walker-nu.png";
import StepScreen from "./StepScreen";

/** Nhịp một bước chân (ms); 6 bước cuối chậm dần thêm 120ms mỗi bước */
const STEP_MS = 300;

/** Vị trí theo phối cảnh: càng đi xa càng nhỏ, càng chậm trên màn hình (50 bước ≈ chạm chân trời) */
function placeAt(steps: number) {
  const t = Math.min(steps, 50) / 50;
  const d = 1 - (1 - t) ** 1.5;
  return { bottom: 4 + d * 40, scale: 1 - d * 0.62, x: Math.sin(steps * 0.9) * (1 - d) * 1.2 };
}

interface Props {
  name: string;
  gender: Gender;
  aptitude?: Aptitude;            // đã random rồi thì không cho random lại
  onRolled: (a: Aptitude) => void;
  onNext: () => void;
}

export default function Awakening({ name, gender, aptitude, onRolled, onNext }: Props) {
  const [phase, setPhase] = useState<"ready" | "walking" | "done">(aptitude ? "done" : "ready");
  const [steps, setSteps] = useState(aptitude ? stepsFromPercent(aptitude.percent) : 0);
  const result = useRef<Aptitude | undefined>(aptitude);

  const begin = () => {
    const a = rollAptitude();
    result.current = a;
    onRolled(a); // lưu ngay để tải lại trang không random lại được
    setPhase("walking");
  };

  useEffect(() => {
    if (phase !== "walking" || !result.current) return;
    const target = stepsFromPercent(result.current.percent);
    if (steps >= target) {
      const t = setTimeout(() => setPhase("done"), 500);
      return () => clearTimeout(t);
    }
    // càng về sau càng chậm, tạo cảm giác hồi hộp
    const delay = STEP_MS + Math.max(0, steps - target + 6) * 120;
    const t = setTimeout(() => setSteps((s) => s + 1), delay);
    return () => clearTimeout(t);
  }, [phase, steps]);

  const grade = result.current ? GRADE_BY_ID[result.current.grade] : null;

  return (
    <StepScreen className="awakening">
      <header className="screen-head">
        <span />
        <h2>Lễ khai khiếu</h2>
        <span className="step-dot">3/4</span>
      </header>

      <div className={`flower-sea ${phase}`} style={{ backgroundImage: `url("${seaArt}")` }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} className="petal" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.53) % 6}s` }} />
        ))}
        {/* mỗi bước chân để lại một vòng sáng nguyệt lan */}
        {Array.from({ length: Math.min(steps, 6) }).map((_, i) => {
          const s = steps - i, pt = placeAt(s);
          return (
            <span key={s} className="step-glow"
              style={{ bottom: `${pt.bottom}%`, left: `calc(50% + ${pt.x}%)`, transform: `translate(-50%, 50%) scale(${pt.scale})` }} />
          );
        })}
        {(() => {
          const pt = placeAt(steps);
          return (
            <div className="walker-pos" style={{ bottom: `${pt.bottom}%`, left: `calc(50% + ${pt.x}%)`, transform: `translateX(-50%) scale(${pt.scale})` }}>
              <div className="walker-sprite" style={{
                backgroundImage: `url("${gender === "nu" ? walkerNu : walkerNam}")`,
                backgroundPositionX: `${((phase === "walking" ? steps % 4 : 1) * 100) / 3}%`, // 4 khung → mỗi khung 33.3%
              }} />
            </div>
          );
        })()}
        <div className="step-counter">
          <small>Bước thứ</small>
          <strong>{steps}</strong>
        </div>
      </div>

      {phase === "ready" && (
        <div className="card soft center">
          <p><b>{name}</b> đứng trước biển hoa nguyệt lan. Hy Vọng Cổ sẽ nhập thể; lực cản tăng theo từng bước chân.</p>
          <button className="btn btn-primary btn-block" onClick={begin}>Bước vào biển hoa</button>
        </div>
      )}

      {phase === "walking" && <p className="center muted">Đang tiến bước…</p>}

      {phase === "done" && grade && result.current && (
        <div className="card result-card" style={{ borderColor: grade.color }}>
          <div className="grade-badge" style={{ background: grade.color }}>{grade.name}</div>
          <h3>Tư chất {grade.name} đẳng</h3>
          <p>Chân nguyên chiếm <b>{result.current.percent}%</b> không khiếu. Càng cao, chân nguyên càng dồi dào và hồi phục càng nhanh.</p>
          <p className="muted">{grade.outlook}</p>
          <div className="grade-table">
            {GRADES.map((g) => (
              <span key={g.id} className={g.id === grade.id ? "on" : ""} style={{ color: g.color }}>
                {g.name} {g.weight}%
              </span>
            ))}
          </div>
          <button className="btn btn-primary btn-block" onClick={onNext}>Tới học đường nhận Cổ</button>
        </div>
      )}
    </StepScreen>
  );
}
