/**
 * Hoạt động phụ của tab Thám hiểm gom thành hàng ô icon; chạm ô nào mới mở thẻ đó (bớt chữ khi chưa cần).
 * Chấm đỏ trên ô = đang có việc (thú triều đang công, đang trong tổ, có sào huyệt gần, truyền thừa mở).
 * Thẻ không có gì để hiện ở khu này (trả null) → khung trống, CSS hiện câu "chưa có gì".
 */
import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import TideCard from "./TideCard";
import PartyCard from "./PartyCard";
import LairCard from "./LairCard";
import InheritanceCard from "./InheritanceCard";
import { UiIcon } from "../../art/uiIcons";
import { actAlerts } from "../../game/exploreHints";

const ACTS = [
  { id: "tide", icon: "tide", name: "Thú triều", Card: TideCard },
  { id: "party", icon: "party", name: "Tổ đội", Card: PartyCard },
  { id: "lair", icon: "lair", name: "Sào huyệt", Card: LairCard },
  { id: "inherit", icon: "inherit", name: "Truyền thừa", Card: InheritanceCard },
] as const;

export default function ExploreActs({ c, p }: { c: Character; p: Progress }) {
  const [open, setOpen] = useState<string | null>(null);
  const act = ACTS.find((a) => a.id === open);
  const alert = actAlerts(c, p);
  return (
    <section className="xacts" aria-label="Hoạt động">
      <div className="xacts-row">
        {ACTS.map((a) => (
          <button key={a.id} type="button" className={`xact ${open === a.id ? "on" : ""}`} aria-expanded={open === a.id}
            aria-label={alert[a.id] ? `${a.name} — đang có việc` : a.name} onClick={() => setOpen(open === a.id ? null : a.id)}>
            <span className="xact-seal"><UiIcon name={a.icon} />{alert[a.id] && <i className="xact-dot" />}</span>
            <small aria-hidden="true">{a.name}</small>
          </button>
        ))}
      </div>
      {act && <div className="xact-panel"><act.Card c={c} p={p} /></div>}
    </section>
  );
}
