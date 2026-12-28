/**
 * Hoạt ảnh luyện hóa Cổ tự động: nhân vật đang chơi ngẩng đầu dang tay (thế "tu" của bộ dáng chuẩn),
 * con Cổ lơ lửng trên đầu, dòng chân nguyên chảy từ hai lòng bàn tay lên Cổ,
 * vòng tiến độ quanh Cổ, Cổ giãy theo ý chí còn lại. Xong: Cổ loé sáng, ấn 成 rồi thu vào không khiếu.
 */
import { useEffect, useRef, useState } from "react";
import type { Progress } from "../../game/types";
import { defOf } from "../../game/guSystem";
import { ESSENCE_COLORS, ESSENCE_LUSTER } from "../../data/realms";
import { guArtSrcs } from "../../data/art";
import { fx, toDataUri } from "../../art/ink";
import CodexArt from "./CodexArt";
import type { GuGameDef } from "../../data/guGame";
import type { Gender } from "../../game/types";
import { REFINE_FRAG, rgb01 } from "../../art/guShaders";
import { useFx } from "../../game/fxLevel";
import ShaderPane from "../ShaderPane";
import PoseImg, { BODY_AT, onBody } from "./PoseImg";

/** Người cao bằng phần này của khung vuông; con Cổ ở trên đầu; hai lòng bàn tay (% khung vuông). RefineSim dùng chung */
export const REFINE_K = 0.62, GU_X = 50, GU_Y = 21;
export const PALMS = [onBody(BODY_AT.tu.palmL, REFINE_K), onBody(BODY_AT.tu.palmR, REFINE_K)];
const SPARKS = 14;

export default function RefineStage({ p }: { p: Progress; gender: Gender }) {
  const target = p.activity === "luyen-hoa" ? p.gu.find((g) => g.uid === p.refiningUid && !g.refined) : undefined;
  const rich = useFx() !== "tat";
  const [done, setDone] = useState<GuGameDef | null>(null);
  const prev = useRef<string | null>(p.refiningUid);

  useEffect(() => {
    const was = prev.current;
    prev.current = p.refiningUid;
    if (!was || was === p.refiningUid) return;
    const g = p.gu.find((x) => x.uid === was);
    if (g?.refined) {
      setDone(defOf(g));
      const t = window.setTimeout(() => setDone(null), 3000);
      return () => clearTimeout(t);
    }
  }, [p.refiningUid, p.gu]);

  if (!target && !done) return null;
  const def = target ? defOf(target) : done!;
  const progress = target ? 1 - target.will / target.willMax : 1;
  const resist = target ? target.will / target.willMax : 0;
  const color = ESSENCE_COLORS[def.rank - 1] ?? "#3f8f6a";
  const R = 15, C = 2 * Math.PI * R;

  return (
    <div className={`refine-stage has-art ${done ? "is-done" : ""}`} aria-label={`Đang luyện hóa ${def.name}`}>
      <PoseImg pose="tu" k={REFINE_K} />
      <div className="refine-glow" style={{ left: `${GU_X}%`, top: `${GU_Y}%`, background: color }} />

      {/* chân nguyên của mình (màu theo chuyển của mình) quấn lấy Cổ, ý chí Cổ đẩy ra */}
      {rich && <ShaderPane className="refine-gl" frag={REFINE_FRAG} uniforms={{
        uAt: [GU_X / 100, GU_Y / 100], uUnit: 0.15, uDone: progress, uWill: resist, uPour: done ? 0 : 0.6, uWarn: 0, uWin: done ? 1 : 0,
        uColor: rgb01(ESSENCE_COLORS[p.rank - 1] ?? ESSENCE_COLORS[0]), uLuster: rgb01(ESSENCE_LUSTER[p.rank - 1] ?? "#ffffff"),
      }} />}

      {/* dòng chân nguyên chảy từ hai lòng bàn tay lên con Cổ */}
      {!done && Array.from({ length: SPARKS }, (_, i) => {
        const palm = PALMS[i % 2], fromX = palm.x + ((i % 3) - 1) * 1.5, fromY = palm.y - ((i * 5) % 9) * 0.6;
        return (
          <i key={i} className="refine-spark" style={{
            left: `${fromX}%`, top: `${fromY}%`, background: color,
            ["--dx" as string]: `${GU_X - fromX}cqw`, ["--dy" as string]: `${GU_Y - fromY}cqw`,
            animationDelay: `${(i * 0.21) % 1.8}s`, animationDuration: `${1.3 + (i % 4) * 0.2}s`,
          }} />
        );
      })}

      <div className={`refine-gu ${done ? "absorb" : ""}`} style={{ left: `${GU_X}%`, top: `${GU_Y}%`, ["--shake" as string]: `${(resist * 4).toFixed(1)}px` }}>
        <svg className="refine-ring" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r={R} fill="none" stroke="rgba(43,38,30,.22)" strokeWidth="2.4" />
          <circle cx="18" cy="18" r={R} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round"
            strokeDasharray={`${C * progress} ${C}`} transform="rotate(-90 18 18)" />
        </svg>
        <div className="refine-gu-art">
          <CodexArt src={guArtSrcs(def.id, def.path)} alt={def.name} color={color} animated noGlyph />
        </div>
      </div>

      {done && <div className="refine-burst" style={{ left: `${GU_X}%`, top: `${GU_Y}%`, ["--c" as string]: color }} />}
      {done && <img className="refine-seal" src={toDataUri(fx.seal("成"))} alt="" />}

      <div className="refine-caption">
        {done ? <><b>Luyện hóa thành công</b><span>{def.name}</span></>
          : <><b>Luyện hóa {def.name}</b><span>Ý chí còn {Math.round(resist * 100)}%</span></>}
      </div>
    </div>
  );
}
