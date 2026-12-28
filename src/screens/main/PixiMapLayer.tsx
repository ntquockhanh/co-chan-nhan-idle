/**
 * Lớp PixiJS (GPU) của bản đồ riêng: không khí từng nơi (art/mapAir.ts), sương, dã thú, ánh dã Cổ / vật liệu, đoàn thương đội.
 * Chỉ vẽ, không đụng luật chơi: chạm / rê chuột vẫn do các nút của WorldMap nhận, thương đội và thú giả chưa có tác dụng gì.
 * Tải riêng khi cần (lazy): mức hiệu ứng Tắt thì không phải tải PixiJS.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Application, CanvasSource, Container, Graphics, Mesh, MeshGeometry, Rectangle, Shader, Sprite, Text, Texture } from "pixi.js";
import { MapAir, rnd, softDot, zap } from "../../art/mapAir";
import type { RegionId } from "../../data/regions";
import type { FxLevel } from "../../game/fxLevel";
import type { HexGrid } from "../../game/hexMap";
import { CARAVAN_ART } from "../../data/navMap";
import { WORLD_H, WORLD_W, type Rect } from "../../data/worldMap";
import type { RevealPt } from "../../game/worldFog";
import { DRIFT, MELT_MS, canvas, cloudLayer, hole, keyOf } from "./SolidFog";
import type { Cam } from "./useWorldCamera";

type Pt = [number, number];
/** Một con / bầy dã thú cần vẽ. `label`: "3 chuyển" hoặc vương miện; `loi`: loài mang điện; `lead`: Lôi Quan Lang, to hơn đồng loại */
export interface BeastMark { id: string; at: Pt; src: string; loi: boolean; lead: boolean; fly: boolean; pack: number; danger: "manh" | "vuong" | null; label: string }

/** Ánh sáng dưới hình dã Cổ / vật liệu: màu lưu phái hoặc màu bậc hiếm, bậc càng cao càng nhiều đốm */
export interface GlintMark { id: string; at: Pt; color: string; tier: number }

interface Props {
  level: Exclude<FxLevel, "tat">; region: RegionId; grid: HexGrid;
  /** máy quay dời mà React chưa vẽ lại (đang kéo): bản đồ gọi thẳng vào đây */
  live: RefObject<((c: Cam) => void) | null>;
  glints: GlintMark[]; homes: Pt[];
  cam: Cam; w: number; h: number;
  view: Rect; edge: number;
  /** null = tắt sương */
  fog: RevealPt[] | null;
  beasts: BeastMark[];
  /** đường thương đội đi qua đi lại (toạ độ tranh) */
  road: Pt[];
  me: Pt;
  crowd: number;
  /** thẻ gặp chuyện hoặc trận đấu đang che bản đồ: ngừng vẽ */
  paused: boolean;
  /** true: đã vẽ được, WorldMap thôi vẽ bản cũ; false: hỏng, quay về bản cũ */
  onReady: (ok: boolean) => void;
}

/** Thú trượt sang ô mới trong ngần này ms, nhún cao ngần này px; xa hơn JUMP px tranh thì hiện luôn ở chỗ mới */
const GLIDE_MS = 260, HOP = 7, JUMP = 60;
const FADE_MS = 250;
/** Không có gì đang dời thì mây, nước, cây lay chỉ vẽ lại cách nhau ngần này ms (~30 hình / giây) cho nhẹ card đồ họa */
const AIR_MS = 26;
/** Máy quay vừa dời trong ngần này ms: khung nào cũng đã vẽ theo máy quay rồi, vòng vẽ khỏi vẽ thêm */
const LED_MS = 50;
/** Bản đồ bị che thì vẽ thêm ngần này ms cho hoạt ảnh dở chạy xong rồi mới ngừng */
const SETTLE_MS = 600;
/** Cỡ hình trên màn (px), khớp .wmap-spawn */
const SIZE = 38, LEAD_SIZE = 48, KING_SIZE = 54;
/** Ảnh thú nướng sẵn viền trắng ở cỡ này (đủ nét cho màn 2x) */
const BAKE = 128, RIM = 4;
/** Sói lang triều: viền mảnh, ánh điện lạnh để cả bầy không trắng xoá */
/** Thở (phần co giãn), tia điện đổi hình mỗi ngần này ms, bụi chân sống ngần này ms, cỡ quầng sáng dã Cổ (px màn) */
const BREATH = 0.022, ARC_MS = 90, DUST_MS = 520, GLINT_SIZE = 62;
/** Thương đội: tốc độ (px tranh / giây), nghỉ ở hai đầu (giây), xe đi sau cóc ngần này px màn, bề ngang mỗi hình (px màn) */
const CARAVAN_SPEED = 14, CARAVAN_REST = 4, CARAVAN_GAP = 50, TOAD_W = 46, CART_W = 54;
/** Tranh đoàn thương đội: khung con cóc và khung xe ngựa (cả hai quay mặt sang trái) */
const TOAD = new Rectangle(0, 0, 228, 200), CART = new Rectangle(228, 90, 265, 110);
/** Thú giả rải trong vòng này quanh người (px tranh), cỡ trên màn */
const CROWD_R = 260, CROWD_SIZE = 26;
const PAPER = [0xef / 255, 0xe7 / 255, 0xd6 / 255];

const VERT = `
in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() {
  vec3 p = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
  gl_Position = vec4(p.xy, 0.0, 1.0); vUV = aUV;
}`;
/** Hai lớp mây trôi ngược chiều; mép chỗ tan sương bị mây ăn lam nham. Chỗ chưa mở (hole = 0) luôn kín hẳn */
const FRAG = `
precision highp float;
in vec2 vUV; out vec4 finalColor;
uniform sampler2D uCloud; uniform sampler2D uHole;
uniform vec2 uShift; uniform vec4 uView; uniform vec2 uWorld; uniform float uEdge; uniform vec3 uPaper;
void main() {
  vec3 a = texture(uCloud, vUV - vec2(uShift.x, 0.0)).rgb, b = texture(uCloud, vUV - vec2(uShift.y, 0.0)).rgb;
  float n = clamp((b.r + a.r - 1.5) * 2.2, 0.0, 1.0), h = texture(uHole, vUV).a;
  float open = smoothstep(0.12, 0.8, h + (n - 0.5) * 2.0 * h * (1.0 - h));
  vec2 p = vUV * uWorld - uView.xy, d = min(p, uView.zw - p) / uEdge;
  float paper = 1.0 - clamp(d.x, 0.0, 1.0) * clamp(d.y, 0.0, 1.0), alpha = 1.0 - open;
  finalColor = vec4(mix(mix(a, b, 0.5), uPaper, paper) * alpha, alpha);
}`;

const loadImg = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const makeCanvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
/** Ảnh thú viền trắng ôm dáng, vẽ sẵn một lần (thay bốn lớp drop-shadow của bản cũ) */
async function bakeBeast(src: string, rim = RIM, rimColor = "#fff") {
  const img = await loadImg(src), k = (BAKE - RIM * 2) / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  const x = (BAKE - w) / 2, y = (BAKE - h) / 2, white = makeCanvas(BAKE, BAKE), q = white.getContext("2d")!;
  q.drawImage(img, x, y, w, h);
  q.globalCompositeOperation = "source-in"; q.fillStyle = rimColor; q.fillRect(0, 0, BAKE, BAKE);
  const out = makeCanvas(BAKE, BAKE), g = out.getContext("2d")!;
  for (let i = 0; i < 12; i++) g.drawImage(white, Math.cos((i * Math.PI) / 6) * rim, Math.sin((i * Math.PI) / 6) * rim);
  g.drawImage(img, x, y, w, h);
  return Texture.from(out, true); // true: không cất vào kho chung của Pixi, kẻo mỗi lần mở bản đồ lại giữ thêm một bộ ảnh
}
/** Quầng sát khí đỏ sau thú mạnh */
function glowTexture() {
  const el = makeCanvas(64, 64), g = el.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(196,30,22,.75)"); r.addColorStop(0.45, "rgba(150,14,14,.4)"); r.addColorStop(0.7, "rgba(150,14,14,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return Texture.from(el, true);
}
const centered = (t: Texture, size: number) => { const s = new Sprite(t); s.anchor.set(0.5); s.setSize(size); return s; };
/** Nhãn chữ nền đỏ (số con, chuyển) */
function badge(text: string, color: number, bg: number | null) {
  const box = new Container(), t = new Text({ text, resolution: 3, style: { fontFamily: "system-ui, sans-serif", fontSize: bg === null ? 16 : 10.5, fontWeight: "700", fill: color } });
  t.anchor.set(0.5);
  if (bg !== null) { const w = Math.max(17, t.width + 10); box.addChild(new Graphics().roundRect(-w / 2, -8, w, 16, 8).fill(bg).stroke({ width: 1.2, color: 0xf0d8b8 })); }
  box.addChild(t);
  return box;
}

interface Node { mark: BeastMark; size: number; mood: number; right: boolean; arcs: Graphics | null; seed: number; box: Container; body: Container; glow: Sprite | null; rays: Graphics | null; from: Pt; to: Pt; t: number; born: number; dying: number }

/** Phần vẽ, tách khỏi React: nhận dữ liệu qua `d` rồi tự vẽ mỗi khung hình */
class Scene {
  air: MapAir; glints = new Container(); fx = new Container();
  shine: { m: GlintMark; halo: Sprite; dots: Sprite[] }[] = []; puffs: { s: Sprite; at: Pt; dx: number; t: number }[] = []; lastArc = 0;
  dot = softDot();
  under = new Container(); fogBox = new Container(); over = new Container(); mob = new Container();
  nodes = new Map<string, Node>();
  tex = new Map<string, Promise<Texture>>();
  melted = 0;
  glow = glowTexture();
  open = canvas(); holes = canvas(); melting: { q: RevealPt; t: number }[] = []; known: Set<string> | null = null;
  holeSrc = new CanvasSource({ resource: this.holes }); cloudSrc = new CanvasSource({ resource: cloudLayer(), addressMode: "repeat" });
  fog: Shader;
  toad: Sprite | null = null; cart: Sprite | null = null;
  roadLen: number[] = [];
  crowd: { s: Sprite; at: Pt; r: number; v: number; o: number }[] = [];
  crowdGen = 0;
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(public app: Application, public d: Props) {
    const { x, y, w, h } = d.view;
    this.fog = Shader.from({
      gl: { vertex: VERT, fragment: FRAG },
      resources: {
        uCloud: this.cloudSrc, uHole: this.holeSrc,
        fogUniforms: {
          uShift: { value: new Float32Array(2), type: "vec2<f32>" }, uView: { value: new Float32Array([x, y, w, h]), type: "vec4<f32>" },
          uWorld: { value: new Float32Array([WORLD_W, WORLD_H]), type: "vec2<f32>" }, uEdge: { value: d.edge, type: "f32" }, uPaper: { value: new Float32Array(PAPER), type: "vec3<f32>" },
        },
      },
    });
    const [u0, v0, u1, v1] = [x / WORLD_W, y / WORLD_H, (x + w) / WORLD_W, (y + h) / WORLD_H];
    this.fogBox.addChild(new Mesh({
      geometry: new MeshGeometry({ positions: new Float32Array([x, y, x + w, y, x + w, y + h, x, y + h]), uvs: new Float32Array([u0, v0, u1, v0, u1, v1, u0, v1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) }),
      shader: this.fog,
    }) as unknown as Container);
    this.air = new MapAir(d.region, d.grid, d.homes, d.edge, d.level === "day-du");
    app.stage.addChild(this.air.box, this.under, this.fogBox, this.glints, this.fx, this.mob, this.over);
    app.stage.eventMode = "none"; // chạm do các nút của WorldMap nhận
    void this.loadCaravan();
  }

  texture(src: string) { let t = this.tex.get(src); if (!t) this.tex.set(src, (t = bakeBeast(src))); return t; }


  setGlints(list: GlintMark[]) {
    this.glints.removeChildren().forEach((c) => c.destroy());
    this.shine = list.map((m) => {
      const mk = (tint: string) => { const s = new Sprite(this.dot); s.anchor.set(0.5); s.tint = tint; s.blendMode = "add"; this.glints.addChild(s); return s; };
      const halo = mk(m.color); halo.setSize(GLINT_SIZE * (0.85 + m.tier * 0.09));
      return { m, halo, dots: Array.from({ length: this.still ? 0 : m.tier + 1 }, (_, i) => mk(i % 2 ? "#fff6dc" : m.color)) };
    });
  }

  /** Bụi hất ra sau chân lúc thú bước */
  puff(at: Pt, dx: number) {
    if (this.still) return;
    for (let i = 0; i < 4; i++) { const s = new Sprite(this.dot); s.anchor.set(0.5); s.tint = 0xb8a888; this.fx.addChild(s); this.puffs.push({ s, at: [at[0] + (Math.random() - 0.5) * 8, at[1]], dx: -dx * (6 + Math.random() * 9), t: performance.now() + i * 40 }); }
  }

  async loadCaravan() {
    const img = await loadImg(CARAVAN_ART), c = makeCanvas(img.naturalWidth, img.naturalHeight);
    c.getContext("2d")!.drawImage(img, 0, 0);
    const { source } = Texture.from(c, true), cut = (frame: Rectangle, width: number) => { const s = new Sprite(new Texture({ source, frame })); s.anchor.set(0.5, 0.92); s.scale.set(width / frame.width); return s; };
    this.toad = cut(TOAD, TOAD_W); this.cart = cut(CART, CART_W);
    this.under.addChild(this.cart, this.toad);
  }

  setFog(points: RevealPt[] | null, now: number) {
    this.fogBox.visible = !!points;
    if (!points) return;
    const old = this.known, running = new Map(this.melting.map((m) => [keyOf(m.q), m.t])), g = this.open.getContext("2d")!;
    this.melting = [];
    g.clearRect(0, 0, this.open.width, this.open.height);
    for (const q of points) {
      const k = keyOf(q), t = running.get(k) ?? (old && !old.has(k) ? now : null);
      if (t === null || this.still) hole(g, q); else this.melting.push({ q, t });
    }
    this.known = new Set(points.map(keyOf));
    this.paintHoles(now);
  }
  /** Chỉ vẽ lại và gửi lên GPU khi chỗ tan sương đổi hoặc đang tan */
  paintHoles(now: number) {
    const g = this.holes.getContext("2d")!;
    g.clearRect(0, 0, this.holes.width, this.holes.height);
    g.drawImage(this.open, 0, 0);
    this.melting = this.melting.filter(({ q, t }) => {
      const k = Math.min(1, (now - t) / MELT_MS);
      hole(g, q, 0.25 + 0.75 * (1 - (1 - k) ** 3));
      if (k >= 1) hole(this.open.getContext("2d")!, q);
      return k < 1;
    });
    this.holeSrc.update();
  }

  setRoad(road: Pt[]) {
    let sum = 0;
    this.roadLen = road.map((q, i) => (sum += i ? Math.hypot(q[0] - road[i - 1][0], q[1] - road[i - 1][1]) : 0));
  }

  setBeasts(list: BeastMark[], now: number) {
    const keep = new Set(list.map((b) => b.id));
    for (const [id, n] of this.nodes) if (!keep.has(id) && !n.dying) n.dying = now;
    for (const b of list) {
      const n = this.nodes.get(b.id);
      if (n) {
        n.dying = 0;
        if (n.to[0] !== b.at[0] || n.to[1] !== b.at[1]) {
          const far = Math.hypot(n.to[0] - b.at[0], n.to[1] - b.at[1]) > JUMP || this.still;
          // tiến lại gần mình thì chồm tới, xa ra thì là bỏ chạy
          const me = this.d.me, gap = (q: Pt) => Math.hypot(q[0] - me[0], q[1] - me[1]), dx = b.at[0] - n.to[0];
          n.mood = far ? 0 : Math.sign(gap(n.to) - gap(b.at));
          if (Math.abs(dx) > 2) n.right = dx > 0;
          if (!far && !b.fly) this.puff(n.to, Math.sign(dx));
          n.from = far ? b.at : this.posOf(n, now); n.to = b.at; n.t = now;
        }
      } else this.addBeast(b, now);
    }
  }
  addBeast(b: BeastMark, now: number) {
    const box = new Container(), body = new Container(), king = b.danger === "vuong", size = king ? KING_SIZE : b.lead ? LEAD_SIZE : SIZE;
    const glow = b.danger ? centered(this.glow, size * (king ? 2.2 : 1.9)) : null;
    const rays = king ? new Graphics() : null;
    if (rays) for (let i = 0; i < 12; i++) rays.arc(0, 0, size * 0.78, (i * Math.PI) / 6, (i * Math.PI) / 6 + 0.14).stroke({ width: size * 0.2, color: 0x960e0e, alpha: 0.6 });
    if (glow) box.addChild(glow);
    if (rays) box.addChild(rays);
    box.addChild(body);
    const arcs = b.loi ? new Graphics() : null;
    if (arcs) { arcs.blendMode = "add"; box.addChild(arcs); }
    if (b.pack) { const t = badge(String(b.pack + 1), 0xfff7e8, 0xa3312a); t.position.set(size / 2, size / 2 - 3); box.addChild(t); }
    if (b.label) { const t = badge(b.label, king ? 0xffd45e : 0xffe9c8, king ? null : 0x7d120f); t.position.set(0, -size / 2 - 3); box.addChild(t); }
    box.alpha = 0;
    this.over.addChild(box);
    this.nodes.set(b.id, { mark: b, size, mood: 0, right: b.at[0] < this.d.me[0], arcs, seed: Math.random() * 99, box, body, glow, rays, from: b.at, to: b.at, t: 0, born: now, dying: 0 });
    void this.texture(b.src).then((t) => {
      if (box.destroyed) return;
      if (b.pack) for (const s of [-1, 1]) { const g = centered(t, size * 0.82); g.position.set(s * 11, -6); g.alpha = 0.55; body.addChild(g); }
      body.addChild(centered(t, size));
    }).catch(() => {}); // thiếu ảnh thì chỉ còn nhãn
  }
  posOf(n: Node, now: number): Pt {
    const k = Math.min(1, (now - n.t) / GLIDE_MS);
    return [n.from[0] + (n.to[0] - n.from[0]) * k, n.from[1] + (n.to[1] - n.from[1]) * k];
  }

  async setCrowd(count: number) {
    const gen = ++this.crowdGen;
    for (const c of this.crowd) c.s.destroy();
    this.crowd = [];
    if (!count) return;
    const art = await Promise.all([...new Set(this.d.beasts.map((b) => b.src))].map((s) => this.texture(s)));
    if (gen !== this.crowdGen || !art.length || this.mob.destroyed) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * CROWD_R, s = centered(art[i % art.length], CROWD_SIZE);
      this.mob.addChild(s);
      this.crowd.push({ s, at: [this.d.me[0] + Math.cos(a) * r, this.d.me[1] + Math.sin(a) * r], r: 6 + Math.random() * 22, v: 0.3 + Math.random() * 0.8, o: Math.random() * 6 });
    }
  }

  /** Điểm trên đường thương đội cách đầu đường ngần này px, và đang đi sang phải hay trái */
  roadAt(s: number): { at: Pt; right: boolean } {
    const { road } = this.d, i = Math.max(1, this.roadLen.findIndex((l) => l >= s)), a = road[i - 1], b = road[i], k = (s - this.roadLen[i - 1]) / (this.roadLen[i] - this.roadLen[i - 1] || 1);
    return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], right: b[0] >= a[0] };
  }

  /** lúc vẽ gần nhất, lúc máy quay dời gần nhất, lúc bản đồ bắt đầu bị che (Infinity: đang thấy) */
  painted = 0; led = 0; hidden = Infinity;
  paint() { this.draw(this.painted = performance.now()); this.app.render(); }
  /** Vẽ ngay theo máy quay vừa đổi */
  lead() { this.paint(); this.led = this.painted; }
  /** Có thứ đang chạy cần đủ khung hình không: thú trượt / hiện / mất, bụi chân, sương tan */
  busy(now: number) {
    if (this.melting.length || this.puffs.length) return true;
    for (const n of this.nodes.values()) if (n.dying || now - n.t < GLIDE_MS || now - n.born < FADE_MS) return true;
    return false;
  }
  /** Mỗi khung hình của trình duyệt: có cần vẽ thì mới vẽ */
  frame() {
    const now = performance.now();
    if (now - this.led < LED_MS) return;
    if (!this.busy(now) && (now - this.painted < AIR_MS || now - this.hidden > SETTLE_MS)) return;
    this.paint();
  }

  draw(now: number) {
    const { cam, w, h } = this.d, ox = w / 2 - cam.x * cam.z, oy = h / 2 - cam.y * cam.z, sec = now / 1000;
    const S = (q: Pt): Pt => [ox + q[0] * cam.z, oy + q[1] * cam.z];
    for (const b of [this.fogBox, this.air.box]) { b.position.set(ox, oy); b.scale.set(cam.z); }
    this.air.draw(this.still ? 0 : sec, [-ox / cam.z, -oy / cam.z, (w - ox) / cam.z, (h - oy) / cam.z]);
    if (!this.still) DRIFT.forEach((v, i) => { this.fog.resources.fogUniforms.uniforms.uShift[i] = ((sec * v) / WORLD_W) % 1; });
    // gửi lại cả tấm sương lên GPU khá nặng: tan sương ~30 hình / giây là đủ mượt
    if (this.melting.length && now - this.melted >= AIR_MS) { this.melted = now; this.paintHoles(now); }

    this.shine.forEach(({ m, halo, dots }, i) => {
      const [x, y] = S(m.at), beat = this.still ? 0.5 : 0.5 + 0.5 * Math.sin(sec * 2.1 + i * 1.7);
      halo.position.set(x, y); halo.alpha = 0.34 + 0.3 * beat;
      dots.forEach((s, j) => { const k = (sec * (0.35 + rnd(i, j) * 0.3) + rnd(i, j + 9)) % 1, a = rnd(i, j + 20) * 6.28 + sec * 0.6; s.position.set(x + Math.cos(a) * (17 + 5 * k), y + 12 - k * 40); s.setSize(4 + 4 * (1 - k)); s.alpha = Math.sin(k * Math.PI); });
    });
    this.puffs = this.puffs.filter((q) => {
      const k = (now - q.t) / DUST_MS;
      if (k >= 1) { q.s.destroy(); return false; }
      const [x, y] = S(q.at), e = Math.max(0, k);
      q.s.position.set(x + q.dx * e, y + 13 - e * 7); q.s.setSize(7 + 13 * e); q.s.alpha = k < 0 ? 0 : 0.55 * (1 - e);
      return true;
    });
    const arcNow = !this.still && now - this.lastArc > ARC_MS;
    if (arcNow) this.lastArc = now;

    for (const [id, n] of this.nodes) {
      if (n.dying && now - n.dying >= FADE_MS) { n.box.destroy({ children: true }); this.nodes.delete(id); continue; }
      const k = Math.min(1, (now - n.t) / GLIDE_MS), [x, y] = S(this.posOf(n, now));
      n.box.position.set(x, y);
      n.box.alpha = n.dying ? 1 - (now - n.dying) / FADE_MS : Math.min(1, (now - n.born) / FADE_MS);
      const step = Math.sin(k * Math.PI), dir = n.right ? 1 : -1;
      n.body.y = -step * (n.mood > 0 ? HOP * 1.6 : HOP);
      n.body.scale.set(-dir, 1); // hình gốc quay sang trái
      if (this.still) continue;
      // thở nhẹ khi đứng; chồm tới thì rướn dài và chúi đầu, bỏ chạy thì ép thấp
      const air = Math.sin(sec * 2.3 + n.seed) * BREATH, lunge = n.mood > 0 ? step : 0, flee = n.mood < 0 ? step : 0;
      n.body.scale.set(-dir * (1 - air * 0.5 + lunge * 0.2 + flee * 0.12), 1 + air - lunge * 0.06 - flee * 0.12);
      n.body.rotation = dir * (lunge * 0.2 - flee * 0.06);
      if (n.mark.fly) n.body.y -= 3 + Math.sin(sec * 3.4 + n.seed) * 3;
      if (n.arcs && arcNow) {
        n.arcs.clear();
        const q = Math.floor(now / ARC_MS) + n.seed, r = n.size * 0.5;
        for (let i = 0; i < (n.mark.lead ? 5 : 2); i++) if (rnd(q, i) > 0.35) { const a = rnd(q, i + 5) * 6.28, b = a + 0.9 + rnd(q, i + 11); zap(n.arcs, [Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.5], [Math.cos(b) * r * 1.25, Math.sin(b) * r], q + i, 4, i % 2 ? 1 : 1.7, i % 2 ? 0xffffff : 0x9db0ff, 0.95); }
      }
      if (n.glow) { const b = 0.5 + 0.5 * Math.sin(sec * 4.2); n.glow.alpha = 1 - 0.4 * b; }
      if (n.rays) n.rays.rotation = sec * 0.7;
    }

    const total = this.roadLen[this.roadLen.length - 1] ?? 0;
    if (this.toad && this.cart) {
      this.toad.visible = this.cart.visible = total > 0;
      if (total > 0) {
        // đi tới, nghỉ, quay về, nghỉ: tính theo giờ nên rời màn rồi quay lại vẫn đúng chỗ
        const leg = total / CARAVAN_SPEED, T = this.still ? leg / 2 : (Date.now() / 1000) % (2 * (leg + CARAVAN_REST)), back = T >= leg + CARAVAN_REST;
        const go = Math.min(leg, back ? T - leg - CARAVAN_REST : T) * CARAVAN_SPEED, head = back ? total - go : go, gap = CARAVAN_GAP / cam.z;
        const tail = Math.min(total, Math.max(0, head + (back ? gap : -gap)));
        [[this.toad, head, TOAD_W / TOAD.width, 5] as const, [this.cart, tail, CART_W / CART.width, 9] as const].forEach(([s, at, k, beat]) => {
          const q = this.roadAt(at), [x, y] = S(q.at), moving = go < total && !this.still;
          s.position.set(x, y - (moving ? Math.abs(Math.sin(sec * beat)) * (s === this.toad ? 4 : 1.2) : 0));
          s.scale.x = (q.right !== back ? -1 : 1) * k; // hình gốc quay sang trái
        });
        this.cart.alpha = Math.min(1, Math.abs(head - tail) / gap); // xe chưa ra khỏi trại thì ẩn sau cóc
      }
    }
    for (const c of this.crowd) {
      const [x, y] = S([c.at[0] + Math.cos(sec * c.v + c.o) * c.r, c.at[1] + Math.sin(sec * c.v * 1.3 + c.o) * c.r * 0.6]);
      c.s.position.set(x, y - Math.abs(Math.sin(sec * 6 * c.v + c.o)) * 3);
    }
  }
}

export default function PixiMapLayer(props: Props) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), latest = useRef(props);
  latest.current = props;
  const { cam, w, h, fog, beasts, road, crowd, glints, paused, live: liveCam } = props;

  useEffect(() => {
    const app = new Application();
    let dead = false, live = false, raf = 0, mine: Scene | null = null;
    const quit = () => { cancelAnimationFrame(raf); if (live) { live = false; if (scene.current === mine) scene.current = null; app.destroy({ removeView: true }, { children: true }); } };
    (async () => {
      const d = latest.current;
      await app.init({ preference: "webgl", width: d.w, height: d.h, backgroundAlpha: 0, antialias: false, autoDensity: true, resolution: Math.min(2, devicePixelRatio), autoStart: false, sharedTicker: false });
      live = true;
      if (dead) { quit(); return; }
      app.renderer.events.setTargetElement(null as unknown as HTMLElement); // chạm do WorldMap nhận: Pixi khỏi nghe chuột cả trang
      const s = new Scene(app, latest.current), now = performance.now();
      scene.current = mine = s;
      s.setFog(latest.current.fog, now); s.setRoad(latest.current.road); s.setBeasts(latest.current.beasts, now); void s.setCrowd(latest.current.crowd); s.setGlints(latest.current.glints);
      app.canvas.addEventListener("webglcontextlost", () => latest.current.onReady(false));
      host.current!.appendChild(app.canvas);
      if (latest.current.paused) s.hidden = now;
      const loop = () => { raf = requestAnimationFrame(loop); s.frame(); };
      raf = requestAnimationFrame(loop);
      latest.current.onReady(true);
    })().catch((e) => { console.warn("PixiJS không chạy được, dùng bản đồ cũ", e); if (!dead) latest.current.onReady(false); });
    return () => { dead = true; quit(); };
  }, []);

  useEffect(() => scene.current?.setFog(fog, performance.now()), [fog]);
  useEffect(() => { const s = scene.current; if (s) { s.d = { ...s.d, me: latest.current.me }; s.setBeasts(beasts, performance.now()); } }, [beasts]);
  useEffect(() => scene.current?.setGlints(glints), [glints]);
  useEffect(() => {
    liveCam.current = (c) => { const s = scene.current; if (s) { s.d = { ...s.d, cam: c }; s.lead(); } };
    return () => { liveCam.current = null; };
  }, [liveCam]);
  useEffect(() => scene.current?.setRoad(road), [road]);
  useEffect(() => { if (scene.current) scene.current.hidden = paused ? performance.now() : Infinity; }, [paused]);
  useEffect(() => void scene.current?.setCrowd(crowd), [crowd]);
  useLayoutEffect(() => scene.current?.app.renderer.resize(w, h), [w, h]);
  // máy quay đổi: vẽ ngay trong cùng khung hình với tranh nền (HTML), chờ vòng vẽ kế tiếp thì sương trễ một nhịp so với tranh
  useLayoutEffect(() => {
    const s = scene.current; if (!s) return;
    s.d = latest.current; s.lead();
  }, [cam, w, h, road]);
  return <div ref={host} className="wmap-pixi" aria-hidden="true" />;
}
