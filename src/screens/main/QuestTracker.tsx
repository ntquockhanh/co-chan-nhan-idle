/**
 * Bảng thông tin nhiệm vụ gập / mở trên bản đồ chính:
 * hiện bước chính tuyến đang làm (mục tiêu, tiến độ, nút đi tới / nhận thưởng) và các nhiệm vụ gia tộc đang nhận.
 * Nhớ trạng thái gập trên máy (localStorage, không vào save).
 */
import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { CHAPTERS, MAIN_STEPS } from "../../data/mainQuest";
import { claimMainStep, currentScene, currentStep, mainQuestDone, markSceneSeen, objectiveLabel, objectiveProgress, stepReady } from "../../game/mainQuest";
import { questHave, questReady, questTitle, turnInQuest } from "../../game/questBoard";
import { goTo, updateProgress } from "../../game/gameStore";
import { UiIcon } from "../../art/uiIcons";
import { GO } from "./MainQuestCard";
import SceneDialog from "./SceneDialog";

const KEY = "ccn-qtrack-closed";

export default function QuestTracker({ c, p, onClose }: { c: Character; p: Progress; onClose?: () => void }) {
  const [open, setOpen] = useState(() => (onClose ? true : localStorage.getItem(KEY) !== "1"));
  const [watch, setWatch] = useState(false);
  const toggle = () => {
    if (onClose) { onClose(); return; }
    localStorage.setItem(KEY, open ? "1" : "0");
    setOpen(!open);
  };

  const done = mainQuestDone(p);
  const step = currentStep(p);
  const idx = p.mainQuest?.step ?? 0;
  const mainReady = !done && stepReady(p);
  const scene = !done ? currentScene(p) : null;
  const accepted = p.quests.board.filter((q) => q.accepted);
  const anyFamilyReady = accepted.some((q) => questReady(p, q));
  const hasAlert = mainReady || anyFamilyReady;

  const firstUndone = step ? step.objectives.findIndex((o, i) => { const x = objectiveProgress(p, o, i); return x.have < x.need; }) : -1;
  const go = step && firstUndone >= 0 ? GO[step.objectives[firstUndone].type] : null;
  const summary = mainReady ? "Xong chính tuyến · Nhận thưởng" : anyFamilyReady ? "Có nhiệm vụ trả được" : step ? step.title : accepted[0] ? questTitle(accepted[0]) : "Nhiệm vụ";

  return (
    <section className={`xinfo xqtrack${open ? " open" : ""}${hasAlert ? " has-ready" : ""}`} aria-label="Nhiệm vụ hiện tại">
      {!onClose && (
        <button type="button" className="xinfo-head" aria-expanded={open} onClick={toggle}>
          <UiIcon name="flag" />
          <b>{open ? "Nhiệm vụ" : summary}</b>
          {hasAlert && !open && <i className="xqtrack-dot" aria-hidden="true" />}
          <span>{open ? "Thu gọn ✕" : "Mở ▾"}</span>
        </button>
      )}

      {open && (
        <div className="xinfo-body xqtrack-body">
          {!done && step && (
            <div className="xqtrack-sec">
              <div className="xqtrack-top">
                <span className="xqtrack-tag">Chính tuyến · Ch.{step.chapter}</span>
                <small className="muted">{idx + 1}/{MAIN_STEPS.length}</small>
              </div>
              <b className="xqtrack-title">{step.title}</b>
              <ul className="xqtrack-list">
                {step.objectives.map((o, i) => {
                  const x = objectiveProgress(p, o, i);
                  const ok = x.have >= x.need;
                  return (
                    <li key={i} className={ok ? "ok" : ""}>
                      <span aria-hidden="true">{ok ? "✓" : "○"}</span>
                      <span>{objectiveLabel(p, o)}</span>
                      {x.need > 1 && <b>{Math.min(x.have, x.need)}/{x.need}</b>}
                    </li>
                  );
                })}
              </ul>
              <div className="xqtrack-acts">
                {mainReady ? (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => updateProgress((_c, pp) => claimMainStep(pp))}>
                    Nhận thưởng
                  </button>
                ) : (
                  <>
                    {scene && !p.mainQuest.seen && (
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => setWatch(true)}>Xem cảnh</button>
                    )}
                    {go && go[0] !== "tham-hiem" && (
                      <button type="button" className="btn btn-sm" onClick={() => goTo(go[0])}>{go[1]} ›</button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {done && (
            <div className="xqtrack-sec">
              <span className="xqtrack-tag">Chính tuyến · {CHAPTERS[3]}</span>
              <small className="muted">Đã xong {MAIN_STEPS.length}/{MAIN_STEPS.length} bước.</small>
            </div>
          )}

          <div className="xqtrack-sec">
            <div className="xqtrack-top">
              <span className="xqtrack-tag">Gia tộc</span>
              <button type="button" className="xqtrack-link" onClick={() => goTo("nhiem-vu")}>Bảng nhiệm vụ ›</button>
            </div>
            {accepted.length > 0 ? (
              <ul className="xqtrack-list">
                {accepted.map((q) => {
                  const have = questHave(p, q), ready = questReady(p, q);
                  return (
                    <li key={q.uid} className={ready ? "ok" : ""}>
                      <span aria-hidden="true">{ready ? "✓" : "○"}</span>
                      <span>{questTitle(q)}</span>
                      {ready ? (
                        <button type="button" className="btn btn-sm btn-primary xqtrack-claim" onClick={() => updateProgress((_c, pp) => turnInQuest(pp, q.uid))}>
                          Trả · ◆{q.reward}
                        </button>
                      ) : (
                        <b>{Math.min(have, q.n)}/{q.n}</b>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <small className="muted">Chưa nhận nhiệm vụ gia tộc nào.</small>
            )}
          </div>
        </div>
      )}

      {watch && scene && (
        <SceneDialog c={c} p={p} scene={scene} onClose={() => { setWatch(false); updateProgress((_c, pp) => markSceneSeen(pp)); }} />
      )}
    </section>
  );
}
