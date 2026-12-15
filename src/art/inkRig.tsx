/**
 * Nhân vật tách mảnh, động bằng code (người chơi chốt 2026-12-15): đầu, thân áo, hai tay (cánh + cẳng, có khuỷu),
 * hai chân (đùi + cẳng, có gối). Mỗi mảnh xoay quanh khớp; động tác viết bằng CSS keyframes (`.rig` trong styles.css).
 *  - view "back": quay lưng đi lên (màn lên đường dọc); "side": nhìn nghiêng sang phải (trận đấu).
 *  - pose: tên động tác, CSS đọc qua `data-pose`.
 * Nét vẽ: thủy mặc đen xám, mép nét tơi (bộ lọc nhiễu), điểm màu duy nhất là dải buộc tóc + đai lưng đỏ (kiểu 1).
 * Có ảnh mảnh vẽ tay (data/rigArt.ts, từ art-jobs/NV-RIG-*) thì ghép ảnh theo khớp thay cho nét vẽ; động tác CSS dùng chung.
 */
import { useId } from "react";
import { RIG_ART, type RigPart, type RigSet } from "../data/rigArt";

export type RigView = "back" | "side";
export type RigPose = "idle" | "walk" | "alert" | "hurt" | "climb" | "wade" | "brace" | "grope" | "atk" | "cast" | "hit" | "dodge" | "flee" | "down" | "win";

const INK = "#17150f";
const WASH = "#6f695d";
const RED = "#b3261e";

/** Một chi hai đốt: `upper` quay quanh `j0`, `lower` (lồng bên trong) quay quanh `j1` */
function Limb({ cls, j0, j1, end, w, tone }: { cls: string; j0: [number, number]; j1: [number, number]; end: [number, number]; w: number; tone: string }) {
  return (
    <g className={`rig-${cls}`} style={{ transformOrigin: `${j0[0]}px ${j0[1]}px` }}>
      <path d={`M${j0[0]} ${j0[1]} L${j1[0]} ${j1[1]}`} stroke={tone} strokeWidth={w} strokeLinecap="round" />
      <g className={`rig-${cls}-lo`} style={{ transformOrigin: `${j1[0]}px ${j1[1]}px` }}>
        <path d={`M${j1[0]} ${j1[1]} L${end[0]} ${end[1]}`} stroke={tone} strokeWidth={w * 0.82} strokeLinecap="round" />
        <circle cx={end[0]} cy={end[1]} r={w * 0.42} fill={tone} />
      </g>
    </g>
  );
}

export default function InkRig({ view, pose, className = "" }: { view: RigView; pose: RigPose; className?: string }) {
  const f = `rig-ink-${useId().replace(/:/g, "")}`;
  return (
    <svg className={`rig rig-${view} ${className}`} data-pose={pose} viewBox="0 0 120 160" aria-hidden="true">
      <defs>
        {/* mép nét tơi như bút lông khô */}
        <filter id={f} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" />
        </filter>
      </defs>
      <ellipse className="rig-shadow" cx="60" cy="156" rx="22" ry="3.5" fill={INK} opacity=".18" />
      {RIG_ART[view] ? <g className="rig-all"><Painted set={RIG_ART[view]!} view={view} /></g> : (
        <g className="rig-all" filter={`url(#${f})`} fill="none" strokeLinejoin="round">
          {view === "side" ? <Side /> : <Back />}
        </g>
      )}
    </svg>
  );
}

/** Nhìn nghiêng, mặt quay phải */
function Side() {
  return (
    <g className="rig-body-wrap" style={{ transformOrigin: "60px 92px" }}>
      {/* chân sau, tay sau: nhạt hơn */}
      <Limb cls="legB" j0={[57, 94]} j1={[53, 124]} end={[52, 152]} w={9} tone={WASH} />
      <Limb cls="armB" j0={[57, 50]} j1={[50, 72]} end={[56, 92]} w={7} tone={WASH} />
      <g className="rig-torso" style={{ transformOrigin: "60px 92px" }}>
        {/* thân áo giao lĩnh: mảng loang xám + nét khô */}
        <path d="M50 46 Q60 40 70 46 L74 86 Q76 104 80 116 L42 116 Q46 102 47 86 Z" fill={WASH} fillOpacity=".38" stroke={INK} strokeWidth="2.4" />
        <path d="M55 46 L64 66 L68 46" stroke={INK} strokeWidth="1.6" />
        <path d="M44 108 q8 6 14 2 M62 112 q8 4 16 0" stroke={INK} strokeWidth="1.2" opacity=".7" />
        {/* đai lưng đỏ, vạt đai bay */}
        <path d="M47 84 L74 84" stroke={RED} strokeWidth="4" strokeLinecap="round" />
        <path className="rig-sash" d="M50 85 q-8 6 -14 14" stroke={RED} strokeWidth="2.4" strokeLinecap="round" style={{ transformOrigin: "50px 85px" }} />
      </g>
      <Limb cls="legF" j0={[63, 94]} j1={[66, 124]} end={[64, 152]} w={9.5} tone={INK} />
      <g className="rig-head" style={{ transformOrigin: "61px 42px" }}>
        <path d="M61 41 L61 46" stroke={INK} strokeWidth="5" />
        <ellipse cx="63" cy="30" rx="9.5" ry="11" fill="#f3ecdb" stroke={INK} strokeWidth="2.2" />
        {/* tóc: mảng mực phủ sau đầu, búi cao */}
        <path d="M54 30 Q53 17 64 18 Q72 19 72 26 Q64 23 60 28 Q58 34 56 38 Z" fill={INK} />
        <circle cx="60" cy="16" r="4.6" fill={INK} />
        <path className="rig-ribbon" d="M57 17 q-9 2 -14 9 M57 18 q-6 5 -8 12" stroke={RED} strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: "57px 17px" }} />
      </g>
      <Limb cls="armF" j0={[63, 50]} j1={[70, 72]} end={[66, 93]} w={7.5} tone={INK} />
    </g>
  );
}

/** Quay lưng đi lên */
function Back() {
  return (
    <g className="rig-body-wrap" style={{ transformOrigin: "60px 92px" }}>
      <Limb cls="legL" j0={[53, 94]} j1={[51, 124]} end={[51, 152]} w={9.5} tone={INK} />
      <Limb cls="legR" j0={[67, 94]} j1={[69, 124]} end={[69, 152]} w={9.5} tone={INK} />
      <Limb cls="armL" j0={[47, 50]} j1={[41, 72]} end={[42, 93]} w={7.5} tone={INK} />
      <Limb cls="armR" j0={[73, 50]} j1={[79, 72]} end={[78, 93]} w={7.5} tone={INK} />
      <g className="rig-torso" style={{ transformOrigin: "60px 92px" }}>
        <path d="M46 46 Q60 40 74 46 L77 86 Q79 104 83 117 L37 117 Q41 104 43 86 Z" fill={WASH} fillOpacity=".38" stroke={INK} strokeWidth="2.4" />
        {/* đường sống lưng áo, nếp vải */}
        <path d="M60 46 L60 82 M50 96 q3 10 1 18 M70 96 q-3 10 -1 18" stroke={INK} strokeWidth="1.3" opacity=".7" />
        <path d="M43 84 L77 84" stroke={RED} strokeWidth="4" strokeLinecap="round" />
        <path className="rig-sash" d="M62 85 q4 10 2 20 M58 85 q-3 9 -1 18" stroke={RED} strokeWidth="2.2" strokeLinecap="round" style={{ transformOrigin: "60px 85px" }} />
      </g>
      <g className="rig-head" style={{ transformOrigin: "60px 42px" }}>
        <path d="M60 41 L60 46" stroke={INK} strokeWidth="6" />
        {/* sau gáy: toàn tóc */}
        <ellipse cx="60" cy="30" rx="10" ry="11" fill={INK} />
        <circle cx="60" cy="16" r="5" fill={INK} />
        <path className="rig-ribbon" d="M58 17 q-4 10 -9 16 M62 17 q4 10 8 15" stroke={RED} strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: "60px 17px" }} />
      </g>
    </g>
  );
}

/** Tỉ lệ đổi px ảnh mảnh (rigArt) → đơn vị viewBox trước khi khít khung; háng đặt ở HIP */
const PAINT_SCALE = 0.155;
const HIP: [number, number] = [60, 96];
/** Khít khung: đỉnh đầu ở HEAD_TOP, đế giày đúng mặt đất GROUND (chỗ bóng) để nhân vật không lơ lửng / lún */
const HEAD_TOP = 6, GROUND = 156;
/** Thứ tự vẽ (sau đè trước); "torso" / "head" là thân và đầu. Nghiêng: đùi trước vẽ trước thân để vạt áo che khớp háng */
const PAINT_ORDER: Record<RigView, string[]> = {
  back: ["legL", "legR", "torso", "armL", "armR", "head"],
  side: ["legB", "armB", "legF", "torso", "head", "armF"],
};

const box = (p: RigPart, at: [number, number], pt: [number, number]) => {
  const w = p.w * PAINT_SCALE, h = p.h * PAINT_SCALE;
  const x = at[0] - pt[0] * w, y = at[1] - pt[1] * h;
  return { x, y, w, h };
};

/** Góc nghỉ (độ) của từng chi, tính từ phương thẳng đứng xuống: dương = chĩa sang trái màn hình.
 *  Ảnh mảnh vẽ tay dang tay ~35°; xoay mảnh về góc này để tay buông tự nhiên. [đốt trên, đốt dưới]. Chi không có ở đây giữ nguyên góc vẽ. */
const REST: Record<RigView, Record<string, [number, number]>> = {
  back: { armL: [7, 3], armR: [-7, -3] },
  side: { armB: [2, -8], armF: [-2, -10] },
};
/** Đốt trên vẽ đè lên thân: mờ dần phần đầu (khớp cầu trên ảnh mảnh) để vai / háng tan vào áo, tỉ lệ theo chiều cao ảnh */
const FADE_TOP: Record<RigView, Record<string, number>> = { back: {}, side: { armF: 0.16 } };
/** góc (độ) của đoạn top→bot trên ảnh, cùng quy ước với REST */
const angle = (p: RigPart) => (Math.atan2(-(p.bot[0] - p.top[0]) * p.w, (p.bot[1] - p.top[1]) * p.h) * 180) / Math.PI;

/** Ảnh mảnh có mép mờ theo chiều dọc ảnh (tỉ lệ 0–1): `fin` = [trong suốt tới, rõ từ] ở đầu trên, `fout` = [bắt đầu mờ, trong suốt từ] ở đầu dưới.
 *  Đầu đốt trên mờ dần vào đầu đốt dưới (và ngược lại) → khớp cầu của hai mảnh hoà thành một chi liền, không lộ hai cục rời. */
function FadedImage({ src, x, y, w, h, fin, fout }: { src: string; x: number; y: number; w: number; h: number; fin?: [number, number]; fout?: [number, number] }) {
  const m = `rig-fade-${useId().replace(/:/g, "")}`;
  const stops: [number, string][] = [...(fin ? [[fin[0], "#000"], [fin[1], "#fff"]] as [number, string][] : [[0, "#fff"]] as [number, string][]),
    ...(fout ? [[fout[0], "#fff"], [fout[1], "#000"]] as [number, string][] : [[1, "#fff"]] as [number, string][])];
  return (
    <>
      <defs>
        <linearGradient id={`${m}g`} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([o, c], i) => <stop key={i} offset={Math.min(1, Math.max(0, o))} stopColor={c} />)}
        </linearGradient>
        <mask id={m} maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill={`url(#${m}g)`} /></mask>
      </defs>
      <image href={src} x={x} y={y} width={w} height={h} mask={`url(#${m})`} />
    </>
  );
}

/** Độ dài vùng hoà khớp (tỉ lệ chiều cao ảnh mảnh) quanh điểm khớp giữa */
const JOINT_BLEND = 0.09;

/** Chi hai đốt bằng ảnh: đốt trên quay quanh khớp gắn thân, đốt dưới (lồng trong) quay quanh khớp giữa.
 *  Lớp ngoài (`rig-<cls>`) để CSS động; lớp trong xoay tĩnh về góc nghỉ. */
function PaintedLimb({ cls, parts: [up, lo], at, rest, fade }: { cls: string; parts: [RigPart, RigPart]; at: [number, number]; rest?: [number, number]; fade?: number }) {
  const u = box(up, at, up.top);
  const mid: [number, number] = [u.x + up.bot[0] * u.w, u.y + up.bot[1] * u.h];
  const l = box(lo, mid, lo.top);
  const rUp = rest ? rest[0] - angle(up) : 0;
  const rLo = rest ? rest[1] - angle(lo) - rUp : 0;
  return (
    <g className={`rig-${cls}`} style={{ transformOrigin: `${at[0]}px ${at[1]}px` }}>
      <g transform={`rotate(${rUp.toFixed(1)} ${at[0]} ${at[1]})`}>
        <FadedImage src={up.src} x={u.x} y={u.y} w={u.w} h={u.h} fin={fade ? [fade * 0.35, fade] : undefined}
          fout={[up.bot[1] - JOINT_BLEND * 0.3, up.bot[1] + JOINT_BLEND]} />
        <g className={`rig-${cls}-lo`} style={{ transformOrigin: `${mid[0]}px ${mid[1]}px` }}>
          <g transform={`rotate(${rLo.toFixed(1)} ${mid[0]} ${mid[1]})`}>
            <FadedImage src={lo.src} x={l.x} y={l.y} w={l.w} h={l.h} fin={[lo.top[1] - JOINT_BLEND, lo.top[1] + JOINT_BLEND * 0.6]} />
          </g>
        </g>
      </g>
    </g>
  );
}

function Painted({ set, view }: { set: RigSet; view: RigView }) {
  const t = set.torso, tw = t.w * PAINT_SCALE, th = t.h * PAINT_SCALE;
  const legs = Object.keys(set.limbs).filter((k) => k.startsWith("leg")).map((k) => t.joints[k]);
  const ox = HIP[0] - (legs.reduce((s, p) => s + p[0], 0) / legs.length) * tw;
  const oy = HIP[1] - (legs.reduce((s, p) => s + p[1], 0) / legs.length) * th;
  const at = (p: [number, number]): [number, number] => [ox + p[0] * tw, oy + p[1] * th];
  const neck = at(t.joints.neck), hd = box(set.head, neck, set.head.top);
  // đế giày thấp nhất (chân chưa xoay) → co giãn + dời cả người cho đầu ở HEAD_TOP, đế ở GROUND
  const foot = Math.max(...Object.entries(set.limbs).filter(([k]) => k.startsWith("leg")).map(([k, [up, lo]]) => {
    const u = box(up, at(t.joints[k]), up.top), mid: [number, number] = [u.x + up.bot[0] * u.w, u.y + up.bot[1] * u.h];
    const l = box(lo, mid, lo.top);
    return l.y + lo.bot[1] * l.h;
  }));
  const k = (GROUND - HEAD_TOP) / (foot - hd.y);
  return (
    <g transform={`translate(${HIP[0]} ${GROUND}) scale(${k.toFixed(3)}) translate(${-HIP[0]} ${(-foot).toFixed(1)})`}>
    <g className="rig-body-wrap" style={{ transformOrigin: "60px 92px" }}>
      {PAINT_ORDER[view].map((k) =>
        k === "torso" ? (
          <g key={k} className="rig-torso" style={{ transformOrigin: `${HIP[0]}px ${HIP[1]}px` }}>
            <image href={t.src} x={ox} y={oy} width={tw} height={th} />
          </g>
        ) : k === "head" ? (
          <g key={k} className="rig-head" style={{ transformOrigin: `${neck[0]}px ${neck[1]}px` }}>
            <image href={set.head.src} x={hd.x} y={hd.y} width={hd.w} height={hd.h} />
          </g>
        ) : set.limbs[k] && <PaintedLimb key={k} cls={k} parts={set.limbs[k]} at={at(t.joints[k])} rest={REST[view][k]} fade={FADE_TOP[view][k]} />,
      )}
    </g>
    </g>
  );
}
