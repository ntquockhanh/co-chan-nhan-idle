import { useState } from "react";
import MainQuestCard from "./MainQuestCard";
import { stepReady } from "../../game/mainQuest";
import type { Character, Progress, Quest } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import {
  MAX_ACCEPTED, REROLL_COST, abandonQuest, acceptQuest, questHave, questReady, questTitle, rerollBoard, turnInQuest,
} from "../../game/questBoard";
import { factionById } from "../../data/factions";
import { formatDuration } from "../../game/progression";
import { ItemLink } from "./ItemHelpModal";
import GoodThumb from "./GoodThumb";
import { ITEMS } from "../../data/guGame";

const KIND_LABEL = { giao: "Giao nộp", "tham-hiem": "Tuần tra", "san-thu": "Săn thú" } as const;
const KIND_HINT = {
  giao: "Nộp từ túi vật liệu / đồ ăn khi trả nhiệm vụ.",
  "tham-hiem": "Đếm số lượt thám hiểm từ lúc nhận.",
  "san-thu": "Gặp dã thú khi thám hiểm và chọn Chiến đấu.",
} as const;

export default function QuestTab({ c, p }: { c: Character; p: Progress }) {
  const [seg, setSeg] = useState<"chinh" | "gia-toc">("chinh");
  const faction = factionById(c.factionId);
  const accepted = p.quests.board.filter((q) => q.accepted).length;
  const left = Math.max(0, Math.round((p.quests.refreshAt - Date.now()) / 1000));
  const sorted = [...p.quests.board].sort((a, b) => Number(b.accepted) - Number(a.accepted));

  return (
    <div className="tab-content">
      <div className="seg quest-seg">
        <button className={seg === "chinh" ? "on" : ""} onClick={() => setSeg("chinh")}>
          Chính tuyến{stepReady(p) && <span className="tab-dot seg-dot" />}
        </button>
        <button className={seg === "gia-toc" ? "on" : ""} onClick={() => setSeg("gia-toc")}>
          Gia tộc{p.quests.board.some((q) => questReady(p, q)) && <span className="tab-dot seg-dot" />}
        </button>
      </div>
      {seg === "chinh" ? <MainQuestCard c={c} p={p} onFamily={() => setSeg("gia-toc")} /> : <>
      <div className="card">
        <div className="row-between">
          <h4>Bảng nhiệm vụ {faction?.name}</h4>
          <span className="small muted">Đã xong {p.quests.done}</span>
        </div>
        <p className="muted small">
          Làm việc cho {faction?.name ?? "phe"} để nhận nguyên thạch. Nhận tối đa {MAX_ACCEPTED} nhiệm vụ cùng lúc.
          Nhiệm vụ chưa nhận tự đổi sau {formatDuration(left)}.
        </p>
        <button className="btn" disabled={p.nguyenThach < REROLL_COST || accepted === p.quests.board.length}
          onClick={() => updateProgress((_c, pp) => rerollBoard(pp))}>
          Đổi nhiệm vụ mới ({REROLL_COST} ◆)
        </button>
      </div>

      {sorted.map((q) => <QuestCard key={q.uid} q={q} p={p} full={accepted >= MAX_ACCEPTED} />)}
      </>}
    </div>
  );
}

function QuestCard({ q, p, full }: { q: Quest; p: Progress; full: boolean }) {
  const have = questHave(p, q);
  const ready = questReady(p, q);
  return (
    <div className={`quest ${q.accepted ? "accepted" : ""} ${ready ? "ready" : ""}`}>
      <div className="quest-head">
        {q.kind === "giao" && <GoodThumb kind={ITEMS[q.target] ? "item" : "mat"} id={q.target} />}
        <div className="quest-main">
          <small className="muted">{KIND_LABEL[q.kind]}</small>
          <div><b>{q.kind === "giao"
            ? <>Giao {q.n} <ItemLink kind={ITEMS[q.target] ? "item" : "mat"} id={q.target} short={have < q.n} /></>
            : questTitle(q)}</b></div>
        </div>
        <span className="quest-reward">+{q.reward} ◆</span>
      </div>
      <p className="small muted" style={{ margin: "4px 0 0" }}>
        {KIND_HINT[q.kind]} {q.accepted || q.kind === "giao" ? <>Tiến độ <b>{Math.min(have, q.n)}/{q.n}</b>.</> : null}
      </p>
      {q.accepted && <div className="bar thin" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${Math.min(1, have / q.n) * 100}%`, background: ready ? "#ad4336" : "#4d6a5c" }} /></div>}
      <div className="row-gap">
        {!q.accepted ? (
          <button className="btn btn-primary" disabled={full} onClick={() => updateProgress((_c, pp) => acceptQuest(pp, q.uid))}>
            {full ? "Đã nhận đủ" : "Nhận"}
          </button>
        ) : (
          <>
            <button className="btn btn-primary" disabled={!ready} onClick={() => updateProgress((_c, pp) => turnInQuest(pp, q.uid))}>Trả nhiệm vụ</button>
            <button className="btn" onClick={() => updateProgress((_c, pp) => abandonQuest(pp, q.uid))}>Bỏ</button>
          </>
        )}
      </div>
    </div>
  );
}
