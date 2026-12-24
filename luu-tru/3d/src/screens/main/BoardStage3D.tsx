/**
 * Sân bàn cờ 3D bằng three.js. Đất, núi, rừng là khối; người chơi là hình 3D (art/hero3d), thú vẫn là tranh dựng đứng.
 * Chỉ vẽ: mọi luật và trạng thái do BoardBattle.tsx truyền vào. Chỉ dựng khung hình khi có thứ đang đổi.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import * as THREE from "three";
import { CELLS, COLS, SIZE } from "../../combat/boardField";
import type { Terrain } from "../../data/hexTerrain";
import { SHAPES, type Shape } from "../../data/guShape";
import { HERO_LEAN, HERO_TALL, Hero3D, type HeroPose } from "../../art/hero3d";
import { auraSkill, castSkill, gatherSkill, warmUp, type Sky } from "../../art/skill3d";
import type { AuraForm, SkillForm } from "../../data/skillForms";
import { fxAuto, fxChoice, fxResolve } from "../../game/fxLevel";

export interface Unit3D { key: string; src?: string; cell: number; w: number; h: number; flip: boolean; ghost?: boolean; faded?: boolean; dead?: boolean; crouch?: boolean; point?: boolean; foe?: boolean; hp?: number; hurt?: string; hero?: { pose: HeroPose; face: number; beat?: string } } // hero: người chơi, vẽ bằng hình 3D quay mặt về ô face; beat: nhịp đang diễn
export interface Shot3D { key: string; from: number; to: number; spit?: boolean; shape?: Shape; area?: number[]; form?: SkillForm; aura?: AuraForm; big?: boolean; gather?: number } // form: hình của chiêu (data/skillForms) · aura: vận lên mình · big: sát chiêu · gather: đang tụ lực / vận công mấy mili giây (không bắn ra)
export interface Pop3D { key: string; at: number; text: string; tone: string; old: boolean; lift: number }
export interface Board3DProps {
  w: number; h: number; stepMs: number; terrain: Terrain[]; marks: string[]; // marks: dấu của từng ô, cách nhau dấu cách: red (thú sắp đánh), blast (chiêu trùm), flash (vừa nổ), go (còn nhịp đi tới), can (nên tới), fit (trong tầm chiêu đang chọn), cur (đang rê chuột tới hoặc chọn bằng phím)
  units: Unit3D[]; route: number[]; aims: { cell: number; on: boolean }[]; shots: Shot3D[]; pops: Pop3D[];
  label: string; onCell: (n: number) => void; onHover?: (n: number | null) => void; // onHover: có khi đang chọn ô, để hiện trước vùng trúng
  onKeyDown: (e: KeyboardEvent) => void; onFail: () => void;
}

// ── Kích thước: một đơn vị = bề ngang một ô ──
const HEX_R = 1 / Math.sqrt(3), ROW = HEX_R * 1.5;
const POS = Array.from({ length: CELLS }, (_, n) => { const j = Math.floor(n / COLS); return [(n % COLS) + (j % 2) / 2 - (COLS - 0.5) / 2, (j - (SIZE - 1) / 2) * ROW] as const; });
const TOP: Record<Terrain, number> = { dat: 0.3, duong: 0.3, thanh: 0.3, rung: 0.32, dam: 0.2, nui: 0.62, vuc: 0.04 };
const FOV = 18, TILT = 0.92; // góc nhìn cố định (người chơi chốt: không xoay). FOV hẹp để ô gần, ô xa đều cỡ; TILT: máy quay cao mấy radian
const LOW = 0.12; // còn thừa chỗ trên dưới thì hạ sân xuống phần này, chừa phía trên cho núi
const HERO_LINE = [0.005, 0.016] as const; // nét mực và viền sáng quanh người chơi
const BEAST_SIZE = 1; // thú giữ cỡ gốc để bầy không đè lên nhau
const BREATH_MS = 70; // chỉ còn người đứng thở thì vẽ thưa lại cho đỡ tốn pin
const SLAB = { w: COLS + 0.9, d: ROW * SIZE + 0.6 }; // đế gỗ dưới sân
const LINE = 0.045, PAD = 0.08; // viền sáng quanh thú: dày mấy đơn vị; tranh nới thêm mép chừng này để viền không bị cắt
const PACK_FIT = { lead: 1.25, mate: 1.05, push: 0.13 }; // bầy: bề ngang tối đa của tranh, và mỗi con lùi xa tâm bầy bao nhiêu (vẫn trong ô của nó)
const SHAKE_MS = 320; // sân rung bao lâu khi chiêu nổ
const LAMP = 7; // độ sáng đèn của chiêu hắt lên sân
const FLY_MS = 240, BURST_MS = 520, HURT_MS = 320; // đạn bay, chiêu nổ, thú giật mình khi trúng
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const MIST = "#8f846e"; // màu sương nuốt cảnh nền ở xa
const LAND: Record<Terrain, string> = { dat: "#e2d6bc", duong: "#e2d6bc", thanh: "#e2d6bc", rung: "#a7b492", dam: "#86a3a4", nui: "#bcae95", vuc: "#262024" };
const MARK: [string, string, number][] = [["go", "#8fcdb0", 0.38], ["fit", "#eeb22e", 0.5], ["red", "#d9705d", 0.82], ["blast", "#5f9dbd", 0.82], ["can", "#6fd6b8", 0.82]]; // dấu sau đè dấu trước: ô né được nằm trong vùng đỏ vẫn phải thấy xanh

const textures = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();
function textureOf(src: string, done: () => void) {
  let t = textures.get(src);
  if (!t) { t = loader.load(src, done); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; textures.set(src, t); }
  return t;
}
/** Thú chưa có tranh: chữ 獸 */
function wordTexture() {
  let t = textures.get("word");
  if (!t) { const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d")!; g.font = "72px serif"; g.textAlign = "center"; g.fillStyle = "#3a1a14"; g.fillText("獸", 48, 82); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; textures.set("word", t); }
  return t;
}
const seeded = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

type Line = { px: { value: THREE.Vector2 }; tone: { value: THREE.Color } };
/** Tấm tranh 1 × 1 nới thêm PAD mỗi phía (ngoài 0..1 là trong suốt), chân ở y = 0 */
function cardGeo() {
  const g = new THREE.PlaneGeometry(1 + PAD * 2, 1 + PAD * 2).translate(0, 0.5, 0), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (1 + PAD * 2) - PAD, uv.getY(i) * (1 + PAD * 2) - PAD);
  return g;
}
/** Viền sáng bám theo nét tranh: điểm trong suốt nằm sát điểm đặc thì tô màu viền */
function outline(m: THREE.MeshBasicMaterial, line: Line) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.linePx = line.px; sh.uniforms.lineTone = line.tone;
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_pars_fragment>", `#include <map_pars_fragment>
      uniform vec2 linePx; uniform vec3 lineTone;
      float inkAt(vec2 p) { return p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. ? 0. : texture2D(map, p).a; }`)
      .replace("#include <map_fragment>", `
      vec4 ink = texture2D(map, vMapUv); ink.a = inkAt(vMapUv); float near = 0.;
      for (int i = 0; i < 12; i++) { float t = float(i) * 0.5236; near = max(near, inkAt(vMapUv + vec2(cos(t), sin(t)) * linePx)); }
      diffuseColor *= vec4(mix(lineTone, ink.rgb, smoothstep(.05, .85, ink.a)), max(ink.a, // nét loãng trong thân thú vẫn giữ màu mực
        smoothstep(.35, .6, near)));`);
  };
  m.customProgramCacheKey = () => "bb-line";
}

interface Actor { root: THREE.Group; card: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; ring: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>; bar?: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t0: number; ms: number; u: Unit3D; fall: number; line: Line; hitAt: number; hero?: Hero3D }

class Stage {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(FOV, 2, 0.1, 100);
  private tiles: THREE.InstancedMesh;
  private color = Array.from({ length: CELLS }, () => new THREE.Color());
  private want = Array.from({ length: CELLS }, () => new THREE.Color());
  private actors = new Map<string, Actor>();
  private fx: { obj: THREE.Object3D; t0: number; ms: number; tick: (k: number) => void }[] = [];
  private seenShots = new Set<string>();
  private dims: { much: number; t0: number; ms: number }[] = []; private shakes: { much: number; t0: number }[] = []; private glows: { at: THREE.Vector3; color: string; much: number; t0: number; ms: number }[] = []; private lamp = new THREE.PointLight("#fff", 0, 7, 1.4); private lights: [THREE.Light, number][] = [];
  private marks = new THREE.Group();
  private fog = new THREE.Fog(MIST, 10, 40);
  private raf = 0; private rest = 0; private last = 0; private busyUntil = 0; private w = 1; private h = 1;
  afterDraw: () => void = () => {};

  constructor(canvas: HTMLCanvasElement, private terrain: Terrain[]) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.gl.shadowMap.enabled = true;
    const day = new THREE.HemisphereLight("#fff6e2", "#6b5a44", 1.9); this.scene.add(day);
    const sun = new THREE.DirectionalLight("#ffe9c4", 2.1);
    sun.position.set(-7, 11, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 30 });
    this.scene.add(sun, this.marks, this.lamp); this.lights = [[day, day.intensity], [sun, sun.intensity]];
    const lambert = (color: string) => new THREE.MeshLambertMaterial({ color });
    // khối đất: màu ô nằm ở từng bản sao, mặt bên tối hơn mặt trên
    this.tiles = new THREE.InstancedMesh(new THREE.CylinderGeometry(HEX_R * 0.965, HEX_R * 0.965, 1, 6), [lambert("#8d7a62"), lambert("#ffffff"), lambert("#333333")], CELLS);
    this.tiles.receiveShadow = this.tiles.castShadow = true;
    const m = new THREE.Matrix4();
    terrain.forEach((t, n) => { this.tiles.setMatrixAt(n, m.makeScale(1, TOP[t], 1).setPosition(POS[n][0], TOP[t] / 2, POS[n][1])); this.color[n].set(this.landOf(n)); this.tiles.setColorAt(n, this.color[n]); });
    this.scene.add(this.tiles);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(SLAB.w, 0.3, SLAB.d), lambert("#3a2f27"));
    slab.position.y = -0.16; slab.receiveShadow = true; this.scene.add(slab);
    this.buildLand(lambert); this.buildFar(lambert);
    const warm = warmUp(); this.scene.add(...warm); this.gl.compile(this.scene, this.cam); for (const m of warm) m.visible = false;
  }
  private landOf = (n: number) => LAND[this.terrain[n]];
  /** Cây, đỉnh núi, mặt nước. Vật nằm lệch về sau ô để không che người đứng trên đó */
  private buildLand(lambert: (c: string) => THREE.MeshLambertMaterial) {
    const spots = { rung: [] as number[], nui: [] as number[], dam: [] as number[] };
    this.terrain.forEach((t, n) => { if (t in spots) spots[t as "rung"].push(n); });
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, list: { n: number; x: number; z: number; y: number; s: number; r: number }[], shadow = true) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
      list.forEach((q, i) => { o.position.set(POS[q.n][0] + q.x, TOP[this.terrain[q.n]] + q.y * q.s, POS[q.n][1] + q.z); o.scale.setScalar(q.s); o.rotation.y = q.r; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
      mesh.castShadow = shadow; mesh.receiveShadow = true; this.scene.add(mesh);
    };
    const trees = spots.rung.flatMap((n) => [[-0.27, -0.2], [0.06, -0.34], [0.3, -0.12]].map(([x, z], k) => ({ n, x, z, y: 0, s: 0.8 + seeded(n * 3 + k) * 0.45, r: seeded(n + k) * 6 })));
    put(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 5), lambert("#5a4636"), trees.map((q) => ({ ...q, y: 0.1 })));
    put(new THREE.ConeGeometry(0.2, 0.42, 7), lambert("#4f6b4c"), trees.map((q) => ({ ...q, y: 0.34 })));
    put(new THREE.ConeGeometry(0.14, 0.34, 7), lambert("#64825c"), trees.map((q) => ({ ...q, y: 0.56 })));
    const rock = new THREE.MeshLambertMaterial({ color: "#85786a", flatShading: true }), snow = new THREE.MeshLambertMaterial({ color: "#efe7d6", flatShading: true });
    const peaks = spots.nui.flatMap((n) => [[-0.16, -0.26, 1], [0.22, -0.2, 0.68]].map(([x, z, s], k) => ({ n, x, z, y: 0, s: s * (0.85 + seeded(n + k) * 0.3), r: seeded(n * 2 + k) * 6 })));
    put(new THREE.ConeGeometry(0.3, 0.7, 6), rock, peaks.map((q) => ({ ...q, y: 0.35 })));
    put(new THREE.ConeGeometry(0.105, 0.24, 6), snow, peaks.map((q) => ({ ...q, y: 0.59 })));
    put(new THREE.CylinderGeometry(HEX_R * 0.74, HEX_R * 0.74, 0.02, 6), new THREE.MeshPhongMaterial({ color: "#4d7f88", shininess: 90, transparent: true, opacity: 0.72 }), spots.dam.map((n) => ({ n, x: 0, z: 0, y: 0.012, s: 1, r: 0 })), false);
  }

  /** Cảnh ngoài sân: đất, cây thưa, núi xa chìm trong sương. Chỉ để lấp chỗ trống, không chạm được */
  private buildFar(lambert: (c: string) => THREE.MeshLambertMaterial) {
    this.scene.background = new THREE.Color(MIST); this.scene.fog = this.fog;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 40), lambert("#7d7257")); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.31; ground.receiveShadow = true; this.scene.add(ground);
    const near: THREE.Matrix4[] = [], tops: THREE.Matrix4[] = [], hills: THREE.Matrix4[] = [], o = new THREE.Object3D();
    const add = (list: THREE.Matrix4[], x: number, y: number, z: number, w: number, h: number, r: number) => { o.position.set(x, y, z); o.scale.set(w, h, w); o.rotation.y = r; o.updateMatrix(); list.push(o.matrix.clone()); };
    for (let i = 0; i < 420; i++) {
      const x = (seeded(i + 900) - 0.5) * 52, z = (seeded(i + 1700) - 0.5) * 44, out = Math.max(Math.abs(x) - SLAB.w / 2, Math.abs(z) - SLAB.d / 2), k = seeded(i + 2600);
      if (out < 0.7) continue;
      if (out > 3.2 && k < 0.42 && z < 0) { const h = Math.min(4.5, out * (0.35 + k)); add(hills, x, h / 2 - 0.35, z, h * 0.75, h, k * 40); } // càng xa càng cao, không che mép sân
      else { const s = 0.7 + k * 0.6; add(near, x, 0.24 * s - 0.3, z, s, s, k * 9); add(tops, x, 0.48 * s - 0.3, z, s, s, k * 9); }
    }
    for (const [geo, mat, list] of [[new THREE.ConeGeometry(0.24, 0.5, 7), lambert("#4d6148"), near], [new THREE.ConeGeometry(0.16, 0.38, 7), lambert("#5f7855"), tops], [new THREE.ConeGeometry(0.7, 1, 7), new THREE.MeshLambertMaterial({ color: "#75705f", flatShading: true }), hills]] as const) {
      const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = true; m.frustumCulled = false; this.scene.add(m);
    }
  }

  /** Lùi máy quay vừa đủ để cả sân nằm trong khung, rồi dời khung cho sân vào giữa */
  private fit() {
    const c = this.cam, ends: THREE.Vector3[] = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-0.3, z < 0 ? 1.4 : 0.3]) ends.push(new THREE.Vector3(x * SLAB.w / 2, y, z * SLAB.d / 2));
    c.aspect = this.w / this.h;
    let lo = 4, hi = 140, box = { x: 0, y: 0, h: 2 };
    for (let i = 0; i < 18; i++) {
      const d = (lo + hi) / 2;
      c.position.set(0, Math.sin(TILT) * d, Math.cos(TILT) * d);
      c.lookAt(0, 0, 0); c.updateMatrixWorld(); c.updateProjectionMatrix();
      const at = ends.map((e) => e.clone().project(c)), xs = at.map((p) => p.x), ys = at.map((p) => p.y), big = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      box = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, h: Math.max(...ys) - Math.min(...ys) };
      if (big > 1.97) lo = d; else hi = d;
    }
    c.projectionMatrix.elements[8] += box.x; c.projectionMatrix.elements[9] += box.y + Math.max(0, 1.97 - box.h) * LOW;
    this.fog.near = c.position.length() + 4; this.fog.far = c.position.length() + 24;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  /** Tranh quay mặt về máy quay và hơi ngả ra sau cho đỡ bị bẹp khi nhìn từ trên cao */
  private face(a: Actor) { a.card.rotation.x = -TILT * 0.55; if (a.bar) a.bar.rotation.x = -TILT; }
  resize(w: number, h: number) { if (w < 2 || h < 2) return; this.w = w; this.h = h; this.gl.setSize(w, h, false); this.fit(); this.wake(); }
  private spot = (cell: number) => new THREE.Vector3(POS[cell][0], TOP[this.terrain[cell]], POS[cell][1]);
  /** Ô hoặc con thú nằm dưới điểm chạm (toạ độ trong khung vẽ) */
  pick(x: number, y: number): number | null {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.cam);
    const cards = [...this.actors.values()].filter((a) => a.u.foe && !a.u.dead && !a.u.ghost);
    const hit = ray.intersectObjects(cards.map((a) => a.card)).find((q) => q.uv && Math.abs(q.uv.x - 0.5) < 0.32 && q.uv.y < 0.7); // bỏ rìa trong suốt của tranh
    if (hit) return cards.find((a) => a.card === hit.object)!.u.cell;
    return ray.intersectObject(this.tiles)[0]?.instanceId ?? null;
  }
  screen(cell: number, up: number) { const p = this.spot(cell); p.y += up; p.project(this.cam); return [((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.h] as const; }

  sync(q: Board3DProps) {
    const now = performance.now();
    q.marks.forEach((cls, n) => { const has = cls.split(" "); this.want[n].set(this.landOf(n)); for (const [k, c, much] of MARK) if (has.includes(k)) this.want[n].lerp(new THREE.Color(c), much); if (has.includes("flash") && !this.color[n].equals(this.want[n])) this.color[n].set("#eaf8ff"); });
    const live = new Set(q.units.map((u) => u.key));
    for (const [k, a] of this.actors) if (!live.has(k)) { this.scene.remove(a.root); this.free(a.root); a.hero?.dispose(); this.actors.delete(k); }
    // bầy: mỗi con lùi ra xa tâm bầy một chút cho đỡ đè lên nhau; con đang lao ra thì đứng một mình, khỏi lùi
    const pack = q.units.filter((u) => u.hp != null && !u.dead), mid = pack.reduce((v, u) => v.add(this.spot(u.cell)), new THREE.Vector3()).divideScalar(pack.length || 1);
    for (const u of q.units) this.place(u, now, q.stepMs, pack.length > 1 && pack.includes(u) ? this.spot(u.cell).sub(mid).setY(0).clampLength(0, PACK_FIT.push) : undefined);
    // đường đi, chỗ nhắm, ô đang chọn
    this.free(this.marks); this.marks.clear();
    const flat = (geo: THREE.BufferGeometry, color: string, cell: number, up = 0.03) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.copy(this.spot(cell)); m.position.y += up; this.marks.add(m); return m; };
    for (let i = 1; i < q.route.length; i++) for (const k of [0.25, 0.5, 0.75, 1]) { const m = flat(new THREE.CircleGeometry(k === 1 && i === q.route.length - 1 ? 0.13 : 0.05, 14), "#1f7a6d", q.route[i]); m.position.lerpVectors(this.spot(q.route[i - 1]), this.spot(q.route[i]), k); m.position.y += 0.04; }
    for (const a of q.aims) flat(new THREE.RingGeometry(0.24, a.on ? 0.33 : 0.29, 28), a.on ? "#ffd45e" : "#1f5f88", a.cell);
    q.marks.forEach((cls, n) => { if (/\bcur\b/.test(cls)) { const m = flat(new THREE.RingGeometry(HEX_R * 0.84, HEX_R * 0.97, 6), "#ffd45e", n); m.rotation.z = Math.PI / 6; } });
    for (const s of q.shots) if (!this.seenShots.has(s.key)) { this.seenShots.add(s.key); this.cast(s, now); }
    if (!q.shots.length) this.seenShots.clear();
    this.busyUntil = Math.max(this.busyUntil, now + Math.max(q.stepMs, 450)); this.wake();
  }
  /** Hiệu ứng ra chiêu: của người chơi ở art/skill3d, thú phun thì một viên đạn và một vòng nổ */
  private cast(s: Shot3D, now: number) {
    const a = this.spot(s.from), b = this.spot(s.to);
    const add: Sky["add"] = ({ obj, wait, ms, tick }) => { obj.visible = false; obj.traverse((o) => { o.renderOrder = o.userData.first ? 3.9 : 4; });
      this.scene.add(obj); this.fx.push({ obj, t0: now + wait, ms, tick }); this.busyUntil = Math.max(this.busyUntil, now + wait + ms); };
    if (!s.spit) {
      const sky: Sky = { add, field: POS.map((_, n) => this.spot(n)), lite: fxResolve(fxChoice.get(), fxAuto.get()) !== "day-du", eye: this.cam.quaternion, wake: () => this.wake(), dim: (much, wait, ms) => { if (!CALM) this.dims.push({ much, t0: now + wait, ms }); }, shake: (much, wait) => { if (!CALM) this.shakes.push({ much, t0: now + wait }); }, glow: (at, color, much, wait, ms) => { if (!CALM) this.glows.push({ at: at.clone(), color, much, t0: now + wait, ms }); } };
      const form: SkillForm = s.form ?? { f: "danh", c: "#f0dcb0" }, shape = s.shape ?? "don";
      if (s.gather && s.aura) return auraSkill(a, s.aura, !!s.big, s.gather, sky, this.actors.get("me")?.hero?.aim ?? 0.4);
      if (s.gather) return gatherSkill(a, form, !!s.big, s.gather, sky, this.spot(s.to));
      return castSkill({ from: a, to: b, cells: (s.area?.length ? s.area : [s.to]).map(this.spot), shape, form, big: !!s.big, near: a.distanceTo(b) < 1.3, r: SHAPES[shape].r + 0.5 }, sky);
    }
    const glow = () => new THREE.MeshBasicMaterial({ color: "#e8643c", transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const shot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), glow()), p = a.clone().setY(a.y + 0.6), q = b.clone().setY(b.y + 0.35); shot.scale.z = 2.6; shot.position.copy(p); shot.lookAt(q);
    add({ obj: shot, wait: 0, ms: FLY_MS, tick: (k) => { shot.position.lerpVectors(p, q, k); shot.position.y += Math.sin(Math.PI * k) * 0.35; } });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), glow()); ring.rotation.x = -Math.PI / 2; ring.position.copy(b); ring.position.y += 0.1;
    add({ obj: ring, wait: FLY_MS, ms: BURST_MS, tick: (k) => { ring.scale.setScalar(0.15 + 0.42 * (1 - (1 - k) ** 3)); ring.material.opacity = 0.9 * (1 - k); } });
  }
  private place(u: Unit3D, now: number, ms: number, push?: THREE.Vector3) {
    let a = this.actors.get(u.key);
    const to = this.spot(u.cell); if (push) to.add(push);
    if (!a) {
      const line = { px: { value: new THREE.Vector2(0.03, 0.03) }, tone: { value: new THREE.Color() } };
      const card = new THREE.Mesh(cardGeo(), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, fog: false }));
      if (u.foe && !u.ghost) outline(card.material, line);
      const ring = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; card.castShadow = !u.ghost; card.position.z = 0.16;
      const root = new THREE.Group(); root.add(ring, card); root.position.copy(to); this.scene.add(root);
      a = { root, card, ring, from: to.clone(), to: to.clone(), t0: now, ms: 1, u, fall: u.dead ? 1 : 0, line, hitAt: -1e9 };
      if (u.hero) {
        const lean = new THREE.Group(); lean.rotation.x = -HERO_LEAN; lean.scale.setScalar(HERO_TALL); root.add(lean);
        a.hero = new Hero3D(...HERO_LINE, () => { this.busyUntil = performance.now() + 100; this.wake(); }); lean.add(a.hero.root); card.visible = false;
      }
      if (u.hp != null) {
        a.bar = new THREE.Group(); a.bar.position.set(0, 0.08, 0.5);
        for (const [c, z, h] of [["#1c120e", 0, 0.11], ["#e0533f", 0.004, 0.065]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, h), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); m.position.z = z; m.renderOrder = 5 + z; a.bar.add(m); }
        root.add(a.bar);
      }
      this.actors.set(u.key, a); this.face(a);
    }
    if (a.hero && u.hero) {
      const way = u.hero.pose === "chay" && !a.to.equals(to) ? to.clone().sub(a.root.position) : u.hero.pose === "chay" ? null : this.spot(u.hero.face).sub(to); // chạy thì nhìn theo hướng chạy
      if (way && Math.hypot(way.x, way.z) > 0.1) a.hero.aim = Math.atan2(way.x, way.z);
      a.hero.play(u.hero.pose, u.hero.beat);
    }
    if (!a.to.equals(to)) { a.from.copy(a.root.position); a.to.copy(to); a.t0 = now; a.ms = Math.max(1, ms); }
    if (u.hurt && u.hurt !== a.u.hurt) { a.hitAt = now + FLY_MS * 0.8; this.busyUntil = Math.max(this.busyUntil, a.hitAt + HURT_MS); }
    a.u = u; a.line.tone.value.set(u.point ? "#ffd45e" : "#fff4dc");
    if (!a.hero) {
      const t = !u.src ? wordTexture() : textureOf(u.src, () => { this.sizeOf(a!); this.busyUntil = performance.now() + 100; this.wake(); });
      if (a.card.material.map !== t) { a.card.material.map = t; a.card.material.needsUpdate = true; }
      this.sizeOf(a);
    }
    a.ring.material.color.set(u.point ? "#ffd45e" : u.foe ? "#c4281c" : "#2f7d74");
    if (a.bar) { const k = Math.max(0.001, u.hp ?? 0), fill = a.bar.children[1]; a.bar.visible = !u.dead; fill.scale.x = k; fill.position.x = -0.3 * (1 - k); }
  }
  /** Giữ đúng tỉ lệ ảnh trong khung w × h, chân chạm đất */
  private sizeOf(a: Actor) {
    const img = a.card.material.map?.image as { width: number; height: number } | undefined, wide = a.u.hp == null ? 9 : a.u.key === "h0" ? PACK_FIT.lead : PACK_FIT.mate, k = img?.width ? Math.min(a.u.w / img.width, a.u.h / img.height, wide / img.width) * BEAST_SIZE : 0;
    a.card.scale.set((k ? img!.width * k : a.u.w) * (a.u.flip ? -1 : 1), (k ? img!.height * k : a.u.h) * (a.u.crouch ? 0.86 : 1), 1);
    a.line.px.value.set(LINE / Math.abs(a.card.scale.x), LINE / a.card.scale.y);
    a.card.visible = !!k;
  }
  private wake() { if (!this.raf) { clearTimeout(this.rest); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  private frame = (now: number) => {
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.raf = 0;
    let moving = now < this.busyUntil, breathing = false;
    const mix = 1 - Math.exp(-dt * 11);
    for (let n = 0; n < CELLS; n++) { this.color[n].lerp(this.want[n], mix); this.tiles.setColorAt(n, this.color[n]); }
    this.tiles.instanceColor!.needsUpdate = true;
    for (const a of this.actors.values()) {
      const k = Math.min(1, Math.max(0, (now - a.t0) / a.ms)), e = 1 - (1 - k) ** 2;
      a.root.position.lerpVectors(a.from, a.to, e); a.root.position.y += Math.sin(Math.PI * k) * Math.min(0.5, a.from.distanceTo(a.to) * 0.12); // nhún theo bước, vồ xa thì nhảy cao
      a.fall = Math.max(0, Math.min(1, a.fall + (a.u.dead ? dt * 2 : -dt * 4)));
      const hit = (now - a.hitAt) / HURT_MS, sore = hit >= 0 && hit < 1 ? 1 - hit : 0; // trúng đòn: đỏ lên và rung
      a.card.material.color.setRGB(1 + sore * 1.6, 1 - sore * 0.45, 1 - sore * 0.55); a.card.position.x = CALM ? 0 : Math.sin(hit * 28) * sore * 0.09; if (hit < 1) moving = true;
      a.card.rotation.z = a.fall * 1.2; a.card.material.opacity = (a.u.ghost ? 0.42 : a.u.faded ? 0.5 : 1) * (1 - a.fall); a.ring.material.opacity = (a.u.ghost ? 0.25 : 0.55) * (1 - a.fall);
      if (a.hero) { a.hero.opacity = a.card.material.opacity; if (a.hero.step(dt)) moving = true; else if (!a.u.ghost && !CALM) breathing = true; }
      a.root.visible = a.fall < 1;
      if (k < 1 || (a.fall > 0 && a.fall < 1)) moving = true;
    }
    this.fx = this.fx.filter((q) => {
      const k = (now - q.t0) / q.ms;
      if (k >= 1) { this.scene.remove(q.obj); this.free(q.obj); return false; }
      q.obj.visible = k >= 0; if (k >= 0) q.tick(k); return true;
    });
    // trời tối lại khi ra chiêu, sân rung khi nổ
    this.dims = this.dims.filter((q) => now < q.t0 + q.ms); this.shakes = this.shakes.filter((q) => now < q.t0 + SHAKE_MS);
    this.glows = this.glows.filter((q) => now < q.t0 + q.ms); this.lamp.intensity = 0;
    for (const q of this.glows) { const k = (now - q.t0) / q.ms, much = k < 0 ? 0 : q.much * LAMP * Math.min(1, k * 8) * (1 - k); if (much > this.lamp.intensity) { this.lamp.intensity = much; this.lamp.position.copy(q.at).setY(q.at.y + 0.9); this.lamp.color.set(q.color); } }
    const dark = Math.max(0, ...this.dims.map((q) => { const k = (now - q.t0) / q.ms; return k < 0 ? 0 : q.much * Math.min(1, k * 6, (1 - k) * 3); }));
    for (const [l, full] of this.lights) l.intensity = full * (1 - dark); (this.scene.background as THREE.Color).set(MIST).multiplyScalar(1 - dark); this.fog.color.copy(this.scene.background as THREE.Color);
    const jolt = Math.max(0, ...this.shakes.map((q) => (now < q.t0 ? 0 : q.much * (1 - (now - q.t0) / SHAKE_MS)))); this.scene.position.set(Math.sin(now * 0.09) * jolt, Math.cos(now * 0.11) * jolt, 0);
    this.gl.render(this.scene, this.cam); this.afterDraw();
    if (moving || this.fx.length) this.raf = requestAnimationFrame(this.frame);
    else if (breathing) this.rest = window.setTimeout(() => { if (!this.raf) this.raf = requestAnimationFrame(this.frame); }, BREATH_MS);
  };
  private free(o: THREE.Object3D) { o.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); if (m instanceof THREE.InstancedMesh) m.dispose(); if (m instanceof THREE.SkinnedMesh) m.skeleton.dispose(); } }); }
  dispose() { cancelAnimationFrame(this.raf); clearTimeout(this.rest); for (const a of this.actors.values()) a.hero?.dispose(); this.raf = -1; this.free(this.scene); this.tiles.dispose(); this.gl.dispose(); }
}

export default function BoardStage3D(q: Board3DProps) {
  const canvas = useRef<HTMLCanvasElement>(null), texts = useRef<SVGSVGElement>(null), stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => {
    let s: Stage;
    try { s = new Stage(canvas.current!, q.terrain); } catch { q.onFail(); return; } // máy không có WebGL
    s.afterDraw = () => { for (const t of texts.current?.children ?? []) { const d = (t as SVGElement).dataset, [x, y] = s.screen(Number(d.at), 0.9); t.setAttribute("x", String(x)); t.setAttribute("y", String(Math.max(16, y - Number(d.lift)))); } };
    stage.current = s; setReady((n) => n + 1);
    const el = canvas.current!, back = () => setReady((n) => n + 1); el.addEventListener("webglcontextrestored", back); // máy thu lại bộ nhớ hình rồi trả: vẽ lại
    return () => { el.removeEventListener("webglcontextrestored", back); s.dispose(); stage.current = null; };
  }, [q.terrain]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { stage.current?.resize(q.w, q.h); }, [q.w, q.h, ready]);
  useEffect(() => { stage.current?.sync(q); });
  const over = useRef<number | null>(null), hover = (n: number | null) => { if (n !== over.current) { over.current = n; q.onHover?.(n); } };
  return (
    <div className="bb-3d" tabIndex={0} role="application" aria-label={q.label} onKeyDown={q.onKeyDown}>
      <canvas ref={canvas} onClick={(e) => { const n = stage.current?.pick(e.nativeEvent.offsetX, e.nativeEvent.offsetY); if (n != null) q.onCell(n); }}
        onPointerMove={(e) => { if (q.onHover && e.pointerType !== "touch") hover(stage.current?.pick(e.nativeEvent.offsetX, e.nativeEvent.offsetY) ?? null); }} onPointerLeave={() => hover(null)} />
      <svg ref={texts} width={q.w} height={q.h}>{q.pops.map((t) => <text key={t.key} data-at={t.at} data-lift={t.lift} className={`bb-pop ${t.tone}${t.old ? " old" : ""}`}>{t.text}</text>)}</svg>
    </div>
  );
}
