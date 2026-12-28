/**
 * Cảnh chính tuyến: hộp thoại modal kiểu truyện tranh — chân dung (hoặc ấn chữ), tên, 1–2 câu chữ hiện dần.
 * Chạm / Enter: chữ đang chạy thì hiện hết, hết rồi thì sang lời sau; lời cuối hiện mục tiêu + nút đi làm.
 * Esc hoặc cử chỉ quay lại: đóng (vẫn tính là đã xem).
 */
import { useEffect, useId, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { SPEAKERS, type MainScene } from "../../data/mainScenes";
import { poseArt } from "../../data/fightArt";
import { NPC_ART } from "../../data/npcArt";
import { currentStep, objectiveLabel, objectiveProgress } from "../../game/mainQuest";
import { goTo } from "../../game/gameStore";
import { canOpen } from "../../game/activityPlace";
import { areaKeyOf } from "../../data/exploreZones";
import { GO } from "./MainQuestCard";

/** Số chữ hiện mỗi giây */
const TYPE_CPS = 45;

/** `plain`: cảnh hướng dẫn lần đầu (Help.tsx FirstScene) — không hiện mục tiêu chính tuyến */
export default function SceneDialog({ c, p, scene, onClose, plain }: { c: Character; p: Progress; scene: MainScene; onClose: () => void; plain?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // biến cố Thanh Mao Sơn chỉ người ở Thanh Mao Sơn mới thấy
  const [lines] = useState(() => scene.lines.filter((l) => !l.tms || areaKeyOf(c) === "thanh-mao-son"));
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const line = lines[i];
  const last = i === lines.length - 1;
  const typing = shown < line.text.length;
  const sp = SPEAKERS[line.who];
  const art = line.who === "ta" ? poseArt(c, "thang") : NPC_ART[line.who];

  const step = plain ? undefined : currentStep(p);
  const todo = step?.objectives.find((o, k) => { const x = objectiveProgress(p, o, k); return x.have < x.need; });
  const go = todo ? GO[todo.type] : null;

  useEffect(() => { ref.current?.showModal(); }, []);
  // chữ hiện dần (giảm chuyển động: hiện ngay)
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(line.text.length); return; }
    setShown(0);
    const t0 = performance.now();
    const id = setInterval(() => {
      const n = Math.floor(((performance.now() - t0) / 1000) * TYPE_CPS);
      setShown((v) => Math.max(v, Math.min(n, line.text.length))); // chạm để hiện hết thì không bị nhịp chữ kéo lùi
      if (n >= line.text.length) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [line]);

  /** Chạm: hiện hết chữ / sang lời sau / đóng ở lời cuối */
  function next() {
    if (typing) { setShown(line.text.length); return; }
    if (!last) { setI(i + 1); return; }
    ref.current?.close();
  }

  return (
    <dialog ref={ref} className="scene-dlg" aria-labelledby={titleId} onClose={onClose} onClick={next}>
      <div className="scene-who">
        {art ? <img className={line.who === "ta" ? "is-me" : undefined} src={art} alt="" draggable={false} /> : <span className="scene-seal" aria-hidden="true">{sp.seal}</span>}
      </div>
      <div className="scene-body">
        <div className="scene-top">
          <h1 id={titleId} className="scene-name">{sp.name(c.factionId)}</h1>
          <div className="scene-meta">
            {lines.length > 1 && <span className="scene-step">{i + 1}/{lines.length}</span>}
            <button type="button" className="scene-skip" aria-label="Đóng cảnh"
              onClick={(e) => { e.stopPropagation(); ref.current?.close(); }}>
              {last ? "✕" : "Bỏ qua ✕"}
            </button>
          </div>
        </div>
        <p className="scene-text" aria-live="polite">{line.text.slice(0, shown)}<span className="scene-rest" aria-hidden="true">{line.text.slice(shown)}</span></p>
        {last && !typing && todo && (
          <p className="scene-goal small">
            <span className="scene-goal-mark" aria-hidden="true">▸</span>
            <span>{objectiveLabel(p, todo)}</span>
          </p>
        )}
        <div className="scene-actions">
          <span className="scene-hint">{typing ? "Chạm để hiện hết lời" : last ? "" : "Chạm khung để đọc tiếp…"}</span>
          {last && !typing && go && canOpen(c, p, go[0]) ? (
            <button type="button" className="btn btn-primary" autoFocus
              onClick={(e) => { e.stopPropagation(); ref.current?.close(); goTo(go[0]); }}>{go[1]}</button>
          ) : (
            <button type="button" className="btn btn-primary" autoFocus onClick={(e) => { e.stopPropagation(); next(); }}>
              {last && !typing ? "Đóng" : "Tiếp ›"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
