/** Sòng đổ thạch (đi theo thương đoàn): ba quầy đá, đá của ta, nhờ sòng mở hoặc giữ nút để tự mài. */
import { useEffect, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { COUNTER_BY_ID, DEN_COUNTERS, DEN_MAX_ROCKS, type CounterId } from "../../data/doThach";
import { GU_GAME } from "../../data/guGame";
import { acceptOffer, buyBlock, buyRock, denOpen, grindBlock, grindCost, keepOffer, openRock, type RockOutcome } from "../../game/doThach";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import { FirstScene, HelpTip, Stat } from "./Help";
import GoodThumb from "./GoodThumb";

/** Giữ nút mài bao lâu thì mở xong (giao diện) */
const GRIND_MS = 1600;

function Rock({ kind, scale = 1 }: { kind: CounterId; scale?: number }) {
  return <span className={`den-rock ${kind}`} style={{ transform: `scale(${scale})` }} aria-hidden="true" />;
}

export default function DoThachCard({ c, p }: { c: Character; p: Progress }) {
  const open = denOpen();
  const [sel, setSel] = useState<string | null>(null);
  const [grind, setGrind] = useState(0);        // 0–1 tiến độ mài viên đang chọn
  const [holding, setHolding] = useState(false);
  const [last, setLast] = useState<{ out: RockOutcome; powder?: boolean; counter: CounterId } | null>(null);
  const rock = p.rocks.find((r) => r.uid === sel) ?? null;
  const why = grindBlock(c, p);

  const finish = (mode: "song" | "mai") => {
    if (!rock) return;
    let res: ReturnType<typeof openRock> | null = null;
    updateProgress((cc, pp) => { res = openRock(cc, pp, rock.uid, mode); return res.progress; });
    const r = res as ReturnType<typeof openRock> | null;
    if (r?.out) setLast({ out: r.out, powder: r.powder, counter: rock.counter });
    setSel(null); setGrind(0); setHolding(false);
  };

  // giữ nút để mài: viên đá nhỏ dần; thả tay thì dừng (chưa tốn gì)
  const t0 = useRef(0);
  useEffect(() => {
    if (!holding) return;
    t0.current = performance.now() - grind * GRIND_MS;
    let raf = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0.current) / GRIND_MS);
      setGrind(k);
      if (k >= 1) { finish("mai"); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [holding]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="card den">
      {open && <FirstScene c={c} p={p} id="do-thach" />}
      <h4>Sòng đổ thạch <HelpTip id="do-thach" /></h4>

      {open ? (
        <div className="den-counters">
          {DEN_COUNTERS.map((k) => {
            const block = buyBlock(p, k.id);
            return (
              <button key={k.id} type="button" className="den-counter" disabled={!!block} title={block ?? undefined}
                onClick={() => confirmSpend(k.price, `Mua một khối đá ở ${k.name}`, () => { updateProgress((_c, pp) => buyRock(pp, k.id)); setLast(null); })}>
                <Rock kind={k.id} />
                <span className="den-cname">{k.name}</span>
                <span className="den-price">◆{k.price}</span>
              </button>
            );
          })}
        </div>
      ) : <p className="small muted">Sòng đã theo thương đoàn đi. Đá đã mua vẫn tự mài được.</p>}

      {p.denOffer && (
        <div className="den-offer">
          <GoodThumb kind="gu" id={p.denOffer.gu} />
          <span className="small"><b>{GU_GAME[p.denOffer.gu]?.name}</b> — chủ quán trả <b>◆{p.denOffer.price}</b></span>
          <div className="row-gap">
            <button className="btn btn-sm btn-primary" onClick={() => updateProgress((_c, pp) => acceptOffer(pp))}>Bán</button>
            <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => keepOffer(pp))}>Giữ</button>
          </div>
        </div>
      )}

      {last && !p.denOffer && (
        <div className={`den-result ${last.out.kind}`} role="status">
          {last.out.kind === "gu" ? <><GoodThumb kind="gu" id={last.out.gu} /><span>Cổ sống! <b>{GU_GAME[last.out.gu]?.name}</b></span></>
            : last.out.kind === "dead" ? <><Rock kind={last.counter} scale={0.6} /><span>Cổ chết</span></>
            : <><Rock kind={last.counter} scale={0.6} /><span>Đá đặc</span></>}
          {last.powder && <span className="small muted"> · +1 bột Tử Kim Thạch</span>}
        </div>
      )}

      {p.rocks.length > 0 && <>
        <div className="row-between"><span className="small">Đá của ta</span><Stat icon="scale" label="Số viên chưa mở">{p.rocks.length}/{DEN_MAX_ROCKS}</Stat></div>
        <div className="den-mine">
          {p.rocks.map((r) => (
            <button key={r.uid} type="button" className={`den-pick ${sel === r.uid ? "on" : ""}`} aria-label={`${COUNTER_BY_ID[r.counter].name} chưa mở`}
              disabled={!!p.denOffer} onClick={() => { setSel(sel === r.uid ? null : r.uid); setGrind(0); }}>
              <Rock kind={r.counter} scale={sel === r.uid ? 1 - grind * 0.75 : 1} />
            </button>
          ))}
        </div>
        {rock && (
          <div className="den-work">
            <div
              className={`den-stage${holding ? " is-holding" : ""}${why ? " is-disabled" : ""}`}
              role={why ? undefined : "button"}
              tabIndex={why ? undefined : 0}
              aria-label={why ?? `Nhấn giữ vào viên đá để tự mài, tốn ${grindCost(c, p)} chân nguyên`}
              onPointerDown={(e) => {
                if (why) return;
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sự kiện giả */ }
                setHolding(true);
              }}
              onPointerUp={() => setHolding(false)}
              onPointerCancel={() => setHolding(false)}
              onKeyDown={(e) => { if (!why && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setHolding(true); } }}
              onKeyUp={() => setHolding(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="den-orb">
                <svg className="hold-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
                  {!why && grind === 0 && !holding && (
                    <>
                      <circle cx="50" cy="50" r="42" className="shrine-pulse" />
                      <circle cx="50" cy="50" r="42" className="shrine-guide" />
                    </>
                  )}
                  {(holding || grind > 0) && (
                    <>
                      <circle cx="50" cy="50" r="42" className="shrine-track" />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className="shrine-prog"
                        strokeDasharray={2 * Math.PI * 42}
                        strokeDashoffset={2 * Math.PI * 42 * (1 - grind)}
                        transform="rotate(-90 50 50)"
                      />
                    </>
                  )}
                </svg>
                <Rock kind={rock.counter} scale={1.45 * (1 - grind * 0.65)} />
              </div>
              <div className={why ? "clan-cap" : "shrine-hint"}>
                {!why && <span className="shrine-hint-dot" aria-hidden="true" />}
                <span>
                  {why ? why : holding || grind > 0 ? `Đang mài… ${Math.round(grind * 100)}%` : `Nhấn giữ vào viên đá để tự mài · −${grindCost(c, p)} chân nguyên`}
                </span>
              </div>
            </div>
            {open && (
              <button className="btn btn-sm btn-block" disabled={holding} onClick={() => finish("song")}>
                Nhờ sòng mở (miễn phí)
              </button>
            )}
          </div>
        )}
      </>}
    </div>
  );
}
