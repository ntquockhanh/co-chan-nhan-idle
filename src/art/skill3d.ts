/**
 * Hiệu ứng kỹ năng 3D cho sân bàn cờ (BoardStage3D): tụ khí, ra chiêu, vận công. Chỉ để nhìn, không đụng luật.
 * Mỗi lưu phái có pháp tướng (hình trừu tượng khổng lồ trên trời) và vật chất riêng; mỗi kiểu phạm vi có cách dựng cảnh riêng, luôn đi đúng hướng đánh.
 * Hình dáng, độ dài, độ lớn đều TỰ CHẾ; màu theo lưu phái lấy từ glowOf (dodgeFx).
 */
import * as THREE from "three";
import type { Look } from "./dodgeFx";
import type { Shape } from "../data/guShape";

export interface Skill3D { from: THREE.Vector3; to: THREE.Vector3; cells: THREE.Vector3[]; shape: Shape; color: string; look: Look; big: boolean; near: boolean; r: number } // cells: tâm các ô trúng · big: sát chiêu · r: bán kính vùng nổ
export interface Fx { obj: THREE.Object3D; wait: number; ms: number; tick: (k: number) => void }
/** Sân cho mượn: dựng vật, tối trời, rung sân. eye: hướng nhìn của máy quay, để dựng pháp tướng quay mặt ra */
export interface Sky { add: (f: Fx) => void; dim: (much: number, wait: number, ms: number) => void; shake: (much: number, wait: number) => void; eye: THREE.Quaternion; /** máy yếu hoặc người chơi hạ mức hiệu ứng: bớt nửa số hạt, bỏ lớp phụ */ lite: boolean }

/** Mili giây: chờ tay tung ra, đạn bay, một đợt nổ của Cổ / của sát chiêu */
export const RELEASE_MS = 120, FLIGHT_MS = 240, BLAST_MS = { gu: 900, move: 1500 };
const HALO = { gu: 1.5, move: 3.2 }, DIM = { gu: 0.38, move: 0.62 }; // pháp tướng cao mấy ô; trời tối bao nhiêu phần
type Matter = "luoi" | "tinhthe" | "giot" | "da" | "thuong" | "canh";
type Way = "roi" | "moc" | "vang" | "xoay"; // rơi từ trời · mọc từ đất · văng ra · xoay quanh
/** halo: 0 trăng · 1 sao · 2 sen · 3 mặt trời lửa · 4 xoáy · 5 mắt hư không · 6 vòng mực · 7 hoa tuyết */
const NATURE: Record<Look, { halo: number; matter: Matter; way: Way; bolt?: boolean }> = {
  trang: { halo: 0, matter: "luoi", way: "roi" }, sao: { halo: 1, matter: "tinhthe", way: "roi" }, nuoc: { halo: 4, matter: "giot", way: "vang" }, bang: { halo: 7, matter: "tinhthe", way: "moc" },
  lua: { halo: 3, matter: "giot", way: "xoay" }, set: { halo: 4, matter: "tinhthe", way: "vang", bolt: true }, la: { halo: 2, matter: "canh", way: "xoay" }, thuong: { halo: 6, matter: "thuong", way: "moc" },
  quyen: { halo: 6, matter: "da", way: "vang" }, gio: { halo: 4, matter: "luoi", way: "xoay" }, khoi: { halo: 5, matter: "canh", way: "xoay" }, nut: { halo: 5, matter: "tinhthe", way: "vang" },
};

// ── Một bộ shader cho mọi tấm: mực đậm ở rìa, màu lưu phái ở thân, trắng ở lõi. Trộn thường, không cộng sáng, vì nền sân sáng màu ──
const FRAG = `
uniform float k, t, mode, kind, seed; uniform vec3 color; varying vec2 vUv; varying vec3 vN, vV;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
float band(float x, float at, float w) { return 1. - smoothstep(0., w, abs(x - at)); }
vec4 paint(float body, float core) { vec3 ink = color * .16 + vec3(.02, .015, .03); vec3 c = mix(ink, color * .62, smoothstep(.08, .42, body)); c = mix(c, color, smoothstep(.42, .85, body)); c = mix(c, vec3(1.), smoothstep(.35, 1., core) * .92); return vec4(c, smoothstep(0., .34, body)); }
const float PI = 3.14159265;
void main() {
  float inn = smoothstep(0., .18, k), outt = 1. - smoothstep(.62, 1., k); vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x); vec4 c = vec4(0.);
  if (mode < .5) { // trận đồ dưới đất: các vòng xoay ngược nhau, vạch khắc, cánh sao; mở dần từ tâm
    float open = smoothstep(0., .35, k) * 1.02, s1 = a + t * .5, s2 = a - t * .8, n = fbm(vec2(a * 3., r * 6. + seed));
    float line = band(r, .95, .03) + band(r, .84, .014) + band(r, .5, .02) + band(r, .26, .016);
    line += step(.86, r) * step(r, .93) * step(.55, fract(s1 * 24. / PI)) * .8;
    float star = cos(3. * s2) * .2 + .62; line += band(r, star, .025) + band(r, cos(3. * s2 + PI) * .2 + .62, .025);
    line += step(.52, r) * step(r, .82) * band(fract(s1 * 6. / PI), .5, .05) * .5;
    float mist = (1. - r) * .35 * n * step(r, .95); float b = (line * (.55 + n * .7) + mist) * step(r, open) * inn * outt; c = paint(b, line * n * .9); c.a *= .95;
  } else if (mode < 1.5) { // cột khí, tia: vệt chảy dọc thân, tan ở hai đầu. uv.x quanh thân, uv.y dọc thân
    float f = fbm(vec2(vUv.x * 9., vUv.y * 2.6 - t * 3.4 + seed)), g = fbm(vec2(vUv.x * 18. + 4., vUv.y * 1.3 - t * 5.)); float rim = 1. - abs(dot(normalize(vN), normalize(vV)));
    float ends = smoothstep(0., .06, vUv.y) * (1. - smoothstep(kind > .5 ? .9 : .35, 1., vUv.y)); float b = smoothstep(.3, .75, f * .8 + g * .5) * ends; b = max(b, (1. - rim) * .55 * ends * f * 1.6);
    c = paint(b * inn * outt * 1.2, (1. - rim) * g * 1.5 * ends); c.a *= inn * outt;
  } else if (mode < 2.5) { // lưỡi khí hình liềm có đuôi xước
    float arc = smoothstep(1.15, .1, abs(a - PI / 2.)), tail = fbm(vec2(a * 9., r * 3. - t * 2. + seed)); float edge = band(r, .93, .05 * arc + .004), wake = smoothstep(.45, .93, r) * step(r, .94) * tail;
    float b = (edge + wake * .9) * arc * inn * outt; c = paint(b, edge * arc); 
  } else if (mode < 3.5) { // pháp tướng
    float n = fbm(p * 3. + seed), b = 0., core = 0., s = a + t * .25;
    if (kind < .5) { float d = length(p - vec2(.24, .1)); float moon = smoothstep(.72, .69, r) * smoothstep(.5, .56, d); float limb = smoothstep(.3, .72, r); b = moon * (.28 + n * .75 + limb * .3) + band(r, .84, .02) * .8 + band(r, .95, .06) * n * .8 + pow(max(0., cos(a * 16. + t)), 30.) * step(.84, r) * step(r, .93); core = moon * smoothstep(.62, 1., n * .7 + limb * .62); }
    else if (kind < 1.5) { float ray = pow(abs(cos(a * 4. + t * .15)), 24.) + .6 * pow(abs(cos(a * 8. - t * .2)), 40.); b = ray * smoothstep(1., .1, r) + smoothstep(.22, .05, r) + band(r, .72, .015); core = smoothstep(.3, 0., r) + ray * smoothstep(.6, .1, r); }
    else if (kind < 2.5) { for (int i = 0; i < 3; i++) { float fi = float(i), q = (.36 + fi * .22) * (.55 + .45 * abs(cos((s + fi * .39) * 4.))); b += smoothstep(q, q - .16, r) * smoothstep(q - .34, q, r) * (.9 - fi * .15); } b += smoothstep(.12, .02, r); core = b * n * .8; }
    else if (kind < 3.5) { vec2 w = vec2(cos(a), sin(a)); float tong = fbm(w * 2.6 + vec2(seed, -t * 2.2)) * .6 + fbm(w * 6. - t * 3.) * .4, fl = .44 + tong * tong * 1.1; b = smoothstep(fl, fl - .3, r) * smoothstep(.34, .46, r) * (.45 + tong * .8) + band(r, .4, .03); core = band(r, .43, .09) * (.4 + tong); }
    else if (kind < 4.5) { float sp = fract((a + log(r + .05) * 3.4 + t * 1.6) / (2. * PI) * 3.); b = band(sp, .5, .36) * smoothstep(1., .6, r) * smoothstep(.04, .3, r) * (.3 + fbm(vec2(sp * 5., r * 9. - t * 2.)) * .9); core = band(sp, .5, .1) * smoothstep(.8, .2, r); }
    else if (kind < 5.5) { float lid = abs(p.y) - (.52 - p.x * p.x * .56); b = band(lid, 0., .06) + smoothstep(.02, -.05, lid) * (band(r, .34, .06) + .55 * n) + (lid > 0. ? band(fract(s * 8. / PI), .5, .1) * smoothstep(1., .5, r) * .7 : 0.); core = band(r, .34, .04) * step(lid, 0.); if (r < .3) { b = 1.; core = band(p.x, 0., .035) * step(abs(p.y), .24); } }
    else if (kind < 6.5) { float sweep = fract(s / (2. * PI) + .5), wide = .16 * (.35 + sweep), dry = fbm(vec2(a * 2., r * 34. + seed)); b = band(r, .74, wide) * (.35 + dry * 1.1) + band(r, .42, .012) * .7; core = band(r, .74, .03) * dry; }
    else { float h = mod(a + t * .1, PI / 3.) - PI / 6.; vec2 q = vec2(cos(h), sin(h)) * r; b = band(q.y, 0., .035) * step(q.x, .92); for (int i = 1; i < 5; i++) { float at = float(i) * .2; b += band(abs(q.y) - (q.x - at) * .9, 0., .028) * step(at, q.x) * step(q.x, at + .15); } b += band(r, .3, .03); core = b * .8; }
    float reveal = smoothstep(0., .3, k * 1.5 - r * .25); c = paint(b * reveal * outt, core * reveal); c.a *= .92;
  } else if (mode < 4.5) { // vật chất rắn: mặt cắt sáng tối
    float f = dot(normalize(vN), normalize(vec3(-.5, .8, .4))) * .5 + .5; c = vec4(mix(color * .22, mix(color, vec3(1.), .55 * f), smoothstep(.2, .85, f)), outt);
  } else if (mode < 5.5) { // vòm xung kích
    float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.4), n = fbm(vec2(vUv.x * 26., vUv.y * 7. - t * 2.)); c = paint(rim * 1.1 + smoothstep(.55, .8, n) * .3, rim * rim * 1.2); c.a *= (.25 + rim * .75) * (1. - smoothstep(.3, 1., k));
  } else if (mode < 6.5) { // vòng sóng loang trên đất
    float n = fbm(vec2(a * 7., r * 5. + seed)), b = smoothstep(.55, .97, r) * step(r, .985) * (.4 + n) * (1. - k); c = paint(b * 1.3, band(r, .95, .05) * (1. - k));
  } else { float d = smoothstep(1., 0., r); c = vec4(mix(color, vec3(1.), d * d), d * d * outt * inn); } // đốm khí
  if (c.a < .01) discard; gl_FragColor = c;
  #include <colorspace_fragment>
}`;
const VERT = `varying vec2 vUv; varying vec3 vN, vV;
void main() { vUv = uv; vec4 q = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
  #endif
  vec4 v = modelViewMatrix * q; vN = normalMatrix * n; vV = -v.xyz; gl_Position = projectionMatrix * v; }`;
type Mat = THREE.ShaderMaterial;
const MODE = { seal: 0, beam: 1, blade: 2, halo: 3, solid: 4, dome: 5, wave: 6, mote: 7 };
const paint = (mode: keyof typeof MODE, color: string, kind = 0): Mat => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: mode === "solid", side: THREE.DoubleSide, uniforms: { k: { value: 0 }, t: { value: 0 }, mode: { value: MODE[mode] }, kind: { value: kind }, seed: { value: Math.random() * 40 }, color: { value: new THREE.Color(color) } } });
/** Hai vật mẫu, nằm ẩn trong sân để shader dịch sẵn và được giữ lại, khỏi khựng ở chiêu đầu tiên */
export const warmUp = () => [new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), paint("seal", "#fff")), new THREE.InstancedMesh(new THREE.PlaneGeometry(0.01, 0.01), paint("mote", "#fff"), 1)];

const out3 = (k: number) => 1 - (1 - k) ** 3, rnd = (a: number, b: number) => a + Math.random() * (b - a);
const FORM: Record<Matter, () => THREE.BufferGeometry> = {
  luoi: () => new THREE.OctahedronGeometry(1).scale(0.05, 0.34, 0.014), tinhthe: () => new THREE.OctahedronGeometry(1).scale(0.07, 0.26, 0.07), giot: () => new THREE.IcosahedronGeometry(1, 1).scale(0.07, 0.13, 0.07),
  da: () => new THREE.DodecahedronGeometry(0.12), thuong: () => new THREE.ConeGeometry(0.075, 1.1, 6).translate(0, 0.55, 0), canh: () => new THREE.SphereGeometry(1, 8, 6).scale(0.09, 0.2, 0.02),
};

/** Màu quá nhạt (xương, lực, sao) chìm vào sân sáng: kéo đậm lên */
const deep = (color: string) => { const c = new THREE.Color(color), h = c.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace); return h.l > 0.66 && h.h < 0.18 ? `#${c.setHSL(h.h, Math.max(h.s, 0.75), 0.56, THREE.SRGBColorSpace).getHexString()}` : color; };

export function castSkill(q: Skill3D, sky: Sky) {
  const s = { ...q, color: deep(q.color) };
  const nature = NATURE[s.look], size = s.big ? "move" : "gu", ms = BLAST_MS[size], dir = s.to.clone().sub(s.from).setY(0), far = dir.length(); if (far > 1e-3) dir.normalize(); else dir.set(0, 0, 1);
  const yaw = Math.atan2(dir.x, dir.z);
  const put = (geo: THREE.BufferGeometry, mat: Mat, wait: number, life: number, move?: (k: number, m: THREE.Mesh) => void, spin = 1) => { const m = new THREE.Mesh(geo, mat); m.userData.back = !mat.depthTest; sky.add({ obj: m, wait, ms: life, tick: (k) => { mat.uniforms.k.value = k; mat.uniforms.t.value = (k * life * spin) / 1000; move?.(k, m); } }); return m; };
  const flat = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const seal = (at: THREE.Vector3, r: number, wait: number, life: number) => { const m = put(flat(), paint("seal", s.color), wait, life, undefined, 1.6); m.position.copy(at).setY(at.y + 0.06); m.scale.setScalar(r); };
  const wave = (at: THREE.Vector3, r: number, wait: number, life = ms * 0.55) => { const m = put(flat(), paint("wave", s.color), wait, life, (k, o) => o.scale.setScalar(0.1 + r * out3(k))); m.position.copy(at).setY(at.y + 0.08); };
  const dome = (at: THREE.Vector3, r: number, wait: number) => { if (sky.lite) return; const m = put(new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), paint("dome", s.color), wait, ms * 0.6, (k, o) => { const e = r * out3(k); o.scale.set(e, e * 0.8, e); }); m.position.copy(at); };
  const pillar = (at: THREE.Vector3, r: number, h: number, wait: number, life: number) => { for (const [w, sp] of sky.lite ? [[0.8, 1.2]] : [[1, 1], [0.5, 1.7]]) { const m = put(new THREE.CylinderGeometry(1, 0.72, 1, 24, 1, true).translate(0, 0.5, 0), paint("beam", s.color), wait, life, (k, o) => { o.scale.set(r * w * (1 - k * 0.35), h * out3(Math.min(1, k * 3)), r * w * (1 - k * 0.35)); o.rotation.y = k * 3 * sp; }, sp); m.position.copy(at); } };
  /** Pháp tướng: dựng đứng quay mặt ra người xem, từ nhỏ nở thành khổng lồ */
  const halo = (at: THREE.Vector3, h: number, up: number, wait: number, life: number) => { const mat = paint("halo", s.color, nature.halo); mat.depthTest = false; const m = put(new THREE.PlaneGeometry(2, 2), mat, wait, life, (k, o) => { o.scale.setScalar((h / 2) * (0.55 + 0.45 * out3(Math.min(1, k * 2.5)) + k * 0.06)); o.position.y = at.y + up + k * 0.12; }); m.quaternion.copy(sky.eye); m.position.copy(at); };
  /** Đám vật chất của lưu phái quanh một chỗ */
  const matter = (at: THREE.Vector3, r: number, n: number, wait: number, life: number, way = nature.way, scale = 1) => {
    if (sky.lite) n = Math.ceil(n / 2);
    const mat = paint("solid", s.color), m = new THREE.InstancedMesh(FORM[nature.matter](), mat, n), o = new THREE.Object3D(), bits = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), d: r * Math.sqrt(rnd(0.08, 1)), lag: rnd(0, 0.28), s: scale * rnd(0.6, 1.25), up: rnd(0.5, 1), spin: rnd(-4, 4) }));
    m.frustumCulled = false; m.position.copy(at);
    sky.add({ obj: m, wait, ms: life, tick: (k) => {
      mat.uniforms.k.value = k;
      bits.forEach((b, i) => {
        const q = Math.min(1, Math.max(0, (k - b.lag) / (1 - b.lag))), x = Math.sin(b.a), z = Math.cos(b.a); let grow = q > 0 ? 1 : 0; o.rotation.set(0, 0, 0);
        if (way === "roi") { const f = Math.min(1, q * 3.2); o.position.set(x * b.d - dir.x * (1 - f) * 1.4, 0.16 + (1 - f) * 3.4, z * b.d - dir.z * (1 - f) * 1.4); o.rotation.set(0.2 * dir.z, 0, -0.38 * dir.x); } // rơi chéo theo hướng đánh rồi cắm xuống
        else if (way === "moc") { const f = out3(Math.min(1, q * 4)); o.position.set(x * b.d, nature.matter === "thuong" ? -0.1 : 0.14 * f, z * b.d); o.rotation.set(z * 0.35, 0, -x * 0.35); o.scale.set(1, f, 1); grow *= f; }
        else if (way === "vang") { const f = out3(q); o.position.set(x * (0.15 + b.d * f * 1.25), Math.max(0.05, Math.sin(Math.PI * Math.min(1, q * 1.15)) * b.up * 1.2 * scale), z * (0.15 + b.d * f * 1.25)); o.rotation.set(q * b.spin, b.a, q * b.spin * 1.4); }
        else { const an = b.a + q * (3.4 + b.up * 2), rr = b.d * (1 - q * 0.25) + 0.15; o.position.set(Math.sin(an) * rr, q * b.up * 2.1 * scale, Math.cos(an) * rr); o.rotation.set(0.5, an, 0.9); }
        o.scale.setScalar(Math.max(1e-4, b.s * grow * Math.min(1, (1 - q) * 3 + (way === "vang" ? 0 : 0.25)))); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    } });
  };
  /** Đốm khí: hút vào tay lúc tụ, bốc lên lúc nổ */
  const motes = (at: THREE.Vector3, r: number, n: number, wait: number, life: number, gather: boolean) => {
    if (sky.lite) n = Math.ceil(n / 2);
    const mat = paint("mote", s.color), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), mat, n), o = new THREE.Object3D(), bits = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), d: r * rnd(0.4, 1.1), h: rnd(0.1, 1.5), off: Math.random(), s: rnd(0.4, 1.1) }));
    m.frustumCulled = false; m.position.copy(at); o.quaternion.copy(sky.eye);
    sky.add({ obj: m, wait, ms: life, tick: (k) => { mat.uniforms.k.value = 0.2 + k * 0.75; bits.forEach((b, i) => { const q = (k * (gather ? 1.6 : 1) + b.off) % 1, an = b.a + q * 3, d = gather ? b.d * (1 - q) : b.d * (0.4 + q * 0.6); o.position.set(Math.sin(an) * d, gather ? b.h * (1 - q) + 0.75 * q : b.h * q * 1.6 + 0.1, Math.cos(an) * d); o.scale.setScalar(b.s * Math.sin(Math.PI * q)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } });
  };
  /** Sét đánh từ trời xuống, gấp khúc, chớp hai lần */
  const bolt = (at: THREE.Vector3, wait: number, w = 0.05) => {
    const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(i === 8 ? 0 : rnd(-0.3, 0.3) - dir.x * (8 - i) * 0.08, 3.8 * (1 - i / 8), i === 8 ? 0 : rnd(-0.2, 0.2) - dir.z * (8 - i) * 0.08));
    const path = new THREE.CurvePath<THREE.Vector3>(); for (let i = 0; i < 8; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    for (const [r, c] of [[w * 2, s.color], [w * 0.8, "#ffffff"]] as const) { const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, fog: false }), m = new THREE.Mesh(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 40, r, 5), mat); m.position.copy(at); sky.add({ obj: m, wait, ms: 380, tick: (k) => { mat.opacity = (k < 0.18 || (k > 0.3 && k < 0.45) ? 1 : 0.55) * (1 - k * k); } }); }
  };
  const burst = (at: THREE.Vector3, r: number, wait: number, n: number) => {
    wave(at, r * 1.5, wait); matter(at, r, n, wait, ms * 0.85); motes(at, r, s.big ? 26 : 12, wait, ms * 0.8, false); sky.shake(s.big ? 0.05 : 0.018, wait);
    if (nature.bolt) for (let i = 0; i < (s.big ? 5 : 2); i++) bolt(at.clone().add(new THREE.Vector3(i ? rnd(-r, r) * 0.7 : 0, 0, i ? rnd(-r, r) * 0.7 : 0)), wait + i * 90, s.big ? 0.05 : 0.035);
  };

  const go = RELEASE_MS; sky.dim(DIM[size], 0, ms + go);
  seal(s.from, s.big ? 1.25 : 0.7, 0, ms * 0.7); // trận đồ dưới chân người ra chiêu
  if (s.big) halo(s.from.clone().addScaledVector(dir, -0.35), HALO.move, 1.75, 0, ms); // sát chiêu: pháp tướng đứng sau lưng

  if (s.shape === "xuyen") {
    const end = s.cells.reduce((x, p) => (p.distanceTo(s.from) > x.distanceTo(s.from) ? p : x), s.to), len = Math.hypot(end.x - s.from.x, end.z - s.from.z) + 0.5, w = s.big ? 0.42 : 0.24;
    const hold = (geo: THREE.BufferGeometry, mat: Mat, wait: number, life: number, move: (k: number, m: THREE.Mesh) => void, spin = 1) => { const m = put(geo, mat, wait, life, move, spin); m.position.set(s.from.x, s.from.y + 0.8, s.from.z); m.rotation.y = yaw; return m; };
    for (const [q, sp] of [[1, 1.6], [0.45, 3]]) hold(new THREE.CylinderGeometry(1, 0.55, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), paint("beam", s.color, 1), go, ms * 0.75, (k, m) => { const f = Math.min(1, k * 4), th = w * q * (1 - Math.max(0, k - 0.5) * 1.6); m.scale.set(th, th, len * f); }, sp);
    for (let i = 0; i < 2; i++) { // hai dải khí xoắn quanh tia
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, j) => { const u = j / 29, an = u * len * 2.6 + i * Math.PI, q = w * 1.5 * (0.35 + u); return new THREE.Vector3(Math.cos(an) * q, Math.sin(an) * q, u * len); }));
      hold(new THREE.TubeGeometry(curve, 70, 0.028, 5), paint("solid", s.color), go, ms * 0.75, (k, m) => { m.scale.z = Math.min(1, k * 3.4); m.rotation.z = k * 5; });
    }
    for (let i = 1; i <= Math.min(5, Math.ceil(len)); i++) { const m = put(new THREE.PlaneGeometry(2, 2), paint("wave", s.color), go + (i / len) * 130, ms * 0.45, (k, o) => o.scale.setScalar(w * (1 + out3(k) * 2.4))); m.position.copy(s.from).addScaledVector(dir, (i * len) / 5.5).setY(s.from.y + 0.8); m.rotation.y = yaw; } // vòng khí bị xuyên thủng
    const step = Math.max(1, Math.ceil(s.cells.length / 5)); s.cells.forEach((p, i) => { if (i % step === 0) matter(p, 0.42, s.big ? 9 : 5, go + p.distanceTo(s.from) * 40, ms * 0.7, nature.way === "roi" ? "vang" : nature.way, 0.8); });
    burst(end, s.big ? 0.9 : 0.5, go + 170, s.big ? 16 : 8); return;
  }
  if (s.shape === "quat") {
    const reach = Math.max(1, ...s.cells.map((p) => Math.hypot(p.x - s.from.x, p.z - s.from.z))) + 0.45;
    if (!s.big) halo(s.from.clone().addScaledVector(dir, -0.2), HALO.gu, 1.7, 0, ms * 0.8);
    for (let i = 0; i < (s.big ? 5 : 3); i++) { // các lưỡi khí nối nhau quét ra, lưỡi sau nghiêng hơn lưỡi trước
      const g = new THREE.Group(), mat = paint("blade", s.color), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat), tilt = (i % 2 ? -1 : 1) * i * 0.16; m.rotation.z = tilt; g.add(m); g.rotation.y = yaw + Math.PI; g.position.set(s.from.x, s.from.y + 0.7 - i * 0.08, s.from.z);
      sky.add({ obj: g, wait: go + i * 85, ms: ms * 0.62, tick: (k) => { mat.uniforms.k.value = k; mat.uniforms.t.value = k * 2; m.scale.setScalar(0.35 + (reach - 0.35) * out3(k)); } });
    }
    s.cells.forEach((p) => matter(p, 0.4, s.big ? 6 : 3, go + 60 + p.distanceTo(s.from) * 60, ms * 0.7, nature.way, 0.75));
    if (nature.bolt) bolt(s.to, go + 150); sky.shake(s.big ? 0.05 : 0.018, go + 150); motes(s.to, 0.9, 12, go + 100, ms * 0.7, false); return;
  }
  const land = s.near ? go : go + FLIGHT_MS;
  if (!s.near) { // sao chổi bay tới: đầu là vật chất lưu phái, đuôi là khí
    const g = new THREE.Group(), tail = paint("beam", s.color), head = new THREE.Mesh(new THREE.IcosahedronGeometry(s.big ? 0.2 : 0.12, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.color).lerp(new THREE.Color("#ffffff"), 0.65), fog: false })), cone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, s.big ? 0.3 : 0.17, s.big ? 1.9 : 1.2, 16, 1, true).translate(0, s.big ? 0.95 : 0.6, 0).rotateX(-Math.PI / 2), tail), a = s.from.clone().setY(s.from.y + 0.85), b = s.to.clone().setY(s.to.y + 0.35), arc = s.shape === "don" ? 0.35 : 1.3, p = new THREE.Vector3(), q = new THREE.Vector3(), at = (k: number, v: THREE.Vector3) => { v.lerpVectors(a, b, k); v.y += Math.sin(Math.PI * k) * arc; };
    g.add(head, cone); sky.add({ obj: g, wait: go, ms: FLIGHT_MS, tick: (k) => { tail.uniforms.k.value = 0.35; tail.uniforms.t.value = k; at(k, p); at(k + 0.04, q); g.position.copy(p); g.lookAt(q); } });
  }
  if (s.shape === "giang") { // lao tù: trận đồ phủ cả vùng, mỗi ô mọc vật chất vây quanh, khoá bằng cột khí mảnh
    seal(s.to, s.r + 0.3, land, ms * 1.1); if (!s.big) halo(s.to, HALO.gu, 1.9, land, ms);
    for (const p of s.cells) { const lag = land + p.distanceTo(s.to) * 90; matter(p, 0.46, 7, lag, ms, nature.way === "xoay" ? "xoay" : "moc", 0.95); pillar(p, 0.4, 1.1, lag, ms * 0.9); }
    if (nature.bolt) bolt(s.to, land); sky.shake(0.025, land); return;
  }
  if (s.shape === "don") {
    const r = s.big ? 0.95 : 0.55; seal(s.to, r * 1.25, land - 80, ms * 0.8); pillar(s.to, r * 0.42, s.big ? 3.2 : 1.7, land, ms * 0.7); burst(s.to, r, land, s.big ? 18 : 9); if (s.big) dome(s.to, r * 1.2, land); return;
  }
  // nổ, nổ lớn: pháp tướng hiện trên đầu mục tiêu, dộng cột khí xuống rồi vỡ ra nhiều đợt
  const r = s.r; seal(s.to, r * 1.1, go, ms); if (!s.big) halo(s.to, HALO.gu, 2, go, ms * 0.9);
  pillar(s.to, r * 0.36, s.big ? 3.8 : 2.4, land, ms * 0.75); dome(s.to, r, land); burst(s.to, r, land, s.big ? 30 : 14); wave(s.to, r * 1.1, land + 140);
  if (s.big) { dome(s.to, r * 0.7, land + 220); burst(s.to, r * 0.75, land + 260, 14); }
}

/** Tụ khí trước khi ra chiêu, hoặc vận công lên mình (self): trận đồ dưới chân, đốm khí hút vào tay */
export function gatherSkill(at: THREE.Vector3, color: string, look: Look, big: boolean, ms: number, self: boolean, sky: Sky) {
  color = deep(color);
  const mk = (geo: THREE.BufferGeometry, mode: keyof typeof MODE, kind = 0) => { const mat = paint(mode, color, kind), m = new THREE.Mesh(geo, mat); m.position.copy(at); return { mat, m }; }, r = big ? 1.15 : 0.7;
  const { mat, m } = mk(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), "seal"); m.position.y += 0.05;
  sky.add({ obj: m, wait: 0, ms: ms + 200, tick: (k) => { mat.uniforms.k.value = k * 0.8; mat.uniforms.t.value = (k * ms) / 500; m.scale.setScalar(r * (self ? 1 : 1.25 - k * 0.25)); } });
  const dot = paint("mote", color), n = big ? 34 : 18, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), dot, n), o = new THREE.Object3D(), bits = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), d: rnd(0.6, 1.4) * r, h: rnd(0, 1.6), off: Math.random(), s: rnd(0.4, 1) })); im.frustumCulled = false; im.position.copy(at); o.quaternion.copy(sky.eye);
  sky.add({ obj: im, wait: 0, ms, tick: (k) => { dot.uniforms.k.value = 0.2 + k * 0.5; bits.forEach((b, i) => { const q = (k * (1 + ms / 700) + b.off) % 1, an = b.a + q * 3.4, d = self ? b.d * 0.7 : b.d * (1 - q); o.position.set(Math.sin(an) * d, self ? q * 1.9 : b.h * (1 - q) + 0.75 * q, Math.cos(an) * d); o.scale.setScalar(b.s * Math.sin(Math.PI * q)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; } });
  if (self) for (const [w, h] of [[0.5, 1.9], [0.34, 2.3]]) { const c = mk(new THREE.CylinderGeometry(1, 0.8, 1, 24, 1, true).translate(0, 0.5, 0), "beam"); c.mat.depthTest = false; c.m.userData.back = true; sky.add({ obj: c.m, wait: 60, ms, tick: (k) => { c.mat.uniforms.k.value = k; c.mat.uniforms.t.value = (k * ms) / 1400; c.m.scale.set(w, h * out3(Math.min(1, k * 2.5)), w); c.m.rotation.y = k * 2; } }); }
  if (self || big) { const g = mk(new THREE.PlaneGeometry(2, 2), "halo", NATURE[look].halo); g.m.quaternion.copy(sky.eye); g.m.userData.back = true; g.mat.depthTest = false; g.m.position.y += 1.7; g.m.position.addScaledVector(new THREE.Vector3(0, 0, -1), 0.3); sky.add({ obj: g.m, wait: 0, ms: ms + 200, tick: (k) => { g.mat.uniforms.k.value = Math.min(0.75, k); g.mat.uniforms.t.value = (k * ms) / 1000; g.m.scale.setScalar((big ? HALO.move : HALO.gu) * (0.3 + 0.2 * out3(k))); } }); }
  sky.dim(big ? 0.45 : 0.15, 0, ms + 250);
}
