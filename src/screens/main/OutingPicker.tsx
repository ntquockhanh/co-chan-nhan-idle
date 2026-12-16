/**
 * Bảng "Lên đường": chọn mục tiêu chuyến đi hoặc đặt bẫy. Chia tab (Gom / Săn / Đặt bẫy), mỗi lựa chọn là một ô tranh
 * (tranh vật liệu, thú) để nhận ra bằng mắt; cuộn bên trong bảng, chạm nền tối hoặc ✕ để đóng.
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import type { OutingGoal, Progress } from "../../game/types";
import { ITEMS } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { BEAST_ART } from "../../data/beastArt";
import { ESSENCE_COLORS } from "../../data/realms";
import { ENEMIES } from "../../combat/battle";
import { OUTING_STEPS, TRAP_HP_CUT } from "../../game/outingRules";
import { TRAP_BEAST_BAIT, TRAP_MS, goalsOf, trapBlock, trapTargets, trapsHere } from "../../game/outing";
import { formatDuration } from "../../game/progression";
import { UiIcon } from "../../art/uiIcons";
import GoodThumb from "./GoodThumb";

type Tab = "vat" | "thu" | "bay";
const TABS: { id: Tab; name: string; icon: "take" | "fight" | "clock" }[] = [
  { id: "vat", name: "Gom", icon: "take" }, { id: "thu", name: "Săn", icon: "fight" }, { id: "bay", name: "Đặt bẫy", icon: "clock" },
];
const beast = (id: string) => ENEMIES.find((e) => e.id === id);

/** Hình của đích: vật liệu dùng GoodThumb, thú dùng tranh thú (không có thì ấn chữ đầu) */
function Pic({ kind, id }: { kind: "vat" | "thu"; id: string }) {
  if (kind === "vat") return <GoodThumb kind="mat" id={id} still />;
  const art = BEAST_ART[id];
  return <span className="xpick-beast">{art ? <img src={art.src} alt="" draggable={false} /> : <b>{beast(id)?.name.split(" ")[0]}</b>}</span>;
}

interface Props { p: Progress; onGoal: (g: OutingGoal | null) => void; onTrap: (target: string) => void; onToggleAuto: (on: boolean) => void; onToggleAutoFight: (on: boolean) => void; onClose: () => void }

export default function OutingPicker({ p, onGoal, onTrap, onToggleAuto, onToggleAutoFight, onClose }: Props) {
  const goals = goalsOf(p);
  const count = (t: Tab) => (t === "bay" ? trapTargets(p).length : goals.filter((g) => g.kind === t).length);
  const [tab, setTab] = useState<Tab>(TABS.find((t) => count(t.id) > 0)?.id ?? "bay");
  const trap = trapsHere(p)[0], now = Date.now();
  const sub = (g: OutingGoal) => g.kind === "vat" ? `cần ${g.need}` : `${beast(g.id)?.rank ?? "?"} chuyển`;
  const name = (g: OutingGoal) => g.kind === "vat" ? lootName(g.id) : beast(g.id)?.name ?? g.id;
  const rankColor = (g: OutingGoal) => { const r = g.kind === "thu" ? beast(g.id)?.rank : 0; return r ? ESSENCE_COLORS[r - 1] : undefined; };

  // portal ra body: nằm trên mọi lớp bản đồ (nút phóng, thanh dưới)
  return createPortal(
    <div className="xpick-wrap" onClick={onClose}>
      <div className="xpick" role="dialog" aria-label="Lên đường" onClick={(e) => e.stopPropagation()}>
        <header className="xpick-head">
          <b>Lên đường</b>
          <small>{tab === "bay" ? `Chín sau ${formatDuration(TRAP_MS / 1000)}: thú gặp ở đây sa bẫy, mất ${Math.round(TRAP_HP_CUT * 100)}% khí huyết` : `Chọn mục tiêu · chuyến ${OUTING_STEPS} chặng`}</small>
          <button type="button" className="xpick-x" aria-label="Đóng" onClick={onClose}>✕</button>
        </header>
        <nav className="xpick-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} disabled={!count(t.id)} onClick={() => setTab(t.id)}>
              <UiIcon name={t.icon} />{t.name}<i>{count(t.id)}</i>
            </button>
          ))}
        </nav>
        <div className="xpick-grid" role="tabpanel">
          {tab !== "bay" && goals.filter((g) => g.kind === tab).map((g) => (
            <button key={g.id} type="button" className="xpick-tile" onClick={() => onGoal(g)}>
              <Pic kind={g.kind} id={g.id} />
              <b>{name(g)}</b>
              <small>{rankColor(g) && <i className="xpick-dot" style={{ background: rankColor(g) }} />}{sub(g)}</small>
            </button>
          ))}
          {tab === "bay" && (trap
            ? <p className="xpick-note"><UiIcon name="clock" /> Nơi này đã có bẫy{now < trap.readyAt ? ` · chín sau ${formatDuration((trap.readyAt - now) / 1000)}` : " · đã chín, chờ thú sa bẫy"}.</p>
            : trapTargets(p).map((t) => {
              const b = TRAP_BEAST_BAIT, why = trapBlock(p, t, now), have = p.items[b.item] ?? 0;
              return (
                <button key={t} type="button" className="xpick-tile" disabled={!!why} title={why ?? undefined} onClick={() => onTrap(t)}>
                  <Pic kind="thu" id={t} />
                  <b>{beast(t)?.name}</b>
                  <small className={have < b.n ? "short" : ""}>{ITEMS[b.item]?.name ?? b.item} {have}/{b.n}</small>
                </button>
              );
            }))}
        </div>
        <footer className="xpick-foot">
          <div className="row-gap">
            <label className="xctl-tog xctl-auto" title="Tự đi: tự chọn lối ở ngã rẽ; hết thể lực thì nghỉ, hồi đầy đi tiếp">
              <input type="checkbox" checked={p.autoExplore} onChange={(e) => onToggleAuto(e.target.checked)} />
              <UiIcon name="auto" />
              <span>Tự đi</span>
              <i className="xctl-led" aria-hidden="true" />
            </label>
            <label className="xctl-tog xctl-auto" title="Tự chiến: gặp dã thú thì tự động giao chiến luôn, thắng tự nhặt đồ đi tiếp">
              <input type="checkbox" checked={!!p.autoFight} onChange={(e) => onToggleAutoFight(e.target.checked)} />
              <UiIcon name="fight" />
              <span>Tự chiến</span>
              <i className="xctl-led" aria-hidden="true" />
            </label>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onGoal(null)}>Dạo tự do (không mục tiêu)</button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
