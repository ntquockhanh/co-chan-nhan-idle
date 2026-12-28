/**
 * Màn tu luyện: nhân vật đang chơi ngồi xếp bằng (dáng "ngoi" của bộ chuẩn, data/fightArt.ts), không khiếu nằm giữa hai bàn tay.
 * Lúc bế quan, nền giấy mở ra thành nguyên hải bên trong không khiếu (INNER_FRAG).
 * Không khiếu:
 * - Chân nguyên gợn sóng như mặt biển; màu theo chuyển, đậm dần theo tiểu cảnh giới.
 * - Vách không khiếu đổi theo tiểu cảnh giới: quang bích / thủy bích / thạch bích / tinh bích.
 * - Khi bế quan: làn chân nguyên chảy quanh không khiếu, sóng dâng nhanh hơn.
 * - Khi xung kích đại cảnh giới: vết nứt hiện dần theo tiến độ.
 */
import { ESSENCE_LUSTER, essenceShade } from "../../data/realms";
import { PAPER } from "../../art/ink";
import type { Gender } from "../../game/types";
import { INNER_FRAG, SEA_FRAG, rgb01 } from "../../art/guShaders";
import { SIT_HANDS, fightArt } from "../../data/fightArt";
import { useFx } from "../../game/fxLevel";
import ShaderPane from "../ShaderPane";

interface Props {
  gender?: Gender;
  accent?: string;
  rank: number;
  stage: number;
  fill: number;         // 0..1 chân nguyên / TOÀN BỘ không khiếu
  limit?: number;       // 0..1 mức tối đa theo tư chất (vạch đứt)
  cultivating: boolean;
  crack: number;        // 0..1 tiến độ xung kích (0 nếu chưa ở đỉnh phong)
  onToggle?: () => void;
  canStart?: boolean;
}

// khung vẽ và chỗ dựng không khiếu trong khung; lúc vẽ thì dời cả cụm vào giữa hai bàn tay
const ART = 810;
const AX = 405, AY = 534, AR = 34;
const K = AR / 46; // hệ số so với thiết kế gốc (bán kính 46)
/** Vệt mực mở / khép chậm hơn các số khác: chừng 1,5 giây */
const OPEN_PACE = 2;

/**
 * Chiều cao mực nước (0..1 đường kính) sao cho DIỆN TÍCH phần ngập trong hình tròn = `area` (0..1).
 * Nhờ vậy "ngập 44%" là đúng 44% diện tích không khiếu.
 */
function heightForArea(area: number) {
  const a = Math.max(0, Math.min(1, area));
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2, d = 1 - 2 * t;
    const seg = (Math.acos(d) - d * Math.sqrt(1 - d * d)) / Math.PI;
    if (seg < a) lo = t; else hi = t;
  }
  return (lo + hi) / 2;
}

/** Đường sóng sin lặp lại, rộng hơn không khiếu để trượt ngang không lộ mép */
function wave(y: number, amp: number, len: number) {
  let d = `M${AX - AR - len * 2} ${y}`;
  for (let x = AX - AR - len * 2; x < AX + AR + len * 2; x += len) {
    d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  }
  return d + ` L${AX + AR + len * 2} ${AY + AR + 10} L${AX - AR - len * 2} ${AY + AR + 10} Z`;
}

/** Vết nứt từ tâm ra vách (toạ độ thiết kế quanh tâm 0,0 với bán kính 46) */
const CRACKS = [
  "M0 0 l-14 -10 l-6 -14 l-12 -8",
  "M0 0 l16 -6 l10 -16 l14 -4",
  "M0 0 l8 16 l-4 14 l10 10",
  "M0 0 l-12 12 l-16 2 l-6 12",
  "M0 0 l20 8 l8 14",
  "M0 0 l-4 -18 l6 -14",
];

export default function MeditationView({ rank, stage, fill, limit = 1, cultivating, crack, onToggle, canStart = true }: Props) {
  const color = essenceShade(rank, stage);
  const luster = ESSENCE_LUSTER[rank - 1] ?? "#ffffff";
  const level = AY + AR - 2 * AR * heightForArea(fill);
  const limitY = AY + AR - 2 * AR * heightForArea(limit);
  const limitHalf = Math.sqrt(Math.max(0, AR * AR - (limitY - AY) ** 2)) - 3;
  const id = "med";
  const speed = cultivating ? 1 : 2.2;
  const waveLen = 52 * K;
  const interactive = !!onToggle && (cultivating || canStart);
  const fx = useFx(), rich = fx !== "tat", sharp = fx === "nhe" ? 0.7 : 1.25; // nền mờ ảo nên không cần nét bằng màn hình
  const sit = fightArt("ngoi"), inner = { uOpen: cultivating ? 1 : 0, uStage: stage, uColor: rgb01(color), uLuster: rgb01(luster) };

  return (
    <div
      className={`meditation${cultivating ? " is-cultivating" : ""}${interactive ? " is-action" : ""}`} style={{ ["--ess" as string]: color }}
      role={interactive ? "button" : "img"}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive
        ? (cultivating ? "Đang bế quan tu luyện — chạm để xuất quan nghỉ ngơi" : "Chạm vào hình để bế quan tu luyện")
        : `Cổ Sư ngồi xếp bằng tĩnh tâm, không khiếu chứa ${Math.round(fill * 100)}% chân nguyên`}
      onClick={interactive ? onToggle : undefined}
      onKeyDown={interactive ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); } } : undefined}
    >
      <span className="med-inner">
        {rich && <ShaderPane className="med-inner-gl" frag={INNER_FRAG} tex={sit} follow={OPEN_PACE} maxDpr={sharp} instant={["uStage"]} uniforms={{ ...inner, uSpan: 2, uFront: 0 }} />}
      </span>
      <img className="med-sit" src={sit} alt="" draggable={false} />
      {rich && <ShaderPane className="med-front-gl" frag={INNER_FRAG} follow={OPEN_PACE} maxDpr={sharp} uniforms={{ ...inner, uSpan: 1.4, uFront: 1 }} />}
      <svg className="meditation-overlay" viewBox={`0 0 ${ART} ${ART}`} aria-hidden="true">
        <defs>
          <filter id={`${id}-rough`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`${id}-glow`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity=".75" />
          </linearGradient>
          <clipPath id={`${id}-aperture`}>
            <circle cx={AX} cy={AY} r={AR - 3} />
          </clipPath>
        </defs>

        <g transform={`translate(${(SIT_HANDS.x * ART) / 100 - AX} ${(SIT_HANDS.y * ART) / 100 - AY})`}>
        {/* quầng chân nguyên toả ra đan điền */}
        <circle cx={AX} cy={AY} r={AR + 16} fill={color} opacity={cultivating ? 0.55 : 0.28} filter={`url(#${id}-glow)`} />

        {/* vòng gợi ý chạm để bế quan khi đang chưa tu luyện */}
        {!cultivating && interactive && (
          <g className="med-guide-ring">
            <circle cx={AX} cy={AY} r={AR + 24} className="shrine-pulse" />
            <circle cx={AX} cy={AY} r={AR + 24} className="shrine-guide" />
          </g>
        )}

        {/* làn chân nguyên xoay quanh khi bế quan */}
        {cultivating && (
          <g className="flow" style={{ transformOrigin: `${AX}px ${AY}px` }}>
            <circle cx={AX} cy={AY} r={AR + 18} fill="none" stroke={color} strokeWidth="5" strokeDasharray={`${60 * K} ${420 * K}`} strokeLinecap="round" opacity=".85" />
            <circle cx={AX} cy={AY} r={AR + 18} fill="none" stroke={luster} strokeWidth="2.5" strokeDasharray={`${26 * K} ${460 * K}`} strokeDashoffset={-220 * K} strokeLinecap="round" opacity=".85" />
          </g>
        )}
        {cultivating && (
          <g className="flow-rev" style={{ transformOrigin: `${AX}px ${AY}px` }}>
            <circle cx={AX} cy={AY} r={AR + 32} fill="none" stroke={color} strokeWidth="3" strokeDasharray={`${90 * K} ${500 * K}`} strokeLinecap="round" opacity=".5" />
          </g>
        )}

        {/* lòng không khiếu (che quả cầu trong tranh) */}
        <circle cx={AX} cy={AY} r={AR} fill="#13110f" />

        <g clipPath={`url(#${id}-aperture)`}>
          <g className="wave wave-back" style={{ animationDuration: `${4.6 * speed}s`, ["--shift" as string]: `${40 * K}px` }}>
            <path d={wave(level + 3 * K, 5 * K, 40 * K)} fill={color} opacity=".55" />
          </g>
          <g className="wave" style={{ animationDuration: `${3 * speed}s`, ["--shift" as string]: `${-waveLen}px` }}>
            <path d={wave(level, 6 * K, waveLen)} fill={`url(#${id}-sea)`} />
            <path d={wave(level, 6 * K, waveLen).split(" L")[0]} fill="none" stroke={luster} strokeWidth={1.6 * K} opacity=".75" />
          </g>
          {fill > 0.08 && [0, 1, 2, 3].map((i) => (
            <circle key={i} className="glint" cx={AX - 24 * K + i * 16 * K} cy={Math.min(AY + AR - 8 * K, level + 12 * K + (i % 2) * 10 * K)} r={1.8 * K}
              fill={luster} style={{ animationDelay: `${i * 0.7}s` }} />
          ))}
        </g>

        {/* vạch mức tối đa theo tư chất */}
        {limit < 0.995 && (
          <line className="limit-line" x1={AX - limitHalf} x2={AX + limitHalf} y1={limitY} y2={limitY}
            stroke="#fffaf0" strokeWidth={1.4 * K} strokeDasharray={`${5 * K} ${4 * K}`} opacity=".7" />
        )}

        <Wall stage={stage} color={color} luster={luster} id={id} />

        {crack > 0 && (
          <g stroke={PAPER} strokeWidth={1.6 * K} fill="none" strokeLinecap="round" strokeLinejoin="round"
            transform={`translate(${AX} ${AY}) scale(${K})`}>
            {CRACKS.slice(0, Math.max(1, Math.ceil(crack * CRACKS.length))).map((d, i) => (
              <path key={i} d={d} opacity={Math.min(1, crack * 1.4)} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        )}
        </g>
      </svg>
      {/* nhìn vào trong không khiếu: nguyên hải dâng theo chân nguyên, vách theo tiểu cảnh giới */}
      {rich && (
        <span className="med-sea">
          <ShaderPane className="med-sea-gl" frag={SEA_FRAG} instant={["uStage"]} uniforms={{
            uLevel: heightForArea(fill), uLimit: heightForArea(limit), uAct: cultivating ? 1 : 0, uCrack: crack, uStage: stage, uColor: rgb01(color), uLuster: rgb01(luster),
          }} />
          <small>Nguyên hải</small>
        </span>
      )}
    </div>
  );
}

function Wall({ stage, color, luster, id }: { stage: number; color: string; luster: string; id: string }) {
  if (stage === 0) {
    return (
      <g>
        <circle cx={AX} cy={AY} r={AR} fill="none" stroke="#fff6d8" strokeWidth={6 * K} opacity=".55" filter={`url(#${id}-glow)`} />
        <circle cx={AX} cy={AY} r={AR} fill="none" stroke="#fffbe9" strokeWidth={2 * K} />
      </g>
    );
  }
  if (stage === 1) {
    return (
      <g>
        <circle cx={AX} cy={AY} r={AR} fill="none" stroke="#9cc7e0" strokeWidth={5 * K} opacity=".7" />
        <circle className="ripple" cx={AX} cy={AY} r={AR} fill="none" stroke="#e8f4fb" strokeWidth={1.6 * K} strokeDasharray={`${10 * K} ${7 * K}`} />
      </g>
    );
  }
  if (stage === 2) {
    return <circle cx={AX} cy={AY} r={AR + 1} fill="none" stroke="#6f6a62" strokeWidth={8 * K} filter={`url(#${id}-rough)`} />;
  }
  const pts = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `${AX + Math.cos(a) * (AR + 1)},${AY + Math.sin(a) * (AR + 1)}`;
  }).join(" ");
  return (
    <g>
      <polygon points={pts} fill="none" stroke="#dfe8f0" strokeWidth={5 * K} opacity=".85" />
      <polygon points={pts} fill="none" stroke={luster} strokeWidth={1.2 * K} />
      {[0, 3, 6, 9].map((i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} className="glint" cx={AX + Math.cos(a) * (AR + 1)} cy={AY + Math.sin(a) * (AR + 1)} r={2.4 * K} fill="#ffffff" style={{ animationDelay: `${i * 0.25}s` }} />;
      })}
      <circle cx={AX} cy={AY} r={AR + 4 * K} fill="none" stroke={color} strokeWidth={K} opacity=".5" />
    </g>
  );
}
