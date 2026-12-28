import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Character, GuInstance, Progress } from "../../game/types";
import PoseImg from "./PoseImg";
import { GU_X, GU_Y, PALMS, REFINE_K } from "./RefineStage";
import { RF_CONSOLIDATE_T, RF_TICK } from "../../data/refineSim";
import { ESSENCE_COLORS, ESSENCE_LUSTER } from "../../data/realms";
import { REFINE_FRAG, rgb01 } from "../../art/guShaders";
import { useFx } from "../../game/fxLevel";
import ShaderPane from "../ShaderPane";
import { guArtSrcs } from "../../data/art";
import { rfAct, rfBegin, rfStart, rfTick, rfWarning, rfWill, settleRefine, type RfState } from "../../game/refineSim";
import { defOf } from "../../game/guSystem";
import { capacityOf, nurtureMaxOf } from "../../game/progression";
import { confirmSpend, persist, spendAsk, updateProgress } from "../../game/gameStore";
import { useStore } from "../../game/store";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import CodexArt from "./CodexArt";
import { Coach, HelpTip, type CoachStep } from "./Help";

/** Hướng dẫn tương tác lần đầu (trò chơi tạm dừng tới khi xong / bỏ qua) */
const COACH: CoachStep[] = [
  { sel: ".fsim-bar.will", text: "Ý chí Cổ. Phần nhạt là phần vừa chiếm được, còn tạm thời." },
  { sel: ".rsim-pour", text: "Nhấn giữ vào hình Cổ để rót chân nguyên.", tap: true },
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
  // hộp hỏi chi nguyên thạch đang mở thì tạm dừng; lượt này đã đồng ý hút một lần thì không hỏi lại
  const asking = useStore(spendAsk) != null;
  const [hutOk, setHutOk] = useState(false);

  useEffect(() => {
    if (phase !== "play" || coaching || asking) return;
    const id = setInterval(() => setS((x) => rfTick(x)), RF_TICK * 1000);
    return () => clearInterval(id);
  }, [phase, coaching, asking]);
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
  const warn = rfWarning(s), rich = useFx() !== "tat";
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
          <div className={phase === "play" ? "rsim-grid" : "rsim-side"}>
            {phase === "play" && (() => {
              const pouring = s.pouring && s.consolidUntil == null;
              const essColor = ESSENCE_COLORS[def.rank - 1] ?? "#3f8f6a";
              const resist = s.willMax > 0 ? rfWill(s) / s.willMax : 0;
              return (
                <div
                  className={`rsim-stage rsim-pour${pouring ? " active" : ""}${warn ? " is-warn" : ""}`}
                  style={{ "--ring-c": essColor, "--shake": `${(resist * 3.2).toFixed(1)}px` } as CSSProperties}
                  role="button"
                  tabIndex={0}
                  aria-label={`Nhấn giữ vào hình để rót chân nguyên vào ${def.name}`}
                  onPointerDown={(e) => { act({ k: "rot", on: true }); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sự kiện giả lập không có con trỏ */ } }}
                  onPointerUp={() => act({ k: "rot", on: false })}
                  onPointerCancel={() => act({ k: "rot", on: false })}
                  onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !s.pouring) { e.preventDefault(); act({ k: "rot", on: true }); } }}
                  onKeyUp={() => act({ k: "rot", on: false })}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="rsim-canvas">
                    <PoseImg pose="tu" k={REFINE_K} className="rsim-art" />
                    {/* luồng chân nguyên chảy từ hai lòng bàn tay, vòng qua hai bên đầu, lên con Cổ */}
                    <svg className="rsim-fx" viewBox="0 0 100 100" aria-hidden="true">
                      <defs>
                        <radialGradient id="rsim-aura">
                          <stop offset="0" stopColor={warn ? "#d9432a" : essColor} stopOpacity=".55" />
                          <stop offset="1" stopColor={warn ? "#d9432a" : essColor} stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      <circle cx={GU_X} cy={GU_Y} r={pouring ? 18 : 13} fill="url(#rsim-aura)" />
                      {pouring && (
                        <>
                          {PALMS.map(({ x, y }, i) => {
                            const out = i ? 1 : -1;
                            return [
                              <path key={`a${i}`} className="rsim-stream" d={`M${x} ${y} Q${x + out * 9} ${GU_Y + 16} ${GU_X + out * 7} ${GU_Y + 6}`} />,
                              <path key={`b${i}`} className="rsim-stream d2" d={`M${x + out * 2} ${y} Q${x + out * 15} ${GU_Y + 12} ${GU_X + out * 9} ${GU_Y}`} />,
                            ];
                          })}
                        </>
                      )}
                      <circle cx={GU_X} cy={GU_Y} r="13.5" className={pouring ? "shrine-pulse fast" : "shrine-pulse"} />
                      <circle cx={GU_X} cy={GU_Y} r="13.5" className={pouring ? "shrine-prog" : "shrine-guide"} />
                    </svg>
                    {rich && <ShaderPane className="refine-gl" frag={REFINE_FRAG} uniforms={{
                      uAt: [GU_X / 100, GU_Y / 100], uUnit: 0.135, uDone: 1 - resist, uWill: resist, uPour: pouring ? 1 : 0, uWarn: warn ? 1 : 0, uWin: 0,
                      uColor: rgb01(ESSENCE_COLORS[p.rank - 1] ?? ESSENCE_COLORS[0]), uLuster: rgb01(ESSENCE_LUSTER[p.rank - 1] ?? "#ffffff"),
                    }} />}
                    <div className="rsim-gu-center" style={{ left: `${GU_X}%`, top: `${GU_Y}%` }}>
                      <CodexArt src={guArtSrcs(g.defId, def.path)} alt={def.name} color={essColor} animated noGlyph />
                    </div>
                  </div>
                  <div className="shrine-hint">
                    <span className="shrine-hint-dot" aria-hidden="true" />
                    <span>{warn ? "Thả tay và Củng cố ngay!" : pouring ? "Đang rót chân nguyên…" : "Nhấn giữ vào hình để rót chân nguyên"}</span>
                  </div>
                </div>
              );
            })()}

            <div className="rsim-side">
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
              {phase === "play" && (
                <div className={`rsim-warn ${warn ? "on" : ""}`}>{warn ? "⚠ Cổ sắp phản kích!" : "Cổ đang kháng cự…"}</div>
              )}

              {phase === "play" && (
                <div className="fsim-actions">
                  <button className="btn rsim-cung" onPointerDown={() => act({ k: "cung" })} disabled={s.tentative <= 0 && s.consolidUntil == null}>
                    <span className="rsim-cung-fill" style={{ width: pct(consolid * 100) }} />
                    <span>{s.consolidUntil != null ? "Đang củng cố…" : "Củng cố"}</span>
                  </button>
                  <button className="btn" onPointerDown={() => (hutOk ? act({ k: "hut" }) : confirmSpend(s.refillStones, "Hút nguyên thạch bổ sung chân nguyên (mỗi lần bấm; lượt này không hỏi lại)", () => { setHutOk(true); act({ k: "hut" }); }))} disabled={s.stonesLeft < s.refillStones || s.essence >= cap}>
                    Hút ◆{s.refillStones}
                  </button>
                  <button className="btn btn-sm" onClick={() => act({ k: "dung" })}>Dừng</button>
                </div>
              )}
              <div className="fsim-events small">{s.events.slice(0, 2).map((e, i) => <div key={i} className={i ? "muted" : ""}>{e}</div>)}</div>
            </div>
          </div>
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
