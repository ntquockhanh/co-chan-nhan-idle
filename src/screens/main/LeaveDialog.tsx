/** Hỏi trước khi ra khỏi sơn trại lúc đang rèn luyện / nghe giảng: phải dừng việc đó mới ra được (người chơi chốt 2026-12-28) */
import { useEffect, useId, useRef } from "react";
import type { Progress } from "../../game/types";
import { formatDuration } from "../../game/progression";
import { trainingToday } from "../../game/training";
import { lectureToday } from "../../game/academyLecture";
import { TRAIN_BY_ID, TRAIN_STAMINA } from "../../data/training";

export default function LeaveDialog({ p, onStay, onLeave }: { p: Progress; onStay: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  const training = p.activity === "ren-luyen", job = trainingToday(p).job;
  return (
    // Esc / cử chỉ quay lại đóng hộp mà không chọn gì: tính là ở lại
    <dialog ref={ref} className="modal leave-dlg" aria-labelledby={titleId} onClose={(e) => (e.currentTarget.returnValue === "ra" ? onLeave() : onStay())}>
      <h3 id={titleId}>{training ? "Đang rèn luyện" : "Đang nghe giảng"}</h3>
      {training
        ? <p>{job && <>{TRAIN_BY_ID[job.kind].name} còn <b>{formatDuration(job.left)}</b>. </>}Ra ngoài là bỏ dở buổi này: phải rèn lại từ đầu, {TRAIN_STAMINA} thể lực đã tốn không hoàn.</p>
        : <p>Buổi giảng còn <b>{formatDuration(lectureToday(p).left)}</b>. Ra ngoài là dừng nghe; trong hôm nay quay lại thì nghe tiếp phần còn lại.</p>}
      <form method="dialog" className="confirm-btns">
        <button className="btn btn-primary btn-block" value="o">Ở lại</button>
        <button className="btn btn-block" value="ra">Dừng và ra ngoài</button>
      </form>
    </dialog>
  );
}
