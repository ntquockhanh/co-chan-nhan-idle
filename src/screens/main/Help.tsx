/**
 * Thành phần giảm chữ dùng chung (docs/ke-hoach/GIAM-CHU.md):
 * - HelpTip: nút "?" cạnh tiêu đề, mở popup chữ giải thích (data/helpTexts.ts).
 * - FirstScene: cảnh thoại 1–2 câu lần đầu mở một tính năng; mỗi lúc chỉ một cảnh, xem rồi lưu vào save (seenHelp).
 * - Stat / Countdown: icon + số thay cho câu dài.
 * - Coach: hướng dẫn tương tác lần đầu — làm sáng phần cần để ý + một câu; bước `tap` phải chạm đúng nút mới qua.
 */
import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { HELP, FIRST_SCENES, type HelpId } from "../../data/helpTexts";
import { createStore, useStore } from "../../game/store";
import { updateProgress } from "../../game/gameStore";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import { UiIcon, type UiIconName } from "../../art/uiIcons";
import SceneDialog from "./SceneDialog";

const fill = (t: string, vars?: Record<string, string | number>) => (vars ? t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : t);

export function HelpTip({ id, vars }: { id: HelpId; vars?: Record<string, string | number> }) {
  const [open, setOpen] = useState(false);
  const h = HELP[id] as { title: string; body: string[]; canon?: string };
  return (
    <>
      <button type="button" className="help-tip" aria-label={`Giải thích: ${h.title}`} onClick={() => setOpen(true)}>?</button>
      {open && createPortal(
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal help-modal" role="dialog" aria-label={h.title} onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <h3>{h.title}</h3>
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Đóng">✕</button>
            </div>
            <ul className="help-list">{h.body.map((t, i) => <li key={i}>{fill(t, vars)}</li>)}</ul>
            {h.canon && <p className="small muted help-canon">Nguyên tác: {h.canon}</p>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** Cảnh lần đầu đang mở (mỗi lúc một cảnh; cảnh khác chờ tới lượt) */
const sceneOpen = createStore<string | null>(null);

export function FirstScene({ c, p, id }: { c: Character; p: Progress; id: string }) {
  const cur = useStore(sceneOpen);
  const seen = hasSeenHelp(p, id);
  useEffect(() => { if (!seen && sceneOpen.get() === null) sceneOpen.set(id); }, [seen, cur, id]);
  useEffect(() => () => { if (sceneOpen.get() === id) sceneOpen.set(null); }, [id]);
  if (seen || cur !== id || !FIRST_SCENES[id]) return null;
  return (
    <SceneDialog c={c} p={p} plain scene={{ at: "", lines: FIRST_SCENES[id] }}
      onClose={() => { updateProgress((_c, pp) => markHelpSeen(pp, id)); sceneOpen.set(null); }} />
  );
}

/** Chip icon + số; `label` đọc cho trình đọc màn hình và hiện khi rê chuột */
export function Stat({ icon, glyph, label, children, tone }: { icon?: UiIconName; glyph?: string; label: string; children: ReactNode; tone?: "warn" | "ok" }) {
  return (
    <span className={`stat-chip ${tone ?? ""}`} title={label}>
      {icon ? <UiIcon name={icon} /> : glyph ? <i className="stat-glyph" aria-hidden="true">{glyph}</i> : null}
      <span className="sr-only">{label}: </span>{children}
    </span>
  );
}

export const fmtLeft = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  const hms = `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
  return d > 0 ? `${d} ngày ${hms}` : hms;
};

/** Đếm ngược tới mốc `to` (ms), tự cập nhật mỗi giây */
export function Countdown({ to, label, prefix }: { to: number; label: string; prefix?: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <Stat icon="clock" label={label}>{prefix ? `${prefix} ` : ""}{fmtLeft(to - now)}</Stat>;
}

export interface CoachStep { sel: string; text: string; tap?: boolean }

/** Hướng dẫn tương tác: dùng trong khung modal có `position: relative`; trò chơi phải tạm dừng khi Coach đang chạy */
export function Coach({ root, steps, onDone }: { root: RefObject<HTMLElement | null>; steps: CoachStep[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [below, setBelow] = useState(false);
  const [h, setH] = useState(0);
  const st = steps[i];
  useLayoutEffect(() => {
    if (!st) return;
    const box = root.current;
    const el = box?.querySelector<HTMLElement>(st.sel);
    if (!box || !el) { setI((n) => n + 1); return; } // phần đó chưa có trên màn (vd. chưa có vật liệu) → bỏ qua bước
    el.classList.add("coach-hi");
    try { el.scrollIntoView({ block: "nearest" }); } catch { /* trình duyệt cũ */ }
    const r = el.getBoundingClientRect();
    const turned = document.documentElement.classList.contains("bb-turned"); // màn trận bàn cờ xoay 90°: mép trên của nó là mép phải máy
    setBelow(turned ? r.left + r.width / 2 > innerWidth / 2 : r.top + r.height / 2 < innerHeight / 2); // phần sáng ở nửa trên màn → lời nhắc nằm dưới
    setH(box.scrollHeight);
    const go = () => setTimeout(() => setI((n) => n + 1), 0);
    if (st.tap) el.addEventListener("pointerdown", go);
    return () => { el.classList.remove("coach-hi"); el.removeEventListener("pointerdown", go); };
  }, [i, st, root]);
  useEffect(() => { if (i >= steps.length) onDone(); }, [i, steps.length, onDone]);
  if (!st) return null;
  const last = i === steps.length - 1;
  return (
    <div className="coach">
      <div className="coach-dim" style={{ height: h }} />
      <div className={`coach-bubble ${below ? "below" : "above"}`} role="status" aria-live="polite">
        <p className="small"><b>{i + 1}/{steps.length}</b> {st.text}</p>
        <div className="row-gap">
          {!st.tap && <button type="button" className="btn btn-sm btn-primary" onClick={() => setI(i + 1)}>{last ? "Bắt đầu" : "Tiếp"}</button>}
          <button type="button" className="btn btn-sm" onClick={() => setI(steps.length)}>Bỏ qua</button>
        </div>
      </div>
    </div>
  );
}
