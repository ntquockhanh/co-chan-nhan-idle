/**
 * Không khí trên bản đồ riêng, vẽ bằng PixiJS: thời tiết từng ngọn núi (data/mapFx.ts), cây lay, nước chảy, hơi nóng, bóng mây, đêm, đom đóm.
 * Nằm DƯỚI lớp sương nên chỗ chưa mở vẫn không thấy gì. Mọi hạt tính thẳng theo giờ (không giữ trạng thái), nơi ngoài khung thì bỏ qua.
 */
import { CanvasSource, Container, Graphics, ImageSource, Mesh, MeshGeometry, Shader, Sprite, Texture } from "pixi.js";
import { HEX_TERRAIN } from "../data/hexTerrain";
import { MAP_AIR, NIGHT_ALPHA, nightOf, type AirKind } from "../data/mapFx";
import { REGION_MAP_W } from "../data/regionMaps";
import type { RegionId } from "../data/regions";
import { SOLO_MAP } from "../data/worldMap";
import type { HexGrid } from "../game/hexMap";
import { debugNight } from "../debug/debugState";

type Pt = [number, number];
/** Số giả ngẫu nhiên cố định theo (i, k) */
export const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const fract = (v: number) => v - Math.floor(v);

const paintTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h });
  draw(el.getContext("2d")!);
  return Texture.from(el, true); // không cất vào kho chung của Pixi: mỗi lần mở bản đồ vẽ bộ mới, bộ cũ phải bỏ được
};
const radial = (size: number, stops: [number, string][]) => paintTex(size, size, (g) => {
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [k, c] of stops) r.addColorStop(k, c);
  g.fillStyle = r; g.fillRect(0, 0, size, size);
});
/** Hình dùng chung, đều trắng để nhuộm màu */
export const softDot = () => radial(64, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.5)"], [1, "rgba(255,255,255,0)"]]);
const flake = () => radial(16, [[0, "#fff"], [0.5, "rgba(255,255,255,.9)"], [1, "rgba(255,255,255,0)"]]);
const streak = () => paintTex(4, 32, (g) => { const q = g.createLinearGradient(0, 0, 0, 32); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(1, "#fff"); g.fillStyle = q; g.fillRect(1, 0, 2, 32); });
const ringTex = () => paintTex(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.stroke(); });

/** Tia sét gãy khúc từ a tới b */
export function zap(g: Graphics, a: Pt, b: Pt, seed: number, jag: number, width: number, color: number, alpha = 1) {
  const n = 6, nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1;
  g.moveTo(a[0], a[1]);
  for (let i = 1; i <= n; i++) { const k = i / n, o = i === n ? 0 : (rnd(seed, i) - 0.5) * 2 * jag; g.lineTo(a[0] + (b[0] - a[0]) * k + (nx / l) * o, a[1] + (b[1] - a[1]) * k + (ny / l) * o); }
  g.stroke({ width, color, alpha });
}

/** Số hạt mỗi nơi lúc Đầy đủ; mức Nhẹ còn LITE phần (tự đặt) */
/** Bụi nước bốc ở chân thác: thấp hơn tâm thác chừng này lần bán kính */
const FOOT = 2.5;
const COUNT: Record<AirKind, number> = { "tuyet-loi": 34, cot: 34, than: 26, mua: 46, "gio-tuyet": 44, thac: 16 };
const LITE = 0.4;
/** Sét ở Tuyết Lôi sơn: mỗi khung ngần này giây có thể giáng một tia, tia sáng ngần này giây (tự đặt) */
const BOLT_SLOT = 4.5, BOLT_LIFE = 0.32;
const CLOUDS = 5, FIREFLIES = 90;

const VERT = `
in vec2 aPosition; in vec2 aUV; out vec2 vUV; out vec2 vPos;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() { vec3 p = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0); gl_Position = vec4(p.xy, 0.0, 1.0); vUV = aUV; vPos = aPosition; }`;
/** Vẽ lại tranh bản đồ có xô lệch: R = cây lay, G = hơi nóng, B = mặt nước. Chỗ khác trong suốt (để lộ tranh nền) */
const FRAG = `
precision highp float;
in vec2 vUV; in vec2 vPos; out vec4 finalColor;
uniform sampler2D uMap; uniform sampler2D uMask;
uniform vec4 uView; uniform vec2 uArt; uniform vec2 uClock; uniform vec4 uFallA; uniform vec4 uFallB;
vec3 at(vec2 off) { return texture(uMap, vUV + off / uArt).rgb; }
vec4 fall(vec4 f, float t) {
  vec2 d = vPos - f.xy; float a = (1.0 - smoothstep(0.35, 1.0, length(d / vec2(f.z * 0.6, f.z)))) * f.w;
  if (a <= 0.0) return vec4(0.0);
  float p = fract(t * 0.9), q = fract(t * 0.9 + 0.5);
  vec3 c = mix(at(vec2(0.0, -p * 7.0)), at(vec2(0.0, -q * 7.0)), abs(1.0 - 2.0 * p));
  float line = sin(vPos.x * 2.2 + sin(vPos.y * 0.35 - t * 9.0) * 0.6) * sin(vPos.y * 0.5 - t * 11.0);
  return vec4(c + 0.16 * max(line, 0.0), a);
}
void main() {
  float t = uClock.x; vec2 p = vPos, e = min(p - uView.xy, uView.xy + uView.zw - p);
  vec3 m = texture(uMask, (p - uView.xy) / uView.zw).rgb;
  vec2 off = vec2(sin(t * 1.3 + p.x * 0.07 + p.y * 0.04) + 0.5 * sin(t * 2.9 + p.x * 0.23), 0.0) * 0.8 * m.r
           + vec2(sin(p.y * 0.8 - t * 6.0), cos(p.x * 0.6 - t * 4.0)) * 0.75 * m.g
           + vec2(sin(p.y * 0.45 + t * 1.7), cos(p.x * 0.4 - t * 1.3)) * 0.7 * m.b;
  vec3 c = at(off) + m.b * smoothstep(0.8, 1.0, sin(p.x * 0.5 + sin(p.y * 0.3 + t) * 1.5 - t * 1.8)) * 0.09 + vec3(0.09, 0.03, 0.0) * m.g * (0.5 + 0.5 * sin(t * 1.6));
  float a = smoothstep(0.02, 0.3, max(m.r, max(m.g, m.b)));
  vec4 f1 = fall(uFallA, t), f2 = fall(uFallB, t);
  c = mix(mix(c, f1.rgb, f1.a), f2.rgb, f2.a); a = max(a, max(f1.a, f2.a)) * smoothstep(uClock.y, uClock.y * 2.0, min(e.x, e.y));
  finalColor = vec4(c * a, a);
}`;

interface Spot { kind: AirKind; at: Pt; r: number; box: Container; bits: Sprite[]; mist: Sprite[]; bolt: Graphics | null; flash: Sprite | null; seed: number }

export class MapAir {
  /** toạ độ tranh; bên ngoài đặt vị trí và độ phóng theo máy quay */
  box = new Container();
  private spots: Spot[] = [];
  private live: Shader | null = null;
  private dark = new Sprite(Texture.WHITE);
  private lamps: Sprite[] = []; private flies: { s: Sprite; at: Pt }[] = []; private clouds: Sprite[] = [];

  constructor(private region: RegionId, grid: HexGrid, homes: Pt[], edge: number, rich: boolean) {
    const solo = SOLO_MAP[region]!, { view } = solo, k = solo.art.w / REGION_MAP_W, W = ([x, y]: Pt): Pt => [solo.art.x + x * k, solo.art.y + y * k];
    const dot = softDot(), snow = flake(), rain = streak(), ring = ringTex(), share = rich ? 1 : LITE;
    const add = (box: Container, t: Texture, tint: number, blend: "add" | "normal" = "normal") => { const s = new Sprite(t); s.anchor.set(0.5); s.tint = tint; s.blendMode = blend; box.addChild(s); return s; };

    // bóng mây trôi, dưới mọi hạt
    if (rich) this.clouds = Array.from({ length: CLOUDS }, (_, i) => { const s = add(this.box, dot, 0x10141c); s.setSize(260 + rnd(i, 1) * 180, 110 + rnd(i, 2) * 70); s.alpha = 0.3; return s; });

    (MAP_AIR[region] ?? []).forEach((a, seed) => {
      const box = new Container(), n = Math.ceil(COUNT[a.kind] * share), kind = a.kind;
      const mist = kind === "cot" || kind === "gio-tuyet" || kind === "thac" ? Array.from({ length: kind === "thac" ? 2 : 4 }, () => add(box, dot, kind === "cot" ? 0xdfe6e2 : 0xf4f8ff)) : [];
      const bits = Array.from({ length: n }, (_, i) => {
        if (kind === "mua") return i % 4 === 3 ? add(box, ring, 0xcfe0f0) : add(box, rain, 0xc8d8ea);
        if (kind === "than") return add(box, dot, i % 3 ? 0xff7a24 : 0xffc060, "add");
        return add(box, snow, kind === "cot" ? 0xe8e4d6 : 0xffffff);
      });
      const loi = kind === "tuyet-loi", flash = loi ? add(box, dot, 0xa9b8ff, "add") : null, bolt = loi ? new Graphics() : null;
      if (bolt) { bolt.blendMode = "add"; box.addChild(bolt); }
      this.box.addChild(box);
      this.spots.push({ kind, at: W(a.at), r: a.r * k, box, bits, mist, bolt, flash, seed });
    });

    // đêm: phủ tối cả tranh, đèn ở thành trấn và sơn trại, đom đóm trong rừng
    this.dark.position.set(view.x, view.y); this.dark.setSize(view.w, view.h); this.dark.tint = 0x0a1230;
    this.box.addChild(this.dark);
    const towns = grid.at.filter((_, n) => grid.terrain[n] === "thanh"), woods = grid.at.filter((_, n) => grid.terrain[n] === "rung");
    this.lamps = [...homes, ...towns].map((q) => { const s = add(this.box, dot, 0xffa040, "add"); s.position.set(q[0], q[1]); s.setSize(46); return s; });
    if (rich) this.flies = Array.from({ length: FIREFLIES }, (_, i) => { const q = woods[Math.floor(rnd(i, 5) * woods.length)]; return { s: add(this.box, dot, 0xd8ff7a, "add"), at: [q[0] + (rnd(i, 6) - 0.5) * 26, q[1] + (rnd(i, 7) - 0.5) * 22] as Pt }; });
    if (rich) void this.loadLive(solo.img, grid, edge);
  }

  /** Lớp cây lay / nước chảy / hơi nóng: cần tranh bản đồ, tải xong mới gắn vào (trình duyệt đã có sẵn ảnh) */
  private async loadLive(src: string, grid: HexGrid, edge: number) {
    const solo = SOLO_MAP[this.region]!, { view, art } = solo, img = new Image(); img.src = src;
    await img.decode();
    if (this.box.destroyed) return;
    const mask = Object.assign(document.createElement("canvas"), { width: Math.round(view.w / 2), height: Math.round(view.h / 2) }), g = mask.getContext("2d")!, m = mask.width / view.w;
    g.fillStyle = "#000"; g.fillRect(0, 0, mask.width, mask.height);
    g.setTransform(m, 0, 0, m, -view.x * m, -view.y * m); g.globalCompositeOperation = "lighter";
    const blob = (q: Pt, r: number, rgb: string) => { const c = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); c.addColorStop(0, `rgba(${rgb}, .8)`); c.addColorStop(0.6, `rgba(${rgb}, .5)`); c.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = c; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); };
    grid.at.forEach((q, n) => { if (grid.terrain[n] === "rung") blob(q, 24, "255, 0, 0"); });
    for (const s of this.spots) if (s.kind === "than") blob(s.at, s.r, "0, 255, 0");
    const k = view.w / REGION_MAP_W;
    g.lineCap = g.lineJoin = "round"; g.filter = "blur(2px)"; g.strokeStyle = "rgba(0, 0, 255, .7)"; g.lineWidth = 9;
    for (const r of HEX_TERRAIN[this.region]!.rivers) { g.beginPath(); r.forEach(([x, y]) => g.lineTo(view.x + x * k, view.y + y * k)); g.stroke(); }
    const falls = this.spots.filter((s) => s.kind === "thac"), fall = (i: number) => new Float32Array(falls[i] ? [falls[i].at[0], falls[i].at[1], falls[i].r * 1.3, 1] : [0, 0, 1, 0]);
    this.live = Shader.from({
      gl: { vertex: VERT, fragment: FRAG },
      resources: {
        uMap: new ImageSource({ resource: img, autoGenerateMipmaps: true }), uMask: new CanvasSource({ resource: mask }),
        airUniforms: {
          uView: { value: new Float32Array([view.x, view.y, view.w, view.h]), type: "vec4<f32>" }, uArt: { value: new Float32Array([art.w, art.h]), type: "vec2<f32>" },
          uClock: { value: new Float32Array([0, edge]), type: "vec2<f32>" }, uFallA: { value: fall(0), type: "vec4<f32>" }, uFallB: { value: fall(1), type: "vec4<f32>" },
        },
      },
    });
    const { x, y, w, h } = view, u = (q: number) => (q - art.x) / art.w, v = (q: number) => (q - art.y) / art.h;
    this.box.addChildAt(new Mesh({
      geometry: new MeshGeometry({ positions: new Float32Array([x, y, x + w, y, x + w, y + h, x, y + h]), uvs: new Float32Array([u(x), v(y), u(x + w), v(y), u(x + w), v(y + h), u(x), v(y + h)]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) }),
      shader: this.live,
    }) as unknown as Container, 0);
  }

  /** `seen`: khung nhìn theo toạ độ tranh [x0, y0, x1, y1] */
  draw(sec: number, seen: [number, number, number, number]) {
    const inView = (x: number, y: number, r: number) => x + r > seen[0] && y + r > seen[1] && x - r < seen[2] && y - r < seen[3];
    if (this.live) this.live.resources.airUniforms.uniforms.uClock[0] = sec % 3600;
    this.clouds.forEach((s, i) => { const v = SOLO_MAP[this.region]!.view, span = v.w + 500; s.position.set(v.x - 250 + ((rnd(i, 3) * span + sec * (5 + i)) % span), v.y + rnd(i, 4) * v.h); });
    for (const s of this.spots) if ((s.box.visible = inView(s.at[0], s.at[1], s.r * 1.6))) this.spot(s, sec);
    const force = debugNight.get(), night = force ? Number(force === "dem") : nightOf(Date.now());
    this.dark.alpha = night * NIGHT_ALPHA;
    this.lamps.forEach((l, i) => { l.visible = night > 0.02; l.alpha = night * (0.42 + 0.06 * Math.sin(sec * 5 + i * 2)); });
    this.flies.forEach(({ s, at }, i) => {
      if (!(s.visible = night > 0.05 && inView(at[0], at[1], 20))) return;
      s.position.set(at[0] + Math.sin(sec * 0.5 + i) * 9, at[1] + Math.sin(sec * 0.7 + i * 2.3) * 6);
      s.setSize(5); s.alpha = night * Math.max(0, Math.sin(sec * 1.4 + i * 1.9));
    });
  }

  private spot({ kind, at: [cx, cy], r, bits, mist, bolt, flash, seed }: Spot, t: number) {
    mist.forEach((m, i) => {
      const a = t * 0.12 + i * 1.7, wide = kind === "thac" ? 1.7 : 1.5;
      m.position.set(cx + Math.cos(a) * r * (kind === "thac" ? 0.2 : 0.5), cy + (kind === "thac" ? r * FOOT : Math.sin(a * 1.4) * r * 0.35 + r * 0.2));
      m.setSize(r * wide, r * wide * 0.5); m.alpha = (kind === "thac" ? 0.4 : kind === "cot" ? 0.32 : 0.2) * (0.75 + 0.25 * Math.sin(t * 0.8 + i * 2));
    });
    bits.forEach((s, i) => {
      const a = rnd(i, seed), b = rnd(i, seed + 20), c = rnd(i, seed + 40), x0 = (a * 2 - 1) * r;
      if (kind === "mua") {
        if (i % 4 === 3) { const k = fract(t * (0.9 + b) + c), q = Math.floor(t * (0.9 + b) + c), x = (rnd(q, i) * 2 - 1) * r * 0.8, y = (rnd(q, i + 9) * 2 - 1) * r * 0.45 + r * 0.25; s.position.set(cx + x, cy + y); s.setSize(9 * k + 1, (9 * k + 1) * 0.45); s.alpha = 0.6 * (1 - k); return; }
        const k = fract(t * (1.7 + b * 0.6) + c); s.position.set(cx + x0 - k * 8, cy - r + k * r * 1.6); s.setSize(1.6, 13); s.rotation = 0.12; s.alpha = 0.6 * Math.min(1, k * 5, (1 - k) * 5) * (1 - 0.6 * Math.abs(a * 2 - 1));
      } else if (kind === "than") {
        const k = fract(t * (0.16 + b * 0.16) + c); s.position.set(cx + x0 * 0.6 + Math.sin(t * 1.5 + i * 3) * 4 * k, cy + r * 0.35 - k * r * (0.8 + b * 0.6)); s.setSize(2.6 + 3.6 * (1 - k)); s.alpha = Math.min(1, k * 6) * (1 - k) * (0.65 + 0.35 * Math.sin(t * 11 + i * 5));
      } else if (kind === "thac") {
        const k = fract(t * (0.7 + b * 0.5) + c), d = x0 * 0.9; s.position.set(cx + d * (0.3 + k), cy + r * (FOOT - 0.75) + r * 0.7 - Math.sin(k * Math.PI) * r * (0.25 + b * 0.35)); s.setSize(1.4 + b * 1.6); s.alpha = 0.85 * (1 - k);
      } else if (kind === "cot") {
        const k = fract(t * (0.05 + b * 0.05) + c); s.position.set(cx - r + k * 2 * r, cy + (a * 1.4 - 0.7) * r + Math.sin(t * 0.7 + i) * 4); s.setSize(1.8 + b * 1.8); s.alpha = Math.sin(k * Math.PI);
      } else {
        const wind = kind === "gio-tuyet", k = fract(t * (wind ? 0.5 + b * 0.5 : 0.17 + b * 0.12) + c);
        if (wind) { s.position.set(cx - r + k * 2.1 * r, cy + (a * 1.5 - 0.85) * r + k * 9 + Math.sin(k * 7 + i) * 3); s.setSize(4 + b * 5, 1.5); s.rotation = 0.14; }
        else { s.position.set(cx + x0 + Math.sin(t * 0.9 + i) * 5, cy - r + k * r * 1.7); s.setSize(1.6 + b * 1.8); }
        s.alpha = 0.9 * Math.min(1, k * 5, (1 - k) * 5) * (wind ? 1 : 1 - 0.5 * Math.abs(a * 2 - 1));
      }
    });
    if (!bolt || !flash) return;
    const slot = Math.floor(t / BOLT_SLOT), k = (t - slot * BOLT_SLOT - rnd(slot, 1) * (BOLT_SLOT - BOLT_LIFE)) / BOLT_LIFE, on = k >= 0 && k < 1 && rnd(slot, 2) > 0.3;
    bolt.clear(); flash.visible = on;
    if (!on) return;
    const x = cx + (rnd(slot, 3) - 0.5) * r, y = cy - r * 0.1, a = (1 - k) * (Math.sin(k * 40) > -0.4 ? 1 : 0.3);
    zap(bolt, [x + (rnd(slot, 4) - 0.5) * 24, cy - r * 1.7], [x, y], slot, 7, 3.2, 0x8c9cff, a * 0.5);
    zap(bolt, [x + (rnd(slot, 4) - 0.5) * 24, cy - r * 1.7], [x, y], slot, 7, 1.1, 0xffffff, a);
    zap(bolt, [x, cy - r * 0.8], [x + (rnd(slot, 5) - 0.5) * 50, cy - r * 0.3], slot + 9, 4, 0.8, 0xdfe4ff, a * 0.8);
    flash.position.set(x, y); flash.setSize(r * 2.6, r * 1.8); flash.alpha = a * 0.75;
  }
}
