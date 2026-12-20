/**
 * Đồ rơi sau trận với thú (người chơi chốt 2026-12-20): chọn lấy món nào, hoặc lấy hết. Món không chọn thì bỏ lại.
 * Chưa chọn xong thì tự thám hiểm dừng chờ.
 */
import { useState } from "react";
import type { Progress } from "../../game/types";
import { lootLines, takeLoot } from "../../game/loot";
import { updateProgress } from "../../game/gameStore";
import GoodThumb from "./GoodThumb";

export default function LootPicker({ p }: { p: Progress }) {
  const d = p.lootDrop!;
  const lines = lootLines(d);
  // bỏ chọn (mặc định chọn hết); key mới của trận sau gộp vào thì vẫn được chọn sẵn
  const [off, setOff] = useState<string[]>([]);
  const picked = lines.filter((l) => !off.includes(l.key)).map((l) => l.key);
  const toggle = (k: string) => setOff((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const take = (keys: string[] | "all") => { updateProgress((_c, pp) => takeLoot(pp, keys)); setOff([]); };
  return (
    <div className="modal-backdrop">
      <div className="modal loot-modal" role="dialog" aria-label="Chọn đồ rơi">
        <h3>{d.from} — đồ rơi</h3>
        <ul className="loot-list">
          {lines.map((l) => (
            <li key={l.key}>
              <label className="loot-row">
                <input type="checkbox" checked={!off.includes(l.key)} onChange={() => toggle(l.key)} />
                <GoodThumb kind={l.kind} id={l.id} still />
                <span className="loot-name">{l.name}{l.qty > 1 ? ` ×${l.qty}` : ""}</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="small muted">Món không chọn sẽ bỏ lại.</p>
        <div className="confirm-btns">
          <button className="btn btn-block" onClick={() => take(picked)}>{picked.length ? `Lấy ${picked.length} món đã chọn` : "Bỏ lại hết"}</button>
          <button className="btn btn-primary btn-block" autoFocus onClick={() => take("all")}>Lấy hết</button>
        </div>
      </div>
    </div>
  );
}
