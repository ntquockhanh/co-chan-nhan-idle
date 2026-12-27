/**
 * NPC trên bản đồ riêng (data/npcs.ts): hình ấn tên đứng ở chỗ của họ, chạm để đi tới; đứng cạnh thì mở thẻ nói chuyện, nhận / trả việc nhờ.
 * Còn sương thì không thấy người, chỉ việc đang nhận mới có dấu trên sương (luật sương 2026-12-22).
 */
import { useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { NPC_BY_ID, NPC_JOBS_PER_DAY, NPC_ROAM_MS } from "../../data/npcs";
import { acceptNpcJob, jobQuest, npcLine, npcStatus, npcToday, turnInNpcJob, type NpcStatus } from "../../game/npcs";
import { npcNear, npcSpots } from "../../game/npcPlace";
import { questHave, questTitle } from "../../game/questBoard";
import { FirstScene, HelpTip } from "./Help";

/** Chữ trên ấn: tên gọi (chữ cuối của tên; tên kèm "lão hán" thì lấy họ) */
const sealOf = (name: string) => { const w = name.split(" "), last = w[w.length - 1]; return last === last.toLowerCase() ? w[0] : last; };

/** Dấu trên đầu: có việc mới, đang làm, đủ để trả */
const BADGE: Partial<Record<NpcStatus, string>> = { moi: "!", dang: "…", "xong-du": "✓" };

interface Props {
  c: Character; p: Progress; now: number;
  /** dời lớp theo máy quay như lớp thú / vật phẩm */
  style: CSSProperties;
  /** ở xa: đi tới chỗ NPC */
  onWalk: (zone: string, at: [number, number]) => void;
}

export default function NpcLayer({ c, p, now, style, onWalk }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const spots = useMemo(() => npcSpots(c, p, now), [c, p, Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = spots.filter((s) => s.seen || npcToday(p, now).jobs[s.def.id]);
  if (!shown.length && !open) return null;

  function pick(id: string, zone: string, at: [number, number]) {
    if (npcNear(c, p, id, Date.now())) setOpen(id);
    else onWalk(zone, at);
  }

  return (
    <>
      <div className="wmap-spawns wmap-npcs" style={style}>
        {shown.map(({ def, zone, at, seen }) => {
          const st = npcStatus(c, p, def.id, now), badge = BADGE[st];
          return (
            <button key={def.id} type="button" className={`wmap-npc${seen ? "" : " is-fog"}`} style={{ "--x": at[0], "--y": at[1] } as CSSProperties}
              aria-label={seen ? `${def.name}, ${def.title}` : "Việc đang nhận"} onClick={(e) => { e.stopPropagation(); pick(def.id, zone, at); }}>
              {seen && <span className="wmap-npc-seal" aria-hidden="true">{sealOf(def.name)}</span>}
              {badge && <em className={`wmap-npc-badge st-${st}`} aria-hidden="true">{badge}</em>}
            </button>
          );
        })}
      </div>
      {open && <NpcCard c={c} p={p} id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function NpcCard({ c, p, id, onClose }: { c: Character; p: Progress; id: string; onClose: () => void }) {
  const now = Date.now(), n = NPC_BY_ID[id], st = npcStatus(c, p, id, now), near = npcNear(c, p, id, now);
  const q = npcToday(p, now).jobs[id] ?? (st === "moi" ? jobQuest(n, p, now) : null);
  return createPortal(<>
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal npc-card" role="dialog" aria-label={n.name} onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <h3>{n.name} <HelpTip id="npc" vars={{ perDay: NPC_JOBS_PER_DAY, roamH: NPC_ROAM_MS / 3600_000 }} /></h3>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <p className="small muted" style={{ margin: "0 0 6px" }}>{n.title}</p>
        <p style={{ margin: "0 0 8px" }}>“{npcLine(c, p, n, now)}”</p>
        {q && st !== "da-tra" && (
          <div className="npc-job">
            <b>{questTitle(q)}</b>
            <small>Thưởng {q.reward} nguyên thạch{n.factions ? " và cống hiến" : ""}{q.accepted ? ` · đã có ${Math.min(questHave(p, q), q.n)}/${q.n}` : ""}</small>
          </div>
        )}
        {st === "da-tra" && <p className="small muted">Hôm nay đã xong việc với người này.</p>}
        {!near && <p className="small muted">Đứng cạnh mới nói chuyện được.</p>}
        <div className="row-gap" style={{ marginTop: 8 }}>
          {st === "moi" && <button className="btn" disabled={!near} onClick={() => updateProgress((cc, pp) => acceptNpcJob(cc, pp, id, Date.now(), npcNear(cc, pp, id, Date.now())))}>Nhận việc</button>}
          {st === "xong-du" && <button className="btn" disabled={!near} onClick={() => updateProgress((cc, pp) => turnInNpcJob(cc, pp, id, Date.now(), npcNear(cc, pp, id, Date.now())))}>Trả việc</button>}
        </div>
      </div>
    </div>
    <FirstScene c={c} p={p} id="npc" />
  </>, document.body,
  );
}
