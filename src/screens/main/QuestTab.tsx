import { useState } from "react";
import MainQuestCard from "./MainQuestCard";
import DailyCard from "./DailyCard";
import { dailyToday, taskDone } from "../../game/daily";
import { stepReady } from "../../game/mainQuest";
import type { Character, Progress, Quest } from "../../game/types";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import type { NavPart } from "../../game/activityPlace";
import { atVillage } from "../../game/home";
import {
  MAX_ACCEPTED, REROLL_COST, abandonQuest, acceptQuest, questContrib, questHave, questReady, questTitle, rerollBoard, turnInQuest,
} from "../../game/questBoard";
import { donate, donateLeftToday, donateValue, guDonatable } from "../../game/clanVault";
import { LOOT_BY_ID } from "../../data/exploreLoot";
import { HelpTip, Stat } from "./Help";
import { factionById } from "../../data/factions";
import { formatDuration } from "../../game/progression";
import { ItemLink } from "./ItemHelpModal";
import GoodThumb from "./GoodThumb";
import { GU_GAME, ITEMS } from "../../data/guGame";

const KIND_LABEL = { giao: "Giao nộp", "tham-hiem": "Tuần tra", "san-thu": "Săn thú" } as const;
const KIND_HINT = {
  giao: "Nộp từ túi vật liệu / đồ ăn khi trả nhiệm vụ.",
  "tham-hiem": "Đếm số lượt thám hiểm từ lúc nhận.",
  "san-thu": "Gặp dã thú khi thám hiểm và chọn Chiến đấu.",
} as const;

export default function QuestTab({ c, p, part }: { c: Character; p: Progress; part?: NavPart }) {
  const [seg, setSeg] = useState<"chinh" | "hang-ngay" | "gia-toc" | "nop">(part === "hang-ngay" ? part : "chinh");
  const faction = factionById(c.factionId);
  const accepted = p.quests.board.filter((q) => q.accepted).length;
  const left = Math.max(0, Math.round((p.quests.refreshAt - Date.now()) / 1000));
  const sorted = [...p.quests.board].sort((a, b) => Number(b.accepted) - Number(a.accepted));
  const inVillage = atVillage(c, p);

  return (
    <div className="tab-content">
      <div className="seg quest-seg">
        <button className={seg === "chinh" ? "on" : ""} onClick={() => setSeg("chinh")}>
          Chính tuyến{stepReady(p) && <span className="tab-dot seg-dot" />}
        </button>
        <button className={seg === "hang-ngay" ? "on" : ""} onClick={() => setSeg("hang-ngay")}>
          Hằng ngày{dailyToday(p).tasks.some((t) => !t.claimed && taskDone(t)) && <span className="tab-dot seg-dot" />}
        </button>
        <button className={seg === "gia-toc" ? "on" : ""} onClick={() => setSeg("gia-toc")}>
          Gia tộc{p.quests.board.some((q) => questReady(p, q)) && <span className="tab-dot seg-dot" />}
        </button>
        <button className={seg === "nop" ? "on" : ""} onClick={() => setSeg("nop")}>Nộp cho tộc</button>
      </div>
      {seg === "chinh" ? <div className="span-all"><MainQuestCard c={c} p={p} onFamily={() => setSeg("gia-toc")} /></div> : seg === "hang-ngay" ? <DailyCard c={c} p={p} /> : seg === "nop" ? <DonateCard p={p} /> : <>
      <div className="card span-all">
        <div className="home-top-bar">
          <div>
            <h4 style={{ margin: 0 }}>Bảng nhiệm vụ {faction?.name}</h4>
            <span className="small muted">Đã xong {p.quests.done} · tối đa {MAX_ACCEPTED} nhiệm vụ · tự đổi sau {formatDuration(left)}</span>
          </div>
          <button className="btn btn-sm" disabled={!inVillage || p.nguyenThach < REROLL_COST || accepted === p.quests.board.length}
            title={inVillage ? undefined : "Cần ở sơn trại mới đổi nhiệm vụ được"}
            onClick={() => confirmSpend(REROLL_COST, "Đổi bảng nhiệm vụ mới", () => updateProgress((cc, pp) => rerollBoard(pp, true, Date.now(), cc)))}>
            Đổi nhiệm vụ mới ({REROLL_COST} ◆)
          </button>
        </div>
        {!inVillage && <p className="small muted" style={{ margin: "6px 0 0" }}>Cần ở sơn trại gia tộc mới có thể nhận hoặc trả nhiệm vụ.</p>}
      </div>

      <div className="compact-grid span-all">
        {sorted.map((q) => <QuestCard key={q.uid} q={q} p={p} full={accepted >= MAX_ACCEPTED} inVillage={inVillage} />)}
      </div>
      </>}
    </div>
  );
}

function QuestCard({ q, p, full, inVillage }: { q: Quest; p: Progress; full: boolean; inVillage: boolean }) {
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
        <span className="quest-reward">+{q.reward} ◆<small> · +{questContrib(q)} cống hiến</small></span>
      </div>
      {q.accepted && <div className="bar thin" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${Math.min(1, have / q.n) * 100}%`, background: ready ? "#ad4336" : "#4d6a5c" }} /></div>}
      <div className="home-top-bar" style={{ marginTop: 8 }}>
        <span className="small muted">
          {KIND_HINT[q.kind]} {q.accepted || q.kind === "giao" ? <>Tiến độ <b>{Math.min(have, q.n)}/{q.n}</b>.</> : null}
        </span>
        <div className="row-gap" style={{ margin: 0 }}>
          {!q.accepted ? (
            <button className="btn btn-primary btn-sm" disabled={full || !inVillage}
              title={inVillage ? undefined : "Cần ở sơn trại mới nhận nhiệm vụ được"}
              onClick={() => updateProgress((cc, pp) => acceptQuest(pp, q.uid, cc))}>
              {!inVillage ? "Về sơn trại nhận" : full ? "Đã nhận đủ" : "Nhận"}
            </button>
          ) : (
            <>
              <button className="btn btn-primary btn-sm" disabled={!ready || !inVillage}
                title={inVillage ? undefined : "Cần ở sơn trại mới trả nhiệm vụ được"}
                onClick={() => updateProgress((cc, pp) => turnInQuest(pp, q.uid, cc))}>
                {inVillage ? "Trả nhiệm vụ" : "Về sơn trại trả"}
              </button>
              <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => abandonQuest(pp, q.uid))}>Bỏ</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Nộp Cổ (trừ bản mệnh) và vật liệu cho tộc lấy cống hiến; mỗi ngày tộc nhận có hạn */
function DonateCard({ p }: { p: Progress }) {
  const mats = Object.entries(p.materials).filter(([id, n]) => n > 0 && donateValue("mat", id) > 0);
  const gus = p.gu.filter((g) => guDonatable(p, g.uid));
  return (
    <div className="card span-all">
      <div className="row-between">
        <h4>Nộp cho tộc <HelpTip id="kho-gia-toc" /></h4>
        <Stat icon="reward" label="Cống hiến">{p.clan.contrib}</Stat>
      </div>
      {!mats.length && !gus.length && <p className="small muted">Chưa có Cổ hay vật liệu để nộp.</p>}
      <div className="compact-grid scroll-pane tall">
        {gus.map((g) => {
          const left = donateLeftToday(p, "gu", g.defId);
          return (
            <div key={g.uid} className={`shop-row ${left < 1 ? "sold" : ""}`}>
              <GoodThumb kind="gu" id={g.defId} />
              <span className="shop-name"><b>{GU_GAME[g.defId].name}</b><small className="muted"> {g.refined ? `bền ${Math.round(g.durability)}%` : "chưa luyện hóa"}</small></span>
              <span className="row-gap">
                <span className="price">+{donateValue("gu", g.defId, p, g.uid)}</span>
                {left < 1 ? <span className="small muted">Hôm nay đủ</span>
                  : <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => donate(pp, "gu", g.defId, 1, g.uid))}>Nộp</button>}
              </span>
            </div>
          );
        })}
        {mats.map(([id, n]) => {
          const left = donateLeftToday(p, "mat", id);
          return (
            <div key={id} className={`shop-row ${left < 1 ? "sold" : ""}`}>
              <GoodThumb kind="mat" id={id} />
              <span className="shop-name"><b>{LOOT_BY_ID[id]?.name ?? id}</b><small className="muted"> ×{n}</small></span>
              <span className="row-gap">
                <span className="price">+{donateValue("mat", id)}/cái</span>
                {left < 1 ? <span className="small muted">Hôm nay đủ</span> : <>
                  <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => donate(pp, "mat", id, 1))}>Nộp</button>
                  {Math.min(n, left) > 1 && <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => donate(pp, "mat", id, n))}>×{Math.min(n, left)}</button>}
                </>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
