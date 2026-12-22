/**
 * Dấu chính tuyến trên bản đồ khu vực (đặt trên icon vùng diễn cảnh):
 *  - dấu thoại (talk): bước mới có cảnh chưa xem → chạm (hoặc đi tới vùng đó) thì mở cảnh;
 *  - dấu quà (reward): bước đã đủ mục tiêu → chạm để nhận thưởng ngay trên bản đồ, chữ thưởng bay lên.
 * Không ở vùng đó thì chạm = đi tới (onWalk), tới nơi tự mở cảnh.
 */
import { useEffect, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { zoneAt } from "../../data/worldMap";
import { claimMainStep, currentScene, currentStep, markSceneSeen, questZone, rewardText, stepReady } from "../../game/mainQuest";
import { currentZone } from "../../game/explore";
import { areaBox } from "../../game/worldFog";
import { updateProgress } from "../../game/gameStore";
import SceneDialog from "./SceneDialog";
import { UiIcon } from "../../art/uiIcons";

/** Chờ chữ thưởng bay xong rồi mới mở cảnh bước sau (ms) */
const NEXT_SCENE_DELAY = 900;

export default function QuestMarker({ c, p, walking, onWalk }: { c: Character; p: Progress; walking: boolean; onWalk: (zoneId: string) => void }) {
  const step = currentStep(p);
  const scene = currentScene(p);
  const ready = stepReady(p);
  const zoneId = questZone(p);
  const here = currentZone(p).id;
  const fresh = !!scene && !p.mainQuest.seen;
  const [open, setOpen] = useState(false);
  const [float, setFloat] = useState<{ key: number; text: string } | null>(null);
  const prevHere = useRef(here);

  // vừa đi tới vùng diễn cảnh → tự mở cảnh
  useEffect(() => {
    const arrived = prevHere.current !== here && here === zoneId;
    prevHere.current = here;
    if (arrived && fresh && !walking && !p.pendingEvent) setOpen(true);
  }, [here, zoneId, fresh, walking, p.pendingEvent]);
  // chữ thưởng tự tắt
  useEffect(() => { if (!float) return; const t = setTimeout(() => setFloat(null), 1600); return () => clearTimeout(t); }, [float]);

  const show = !!step && (fresh || ready);
  // chỗ trong khung khu đang đứng (0–1), theo đúng chỗ của vùng trên bản đồ lớn (bản đồ riêng đặt tay từng vùng)
  const b = areaBox(c, p.areaKey), at = zoneAt(c, p.areaKey, zoneId), x = (at[0] - b.x) / b.w, y = (at[1] - b.y) / b.h;

  /** Chạm dấu: chưa ở đó thì đi tới; ở đó thì nhận thưởng hoặc mở cảnh */
  function act() {
    if (here !== zoneId) { onWalk(zoneId); return; }
    if (!ready) { setOpen(true); return; }
    const text = rewardText(p, step!).join(" · ");
    updateProgress((_c, pp) => claimMainStep(pp));
    setFloat({ key: Date.now(), text: `+ ${text}` });
    // bước sau có cảnh cũng diễn ở đây → mở luôn sau khi chữ thưởng bay
    const after: Progress = { ...p, mainQuest: { step: p.mainQuest.step + 1, counts: [] } };
    if (currentScene(after) && questZone(after) === here) setTimeout(() => setOpen(true), NEXT_SCENE_DELAY);
  }

  return (
    <>
      {show && <button type="button" className={`zmap-quest ${ready ? "ready" : ""}`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
        disabled={walking} onClick={act} aria-label={ready ? `Nhận thưởng: ${step!.title}` : `Chính tuyến: ${step!.title}`}>
        <UiIcon name={ready ? "reward" : "talk"} />
      </button>}
      {float && <p key={float.key} className="zmap-float" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} role="status">{float.text}</p>}
      {open && scene && <SceneDialog c={c} p={p} scene={scene} onClose={() => { setOpen(false); updateProgress((_c, pp) => markSceneSeen(pp)); }} />}
    </>
  );
}
