/**
 * Hoạt ảnh luyện hóa Cổ: Cổ Sư ngồi thiền (tranh tu-luyen.jpg), con Cổ lơ lửng trên lòng bàn tay,
 * dòng chân nguyên chảy từ thân người vào Cổ, vòng tiến độ quanh Cổ, Cổ giãy (càng nhiều ý chí càng giãy mạnh).
 * Xong: Cổ loé sáng, ấn 成 rồi thu vào không khiếu.
 * Thay tranh: đổi ART/AX/AY như MeditationView; ảnh hiệu ứng riêng (luyen-*.png) có thể gắn vào REFINE_ART.
 */
import { useEffect, useRef, useState } from "react";
import artUrl from "../../assets/art/tu-luyen.jpg";
import type { Progress } from "../../game/types";
import { defOf } from "../../game/guSystem";
import { ESSENCE_COLORS } from "../../data/realms";
import { guArtSrcs } from "../../data/art";
import { fx, toDataUri } from "../../art/ink";
import CodexArt from "./CodexArt";
import type { GuGameDef } from "../../data/guGame";
import type { Gender } from "../../game/types";
import { CHAR_ART, MEDITATE_PALM } from "../../data/charArt";
import { ensoUri } from "../../art/ui";

// vị trí trên tranh (đơn vị: % khung vuông), khớp MeditationView (ART 810, quả cầu 405,578)
const OLD = { palmX: 50, palmY: 71.4, guY: 56 };
// ảnh NV-03: cao 86% khung, đáy cách 3%, căn giữa (ảnh 399×520)
const FIG_H = 0.86, FIG_B = 0.03, FIG_W = FIG_H * 399 / 520;
const NEW = {
  palmX: ((1 - FIG_W) / 2 + MEDITATE_PALM.x * FIG_W) * 100,
  palmY: (1 - FIG_B - FIG_H + MEDITATE_PALM.y * FIG_H) * 100,
};
const SPARKS = 14;

export default function RefineStage({ p, gender }: { p: Progress; gender: Gender }) {
  const target = p.activity === "luyen-hoa" ? p.gu.find((g) => g.uid === p.refiningUid && !g.refined) : undefined;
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
  const med = CHAR_ART[gender]?.meditate;
  const PALM_X = med ? NEW.palmX : OLD.palmX;
  const PALM_Y = med ? NEW.palmY : OLD.palmY;
  const GU_Y = med ? NEW.palmY - 15 : OLD.guY;

  return (
    <div className={`refine-stage ${done ? "is-done" : ""} ${med ? "has-fig" : ""}`} aria-label={`Đang luyện hóa ${def.name}`}>
      {med ? <>
        <img className="refine-enso" src={ensoUri()} alt="" draggable={false} />
        <img className="refine-fig" src={med.src} alt="" draggable={false}
          style={{ height: `${FIG_H * 100}%`, bottom: `${FIG_B * 100}%` }} />
      </> : <img className="refine-art" src={artUrl} alt="" draggable={false} />}
      <div className="refine-glow" style={{ left: `${PALM_X}%`, top: `${PALM_Y}%`, background: color }} />

      {/* dòng chân nguyên: từ ngực / hai vai chảy về Cổ */}
      {!done && Array.from({ length: SPARKS }, (_, i) => {
        const fromX = 50 + (i % 2 ? -1 : 1) * (8 + (i * 7) % 18);
        const fromY = 44 + ((i * 13) % 22);
        return (
          <i key={i} className="refine-spark" style={{
            left: `${fromX}%`, top: `${fromY}%`, background: color,
            ["--dx" as string]: `${PALM_X - fromX}cqw`, ["--dy" as string]: `${GU_Y - fromY}cqw`,
            animationDelay: `${(i * 0.23) % 2}s`, animationDuration: `${1.6 + (i % 4) * 0.25}s`,
          }} />
        );
      })}

      <div className={`refine-gu ${done ? "absorb" : ""}`} style={{ left: `${PALM_X}%`, top: `${GU_Y}%`, ["--shake" as string]: `${(resist * 4).toFixed(1)}px` }}>
        <svg className="refine-ring" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r={R} fill="none" stroke="rgba(255,248,232,.35)" strokeWidth="2.4" />
          <circle cx="18" cy="18" r={R} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round"
            strokeDasharray={`${C * progress} ${C}`} transform="rotate(-90 18 18)" />
        </svg>
        <div className="refine-gu-art">
          <CodexArt src={guArtSrcs(def.id)} alt={def.name} glyph={def.name.split(" ")[0]} color={color} />
        </div>
      </div>

      {done && <div className="refine-burst" style={{ left: `${PALM_X}%`, top: `${GU_Y}%`, ["--c" as string]: color }} />}
      {done && <img className="refine-seal" src={toDataUri(fx.seal("成"))} alt="" />}

      <div className="refine-caption">
        {done ? <><b>Luyện hóa thành công</b><span>{def.name}</span></>
          : <><b>Luyện hóa {def.name}</b><span>Ý chí còn {Math.round(resist * 100)}%</span></>}
      </div>
    </div>
  );
}
