import { useEffect, useRef, useState } from "react";
import type { RecipeDef } from "../../data/guGame";
import { GU_GAME } from "../../data/guGame";
import { FUSION_MAX } from "../../data/guGame";
import { fusionRate, performFusion } from "../../game/guSystem";
import { updateProgress } from "../../game/gameStore";

/**
 * Mini game hợp luyện (nguyên tác: giữ trạng thái hợp nhất, liên tục ném nguyên thạch vào luồng sáng;
 * trạng thái vỡ thì ánh sáng tắt, Cổ tản ra).
 * Kim chạy qua lại trên thanh; bấm "Ném nguyên thạch" khi kim nằm trong vùng sáng.
 * Cần HITS lần trúng; trượt MAX_MISS lần → quang tắt (thất bại). Độ chính xác quyết định tỉ lệ, trần 90%.
 */
const HITS = 5;
const MAX_MISS = 3;

type Phase = "ready" | "play" | "result";

export default function FusionGame({ recipe, onClose }: { recipe: RecipeDef; onClose: () => void }) {
  const result = GU_GAME[recipe.result];
  const [phase, setPhase] = useState<Phase>("ready");
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [zone, setZone] = useState({ at: 0.5, width: 0.22 });
  const [pos, setPos] = useState(0);
  const [flash, setFlash] = useState<"hit" | "miss" | null>(null);
  const [outcome, setOutcome] = useState<{ success: boolean; message: string; rate: number } | null>(null);
  const raf = useRef(0);
  const t0 = useRef(0);
  const speed = 0.9 + hits * 0.25 + (result.rank - 1) * 0.35; // vòng / giây

  useEffect(() => {
    if (phase !== "play") return;
    const loop = (t: number) => {
      if (!t0.current) t0.current = t;
      const x = ((t - t0.current) / 1000) * speed;
      setPos(Math.abs(((x % 2) + 2) % 2 - 1)); // 0→1→0
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [phase, speed]);

  const finish = (h: number, m: number) => {
    setPhase("result");
    const accuracy = m >= MAX_MISS ? 0 : h / (HITS + m);
    const rate = fusionRate(result.rank, accuracy, recipe.rate);
    let res = { success: false, message: "" };
    updateProgress((_c, pp) => {
      const r = performFusion(pp, recipe, rate);
      res = r;
      return r.progress;
    });
    setOutcome({ ...res, rate });
  };

  const throwStone = () => {
    if (phase !== "play") return;
    const inZone = Math.abs(pos - zone.at) <= zone.width / 2;
    setFlash(inZone ? "hit" : "miss");
    setTimeout(() => setFlash(null), 180);
    if (inZone) {
      const h = hits + 1;
      setHits(h);
      if (h >= HITS) return finish(h, misses);
      setZone({ at: 0.15 + Math.random() * 0.7, width: Math.max(0.1, zone.width - 0.025) });
    } else {
      const m = misses + 1;
      setMisses(m);
      if (m >= MAX_MISS) finish(hits, m);
    }
  };

  const accuracy = hits / (HITS + misses || 1);
  return (
    <div className="modal-backdrop" onClick={phase === "play" ? undefined : onClose}>
      <div className="modal fusion" onClick={(e) => e.stopPropagation()}>
        <h3>Hợp luyện {result.name}</h3>
        {phase === "ready" && (
          <>
            <p className="small">
              Ý niệm đã nhập vào các Cổ nguyên liệu. Kim chạy trên luồng sáng — bấm <b>Ném nguyên thạch</b> khi kim nằm trong vùng sáng.
              Cần {HITS} lần trúng; trượt {MAX_MISS} lần thì quang tắt, Cổ tản ra (thất bại).
            </p>
            <p className="small muted">Tỉ lệ thành công = độ chính xác × tỉ lệ gốc theo chuyển, tối đa {Math.round(FUSION_MAX * 100)}%.
              Nguyên thạch và vật liệu bị tiêu hao dù thành hay bại.</p>
            <button className="btn btn-primary btn-block" onClick={() => { t0.current = 0; setPhase("play"); }}>Bắt đầu</button>
          </>
        )}
        {phase !== "ready" && (
          <>
            <div className={`fusion-track ${flash ?? ""}`} onClick={throwStone}>
              <div className="fusion-zone" style={{ left: `${(zone.at - zone.width / 2) * 100}%`, width: `${zone.width * 100}%` }} />
              <div className="fusion-needle" style={{ left: `${pos * 100}%` }} />
            </div>
            <div className="row-between small">
              <span>Trúng {hits}/{HITS}</span>
              <span>Trượt {misses}/{MAX_MISS}</span>
              <span>Tỉ lệ hiện tại {Math.round(fusionRate(result.rank, accuracy, recipe.rate) * 100)}%</span>
            </div>
          </>
        )}
        {phase === "play" && <button className="btn btn-primary btn-block fusion-throw" onClick={throwStone}>◆ Ném nguyên thạch</button>}
        {phase === "result" && outcome && (
          <>
            <p className={`fusion-result ${outcome.success ? "ok" : "fail"}`}>{outcome.success ? "Thành công!" : "Thất bại"}</p>
            <p className="small center">Tỉ lệ cuối: {Math.round(outcome.rate * 100)}%. {outcome.message}</p>
            <button className="btn btn-block" onClick={onClose}>Đóng</button>
          </>
        )}
      </div>
    </div>
  );
}
