import { useCallback, useEffect, useRef, useState } from "react";
import type { Character, GuInstance, Progress } from "../../game/types";
import { RF_CONSOLIDATE_T, RF_TICK } from "../../data/refineSim";
import { rfAct, rfBegin, rfStart, rfTick, rfWarning, rfWill, settleRefine, type RfState } from "../../game/refineSim";
import { defOf } from "../../game/guSystem";
import { capacityOf, nurtureMaxOf } from "../../game/progression";
import { persist, updateProgress } from "../../game/gameStore";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import { Coach, HelpTip, type CoachStep } from "./Help";

/** Hướng dẫn tương tác lần đầu (trò chơi tạm dừng tới khi xong / bỏ qua) */
const COACH: CoachStep[] = [
  { sel: ".fsim-bar.will", text: "Ý chí Cổ. Phần nhạt là phần vừa chiếm được, còn tạm thời." },
  { sel: ".rsim-pour", text: "Giữ nút này để rót chân nguyên vào Cổ.", tap: true },
  { sel: ".rsim-cung", text: `Thả tay rồi Củng cố (${RF_CONSOLIDATE_T} giây) để chốt phần đã chiếm.` },
  { sel: ".rsim-warn", text: "Báo phản kích thì thả tay, củng cố ngay — phần chưa củng cố sẽ tan mất." },
  { sel: ".fsim-bar.essence", text: "Chân nguyên cạn thì hút nguyên thạch." },
];

/**
 * Luyện hóa chủ động (nguyên tác ch. 10: rót chân nguyên, Cổ đẩy ra, phải củng cố từng phần đã chiếm được).
 * Logic: game/refineSim.ts; số liệu: data/refineSim.ts. Luyện hóa tự động vẫn dùng song song.
 */
type Phase = "ready" | "play" | "result";
const pct = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
const fmt = (v: number) => Math.ceil(v).toLocaleString("vi-VN");

export default function RefineSim({ c, p, g, onClose }: { c: Character; p: Progress; g: GuInstance; onClose: () => void }) {
  const def = defOf(g);
  const cap = capacityOf(c, p);
  const [phase, setPhase] = useState<Phase>("ready");
  const [s, setS] = useState<RfState>(() => rfStart(p, g.uid, cap, nurtureMaxOf(c, p), 1));
  const [startWill, setStartWill] = useState(g.will);
  const box = useRef<HTMLDivElement>(null);
  const coaching = phase === "play" && !hasSeenHelp(p, "luyen-hoa-cd");
  const coachDone = useCallback(() => updateProgress((_c, pp) => markHelpSeen(pp, "luyen-hoa-cd")), []);

  useEffect(() => {
    if (phase !== "play" || coaching) return;
    const id = setInterval(() => setS((x) => rfTick(x)), RF_TICK * 1000);
    return () => clearInterval(id);
  }, [phase, coaching]);
  useEffect(() => {
    if (phase !== "play" || s.status === "run") return;
    setPhase("result");
    updateProgress((cc, pp) => settleRefine(pp, s, capacityOf(cc, pp)));
    persist();
  }, [s, phase]);

  const start = () => {
    const live = rfStart(p, g.uid, cap, nurtureMaxOf(c, p), (Date.now() ^ (Math.random() * 1e9)) | 0);
    setS(live); setStartWill(live.locked);
    updateProgress((_c, pp) => rfBegin(pp, g.uid));
    setPhase("play");
  };
  const act = (a: Parameters<typeof rfAct>[1]) => setS((x) => rfAct(x, a));
  const warn = rfWarning(s);
  const consolid = s.consolidUntil != null ? 1 - (s.consolidUntil - s.t) / RF_CONSOLIDATE_T : 0;

  return (
    <div className="modal-backdrop" onClick={phase === "play" ? undefined : onClose}>
      <div ref={box} className="modal fsim rsim" onClick={(e) => e.stopPropagation()}>
        <h3>Luyện hóa {def.name} <HelpTip id="luyen-hoa" /></h3>
        {phase === "ready" && (
          <>
            <ul className="small req-list">
              <li className="fs-info">Ý chí còn {fmt(g.will)}/{fmt(g.willMax)} · chân nguyên {fmt(p.chanNguyen)}/{fmt(cap)}</li>
              <li className="fs-info">Chơi tốt nhanh khoảng ×2,5 · dừng lúc nào cũng được</li>
            </ul>
            <button className="btn btn-primary btn-block" onClick={start}>Bắt đầu</button>
          </>
        )}

        {phase !== "ready" && (
          <>
            <div className="fsim-gauge">
              <small>Ý chí Cổ</small>
              <div className="fsim-bar will">
                <span className="fsim-fill locked" style={{ width: pct((s.locked / s.willMax) * 100) }} />
                <span className="fsim-fill now" style={{ width: pct((rfWill(s) / s.willMax) * 100) }} />
              </div>
            </div>
            <div className="row-between small">
              <span>Còn {fmt(rfWill(s))} ({fmt(s.tentative)} chưa củng cố)</span>
              <span>Đã chốt −{fmt(startWill - s.locked)}</span>
            </div>
            <div className="fsim-gauge">
              <small>Chân nguyên</small>
              <div className="fsim-bar essence"><span className="fsim-fill" style={{ width: pct((s.essence / Math.max(1, cap)) * 100) }} /></div>
            </div>
            <div className={`rsim-warn ${warn ? "on" : ""}`}>{warn ? "⚠ Cổ sắp phản kích!" : "Cổ đang kháng cự…"}</div>

            {phase === "play" && (
              <>
                <button
                  className={`btn btn-primary rsim-pour ${s.pouring && s.consolidUntil == null ? "active" : ""}`}
                  onPointerDown={(e) => { act({ k: "rot", on: true }); try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* sự kiện giả lập không có con trỏ */ } }}
                  onPointerUp={() => act({ k: "rot", on: false })}
                  onPointerCancel={() => act({ k: "rot", on: false })}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {s.pouring && s.consolidUntil == null ? "Đang rót chân nguyên…" : "Giữ để rót chân nguyên"}
                </button>
                <div className="fsim-actions">
                  <button className="btn rsim-cung" onPointerDown={() => act({ k: "cung" })} disabled={s.tentative <= 0 && s.consolidUntil == null}>
                    <span className="rsim-cung-fill" style={{ width: pct(consolid * 100) }} />
                    <span>{s.consolidUntil != null ? "Đang củng cố…" : "Củng cố"}</span>
                  </button>
                  <button className="btn" onPointerDown={() => act({ k: "hut" })} disabled={s.stonesLeft < s.refillStones || s.essence >= cap}>
                    Hút ◆{s.refillStones}
                  </button>
                  <button className="btn btn-sm" onClick={() => act({ k: "dung" })}>Dừng</button>
                </div>
              </>
            )}
            <div className="fsim-events small">{s.events.slice(0, 2).map((e, i) => <div key={i} className={i ? "muted" : ""}>{e}</div>)}</div>
          </>
        )}

        {coaching && <Coach root={box} steps={COACH} onDone={coachDone} />}

        {phase === "result" && (
          <>
            <p className={`fusion-result ${s.status === "done" ? "ok" : ""}`}>{s.status === "done" ? "Luyện hóa thành công!" : "Dừng luyện hóa"}</p>
            <p className="small center">
              {s.status === "done" ? `${def.name} đã thuộc về ngươi.` : `Đã mài được ${fmt(startWill - s.locked)} ý chí; còn ${fmt(s.locked)}.`}
              {` Chân nguyên dùng ${fmt(s.used)}${s.stonesUsed ? `, nguyên thạch ◆${s.stonesUsed}` : ""}.`}
            </p>
            <button className="btn btn-block" onClick={onClose}>Đóng</button>
          </>
        )}
      </div>
    </div>
  );
}
