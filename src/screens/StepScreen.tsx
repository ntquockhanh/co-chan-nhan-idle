import type { ReactNode } from "react";
import { landscapeUri } from "../art/ui";

/** Khung chung cho các bước trước khi vào game: phủ trọn khung nhìn, tranh núi mực ở đáy (giống màn tiêu đề) */
export default function StepScreen({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`screen step-screen ${className}`}>
      <img className="step-land" src={landscapeUri(2, false)} alt="" aria-hidden="true" />
      {children}
    </div>
  );
}
