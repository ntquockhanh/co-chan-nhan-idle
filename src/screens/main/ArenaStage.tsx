/**
 * Võ đài ở sân đấu võ: nền tranh, vòng phấn và hai người đứng đấu bằng các thế của bộ dáng chuẩn, hiệu ứng nét mực (art/arenaFx.ts).
 * Chỉ vẽ theo thế và chỗ đứng được đưa vào; nhịp của một hiệp Giờ võ nằm ở `useBout`.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArenaFx } from "../../art/arenaFx";
import { rgb01 } from "../../art/guShaders";
import { RING_START, type Stance } from "../../data/arena";
import { ARENA_BG, BOXER_POSES, STANCE_POSE, boxerArt, boxerFace, type Boxer, type BoxerPose } from "../../data/arenaArt";
import { FIGHT_FRAME } from "../../data/fightArt";
import { playBattleSfx, warmBattleSfx } from "../../combat/battleSfx";
import { enterArena } from "../../combat/fightMusic";
import { resolveStance } from "../../game/arena";
import { useFx } from "../../game/fxLevel";
import type { ArenaState } from "../../game/types";

/** Chỗ đứng khi còn cách mép 0, 1, 2, 3 bước: % bề ngang tính từ giữa sân. 0 là đã ra ngoài vòng phấn */
const SPOT = [38.5, 28.5, 21.5, 14.5];
/** Vòng phấn: nửa bề ngang (% sân); vạch phấn chia bước nằm giữa hai chỗ đứng liền nhau */
const RING_X = 35;
const MARKS = [18, 25];
/** Nhịp một hiệp (ms): lao vào ra thế → người thua bật lùi → về thủ thế */
const DASH_MS = 230, PUSH_MS = 640;
/** Lúc áp sát, trục thân mỗi người cách chỗ chạm ngần này chiều cao người (cao người = nửa chiều cao sân, --av-h) */
const REACH = 0.27;
/** Tiếng reo của học viên đứng xem và chỗ hiện (% sân) */
const SHOUTS = ["Hay!", "Đẩy đi!", "Ồ!", "Cố lên!", "Giỏi!"];
const CROWD = [[17, 47], [32, 44], [69, 45], [84, 47]];

export interface Side { boxer: Boxer; name: string; pose: BoxerPose; left: string; info?: ReactNode }
type Match = NonNullable<ArenaState["match"]>;
type Beat = "" | "ra" | "lui";
/** Một lần chạm để vẽ hiệu ứng: thế và chỗ đứng trước / sau của [ta, địch], chỗ chạm (% sân) */
export interface Clash { round: number; beat: Beat; stances: [Stance, Stance]; push: [number, number]; from: [number, number]; to: [number, number]; mid: number }

const spot = (side: 0 | 1, left: number) => 50 + (side ? 1 : -1) * SPOT[left];

/** Diễn một hiệp Giờ võ: nhận trận đang có, trả về thế và chỗ đứng của hai bên lúc này */
export function useBout(m: Match | null) {
  const me = m?.me ?? RING_START, them = m?.them ?? RING_START, round = m?.round ?? 0;
  const [st, setSt] = useState<{ beat: Beat; from: [number, number]; at: [number, number] }>({ beat: "", from: [me, them], at: [me, them] });
  const seen = useRef(round);
  const push: [number, number] = [0, 0];
  if (m?.last) { const d = resolveStance(m.last[0], m.last[1]); push[0] = d.me; push[1] = d.them; }
  useEffect(warmBattleSfx, []);
  const fighting = !!m && !m.result;
  useEffect(() => (fighting ? enterArena() : undefined), [fighting]); // nhạc sân đấu trong lúc đánh
  useEffect(() => {
    const fresh = round > 0 && round !== seen.current;
    seen.current = round;
    if (!fresh) { setSt({ beat: "", from: [me, them], at: [me, them] }); return; }
    setSt((o) => ({ beat: "ra", from: o.at, at: o.at }));
    const hit = setTimeout(() => { setSt((o) => ({ beat: "lui", from: o.from, at: [me, them] })); playBattleSfx(push[0] || push[1] ? "impact" : "shield"); }, DASH_MS);
    const rest = setTimeout(() => { setSt((o) => ({ beat: "", from: o.at, at: o.at })); if (m?.result === "win" || m?.result === "lose") playBattleSfx(m.result === "win" ? "victory" : "defeat"); }, DASH_MS + PUSH_MS);
    return () => { clearTimeout(hit); clearTimeout(rest); };
  }, [round, me, them]); // eslint-disable-line react-hooks/exhaustive-deps

  const { beat, from, at } = st, mid = (spot(0, from[0]) + spot(1, from[1])) / 2, over = !!m?.result && !beat;
  const side = (i: 0 | 1) => {
    const s = m?.last?.[i], won = m?.result === (i ? "lose" : "win"), close = beat === "ra" || (beat === "lui" && !push[i]);
    const pose: BoxerPose = beat && s ? (beat === "lui" && push[i] ? "trung" : STANCE_POSE[s]) : over && m?.result !== "draw" ? (won ? "troi" : "trung") : "thu";
    return { pose, left: close ? `calc(${mid}% + var(--av-h) * ${i ? REACH : -REACH})` : `${spot(i, at[i])}%` };
  };
  const clash: Clash | undefined = m?.last ? { round, beat, stances: m.last, push, from: [spot(0, from[0]), spot(1, from[1])], to: [spot(0, at[0]), spot(1, at[1])], mid } : undefined;
  return { beat, at, over, clash, me: side(0), them: side(1), winner: over && m?.result !== "draw" ? (m?.result === "win" ? 0 : 1) as 0 | 1 : null };
}

/** Tải sẵn mọi thế của hai người để đổi thế không chớp; trả về chiều cao gốc của từng hình (mỗi thế một khung cao thấp khác nhau) */
function useHeights(srcs: string[]) {
  const [h, setH] = useState<Record<string, number>>({});
  const key = srcs.join();
  useEffect(() => {
    let on = true;
    for (const s of srcs) { const im = new Image(); im.onload = () => { if (on) setH((o) => ({ ...o, [s]: im.naturalHeight })); }; im.src = s; }
    return () => { on = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return h;
}

export default function ArenaStage({ me, foe, ring, danger, clash, winner = null, aura, opening, center, children }: {
  me: Side; foe: Side | null;
  /** vẽ vòng phấn và vạch bước */ ring?: boolean;
  /** bên nào còn một bước là ra khỏi vòng thì nửa vòng bên ấy đỏ lên */ danger?: [boolean, boolean];
  clash?: Clash;
  /** 0 ta, 1 địch: hào quang sau lưng và giấy đỏ tung */ winner?: 0 | 1 | null;
  /** màu chân nguyên bốc lên quanh hai người (khảo hạch, dùng Cổ) */ aura?: string;
  /** vừa vào vòng: chữ khai trận */ opening?: boolean;
  center?: ReactNode; children?: ReactNode;
}) {
  const level = useFx(), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<ArenaFx | null>(null);
  const heights = useHeights([me, foe].flatMap((s) => (s ? BOXER_POSES.map((p) => boxerArt(s.boxer, p)) : [])));
  const beat = clash?.beat ?? "", hard = !!clash && (clash.push[0] > 0 || clash.push[1] > 0);

  useEffect(() => {
    if (level === "tat") return;
    const f = (fx.current = new ArenaFx(canvas.current!, level === "nhe"));
    return () => { f.stop(); fx.current = null; };
  }, [level]);
  const px = (pct: number) => (canvas.current!.clientWidth * pct) / 100;
  useEffect(() => {
    const f = fx.current;
    if (!f || !clash || !beat) return;
    const x = px(clash.mid), reach = canvas.current!.clientHeight * 0.5 * REACH;
    if (beat === "ra") { f.strike(clash.stances[0], x - reach, 1); f.strike(clash.stances[1], x + reach, -1); return; }
    f.clash(x, hard, Math.max(...clash.push));
    if (clash.push[0]) f.slide(x - reach, px(clash.to[0]));
    if (clash.push[1]) f.slide(x + reach, px(clash.to[1]));
  }, [beat, clash?.round]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (winner === 0) fx.current?.cheer(px(50)); }, [winner]);
  useEffect(() => {
    if (!aura || level === "tat") return;
    const c = rgb01(aura).map((v) => Math.round(v * 255)) as [number, number, number];
    const puff = () => { if (!document.hidden) for (const s of [me, foe]) if (s) fx.current?.essence(px(parseFloat(s.left)), c); };
    puff();
    const t = setInterval(puff, 380);
    return () => clearInterval(t);
  }, [aura, level, me.left, foe?.left]); // eslint-disable-line react-hooks/exhaustive-deps

  const fig = (s: Side, i: 0 | 1) => {
    const src = boxerArt(s.boxer, s.pose);
    return (
      <div key={`${i}-${s.name}`} className={`av-fig ${i ? "foe" : "me"}${i && !s.boxer.look ? " is-kin" : ""}${beat === "lui" && clash!.push[i] ? " is-pushed" : ""}`} style={{ left: s.left }}>
        {winner === i && <i className="av-rays" />}
        {aura && <i className="av-aura" style={{ ["--ac" as string]: aura }} />}
        <i className="av-shadow" />
        <img src={src} alt="" draggable={false} style={{ height: `calc(var(--av-h) * ${((heights[src] ?? 439) / 439) * FIGHT_FRAME})` }} />
      </div>
    );
  };
  const plate = (s: Side, side: "me" | "foe") => (
    <div key={`p-${side}-${s.name}`} className={`av-plate ${side}${side === "foe" && !s.boxer.look ? " is-kin" : ""}`}>
      <img src={boxerFace(s.boxer)} alt="" draggable={false} />
      <div><b>{s.name}</b>{s.info}</div>
    </div>
  );
  return (
    <div className={`av-stage fx-${level} is-${beat || "thu"}${beat === "lui" && hard ? " is-hit" : ""}`}>
      <div className="av-cam" aria-hidden="true">
        <img className="av-bg" src={ARENA_BG} alt="" draggable={false} />
        <i className="av-light" />
        {beat === "lui" && [0, 1].map((k) => { const n = (clash!.round * 3 + k * 2) % CROWD.length; return <span key={`${clash!.round}-${k}`} className="av-shout" style={{ left: `${CROWD[n][0]}%`, top: `${CROWD[n][1]}%`, animationDelay: `${k * 0.12}s` }}>{SHOUTS[(clash!.round + k * 3) % SHOUTS.length]}</span>; })}
        {ring && (
          <svg className="av-ring" viewBox="0 0 100 100" preserveAspectRatio="none">
            <ellipse className="under" cx="50" cy="52" rx={RING_X} ry="46" />
            <ellipse cx="50" cy="50" rx={RING_X} ry="46" />
            {MARKS.flatMap((x) => [-1, 1].map((d) => <path key={x * d} className="mark" d={`M${50 + d * x} 34 q${d * 2.4} 16 0 32`} />))}
            {danger?.[0] && <path className="danger" d={`M50 4 A${RING_X} 46 0 0 0 50 96`} />}
            {danger?.[1] && <path className="danger" d={`M50 4 A${RING_X} 46 0 0 1 50 96`} />}
            {beat === "lui" && [0, 1].map((i) => clash!.push[i] > 0 && [42, 58].map((y) => <path key={`${clash!.round}-${i}-${y}`} className="skid" d={`M${clash!.mid + (i ? 4 : -4)} ${y} L${clash!.to[i]} ${y}`} />))}
          </svg>
        )}
        {foe && fig(foe, 1)}
        {fig(me, 0)}
        <canvas ref={canvas} className="av-fx" />
        <span className="av-leaves">{Array.from({ length: 6 }, (_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</span>
        {opening && <span className="av-go">Đấu!</span>}
      </div>
      <div className="av-hud">
        {plate(me, "me")}
        <div className="av-center">{center}</div>
        {foe ? plate(foe, "foe") : <span />}
      </div>
      {children}
    </div>
  );
}

/** Số bước còn cách mép vòng, vẽ bằng chấm */
export function Steps({ n }: { n: number }) {
  return (
    <span className={`av-steps${n <= 1 ? " low" : ""}`} role="img" aria-label={`Còn cách mép ${n} bước`}>
      {Array.from({ length: RING_START }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}
    </span>
  );
}
