/**
 * Bộ art thủy mặc tạm thời — vẽ hoàn toàn bằng SVG (tự sáng tác, không dùng tài nguyên ngoài).
 *
 * Mỗi nhân vật được TÁCH BỘ PHẬN (đầu, thân, tay, chân…) trong cùng một khung toạ độ,
 * kèm toạ độ khớp (pivot). Đây chính là cấu trúc của Spine: sau này có art thật,
 * chỉ cần thay từng bộ phận hoặc thay cả nhân vật bằng file Spine, code combat giữ nguyên.
 */

export const PAPER = "#efe6d2";
export const INK = "#1c1a17";
export const CINNABAR = "#b8382a";

/* ───────── tiện ích ───────── */

const DEFS = `
  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="bleed" x="-15%" y="-15%" width="130%" height="130%">
    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="0.8"/>
  </filter>
  <filter id="wash" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="2.5"/>
  </filter>
  <filter id="splash" x="-30%" y="-30%" width="160%" height="160%">
    <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;

function svg(w: number, h: number, body: string, extraDefs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${DEFS}${extraDefs}</defs>${body}</svg>`;
}

export const toDataUri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;

/** Random có seed để tranh núi cố định giữa các lần mở */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* ───────── phong cảnh ───────── */

function ridge(w: number, base: number, amp: number, peaks: number, rnd: () => number) {
  const pts: [number, number][] = [];
  const step = w / peaks;
  for (let i = 0; i <= peaks; i++) {
    const x = i * step + (rnd() - 0.5) * step * 0.4;
    const y = base - amp * (0.35 + rnd() * 0.65) * (i % 2 === 0 ? 1 : 0.45);
    pts.push([Math.max(0, Math.min(w, x)), y]);
  }
  let d = `M0 ${base + 40} L${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` Q${cx} ${Math.min(y0, y1) - amp * 0.15 * rnd()} ${x1} ${y1}`;
  }
  return d + ` L${w} ${base + 40} Z`;
}

/**
 * Tranh sơn thủy: núi xa – sương – núi gần – mặt đất.
 * `variant` đổi bố cục núi; `sun` vẽ mặt trời chu sa.
 */
export function landscape(w = 800, h = 420, variant = 1, sun = true) {
  const r = seeded(variant * 97 + 13);
  const far = ridge(w, h * 0.55, h * 0.32, 7, r);
  const mid = ridge(w, h * 0.7, h * 0.28, 5, r);
  const near = ridge(w, h * 0.86, h * 0.2, 4, r);
  const birds = Array.from({ length: 4 }, () => {
    const x = w * (0.25 + r() * 0.4), y = h * (0.12 + r() * 0.15), s = 4 + r() * 3;
    return `<path d="M${x - s} ${y - s * 0.4} Q${x - s * 0.4} ${y - s * 0.6} ${x} ${y} Q${x + s * 0.4} ${y - s * 0.6} ${x + s} ${y - s * 0.4}" stroke="${INK}" stroke-width="1.3" fill="none" opacity=".7"/>`;
  }).join("");
  const grass = Array.from({ length: 26 }, () => {
    const x = r() * w, y = h * 0.93 + r() * h * 0.05, hh = 6 + r() * 12, lean = (r() - 0.5) * 8;
    return `<path d="M${x} ${y} q${lean / 2} ${-hh / 2} ${lean} ${-hh}" stroke="${INK}" stroke-width="1.4" fill="none" opacity=".55"/>`;
  }).join("");
  const grads = `
    <linearGradient id="gFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".32"/><stop offset=".55" stop-color="${INK}" stop-opacity=".06"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient>
    <linearGradient id="gMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".62"/><stop offset=".6" stop-color="${INK}" stop-opacity=".12"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient>
    <linearGradient id="gNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".9"/><stop offset=".7" stop-color="${INK}" stop-opacity=".35"/><stop offset="1" stop-color="${INK}" stop-opacity=".2"/></linearGradient>
    <linearGradient id="gGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity=".18"/><stop offset="1" stop-color="${INK}" stop-opacity=".02"/></linearGradient>`;
  return svg(w, h, `
    ${sun ? `<circle cx="${w * 0.8}" cy="${h * 0.2}" r="${h * 0.075}" fill="${CINNABAR}" opacity=".78" filter="url(#bleed)"/>` : ""}
    ${birds}
    <path d="${far}" fill="url(#gFar)" filter="url(#wash)"/>
    <ellipse cx="${w * 0.3}" cy="${h * 0.6}" rx="${w * 0.35}" ry="${h * 0.05}" fill="${PAPER}" opacity=".7" filter="url(#wash)"/>
    <path d="${mid}" fill="url(#gMid)" filter="url(#bleed)"/>
    <ellipse cx="${w * 0.7}" cy="${h * 0.75}" rx="${w * 0.4}" ry="${h * 0.05}" fill="${PAPER}" opacity=".75" filter="url(#wash)"/>
    <path d="${near}" fill="url(#gNear)" filter="url(#rough)"/>
    <rect x="0" y="${h * 0.9}" width="${w}" height="${h * 0.1}" fill="url(#gGround)" filter="url(#wash)"/>
    ${grass}`, grads);
}

/* ───────── nhân vật Cổ Sư (nhìn sang phải) ───────── */

export const FIGURE_FRAME = { w: 160, h: 220 };

const robeGrad = (id: string, top: string, bottom: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

export function figureParts(gender: "nam" | "nu", accent: string) {
  const { w, h } = FIGURE_FRAME;
  const body = svg(w, h, `
    <g filter="url(#rough)">
      <path d="M80 60 C92 60 100 66 102 76 L108 140 C112 170 120 196 126 212 L34 214 C28 205 40 186 46 160 L56 80 C58 68 68 60 80 60 Z" fill="url(#robe)"/>
      <path d="M57 108 L104 106 L105 117 L56 119 Z" fill="${accent}"/>
      <path d="M62 118 Q55 142 60 166" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M74 64 L81 82 L89 64" stroke="${PAPER}" stroke-width="2" fill="none" opacity=".9"/>
    <path d="M70 124 Q64 168 50 206 M90 124 Q95 168 108 206 M80 126 Q80 170 79 210" stroke="${PAPER}" stroke-width="1.2" fill="none" opacity=".45"/>`,
    robeGrad("robe", "#2b2824", "#5d5850"));

  const hairTop = `<path d="M68 47 C66 31 78 26 89 29 C98 32 99 41 97 45 C91 38 80 38 72 50 Z" fill="${INK}"/>`;
  const hair = gender === "nam"
    ? `${hairTop}<circle cx="80" cy="25" r="7" fill="${INK}"/><path d="M68 25 L94 21" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/><path d="M69 47 Q65 56 72 61" fill="${INK}" stroke="${INK}" stroke-width="3"/>`
    : `<path d="M71 40 C58 62 56 96 46 128 C64 106 72 82 78 56 Z" fill="${INK}"/>${hairTop}<circle cx="84" cy="26" r="6" fill="${INK}"/><circle cx="74" cy="28" r="5" fill="${INK}"/><path d="M86 22 L98 14" stroke="${accent}" stroke-width="2" stroke-linecap="round"/><circle cx="98" cy="14" r="2.4" fill="${CINNABAR}"/>`;
  const head = svg(w, h, `
    <g filter="url(#rough)">
      <circle cx="83" cy="45" r="13" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/>
      ${hair}
    </g>
    <path d="M87 44 L92 43" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`);

  const sleeve = (dx: number, fill: string) => `
    <g filter="url(#rough)" transform="translate(${dx} 0)">
      <path d="M88 72 C102 74 108 90 110 110 C112 126 116 136 121 143 L98 147 C96 132 92 116 86 100 Z" fill="${fill}"/>
      <path d="M98 147 L121 143" stroke="${PAPER}" stroke-width="1.6" opacity=".7"/>
      <ellipse cx="112" cy="148" rx="5" ry="4" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>
    </g>`;
  const armFront = svg(w, h, sleeve(0, "url(#sleeveF)"), robeGrad("sleeveF", "#24211e", "#4a463f"));
  const armBack = svg(w, h, sleeve(-24, "#6e685e"));
  return { body, head, armFront, armBack };
}

/* ───────── yêu thú (nhìn sang trái) ───────── */

export type BeastKind = "wolf" | "boar" | "thunder-wolf";
export const BEAST_FRAME = { w: 240, h: 150 };

export function beastParts(kind: BeastKind, tone = "#3a3631", accent = "#5b5fc7") {
  const { w, h } = BEAST_FRAME;
  const boar = kind === "boar";
  const thunder = kind === "thunder-wolf";
  const fur = `<path d="M100 62 q10 -6 20 -2 M130 56 q10 -6 20 -1 M160 60 q8 -5 16 0" stroke="${PAPER}" stroke-width="1.2" fill="none" opacity=".55"/>`;
  const bodyPath = boar
    ? "M60 80 C68 44 168 40 196 64 C210 80 205 104 188 108 C150 115 96 115 72 107 C58 101 54 90 60 80 Z"
    : "M70 72 C90 50 160 48 190 62 C205 70 206 90 196 98 C170 104 110 104 84 98 C70 94 64 84 70 72 Z";
  const body = svg(w, h, `
    <g filter="url(#rough)"><path d="${bodyPath}" fill="url(#beastG)"/></g>${fur}
    ${thunder ? `<path d="M110 66 l10 10 -8 2 12 12 M150 62 l8 9 -7 2 10 10" stroke="${accent}" stroke-width="2.4" fill="none" filter="url(#bleed)"/>` : ""}`,
    robeGrad("beastG", tone, "#6b655b"));

  const headPath = boar
    ? `<path d="M76 72 C62 60 42 62 26 74 L20 86 C22 93 34 95 44 92 C58 97 72 92 80 84 Z" fill="${tone}"/><path d="M60 64 L62 50 L70 64 Z" fill="${tone}"/><path d="M30 88 Q22 76 32 69" stroke="${PAPER}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
    : `<path d="M82 72 C72 52 58 46 42 50 L22 58 C17 62 19 67 26 67 L40 69 C44 77 52 85 62 87 C72 87 84 81 82 72 Z" fill="${tone}"/><path d="M58 51 L63 34 L71 51 Z" fill="${tone}"/><path d="M26 66 L38 70" stroke="${PAPER}" stroke-width="1.3" opacity=".7"/>`;
  const crown = thunder
    ? `<path d="M48 44 L54 30 L58 40 L64 24 L68 38 L76 28 L74 46" stroke="${accent}" stroke-width="3" fill="none" stroke-linejoin="round" filter="url(#bleed)"/>`
    : "";
  const head = svg(w, h, `<g filter="url(#rough)">${headPath}</g>${crown}<circle cx="${boar ? 46 : 44}" cy="${boar ? 76 : 58}" r="2.4" fill="${CINNABAR}"/>`);

  const legs = (pairs: [number, number][], len: number) => svg(w, h, `<g filter="url(#rough)" fill="${tone}">${pairs
    .map(([x, y]) => `<path d="M${x - 6} ${y} C${x - 7} ${y + len * 0.35} ${x - 2} ${y + len * 0.5} ${x - 4} ${y + len * 0.7} L${x - 6} ${y + len} L${x + 2} ${y + len + 1} L${x + 1} ${y + len * 0.72} C${x + 4} ${y + len * 0.5} ${x + 5} ${y + len * 0.3} ${x + 5} ${y} Z"/>`).join("")}</g>`);
  const legLen = boar ? 28 : 38;
  const legsFront = legs([[86, 94], [98, 96]], legLen);
  const legsBack = legs([[178, 92], [190, 92]], legLen);

  const tail = svg(w, h, boar
    ? `<path d="M196 76 q12 -6 10 4 q-2 8 -8 2" stroke="${tone}" stroke-width="3" fill="none" filter="url(#rough)"/>`
    : `<g filter="url(#rough)"><path d="M196 70 C214 58 232 64 238 80 C226 73 214 76 200 85 Z" fill="${tone}"/></g>`);
  return { body, head, legsFront, legsBack, tail };
}

/* ───────── hiệu ứng ───────── */

export const fx = {
  /** Nguyệt Nhận: trăng lưỡi liềm màu chàm nhạt */
  moonBlade: (color = "#7f88c4") => svg(120, 64, `<path d="M8 54 Q60 -14 112 54 Q60 20 8 54 Z" fill="${color}" filter="url(#bleed)" opacity=".95"/><path d="M20 50 Q60 4 100 50" stroke="${PAPER}" stroke-width="1.5" fill="none" opacity=".6"/>`),
  /** vết mực bắn khi trúng đòn */
  inkSplash: () => svg(130, 130, `<g filter="url(#splash)" fill="${INK}"><circle cx="65" cy="65" r="26"/><circle cx="96" cy="52" r="9"/><circle cx="38" cy="88" r="7"/><circle cx="100" cy="92" r="5"/><circle cx="30" cy="40" r="4"/></g>`),
  /** nét chém bút lông */
  slash: () => svg(170, 60, `<path d="M6 42 C52 18 114 12 164 22 C114 26 52 34 6 46 Z" fill="${INK}" filter="url(#bleed)"/>`),
  /** ấn đỏ (dùng cho thắng/thua) */
  seal: (char: string) => svg(90, 90, `<rect x="8" y="8" width="74" height="74" rx="6" fill="${CINNABAR}" filter="url(#rough)"/><rect x="14" y="14" width="62" height="62" rx="3" fill="none" stroke="${PAPER}" stroke-width="2" opacity=".85"/><text x="45" y="60" text-anchor="middle" font-family="'Noto Serif SC','Songti SC','SimSun',serif" font-size="40" font-weight="700" fill="${PAPER}">${char}</text>`),
};
