import type { ReactNode } from "react";
import { landscapeUri } from "../art/ui";

/** Khung chung cho các bước trước khi vào game: phủ trọn khung nhìn; có `bg` thì tranh nền phủ kín màn, không thì tranh núi mực ở đáy */
export default function StepScreen({ className = "", bg, bgPos, children }: { className?: string; bg?: string; bgPos?: string; children: ReactNode }) {
  return (
    <div className={`screen step-screen ${bg ? "has-bg" : ""} ${className}`}>
      {bg
        ? <img className="scene-bg" src={bg} alt="" aria-hidden="true" style={{ objectPosition: bgPos }} />
        : <img className="step-land" src={landscapeUri(2, false)} alt="" aria-hidden="true" />}
      {children}
    </div>
  );
}

/** Bốn chấm mực chỉ bước: đã qua tô mực, bước hiện tại là triện son */
export function StepDots({ at }: { at: number }) {
  return (
    <span className="step-dot" role="img" aria-label={`Bước ${at}/4`}>
      {[1, 2, 3, 4].map((i) => <i key={i} className={i < at ? "done" : i === at ? "now" : ""} />)}
    </span>
  );
}
