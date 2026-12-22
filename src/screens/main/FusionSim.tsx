import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Character, Progress } from "../../game/types";
import { GU_GAME, ITEMS, type RecipeDef } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { FIRE_MODES, FS_LIGHT_BAND, FS_OVERLIGHT, FS_PROGRESS_RATE, FS_PURITY_RAW, FS_TICK, FS_WEAK_THREAD, type FireMode } from "../../data/fusionSim";
import {
  fsAct, fsCanSense, hasSureGu, fsFireStable, fsMeltTime, fusionCommit, fsPurity, fsQuality, fsRate, fsShowsNext, fsStart, fsTarget, fsTick, fsWindow,
  procAct, procDone, procStart, procTick, purityAt, recipeSteps, settleFusion, soulWoundNow, throwCost, type FsState, type ProcState,
} from "../../game/fusionSim";
import { capacityOf } from "../../game/progression";
import { confirmSpend, persist, updateProgress } from "../../game/gameStore";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import { Coach, HelpTip, type CoachStep } from "./Help";
import GoodThumb from "./GoodThumb";
import { FUSE_FRAG, FUSE_MAX, rgb01 } from "../../art/guShaders";
import { glowOf } from "../../art/dodgeFx";
import { useFx } from "../../game/fxLevel";
import ShaderPane from "../ShaderPane";

/** Hướng dẫn tương tác lần đầu (trò chơi tạm dừng tới khi xong / bỏ qua) */
const COACH_PREP: CoachStep[] = [
  { sel: ".fsim-bar.proc", text: "Vùng sáng là nhiệt vừa độ. Phẩm vật liệu nhân thẳng vào tỉ lệ thành công." },
  { sel: ".rsim-pour", text: "Nhấn giữ vào hình vật liệu để nung, thả tay khi nhiệt vào giữa vùng. Quá lửa làm vật liệu tổn hại." },
];
const COACH_PLAY: CoachStep[] = [
  { sel: ".fsim-thread", text: "Mỗi sợi là ý niệm giữ một Cổ. Chạm vào sợi để củng cố.", tap: true },
  { sel: ".fsim-bar.light", text: "Luồng sáng phải nằm trong vùng giữa: yếu thì không tiến, tắt là hỏng, quá sáng thiêu Cổ." },
  { sel: ".fsim-throw", text: "Ném nguyên thạch để giữ luồng sáng. Thử ném một viên.", tap: true },
  { sel: ".fsim-step", text: "Tới mỗi bước của cổ phương, ô này báo hỏa hầu và vật liệu cần cho vào." },
  { sel: ".fsim-fires", text: "Đổi lửa cho đúng hỏa hầu — mất 1 giây mới ổn định." },
  { sel: ".fsim-tray", text: "Giữ đúng vật liệu để đẩy vào lò tới khi tan hết." },
  { sel: ".fsim-bar.essence", text: "Chân nguyên bao quanh hao dần, cạn là hỏng." },
];

/**
 * Hợp luyện mô phỏng (nguyên tác: phân ý niệm giữ các Cổ, chân nguyên bao quanh, liên tục ném nguyên thạch vào luồng sáng,
 * cho vật liệu theo trình tự với hỏa hầu đúng). Logic: game/fusionSim.ts; số liệu: data/fusionSim.ts.
 */
type Phase = "ready" | "prep" | "play" | "result";
const pct = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
const matName = (k: string) => ITEMS[k]?.name ?? lootName(k);
const fireTxt = (f: FireMode) => `${FIRE_MODES[f].icon} ${FIRE_MODES[f].name}`;

export default function FusionSim({ c, p, recipe, onClose }: { c: Character; p: Progress; recipe: RecipeDef; onClose: () => void }) {
  const result = GU_GAME[recipe.result];
  const [phase, setPhase] = useState<Phase>("ready");
  const [s, setS] = useState<FsState>(() => fsStart(p, recipe, capacityOf(c, p), 1));
  const [outcome, setOutcome] = useState<{ success: boolean; message: string; rate: number } | null>(null);
  const [pr, setPr] = useState<ProcState | null>(null);
  const [sure, setSure] = useState(false); // dùng Bách Chiến Bất Bại Cổ
  const box = useRef<HTMLDivElement>(null);
  const coachId = phase === "prep" ? "xu-ly-vl" : phase === "play" ? "hop-luyen" : null;
  const coaching = coachId != null && !hasSeenHelp(p, coachId);
  const coachDone = useCallback(() => { if (coachId) updateProgress((_c, pp) => markHelpSeen(pp, coachId)); }, [coachId]);
  // xử lý vật liệu: nhịp nung
  useEffect(() => {
    if (phase !== "prep" || coaching) return;
    const id = setInterval(() => setPr((x) => (x ? procTick(x) : x)), FS_TICK * 1000);
    return () => clearInterval(id);
  }, [phase, coaching]);
  // nhịp mô phỏng
  useEffect(() => {
    if (phase !== "play" || coaching) return;
    const id = setInterval(() => setS((x) => fsTick(x)), FS_TICK * 1000);
    return () => clearInterval(id);
  }, [phase, coaching]);
  // kết thúc → áp kết quả một lần
  useEffect(() => {
    if (phase !== "play" || s.status === "run") return;
    setPhase("result");
    let res = { success: false, message: "", rate: 0 };
    updateProgress((_c, pp) => { const r = settleFusion(pp, recipe, s); res = r; return r.progress; });
    persist();
    setOutcome(res);
  }, [s, phase, recipe]);

  /** mỗi Cổ nguyên liệu một khối sáng màu lưu phái; chỉ một Cổ (luyện với vật liệu) thì thêm khối màu của Cổ sắp thành */
  const rich = useFx() !== "tat", orbs = (recipe.gu.length > 1 ? recipe.gu : [...recipe.gu, recipe.result]).slice(0, FUSE_MAX).map((id) => rgb01(glowOf(GU_GAME[id]?.path ?? null)));
  const act = (a: Parameters<typeof fsAct>[1]) => setS((x) => fsAct(x, a));
  const seed = () => (Date.now() ^ (Math.random() * 1e9)) | 0;
  const begin = (purity: Record<string, number>) => {
    setS({ ...fsStart(p, recipe, capacityOf(c, p), seed(), Date.now(), purity), sure });
    setPhase("play");
  };
  // đặt lò: vật liệu trừ ngay; có vật liệu thì xử lý trước
  const start = () => {
    updateProgress((_c, pp) => fusionCommit(pp, recipe, sure));
    persist();
    const ps = procStart(recipe, s.realm, seed());
    if (procDone(ps)) begin({});
    else { setPr(ps); setPhase("prep"); }
  };
  const procMat = pr && !procDone(pr) ? pr.mats[pr.idx] : null;
  const stepOf = (mat: string) => recipeSteps(recipe).findIndex((x) => x.mat === mat);

  const cap = capacityOf(c, p);
  const secs = 100 / (FS_PROGRESS_RATE[s.rank] ?? 1) + s.steps.length * 2;
  const needEssence = s.drain * secs;
  const soul = soulWoundNow(p);
  const step = s.steps[s.stepIdx];
  const hiddenNow = s.hidden.includes(s.stepIdx);
  const next = s.steps[s.stepIdx + (s.waitSince != null ? 1 : 0)];
  const nextIdx = s.stepIdx + (s.waitSince != null ? 1 : 0);
  const left = s.waitSince != null ? Math.max(0, fsWindow(s) - (s.t - s.waitSince)) : 0;
  const inBand = s.light >= FS_LIGHT_BAND[0] && s.light <= FS_LIGHT_BAND[1];

  return (
    <div className="modal-backdrop" onClick={phase === "play" ? undefined : onClose}>
      <div ref={box} className="modal fusion fsim" onClick={(e) => e.stopPropagation()}>
        <div className="fsim-head">
          <GoodThumb kind="gu" id={recipe.result} still />
          <h3>Hợp luyện {result.name} <HelpTip id="hop-luyen" /></h3>
        </div>
        {phase === "ready" && (
          <>
            <ul className="small req-list">
              <li className="fs-info">{s.steps.length} bước · {s.labels.length} sợi ý niệm ({s.labels.join(", ")}) · khoảng {Math.round(secs)} giây</li>
              <li className={p.chanNguyen >= needEssence ? "ok" : ""}>Chân nguyên cần khoảng {Math.round(needEssence)} (đang có {Math.round(p.chanNguyen)}/{Math.round(cap)})</li>
              <li className="fs-info">Mỗi lần ném: ◆{throwCost(recipe)} (dự kiến tổng ~◆{recipe.stones})</li>
              <li className="fs-info">Tỉ lệ khi luyện chuẩn: {Math.round(fsTarget(s.rank, s.realm) * 100)}%</li>
              {s.hidden.length > 0 && <li>Cổ phương tàn: {s.hidden.length} bước phải đoán.</li>}
              {soul > 0.005 && <li>Hồn đang bị thương ({Math.round(soul * 100)}%): ý niệm tụt nhanh hơn.</li>}
            </ul>
            {hasSureGu(p) && (
              <label className="small row-between" style={{ gap: 8, margin: "6px 0" }}>
                <span>Dùng <b>Bách Chiến Bất Bại Cổ</b> (mất Cổ; dung hợp xong là chắc thành)</span>
                <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
              </label>
            )}
            <button className="btn btn-primary btn-block" onClick={() => confirmSpend(recipe.stones, `Hợp luyện: ném nguyên thạch giữ luồng sáng (dự kiến, mỗi lần ◆${throwCost(recipe)})`, start)}>Bắt đầu</button>
          </>
        )}

        {phase === "prep" && pr && (
          <>
            <p className="small">Xử lý vật liệu {Math.min(pr.idx + 1, pr.mats.length)}/{pr.mats.length}</p>
            {procMat && (
              <>
                <div className="row-between small">
                  <b>{matName(procMat.id)}</b>
                  <span>Phép: {s.hidden.includes(stepOf(procMat.id)) ? "?" : fireTxt(procMat.fire)}</span>
                </div>
                <div className="fsim-bar proc">
                  <span className="fsim-band" style={{ left: pct(procMat.center - procMat.half), width: pct(procMat.half * 1.5) }} />
                  <span className="fsim-fill" style={{ width: pct(pr.heat) }} />
                </div>
                <div
                  className={`hold-visual rsim-pour${pr.holding ? " active" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Nhấn giữ vào hình ${matName(procMat.id)} để nung`}
                  onPointerDown={(e) => { setPr((x) => (x ? procAct(x, { k: "nung", on: true }) : x)); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* giả lập */ } }}
                  onPointerUp={() => setPr((x) => (x ? procAct(x, { k: "nung", on: false }) : x))}
                  onPointerCancel={() => setPr((x) => (x ? procAct(x, { k: "nung", on: false }) : x))}
                  onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !pr.holding) { e.preventDefault(); setPr((x) => (x ? procAct(x, { k: "nung", on: true }) : x)); } }}
                  onKeyUp={() => setPr((x) => (x ? procAct(x, { k: "nung", on: false }) : x))}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="hold-visual-orb" style={{ "--glow": String(Math.min(1, pr.heat / 100)) } as CSSProperties}>
                    <svg className="hold-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
                      {!pr.holding ? (
                        <>
                          <circle cx="50" cy="50" r="44" className="shrine-pulse" />
                          <circle cx="50" cy="50" r="44" className="shrine-guide" />
                        </>
                      ) : (
                        <>
                          <circle cx="50" cy="50" r="44" className="shrine-track" />
                          <circle
                            cx="50"
                            cy="50"
                            r="44"
                            className="shrine-prog"
                            strokeDasharray={2 * Math.PI * 44}
                            strokeDashoffset={2 * Math.PI * 44 * (1 - Math.min(1, pr.heat / 100))}
                            transform="rotate(-90 50 50)"
                          />
                        </>
                      )}
                    </svg>
                    <GoodThumb kind={ITEMS[procMat.id] ? "item" : "mat"} id={procMat.id} still />
                  </div>
                  <div className="shrine-hint">
                    <span className="shrine-hint-dot" aria-hidden="true" />
                    <span>{pr.holding ? `Đang nung · Nhiệt ${Math.round(pr.heat)} → phẩm ${Math.round(purityAt(pr.heat, procMat) * 100)}%` : "Nhấn giữ vào vật liệu để nung"}</span>
                  </div>
                </div>
                <button className="btn btn-sm btn-block" onClick={() => setPr((x) => (x ? procAct(x, { k: "bo" }) : x))}>Bỏ qua (vật liệu thô {Math.round(FS_PURITY_RAW * 100)}%)</button>
              </>
            )}
            <ul className="small req-list">
              {pr.mats.slice(0, pr.idx).map((m) => <li key={m.id} className="fs-info">{matName(m.id)}: phẩm {Math.round(pr.purity[m.id] * 100)}%</li>)}
            </ul>
            {procDone(pr) && <button className="btn btn-primary btn-block" onClick={() => begin(pr.purity)}>Đặt lò (tích phẩm {Math.round(Object.values(pr.purity).reduce((a, b) => a * b, 1) * 100)}%)</button>}
          </>
        )}

        {(phase === "play" || phase === "result") && (
          <>
            {rich && <ShaderPane className="fsim-gl" frag={FUSE_FRAG} uniforms={{
              uN: orbs.length, uProg: s.progress / 100, uLight: s.light / 100, uWin: outcome?.success ? 1 : 0, uBreak: outcome && !outcome.success ? 1 : 0,
              "uCol[]": Array.from({ length: FUSE_MAX }, (_, i) => orbs[i] ?? [0, 0, 0]).flat(),
            }} />}
            <div className="fsim-prog">
              <div className="fsim-prog-fill" style={{ width: pct(s.progress) }} />
              {s.steps.map((st, i) => (
                <span key={i} className={`fsim-mark ${i < s.stepIdx ? "done" : ""}`} style={{ left: pct(st.at) }} />
              ))}
            </div>
            <div className="row-between small">
              <span>Dung hợp {Math.floor(s.progress)}%</span>
              <span>Hoàn thiện {Math.round(fsQuality(s) * 100)}%</span>
              <span>Phẩm VL {Math.round(fsPurity(s) * 100)}%</span>
              {fsCanSense(s) && <span>Cảm giác: {Math.round(fsRate(s) * 100)}%</span>}
            </div>

            <div className="fsim-gauge">
              <small>Luồng sáng</small>
              <div className={`fsim-bar light ${s.light > FS_OVERLIGHT ? "hot" : inBand ? "" : "weak"}`}>
                <span className="fsim-band" style={{ left: pct(FS_LIGHT_BAND[0]), width: pct(FS_LIGHT_BAND[1] - FS_LIGHT_BAND[0]) }} />
                <span className="fsim-fill" style={{ width: pct(s.light) }} />
              </div>
            </div>
            <div className="fsim-gauge">
              <small>Chân nguyên</small>
              <div className="fsim-bar essence"><span className="fsim-fill" style={{ width: pct((s.essence / Math.max(1, cap)) * 100) }} /></div>
            </div>

            <div className="fsim-threads">
              {s.threads.map((v, i) => (
                <button key={i} className={`fsim-thread ${v < FS_WEAK_THREAD ? "weak" : ""}`} onPointerDown={() => act({ k: "cung", i })} disabled={phase !== "play"}>
                  <span className="fsim-fill" style={{ height: pct(v) }} />
                  <span className="fsim-tlabel">{s.labels[i]}</span>
                </button>
              ))}
            </div>

            <div className={`fsim-step ${s.waitSince != null ? "now" : ""}`}>
              {s.waitSince != null && step ? (
                <>
                  <div className="row-between small">
                    <b>Bước {s.stepIdx + 1}/{s.steps.length}: {hiddenNow ? "? (cổ phương tàn — đoán)" : step.label}</b><span>{left.toFixed(1)}s</span>
                  </div>
                  <div className="small">Hỏa hầu: <b>{hiddenNow ? "?" : fireTxt(step.fire)}</b>{!hiddenNow && step.mat && <> · giữ <b>{matName(step.mat)}</b></>}</div>
                  <div className="fsim-bar melt"><span className="fsim-fill" style={{ width: pct((s.melt / fsMeltTime(s)) * 100) }} /></div>
                </>
              ) : (
                <div className="small muted">
                  {next ? (fsShowsNext(s)
                    ? <>Bước kế ({nextIdx + 1}/{s.steps.length}): {s.hidden.includes(nextIdx) ? "? · hỏa hầu ?" : `${next.label} · ${fireTxt(next.fire)}`}</>
                    : <>Còn {s.steps.length - s.stepIdx} bước.</>)
                    : "Đã qua mọi bước — giữ vững tới khi Cổ thành hình."}
                </div>
              )}
            </div>
            <div className="fsim-fires">
              {(Object.keys(FIRE_MODES) as FireMode[]).map((f) => (
                <button key={f} className={`btn ${s.fire === f ? (fsFireStable(s) ? "on" : "warming") : ""}`} onPointerDown={() => act({ k: "hoa", fire: f })} disabled={phase !== "play"}>
                  {fireTxt(f)}
                </button>
              ))}
            </div>
            {s.tray.length > 0 && (
              <div className="fsim-tray">
                {s.tray.map((m) => (
                  <button key={m} className={`btn fsim-mat ${s.pushing === m ? "active" : ""}`} disabled={phase !== "play"}
                    onPointerDown={(e) => { act({ k: "day", mat: m, on: true }); try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* giả lập */ } }}
                    onPointerUp={() => act({ k: "day", mat: m, on: false })}
                    onPointerCancel={() => act({ k: "day", mat: m, on: false })}
                    onContextMenu={(e) => e.preventDefault()}>
                    {matName(m)} <small>{Math.round((s.purity[m] ?? 0) * 100)}%</small>
                  </button>
                ))}
              </div>
            )}

            {phase === "play" && (
              <div className="fsim-actions">
                <button className="btn btn-primary fsim-throw" onPointerDown={() => act({ k: "nem" })}>◆ Ném nguyên thạch <small>(còn {s.stonesLeft})</small></button>
                <button className="btn btn-sm" onClick={() => act({ k: "dung" })}>{fsCanSense(s) ? "Dừng tay (giữ nửa vật liệu)" : "Dừng"}</button>
              </div>
            )}
            <div className="fsim-events small">{s.events.slice(0, 2).map((e, i) => <div key={i} className={i ? "muted" : ""}>{e}</div>)}</div>
          </>
        )}

        {coaching && coachId && <Coach key={coachId} root={box} steps={coachId === "xu-ly-vl" ? COACH_PREP : COACH_PLAY} onDone={coachDone} />}

        {phase === "result" && outcome && (
          <>
            <p className={`fusion-result ${outcome.success ? "ok" : "fail"}`}>{outcome.success ? "Thành công!" : "Thất bại"}</p>
            <p className="small center">{s.status === "done" && `Tỉ lệ cuối: ${Math.round(outcome.rate * 100)}%. `}{outcome.message}</p>
            <button className="btn btn-block" onClick={onClose}>Đóng</button>
          </>
        )}
      </div>
    </div>
  );
}
