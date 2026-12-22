import { memo } from "react";
import { TERRAIN } from "../../data/hexTerrain";
import { HEX, HEX_R, hexCost, type HexGrid } from "../../game/hexMap";

/** Lưới chỉ hiện quanh nhân vật trong ngần này px tranh (người chơi chốt 2026-12-22: hiện quanh nhân vật) */
const GRID_NEAR = HEX * 3.1;
/** Sáu góc một ô đứng, thu vào một chút cho hai ô kề không dính nét */
const corners = (x: number, y: number, r = HEX_R - 0.7) =>
  Array.from({ length: 6 }, (_, k) => `${(x + r * Math.sin((k * Math.PI) / 3)).toFixed(1)},${(y - r * Math.cos((k * Math.PI) / 3)).toFixed(1)}`).join(" ");
/** Vạch hướng thú bắt đầu từ mép hình thú, không cắt ngang con thú */
const edge = (a: [number, number], b: [number, number]) => [a[0] + (b[0] - a[0]) * 0.24, a[1] + (b[1] - a[1]) * 0.24];

interface Props {
  g: HexGrid; me: number; mult: number;
  /** ô mỗi con thú dữ sắp bước tới */
  threats: { from: number; to: number }[];
  picked: number | null;
}

/** Lớp ô lục giác, vẽ theo toạ độ tranh nên đi theo phép phóng của bản đồ: ô kề (kèm thể lực), cầu / bến, hướng thú dữ */
export default memo(function HexLayer({ g, me, mult, threats, picked }: Props) {
  const [mx, my] = g.at[me], near = ([x, y]: [number, number]) => Math.hypot(x - mx, y - my) <= GRID_NEAR, step = new Set(g.next[me]);
  return (
    <svg className="wmap-hex" width={1} height={1} aria-hidden="true">
      {g.at.map((q, n) => (near(q) && g.terrain[n] !== "vuc" ? <polygon key={n} points={corners(...q)} className={`t-${g.terrain[n]}${step.has(n) ? " is-step" : ""}${n === me ? " is-me" : ""}`} /> : null))}
      {g.bridges.filter(near).map(([x, y]) => <g key={`${x}`} className="hex-bridge" transform={`translate(${x},${y})`}><path d="M-6-2.5H6M-6 2.5H6M-3.5-2.5V2.5M0-2.5V2.5M3.5-2.5V2.5" /></g>)}
      {[...step].map((n) => <text key={n} x={g.at[n][0]} y={g.at[n][1] + HEX_R * 0.72} className="hex-cost"><title>{TERRAIN[g.terrain[n]].name}</title>{hexCost(g, n, mult)}</text>)}
      {picked !== null && <polygon points={corners(...g.at[picked])} className="is-picked" />}
      {threats.map((t, i) => <g key={i} className="hex-threat"><polygon points={corners(...g.at[t.to])} /><path d={`M${edge(g.at[t.from], g.at[t.to])}L${g.at[t.to]}`} /></g>)}
    </svg>
  );
});
