/** Nhiệm vụ chính tuyến (tab Nhiệm vụ): bước hiện tại, mục tiêu + tiến độ, nút Đi tới / Nhận thưởng */
import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { goTo, updateProgress } from "../../game/gameStore";
import { CHAPTERS, MAIN_STEPS, type MainObjective } from "../../data/mainQuest";
import { claimMainStep, currentScene, currentStep, markSceneSeen, mainQuestDone, objectiveLabel, objectiveProgress, rewardText, stepReady } from "../../game/mainQuest";
import SceneDialog from "./SceneDialog";

/** Mục tiêu → tab cần tới và nhãn nút */
export const GO: Record<MainObjective["type"], [string, string]> = {
  hasVital: ["kho-gia-toc", "Tới Kho gia tộc"], vitalRefined: ["co-trung", "Tới Cổ trùng"], refinedGu: ["giao-dich", "Tới Giao dịch"],
  vitalRank: ["co-trung", "Tới Hợp luyện"], vitalRecipeReady: ["co-trung", "Xem Cổ phương"], feed: ["co-trung", "Tới Cổ trùng"],
  level: ["tu-luyen", "Tu luyện"], items: ["giao-dich", "Tới Giao dịch"],
  explore: ["tham-hiem", "Đi thám hiểm"], kill: ["tham-hiem", "Đi thám hiểm"], family: ["nhiem-vu", "Nhiệm vụ gia tộc"],
};

export default function MainQuestCard({ c, p, onFamily }: { c: Character; p: Progress; onFamily: () => void }) {
  const idx = p.mainQuest?.step ?? 0;
  const [watch, setWatch] = useState(false);
  if (mainQuestDone(p)) {
    return (
      <div className="card main-quest done">
        <small className="mq-chapter">Chính tuyến · đã hoàn thành {MAIN_STEPS.length}/{MAIN_STEPS.length} bước</small>
        <h4>Chương tiếp theo sắp ra mắt</h4>
        <p className="muted small">Ngươi đã đạt tam chuyển và vượt qua lang triều. Tiếp tục tu luyện, thám hiểm và làm nhiệm vụ gia tộc trong lúc chờ.</p>
      </div>
    );
  }
  const s = currentStep(p)!;
  const scene = currentScene(p);
  const ready = stepReady(p);
  const firstUndone = s.objectives.findIndex((o, i) => { const x = objectiveProgress(p, o, i); return x.have < x.need; });
  const go = firstUndone >= 0 ? GO[s.objectives[firstUndone].type] : null;
  const pct = (idx / MAIN_STEPS.length) * 100;

  return (
    <div className={`card main-quest ${ready ? "ready" : ""}`}>
      <div className="row-between">
        <small className="mq-chapter">Chương {s.chapter} · {CHAPTERS[s.chapter]}</small>
        <small className="muted">Bước {idx + 1}/{MAIN_STEPS.length}</small>
      </div>
      <div className="bar thin mq-progress"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
      <h4 className="mq-title">{s.title}</h4>
      {scene ? (
        <button type="button" className="btn btn-sm mq-scene" onClick={() => setWatch(true)}>{p.mainQuest.seen ? "Xem lại cảnh" : "Xem cảnh"}</button>
      ) : <p className="mq-story">{s.story}</p>}
      {watch && scene && <SceneDialog c={c} p={p} scene={scene} onClose={() => { setWatch(false); updateProgress((_c, pp) => markSceneSeen(pp)); }} />}
      <ul className="mq-objectives">
        {s.objectives.map((o, i) => {
          const x = objectiveProgress(p, o, i);
          const ok = x.have >= x.need;
          return (
            <li key={i} className={ok ? "ok" : ""}>
              <span className="mq-check" aria-hidden="true">{ok ? "✓" : "○"}</span>
              <span className="mq-label">{objectiveLabel(p, o)}</span>
              {x.need > 1 && <b className="mq-count">{Math.min(x.have, x.need)}/{x.need}</b>}
            </li>
          );
        })}
      </ul>
      <p className="small"><span className="muted">Thưởng:</span> <b className="mq-reward">{rewardText(p, s).join(" · ")}</b></p>
      <div className="row-gap">
        {ready ? (
          <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => claimMainStep(pp))}>Nhận thưởng</button>
        ) : go && (
          <button className="btn btn-block" onClick={() => (go[0] === "nhiem-vu" ? onFamily() : goTo(go[0]))}>{go[1]}</button>
        )}
      </div>
    </div>
  );
}
