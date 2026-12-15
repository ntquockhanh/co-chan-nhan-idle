/**
 * Ô cảnh dọc vẽ bằng code cho màn lên đường (dùng khi chưa có ảnh nền dọc Antigravity, art-jobs/DN-*):
 * đường mòn chạy từ đáy lên đỉnh ở giữa, hai bên là cảnh theo loại vùng (icon vùng). Ô lặp liền mép trên–dưới
 * (đường vào đáy và ra đỉnh cùng ở x = 200, cảnh hai bên không chạm mép trên / dưới).
 */
import type { ZoneIconKind } from "../data/zoneLinks";
import { INK, toDataUri } from "./ink";

export const TILE_W = 400, TILE_H = 600;

/** Bộ cảnh mỗi loại vùng: màu nền giấy, màu đường, cảnh vật hai bên */
type Prop = "tree" | "bamboo" | "rock" | "peak" | "reed" | "dune" | "snow" | "wave" | "bone" | "hut" | "pillar" | "palm" | "grass" | "stal";
const SET: Record<ZoneIconKind, { bg: string; road: string; props: Prop[] }> = {
  trai: { bg: "#efe6d0", road: "#d9c9a3", props: ["hut", "grass", "tree"] },
  thanh: { bg: "#eee4cc", road: "#d6c59e", props: ["hut", "tree", "grass"] },
  truc: { bg: "#e9e6d2", road: "#d4c8a4", props: ["bamboo", "bamboo", "grass"] },
  rung: { bg: "#e5e3cf", road: "#cfc29d", props: ["tree", "tree", "grass"] },
  thac: { bg: "#e6e6da", road: "#cdc3a3", props: ["rock", "wave", "tree"] },
  nui: { bg: "#ebe5d4", road: "#d2c4a2", props: ["rock", "peak", "tree"] },
  hang: { bg: "#d8d2c2", road: "#b9ab8c", props: ["stal", "rock", "rock"] },
  coc: { bg: "#e6e0cd", road: "#cbbd9b", props: ["peak", "rock", "grass"] },
  "phe-tich": { bg: "#e9e0c9", road: "#d0c09a", props: ["pillar", "bone", "rock"] },
  dam: { bg: "#e1e1d0", road: "#c4b993", props: ["reed", "wave", "tree"] },
  co: { bg: "#ece6cf", road: "#d6c8a0", props: ["grass", "grass", "tree"] },
  nuoc: { bg: "#e3e6e0", road: "#d8ccab", props: ["wave", "rock", "reed"] },
  cat: { bg: "#efe4c6", road: "#e0cf9f", props: ["dune", "dune", "bone"] },
  tuyet: { bg: "#f2f1ec", road: "#dcd8cc", props: ["snow", "peak", "rock"] },
  doc: { bg: "#ece5cf", road: "#d6c7a0", props: ["grass", "rock", "tree"] },
  thach: { bg: "#dad4c4", road: "#bdae8f", props: ["stal", "pillar", "rock"] },
  duong: { bg: "#ece5d0", road: "#d6c7a0", props: ["tree", "rock", "grass"] },
  loi: { bg: "#ecebe6", road: "#d4d0c3", props: ["snow", "peak", "rock"] },
  cot: { bg: "#ede8dc", road: "#d8cfb8", props: ["bone", "bone", "rock"] },
  leu: { bg: "#ede4c9", road: "#d7c69c", props: ["hut", "grass", "grass"] },
  cua: { bg: "#e6dfcb", road: "#cdbf9c", props: ["pillar", "rock", "tree"] },
  lua: { bg: "#e7dccb", road: "#c8b391", props: ["rock", "peak", "bone"] },
  ruong: { bg: "#e9e7cf", road: "#d3c59e", props: ["grass", "reed", "hut"] },
  mo: { bg: "#e5dccb", road: "#c9b896", props: ["rock", "rock", "peak"] },
  thang: { bg: "#ebe6d6", road: "#d4c7a6", props: ["rock", "tree", "peak"] },
  ho: { bg: "#e4e7df", road: "#d6cba9", props: ["wave", "reed", "tree"] },
  dao: { bg: "#e2e6e0", road: "#d6cba8", props: ["wave", "rock", "palm"] },
  dai: { bg: "#e5e6df", road: "#d4c9a8", props: ["rock", "wave", "pillar"] },
  "oc-dao": { bg: "#eee4c4", road: "#dfcd9c", props: ["palm", "dune", "grass"] },
  thon: { bg: "#eee3c5", road: "#dccb9c", props: ["hut", "dune", "palm"] },
  tuong: { bg: "#ede2c4", road: "#dccb9b", props: ["pillar", "dune", "bone"] },
};

/** Hình cảnh vật nét mực, gốc toạ độ ở chân (x, y), cỡ s */
function prop(kind: Prop, x: number, y: number, s: number): string {
  const g = (d: string, extra = "") => `<path d="${d}" ${extra}/>`;
  switch (kind) {
    case "tree": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M0 0 V-34", `stroke="${INK}" stroke-width="3"`)}${g("M-16 -22 Q0 -60 16 -22 Z", `fill="${INK}" fill-opacity=".55"`)}${g("M-11 -36 Q0 -66 11 -36 Z", `fill="${INK}" fill-opacity=".7"`)}</g>`;
    case "bamboo": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" fill="none">${g("M-6 0 V-90 M4 0 V-110 M12 0 V-80", `stroke-width="3"`)}${g("M-9 -30 h6 M-9 -60 h6 M1 -40 h6 M1 -75 h6 M9 -50 h6", `stroke-width="2"`)}${g("M4 -95 q14 -6 22 2 M-6 -70 q-14 -6 -20 4 M12 -60 q12 -4 18 4", `stroke-width="2.4"`)}</g>`;
    case "rock": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-22 0 Q-24 -18 -8 -24 Q8 -30 20 -14 Q26 -4 22 0 Z", `fill="${INK}" fill-opacity=".42" stroke="${INK}" stroke-width="2"`)}${g("M-6 -20 L-2 -8", `stroke="${INK}" stroke-width="1.5"`)}</g>`;
    case "peak": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-40 0 L-8 -70 L6 -46 L16 -58 L44 0 Z", `fill="${INK}" fill-opacity=".28" stroke="${INK}" stroke-width="2"`)}${g("M-8 -70 L-14 -40 M16 -58 L12 -36", `stroke="${INK}" stroke-width="1.4"`)}</g>`;
    case "reed": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="1.8" fill="none">${g("M-8 0 q-2 -20 -6 -36 M0 0 V-42 M8 0 q2 -18 8 -32")}${g("M-14 -36 l-1 -8 M0 -42 l0 -9 M16 -32 l2 -8", `stroke-width="4"`)}</g>`;
    case "dune": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-50 0 Q-10 -34 40 -6 Q46 -2 50 0 Z", `fill="#c9a96b" fill-opacity=".45"`)}${g("M-50 0 Q-10 -34 40 -6", `stroke="${INK}" stroke-width="1.5" fill="none" opacity=".6"`)}</g>`;
    case "snow": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-36 0 L-6 -56 L30 0 Z", `fill="#fff" stroke="${INK}" stroke-width="2"`)}${g("M-16 -38 L-6 -56 L4 -40 L-2 -44 Z", `fill="${INK}" fill-opacity=".5"`)}</g>`;
    case "wave": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#5f7380" stroke-width="2" fill="none" opacity=".7">${g("M-34 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0")}${g("M-26 -10 q8 -6 16 0 q8 6 16 0 q8 -6 16 0")}</g>`;
    case "bone": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="3" fill="#f3ecdb">${g("M-14 -4 L14 -12")}<circle cx="-16" cy="-3" r="3.5"/><circle cx="16" cy="-13" r="3.5"/></g>`;
    case "hut": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-26 -24 Q0 -46 26 -24", `stroke="${INK}" stroke-width="3" fill="none"`)}${g("M-20 -24 V0 H20 V-24", `fill="${INK}" fill-opacity=".25" stroke="${INK}" stroke-width="2"`)}${g("M-4 0 V-12 H4 V0 Z", `fill="${INK}"`)}</g>`;
    case "pillar": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-8 0 V-50 L-4 -56 L0 -50 V0 Z M8 0 V-34 L12 -40 L14 -34 V0 Z", `fill="${INK}" fill-opacity=".45" stroke="${INK}" stroke-width="1.6"`)}</g>`;
    case "palm": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" fill="none">${g("M0 0 Q4 -30 -2 -60", `stroke-width="3"`)}${g("M-2 -60 q-18 -6 -28 6 M-2 -60 q16 -10 30 0 M-2 -60 q-8 -14 -22 -14 M-2 -60 q10 -16 24 -14", `stroke-width="2.4"`)}</g>`;
    case "grass": return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".7">${g("M-10 0 l-4 -14 M-6 0 l0 -16 M-2 0 l4 -12 M6 0 l-2 -14 M10 0 l4 -12")}</g>`;
    case "stal": return `<g transform="translate(${x} ${y}) scale(${s})">${g("M-10 0 L-4 -60 L2 0 Z M6 0 L10 -36 L16 0 Z", `fill="${INK}" fill-opacity=".5"`)}</g>`;
  }
}

/** Số giả ngẫu nhiên ổn định theo chuỗi (để ô cảnh mỗi vùng luôn như nhau) */
function seeded(key: string) {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
}

/** Ô cảnh dọc (data URI) của một vùng */
export function pathTile(kind: ZoneIconKind, key: string): string {
  const set = SET[kind] ?? SET.duong;
  const r = seeded(key);
  // đường mòn uốn khúc: vào đáy x=200, ra đỉnh x=200
  const a = 165 + r() * 20, b = 215 + r() * 20; // uốn nhẹ để nhân vật luôn đứng trên đường
  const road = `M200 ${TILE_H} C${a} ${TILE_H * 0.78} ${a} ${TILE_H * 0.6} 200 ${TILE_H * 0.5} S${b} ${TILE_H * 0.22} 200 0`;
  const props: string[] = [];
  // cảnh hai bên, chừa mép trên / dưới 50px để lặp không bị cắt
  for (let i = 0; i < 9; i++) {
    const left = i % 2 === 0;
    const x = left ? 20 + r() * 90 : 290 + r() * 90;
    const y = 90 + r() * (TILE_H - 150);
    props.push(prop(set.props[Math.floor(r() * set.props.length)], x, y, 0.8 + r() * 0.7));
  }
  // vài vệt mực loang trên nền
  const blots = Array.from({ length: 5 }, () => `<ellipse cx="${(r() * 400).toFixed(0)}" cy="${(60 + r() * 480).toFixed(0)}" rx="${(30 + r() * 60).toFixed(0)}" ry="${(8 + r() * 14).toFixed(0)}" fill="${INK}" opacity=".05"/>`).join("");
  return toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}" viewBox="0 0 ${TILE_W} ${TILE_H}">
<rect width="${TILE_W}" height="${TILE_H}" fill="${set.bg}"/>${blots}
<path d="${road}" stroke="${set.road}" stroke-width="84" fill="none" stroke-linecap="round"/>
<path d="${road}" stroke="${INK}" stroke-width="88" fill="none" opacity=".08"/>
<path d="${road}" stroke="${INK}" stroke-width="1.4" fill="none" stroke-dasharray="3 14" opacity=".35"/>
${props.join("")}</svg>`);
}
