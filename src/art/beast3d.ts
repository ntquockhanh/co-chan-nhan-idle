/**
 * Rồng, rắn, rết, bàn vuốt cho kỹ năng 3D (skill3d): thân liền có vảy xếp lớp, đầu có hàm răng sừng bờm, vuốt có đốt ngón.
 * Con nào có vảy, vuốt, sừng thì theo data/skillForms (nguyên tác); tỉ lệ cơ thể, kiểu sừng bờm râu TỰ CHẾ theo rồng phương Đông.
 * Mọi hình quay mặt về +z, cỡ tính theo bán kính thân = 1.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = THREE.Vector3; export type Geo = THREE.BufferGeometry;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

/** Chất da: thịt vảy, kim loại, than hồng, nước, hồn ma, vỏ cây, ánh sáng */
export type Hide = "thit" | "kim" | "than" | "nuoc" | "hon" | "go" | "sang";
const HIDE: Record<Hide, number> = { thit: 0, kim: 1, than: 2, nuoc: 3, hon: 4, go: 5, sang: 6 };
/** Phần cơ thể, ghi theo từng đỉnh để cả con chỉ cần một vật liệu */
export const PART = { da: 0, sung: 1, mat: 2, mieng: 3, long: 4, cut: 5, giap: 6, rang: 7, nhan: 8, nhanCut: 9, long2: 10 }; // cut: da ở cổ tay, tan dần về phía bị cắt · giap: vỏ rết, mai rùa · nhan: da trơn · long2: bộ lông thú

const VERT = `attribute float part; varying vec2 vUv; varying vec3 vN, vW; varying float vPart;
void main() { vUv = uv; vPart = part; vec4 q = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
  #endif
  q = modelMatrix * q; vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * q; }`;
const FRAG = `uniform float k, t, hide, seed; uniform vec3 back, belly, horn, hair, glow; varying vec2 vUv; varying vec3 vN, vW; varying float vPart;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
// một lớp vảy: mép tròn chĩa về đuôi, vảy trước đè vảy sau
float scale1(vec2 p, float row) { float y = p.y - row, x = fract(p.x + .5 * mod(row, 2.)) - .5, d = length(vec2(x, min(0., y - .5))); return d > .5 ? -1. : (1. - y * .42) * (.55 + .45 * smoothstep(.5, .3, d)) + .16 * max(0., 1. - abs(x) * 5.); }
float height(vec2 u, float side) {
  if (hide > 2.5 && hide < 3.5) return fbm(vec2(u.x * 7., u.y * 1.3 + t * 5.)) * 1.5; // nước: sóng chạy dọc thân
  if (hide > 4.5 && hide < 5.5) return fbm(vec2(u.x * 16., u.y * .6)) * 1.6; // vỏ cây: thớ dọc
  if (vPart > 9.5) return .35 + noise(vec2(u.x * 44. + noise(u * 5.) * 3., u.y * 2.6)) * .5 + noise(vec2(u.x * 17., u.y * 1.4)) * .25; // lông: sợi xuôi thân
  if (vPart > 7.5) return .7 + fbm(vec2(u.x * 6., u.y * 3.)) * .3; // da trơn
  if (vPart > 5.5) return smoothstep(0., .12, fract(u.y)) * (1. - fract(u.y) * .4) + fbm(u * vec2(9., 5.)) * .15;
  if (side > .7) return 1. - fract(u.y * 1.1) * .8; // vảy bụng: bản ngang
  vec2 p = vec2((u.x + 1.) * 9., u.y * 2.9); float r = floor(p.y), a = scale1(p, r); return a > 0. ? a : max(0., scale1(p, r - 1.)); }
vec3 sky(vec3 r, float blur) { vec3 c = mix(vec3(.16, .11, .07), vec3(.62, .68, .74), smoothstep(-.35 - blur, .45 + blur, r.y)); return c + vec3(1.5, 1.25, .85) * pow(max(0., dot(r, normalize(vec3(-.5, .78, .3)))), mix(60., 6., blur)); }
void main() {
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW), S = normalize(vec3(-.5, .78, .3)); if (!gl_FrontFacing) N = -N;
  float side = abs(vUv.x), h = .8, rough = .42, metal = 0., gleam = 1., alpha = 1., tone = fbm(vUv * vec2(3., .7) + seed); vec3 c, lit = vec3(0.);
  bool skin = vPart < .5 || (vPart > 4.5 && vPart < 6.5) || vPart > 7.5; vec2 q = vUv;
  if (skin) {
    h = height(q, side); float e = .035, far = smoothstep(.3, 1.1, length(fwidth(vec2(q.x * 9., q.y * 2.9)))), hx = (height(q + vec2(e * .33, 0.), side) - h) / (e * .33), hy = (height(q + vec2(0., e), side) - h) / e;
    vec3 d1 = dFdx(vW), d2 = dFdy(vW), a = cross(d2, N), b = cross(N, d1); vec2 u1 = dFdx(q), u2 = dFdy(q); vec3 T = a * u1.x + b * u2.x, B = a * u1.y + b * u2.y; float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
    N = normalize(N - clamp(T * inv * hx * .1 + B * inv * hy * .22, -1.2, 1.2) * (1. - far) * (vPart > 9.5 ? .4 : vPart > 5.5 ? .5 : 1.)); h = mix(h, .7, far);
    float under = smoothstep(.62, .76, side) * (vPart > 5.5 ? .45 : 1.); c = mix(back * (.62 + tone * .75), belly, under); c = mix(c, back * .42, (1. - smoothstep(0., .3, side)) * .5); c *= .3 + .8 * smoothstep(.15, .85, h); // sống lưng sẫm, kẽ vảy tối
    c = mix(c, belly, smoothstep(.78, 1., h) * .16 * (1. - under));
    if (hide > .5 && hide < 1.5) { metal = 1.; rough = .26; }
    if (hide > 1.5 && hide < 2.5) { float f = fbm(vec2(vUv.x * 4., vUv.y * .8 - t * 2.4) + seed); c = mix(c, vec3(.05, .015, .01), .68 * (1. - under)); lit += mix(glow * .9, vec3(1., .78, .3), f * .8) * (pow(1. - smoothstep(.1, .62, h), 1.5) * 1.3 + under * .35 + smoothstep(.52, .82, f) * .4); rough = .5; } // than hồng: kẽ vảy rực lửa
    if (hide > 2.5 && hide < 3.5) { float f = fbm(vec2(vUv.x * 5., vUv.y * .9 + t * 4.)); c = mix(back * .45, back, f) + smoothstep(.62, .8, f) * .55; rough = .08; gleam = 2.; alpha = .8; }
    if (hide > 3.5 && hide < 4.5) { float edge = pow(1. - max(0., dot(N, E)), 2.2); c *= .4; lit += glow * glow * (.3 * h + .5 * smoothstep(.4, .75, fbm(vW.xy * 3. - t))) + mix(glow, vec3(1.), .45) * edge * 1.15; alpha = .86 + .14 * edge; }
    if (hide > 4.5 && hide < 5.5) { c = mix(back * .32, back, smoothstep(.3, .9, h)); rough = .8; }
    if (hide > 5.5) { float f = fbm(vec2(vUv.x * 4., vUv.y * .9 - t * 3.) + seed), v = max(0., dot(N, E)); c *= .25; lit += mix(glow, back, smoothstep(0., .6, v)) * (.5 + f * .5) + vec3(1., .97, .88) * pow(v, 2.2) * (.35 + f * .5) * smoothstep(.2, .8, h + .1); alpha = .93; } // ánh sáng tụ thành hình
  } else if (vPart > 6.5 && vPart < 7.5) { c = mix(vec3(.5, .36, .2), vec3(.95, .9, .78), smoothstep(0., .4, vUv.y)); rough = .18; gleam = 1.4; if (hide > 2.5) c = mix(c, horn, .6); // răng ngà
  } else if (vPart < 1.5) { // sừng, vuốt, răng: gốc sẫm có thớ, ngọn nhạt bóng
    float s = fbm(vec2(vUv.x * 14., vUv.y * 2.5)), u = clamp(vUv.y, 0., 1.); c = mix(horn * .34, horn, smoothstep(.0, .75, u + (s - .5) * .35)); c *= .75 + s * .5; rough = .24; gleam = 1.4; if (hide > .5 && hide < 1.5) metal = .8; if (hide > 1.5 && hide < 2.5) lit += glow * smoothstep(.45, 0., u) * .7; if (hide > 2.5 && hide < 4.5) lit += horn * .25;
  } else if (vPart < 2.5) { float s = smoothstep(.17, .1, abs(vUv.x)) * smoothstep(1., .7, abs(vUv.y)), r = length(vUv); c = vec3(0.); lit = mix(mix(glow, vec3(1., .93, .6), smoothstep(.9, .2, r)), vec3(.01), max(s, smoothstep(.85, 1., r))); rough = .06; gleam = 1.6; } // mắt: con ngươi dọc
  else if (vPart < 3.5) { c = mix(vec3(.2, .02, .02), vec3(.55, .1, .09), tone); rough = .2; if (hide > 1.5 && hide < 2.5) lit += glow * .8; if (hide > 2.5) c = back * .3; }
  else { float s = noise(vec2(vUv.x * 13., vUv.y * 1.5 + seed)), u = vUv.y; c = mix(hair * .35, hair, .35 + s * .7) * (.6 + u * .6); rough = .5; if (hide > 1.5 && hide < 2.5) lit += mix(glow, vec3(1., .75, .25), s) * (.35 + u * .5); if (hide > 2.5 && hide < 4.5) { lit += hair * .3; alpha = .8; } if (hide > 5.5) lit += mix(glow, vec3(1.), u * .5 + s * .3) * .75; }
  float nl = max(0., dot(N, S)), nv = max(.04, dot(N, E)), fr = pow(1. - nv, 5.); vec3 H = normalize(S + E); float a2 = pow(rough, 4.) + 1e-4, nh = max(0., dot(N, H)), D = a2 / (3.14 * pow(nh * nh * (a2 - 1.) + 1., 2.)); vec3 F0 = mix(vec3(.045), c, metal), F = F0 + (1. - F0) * fr * (1. - rough);
  float cave = .45 + .55 * smoothstep(.1, .7, h); vec3 col = c * (1. - metal) * (vec3(1.5, 1.32, 1.05) * nl + mix(vec3(.24, .18, .12), vec3(.5, .53, .56), N.y * .5 + .5) * cave) + (F * min(D, 9.) * nl * .55 + F * sky(reflect(-E, N), rough) * cave * (metal > .5 ? 1.35 : 1.)) * gleam + lit;
  if ((vPart > 4.5 && vPart < 5.5) || (vPart > 8.5 && vPart < 9.5)) { float w = vUv.y + (fbm(vW.xy * 7.) - .5) * 2.2; if (w < 1.4) discard; col += glow * smoothstep(2.2, 1.4, w) * 1.3; } // cổ tay tan thành khí
  float gone = max(1. - smoothstep(0., .07, k), smoothstep(.8, 1., k)), n = fbm(vW.xy * 5. + vW.z * 3.); if (n < gone * 1.05 - .02) discard; col += glow * step(.001, gone) * smoothstep(.12, 0., n - gone * 1.05) * 1.6; // hiện ra, tan đi như giấy cháy
  gl_FragColor = vec4(col / (1. + max(0., max(col.r, max(col.g, col.b)) - .8) * .5), alpha);
  #include <colorspace_fragment>
}`;
export interface Coat { hide: Hide; c: string; c2?: string; horn?: string; glow?: string }
export const coat = (o: Coat) => {
  const c = new THREE.Color(o.c), c2 = new THREE.Color(o.c2 ?? o.c), belly = o.hide === "than" ? new THREE.Color("#ffb44a") : c.clone().lerp(new THREE.Color("#fff1d0"), 0.55);
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: o.hide === "nuoc" || o.hide === "hon" || o.hide === "sang", uniforms: { k: { value: 0 }, t: { value: 0 }, seed: { value: Math.random() * 40 }, hide: { value: HIDE[o.hide] }, back: { value: c }, belly: { value: belly }, horn: { value: new THREE.Color(o.horn ?? "#e9dcc0") }, hair: { value: c2 }, glow: { value: new THREE.Color(o.glow ?? o.c2 ?? o.c) } } });
};

// ── Dựng khối: nối các vòng tiết diện thành ống liền ──
export interface Ring { p: V3; w: number; h: number; d?: number; side: V3; up: V3 } // w nửa ngang, h nửa cao phía trên, d phía dưới
type PartOf = number | ((x: number, i: number) => number);
/** uv.x: -1..1 quanh thân, 0 là sống lưng, ±1 là giữa bụng · uv.y: dọc thân, da thì đo bằng số lần bán kính để vảy luôn vuông, sừng thì 0..1 */
export function loft(rings: Ring[], cols: number, part: PartOf, bump?: (p: V3, out: V3) => number): Geo {
  const n = rings.length, m = cols + 1, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), kind = new Float32Array(n * m), idx: number[] = [], at = V(0, 0, 0), out = V(0, 0, 0); let run = 0;
  rings.forEach((r, i) => { if (i) run += r.p.distanceTo(rings[i - 1].p) / Math.max(0.05, (r.w + r.h + rings[i - 1].w + rings[i - 1].h) / 4);
    for (let j = 0; j < m; j++) { const x = (j / cols) * 2 - 1, a = x * Math.PI, c = Math.cos(a), o = i * m + j, pt = typeof part === "number" ? part : part(x, i);
      out.set(0, 0, 0).addScaledVector(r.side, Math.sin(a) * r.w).addScaledVector(r.up, c * (c > 0 ? r.h : r.d ?? r.h)); at.copy(r.p).add(out); if (bump) at.addScaledVector(out.normalize(), bump(at, out));
      at.toArray(pos, o * 3); uv[o * 2] = x; uv[o * 2 + 1] = pt === PART.da || pt === PART.cut || pt === PART.giap || pt >= PART.nhan ? run : i / (n - 1); kind[o] = pt; if (i && j) idx.push(o - m - 1, o - 1, o - m, o - m, o - 1, o); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("part", new THREE.BufferAttribute(kind, 1)); g.setIndex(idx); g.computeVertexNormals();
  const nm = g.attributes.normal, a = V(0, 0, 0); for (let i = 0; i < n; i++) { const s = i * m, e = s + cols; a.set(nm.getX(s) + nm.getX(e), nm.getY(s) + nm.getY(e), nm.getZ(s) + nm.getZ(e)).normalize(); nm.setXYZ(s, a.x, a.y, a.z); nm.setXYZ(e, a.x, a.y, a.z); } // khép mối nối dưới bụng
  return g;
}
/** Ống cong qua các điểm; r trả bán kính theo 0..1, flat bóp dẹt */
export const tube = (pts: V3[], r: (u: number) => number, part: number, n = 12, cols = 8, flat = 1, up = UP) => { const curve = new THREE.CatmullRomCurve3(pts); return loft(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), t = curve.getTangent(u), side = up.clone().cross(t).normalize(), w = Math.max(0.004, r(u)); return { p: curve.getPoint(u), w, h: w * flat, side, up: t.clone().cross(side).normalize() }; }), cols, part); };
export const all = (g: Geo[]) => mergeGeometries(g)!;
export const flip = (p: V3, x: number) => V(p.x * x, p.y, p.z);
/** Vuốt, răng: gốc to, cong đều, nhọn hoắt */
export const fang = (pts: V3[], r: number, flat = 1.25, n = 10, part = PART.sung) => tube(pts, (u) => r * (1 - u) ** 0.62 * (u < 0.12 ? 0.8 + u * 1.7 : 1), part, n, 8, flat);
export const bump = (x: number, y: number, z: number, r: number, amp: number) => (p: V3) => amp * Math.exp(-((Math.abs(p.x) - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2) / (r * r));
/** Bảng tiết diện: [z, nửa ngang, trên, dưới] nội suy trơn */
export const profile = (rows: number[][], n: number): Ring[] => { const z0 = rows[0][0], z1 = rows[rows.length - 1][0]; return Array.from({ length: n }, (_, i) => { const z = z0 + ((z1 - z0) * i) / (n - 1), j = Math.max(0, rows.slice(0, -1).filter((r) => r[0] < z - 1e-6).length - 1), a = rows[j], b = rows[j + 1], f = (z - a[0]) / (b[0] - a[0]), e = f * f * (3 - 2 * f), at = (q: number) => a[q] + (b[q] - a[q]) * e; return { p: V(0, 0, z), w: at(1), h: at(2), d: at(3), side: V(1, 0, 0), up: UP }; }); };
export const eye = (x: number, y: number, z: number, r: number): Geo => { const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / r, p.getY(i) / r); g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(p.count).fill(PART.mat), 1)); return g.translate(x, y, z); };
export const LR = [1, -1];

export interface Head { skull: Geo; jaw: Geo; hinge: V3 }
/** Đầu rồng: mõm dài, gò mày, hốc mắt, lỗ mũi phồng, răng nanh, sừng nhánh, bờm, râu */
export function dragonHead(horned: boolean): Head {
  const lumps = [bump(0.62, 0.86, 0.5, 0.3, 0.32), bump(0.86, 0.42, 0.72, 0.24, -0.2), bump(0.3, 0.5, 2.12, 0.2, 0.2), bump(0.3, 0.62, 2.26, 0.08, -0.16), bump(1, -0.1, 0, 0.34, 0.2), bump(0.55, 0.05, 1.5, 0.3, 0.08), bump(0, 0.75, 1.2, 0.3, 0.06)];
  const g: Geo[] = [loft(profile([[-1.3, 0.86, 0.86, 0.86], [-0.5, 1.02, 1, 0.8], [0.1, 1.06, 1.02, 0.5], [0.6, 0.92, 0.9, 0.3], [1, 0.66, 0.62, 0.24], [1.5, 0.54, 0.46, 0.22], [2, 0.58, 0.48, 0.2], [2.3, 0.46, 0.42, 0.14], [2.48, 0.04, 0.12, 0.02]], 44), 34, (x, i) => (Math.abs(x) > 0.66 && i > 17 ? PART.mieng : PART.da), (p) => lumps.reduce((s, f) => s + f(p), 0))];
  for (const x of LR) {
    g.push(eye(x * 0.7, 0.48, 0.74, 0.165));
    for (let i = 0; i < 8; i++) { const z = 0.75 + i * 0.2, big = i === 6 ? 2.3 : i === 3 ? 1.4 : 1, s = 0.17 * big, w = x * (0.5 - (i === 7 ? 0.16 : 0) + (i < 2 ? 0.14 - i * 0.07 : 0)); g.push(fang([V(w, -0.08, z), V(w * 1.05, -0.08 - s, z + 0.03), V(w, -0.08 - s * 2, z - 0.05)], 0.055 * big ** 0.6, 1, 6, PART.rang)); }
    g.push(tube([V(0.3, 0.45, 2.2), V(0.95, 0.75, 2.35), V(1.5, 0.35, 1.5), V(2, 0.75, 0.2), V(2.3, 0.4, -1.4), V(2.6, 0.8, -2.8)].map((p) => flip(p, x)), (u) => 0.062 * (1 - u * 0.88), PART.long, 26, 6)); // ria dài
    for (let i = 0; i < 3; i++) g.push(tube([V(0.95, 0.35 - i * 0.35, -0.3), V(1.5 - i * 0.1, 0.5 - i * 0.45, -0.9), V(1.75 - i * 0.15, 0.55 - i * 0.5, -1.7)].map((p) => flip(p, x)), (u) => 0.26 * Math.sin(Math.PI * (0.2 + u * 0.8)) + 0.01, PART.long, 9, 7, 0.3)); // vây má
    if (!horned) continue;
    g.push(tube([V(0.42, 0.9, -0.05), V(0.66, 1.6, -0.7), V(0.78, 2.05, -1.6), V(1.02, 2.75, -2.5)].map((p) => flip(p, x)), (u) => 0.21 * (1 - u) ** 0.7 + 0.012, PART.sung, 18, 9), fang([V(0.68, 1.62, -0.75), V(0.9, 2.05, -0.5), V(1.05, 2.55, -0.62)].map((p) => flip(p, x)), 0.12), fang([V(0.76, 2, -1.5), V(1.1, 2.2, -1.75), V(1.5, 2.65, -2.1)].map((p) => flip(p, x)), 0.1)); // sừng hươu hai nhánh
    g.push(tube([V(0.92, 0.62, -0.2), V(1.35, 1, -0.55), V(1.6, 1.12, -1.15)].map((p) => flip(p, x)), (u) => 0.24 * Math.sin(Math.PI * (0.25 + u * 0.75)) + 0.01, PART.da, 9, 8, 0.35)); // tai
  }
  if (horned) for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const a = ((i + (r % 2) * 0.5) / 14.5 - 0.5) * 3.8, s = Math.sin(a), c = Math.cos(a), z = -0.5 - r * 0.45, L = 1.35 + ((i * 7 + r * 3) % 5) * 0.24; g.push(tube([V(s * 0.85, c * 0.85, z), V(s * 1.25, c * 1.25, z - L * 0.35), V(s * 1.3, c * 1.3 + 0.12, z - L * 0.75), V(s * 1.5, c * 1.45 + 0.3, z - L * 1.2)], (u) => 0.15 * (1 - u) ** 0.8 * (0.6 + u) + 0.005, PART.long, 8, 5, 0.42)); } // bờm ba lớp
  const jaw: Geo[] = [loft(profile([[-0.2, 0.86, 0.1, 0.5], [0.4, 0.74, 0.07, 0.42], [1, 0.5, 0.05, 0.32], [1.6, 0.44, 0.06, 0.28], [1.95, 0.34, 0.08, 0.24], [2.1, 0.03, 0.03, 0.05]], 24), 24, (x, i) => (Math.abs(x) < 0.42 && i > 3 ? PART.mieng : PART.da))];
  for (const x of LR) for (let i = 0; i < 7; i++) { const z = 0.7 + i * 0.2, big = i === 5 ? 2 : 1, s = 0.15 * big, w = x * (0.46 - (i === 6 ? 0.14 : 0) + (i < 2 ? 0.12 - i * 0.05 : 0)); jaw.push(fang([V(w, 0.02, z), V(w * 1.04, 0.02 + s, z + 0.03), V(w, 0.02 + s * 2, z - 0.04)], 0.05 * big ** 0.6, 1, 6, PART.rang)); }
  jaw.push(tube([V(0, 0.08, 0.2), V(0, 0.2, 1.1), V(0, 0.12, 1.75), V(0, 0.3, 2.35)], (u) => 0.22 * (1 - u) ** 0.5 + 0.01, PART.mieng, 12, 8, 0.35));
  if (horned) for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.16; jaw.push(tube([V(x, -0.22, 1.7 - Math.abs(x)), V(x * 1.5, -0.7, 1.6), V(x * 1.7, -1.2, 1.15 + Math.abs(x))], (u) => 0.11 * (1 - u) ** 0.8 + 0.006, PART.long, 8, 6, 0.5)); } // râu cằm
  return { skull: all(g), jaw: all(jaw), hinge: V(0, -0.36, 0.05) };
}
/** Đầu rắn: tam giác dẹt, má tuyến độc bạnh, nanh cong, lưỡi chẻ */
export function snakeHead(): Head {
  const lumps = [bump(0.62, 0.55, 0.75, 0.26, 0.2), bump(0.86, 0.26, 0.86, 0.2, -0.14), bump(0.26, 0.3, 1.95, 0.1, -0.06), bump(1.2, -0.05, -0.05, 0.4, 0.14)];
  const g: Geo[] = [loft(profile([[-1.5, 0.84, 0.84, 0.84], [-0.9, 0.86, 0.72, 0.7], [-0.2, 1.24, 0.72, 0.36], [0.4, 1.14, 0.68, 0.22], [1, 0.8, 0.54, 0.16], [1.6, 0.56, 0.4, 0.14], [2, 0.42, 0.3, 0.1], [2.2, 0.03, 0.06, 0.02]], 38), 30, (x, i) => (Math.abs(x) > 0.66 && i > 17 ? PART.mieng : PART.da), (p) => lumps.reduce((s, f) => s + f(p), 0))];
  for (const x of LR) g.push(eye(x * 0.68, 0.36, 0.9, 0.17), fang([V(x * 0.3, -0.06, 1.7), V(x * 0.32, -0.42, 1.74), V(x * 0.3, -0.8, 1.5)], 0.075, 1, 9, PART.rang));
  const jaw: Geo[] = [loft(profile([[-0.4, 1.02, 0.08, 0.32], [0.4, 0.96, 0.05, 0.28], [1.2, 0.6, 0.04, 0.2], [1.8, 0.36, 0.05, 0.16], [2, 0.03, 0.02, 0.04]], 20), 22, (x, i) => (Math.abs(x) < 0.42 && i > 3 ? PART.mieng : PART.da))];
  for (const x of LR) jaw.push(tube([V(0, 0.1, 1), V(x * 0.02, 0.16, 2.2), V(x * 0.1, 0.22, 2.7), V(x * 0.34, 0.4, 3.15)], (u) => 0.06 * (1 - u * 0.75), PART.mieng, 14, 6, 0.5));
  return { skull: all(g), jaw: all(jaw), hinge: V(0, -0.22, 0) };
}
/** Đầu rết: giáp tròn, cặp hàm liềm, râu dài */
export function pedeHead(): Head {
  const g: Geo[] = [loft(profile([[-0.8, 0.9, 0.5, 0.4], [-0.2, 1.1, 0.62, 0.42], [0.5, 1, 0.52, 0.36], [0.95, 0.5, 0.3, 0.2], [1.05, 0.03, 0.03, 0.03]], 18), 24, PART.da)], jaw: Geo[] = [];
  for (const x of LR) { g.push(eye(x * 0.62, 0.34, 0.6, 0.16), tube([V(0.35, 0.3, 0.9), V(0.9, 1.1, 2), V(1.8, 1.2, 2.6), V(2.9, 0.5, 2.7)].map((p) => flip(p, x)), (u) => 0.08 * (1 - u * 0.7), PART.sung, 16, 6)); jaw.push(fang([V(0.8, 0, 0.3), V(1.35, -0.05, 1.1), V(0.95, -0.1, 1.95), V(0.12, -0.1, 2.2)].map((p) => flip(p, x)), 0.26, 0.8, 16)); }
  return { skull: all(g), jaw: all(jaw), hinge: V(0, -0.2, 0) };
}
/** Bàn vuốt: ngón có đốt gồ, vuốt sừng cong quặp xuống. toes: số ngón trước, có thêm một ngón cái đối diện */
function paw(toes: number): Geo[] {
  const g: Geo[] = [loft(profile([[-0.55, 0.34, 0.3, 0.28], [-0.1, 0.5, 0.36, 0.3], [0.35, 0.62, 0.34, 0.26], [0.62, 0.5, 0.24, 0.18], [0.74, 0.05, 0.06, 0.04]], 16), 22, PART.da)];
  const toe = (root: V3, a: number, L: number, r: number) => { const s = Math.sin(a), c = Math.cos(a), at = (f: number, y: number) => V(root.x + s * f * L, root.y + y * L, root.z + c * f * L), knob = (u: number) => r * (1 - u * 0.34) * (1 + 0.3 * Math.exp(-(((u - 0.34) / 0.1) ** 2)) + 0.24 * Math.exp(-(((u - 0.72) / 0.09) ** 2)));
    g.push(tube([at(-0.15, 0), at(0.28, 0.2), at(0.62, 0.17), at(0.95, -0.06)], knob, PART.da, 20, 12), tube([at(0.84, 0.06), at(1.18, 0.03), at(1.52, -0.22), at(1.62, -0.78)], (u) => r * 0.8 * (1 - u) ** 0.72 * (0.8 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 3))) + 0.003, PART.sung, 16, 10, 1.3)); };
  for (let i = 0; i < toes; i++) { const f = toes === 1 ? 0 : i / (toes - 1) - 0.5; toe(V(f * 0.82, 0.04, 0.42 - Math.abs(f) * 0.2), f * 0.95, 1.1 - Math.abs(f) * 0.22, 0.2); }
  toe(V(-0.38, -0.06, -0.12), -1.75, 0.8, 0.18); return g;
}
/** Vuốt lớn đứng riêng: bàn vuốt và cẳng tay gân guốc, cổ tay tan thành khí */
export const talons = (toes = 4) => all([...paw(toes), tube([V(0, 0.75, -2.3), V(0, 0.34, -1.5), V(0, 0.05, -0.85), V(0, 0, -0.35)], (u) => 0.5 - 0.2 * Math.sin(Math.PI * u * 0.62) - u * 0.02, PART.cut, 20, 22, 0.9)]);
/** Chân rồng bên x: đùi, khuỷu, cẳng, bàn vuốt */
export const dragonLeg = (x: number, toes: number) => all([tube([V(0, 0.2, 0), V(0.75, -0.2, -0.55), V(1.05, -0.75, -0.75), V(1.15, -1.2, -0.05), V(1.2, -1.5, 0.45)].map((p) => flip(p, x)), (u) => 0.5 - 0.3 * u + 0.1 * Math.exp(-(((u - 0.5) / 0.1) ** 2)), PART.da, 20, 14), ...paw(toes).map((g) => g.scale(0.95, 0.95, 0.95).rotateX(0.35).translate(x * 1.2, -1.55, 0.75)), fang([V(1.02, -0.62, -0.85), V(1.05, -0.5, -1.25), V(1.05, -0.2, -1.6)].map((p) => flip(p, x)), 0.12)]);
/** Gai lưng cong về đuôi */
export const spine = () => all([tube([V(0, 0, 0.3), V(0, 0.45, 0.05), V(0, 0.75, -0.35), V(0, 0.86, -0.85)], (u) => 0.36 * (1 - u) ** 0.85 + 0.006, PART.long, 9, 8, 0.24, V(1, 0, 0))]);
/** Chân rết: ba đốt, đầu nhọn */
export const pedeLeg = () => all(LR.map((x) => fang([V(0.8, -0.1, 0), V(1.7, 0.35, 0.1), V(2.3, -0.2, -0.1), V(2.6, -1, -0.35)].map((p) => flip(p, x)), 0.17, 1, 12)));

/** Thân liền: mỗi khung hình đặt lại các vòng theo đường đi. seat trả về false nếu đốt đó chưa ló ra */
export function trunk(n: number, step: number, fat: (u: number) => number, pede: boolean) {
  const cols = 20, g = loft(Array.from({ length: n }, (_, i) => { const w = Math.max(0.02, fat(i / (n - 1))); return { p: V(0, 0, -i * step), w, h: w, side: V(1, 0, 0), up: UP }; }), cols, pede ? PART.giap : PART.da), pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv; const m = cols + 1, dir = V(0, 0, 1), side = V(1, 0, 0), up = V(0, 1, 0), v = V(0, 0, 0), sn = Array.from({ length: m }, (_, j) => Math.sin(((j / cols) * 2 - 1) * Math.PI)), cs = sn.map((_, j) => Math.cos(((j / cols) * 2 - 1) * Math.PI));
  for (let i = 0; i < uv.count; i++) uv.setY(i, pede ? -Math.floor(i / m) / 6 : -uv.getY(i)); // vảy chĩa về đuôi; giáp rết mỗi đốt 6 vòng
  g.setIndex(Array.from(g.index!.array).reverse()); // vòng xếp từ đầu về đuôi nên phải lật mặt
  pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
  const lay = (r: number, spot: (i: number, p: V3) => void) => { const pts = Array.from({ length: n }, (_, i) => { const p = V(0, 0, 0); spot(i, p); return p; });
    for (let i = 0; i < n; i++) { dir.subVectors(pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]); if (dir.lengthSq() < 1e-9) dir.set(0, 0, 1); dir.normalize(); side.crossVectors(UP, dir); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(dir, side); const w = r * fat(i / (n - 1)) * (pede ? 0.82 + 0.26 * Math.sin(((i % 6) / 6) * Math.PI) : 1), hh = pede ? w * 0.6 : w;
      for (let j = 0; j < m; j++) { const o = i * m + j; v.copy(pts[i]).addScaledVector(side, sn[j] * w).addScaledVector(up, cs[j] * hh); pos.setXYZ(o, v.x, v.y, v.z); v.set(0, 0, 0).addScaledVector(side, sn[j]).addScaledVector(up, cs[j]); nor.setXYZ(o, v.x, v.y, v.z); } } pos.needsUpdate = nor.needsUpdate = true; };
  return { g, lay };
}
