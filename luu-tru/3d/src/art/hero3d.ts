/**
 * Nhân vật người chơi dạng 3D trên sân bàn cờ. Lưới và bộ xương: mô hình dựng bằng Meshy từ art-jobs/NV-3D-DUNG (CC BY 4.0, phải ghi nguồn),
 * đã giảm mặt, phủ màu từ hai hình mẫu và gắn da lại (tools/nguoi-3d/). Mặt quay về +z, đế giày ở y = 0, cao 1.
 * Chỉ sân bàn cờ 3D (BoardStage3D) dùng.
 */
import * as THREE from "three";
import model from "../assets/art/3d/nguoi.json";
import skinUrl from "../assets/art/3d/nguoi.webp";

/** thu thủ thế · chay · luot lướt · dam đấm · chuong chưởng · da đá · tu tụ lực trước khi ra chiêu · chieu đẩy hai chưởng · xuyen đâm chỉ · quat quét tay · no giơ trời dộng xuống ·
 *  giang quỳ áp chưởng xuống đất · van vận công lên mình · ne né · do khoanh tay đỡ · trung trúng đòn khuỵu một gối · guc gục thua · thang chắp tay · bay lơ lửng dang tay · lenh ở trên không chỉ tay ra lệnh */
export type HeroPose = "thu" | "chay" | "luot" | "dam" | "chuong" | "da" | "tu" | "chieu" | "xuyen" | "quat" | "no" | "giang" | "van" | "ne" | "do" | "trung" | "guc" | "thang";
const CHIN_UP = 18; // sân nhìn từ trên cao: đầu ngẩng thêm mấy độ cho thấy mặt

// ── Bộ xương lúc đứng thẳng, tay buông (T = trái là +x). vat/gau vạt trước, be/lau vạt bên, S vạt sau, toc tóc lưng, mai tóc trước ngực, ngon/dot/cai ngón tay ──
type Side = "T" | "P";
type Bone = "hong" | "lung" | "nguc" | "co" | "dau" | "toc1" | "toc2" | "toc3" | "vatS" | "gauS" | `${"xuong" | "vai" | "tay" | "ban" | "ngon" | "dot" | "cai" | "dui" | "ong" | "chan" | "mui" | "vat" | "gau" | "be" | "lau" | "mai"}${Side}`;
const NAMES = model.bones.map((b) => b[0] as Bone), ID = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Bone, number>, SIDES = ["T", "P"] as const;

/** Lưới da: vị trí, màu, tam giác, xương nằm liền nhau trong một khối nhị phân */
function body() {
  const raw = Uint8Array.from(atob(model.data), (c) => c.charCodeAt(0)), v = model.verts, g = new THREE.BufferGeometry(); let at = 0;
  const u16 = (n: number) => { const a = new Uint16Array(raw.buffer, at, n); at += n * 2; return a; }, u8 = (n: number) => { const a = raw.subarray(at, at + n); at += n; return a; };
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(u16(v * 3), (q, i) => q / 65535 - (i % 3 === 1 ? 0 : 0.5)), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(u16(v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(u16(model.faces * 3), 1));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(u8(v * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(u8(v * 4), 4, true));
  g.computeVertexNormals(); return smoothSeam(g);
}
/** Đường nối hai nửa màu tách đỉnh ra: lấy chung pháp tuyến để không lộ vết */
function smoothSeam(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map<string, THREE.Vector3>(), key = (i: number) => `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k), v = new THREE.Vector3().fromBufferAttribute(n, i); if (s) s.add(v); else sum.set(k, v); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!, l = s.length() || 1; n.setXYZ(i, s.x / l, s.y / l, s.z / l); }
  return g;
}
/** Vỏ lộn trái phình theo pháp tuyến: thành nét viền */
function shell(color: string, wide: number, under = true) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false, transparent: true, depthWrite: under });
  m.onBeforeCompile = (sh) => { sh.uniforms.wide = { value: wide }; sh.vertexShader = "uniform float wide;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * wide;"); };
  m.customProgramCacheKey = () => "hero-shell";
  return m;
}

// ── Động tác: góc từng khớp tính bằng độ [x, y, z]. x âm là đưa ra trước; tay z dương (trái) là dang ra ──
type Pose = Partial<Record<Bone, [number, number, number]>> & { lift?: number; up?: [number, number]; quy?: [number, number]; nam?: [number, number] }; // [trái, phải]: up chân rời đất (đá), quy gối chạm đất, nam nắm tay
const ST = (t: number) => Math.sin(t * Math.PI * 2);
const ease = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
// Viết cho lúc đánh sang phải: ngực hé về máy quay, tay chân trái ở phía địch. Đánh sang trái thì lật (mirror)
const LUNGE: Pose = { duiT: [-70, 34, 10], ongT: [62, 0, 0], duiP: [34, -34, -16], ongP: [14, 0, 0] };
const GUARD: Pose = { hong: [4, -34, 0], nguc: [6, -6, 0], dau: [-6, 32, 0], duiT: [-46, 34, 12], ongT: [50, 0, 0], duiP: [6, -30, -20], ongP: [40, 0, 0], vaiT: [-66, 34, 6], tayT: [-52, 0, 0], vaiP: [-34, 10, -12], tayP: [-104, 0, 0], nam: [0.55, 0.9] };
const WIND: Pose = { ...GUARD, hong: [0, -58, 0], nguc: [2, -16, 0], dau: [-4, 62, 0], vaiT: [30, 0, 22], tayT: [-118, 0, 0], vaiP: [-60, 50, -10], tayP: [-70, 0, 0], nam: [0.95, 0.95] };
const PUNCH: Pose = { ...LUNGE, hong: [8, -26, 0], nguc: [8, -12, 0], dau: [-12, 32, 0], vaiT: [-98, 38, 0], tayT: [-3, 0, 0], vaiP: [36, 0, -24], tayP: [-116, 0, 0], nam: [0.95, 0.95] };
const DRAW: Pose = { ...GUARD, hong: [-6, -30, 0], nguc: [-8, 0, 0], dau: [4, 24, 0], vaiT: [-10, 20, 30], tayT: [-124, 0, 0], banT: [50, 0, 0], vaiP: [-10, 0, -34], tayP: [-124, 0, 0], banP: [50, 0, 0] };
const PUSH: Pose = { ...LUNGE, hong: [10, -26, 0], nguc: [10, -4, 0], dau: [-16, 26, 0], vaiT: [-108, 26, -4], tayT: [-8, 0, 0], banT: [-76, 0, 0], vaiP: [-108, 32, 4], tayP: [-14, 0, 0], banP: [-76, 0, 0], nam: [0.06, 0.06] };
const HORSE: Pose = { hong: [6, -28, 0], nguc: [2, 0, 0], dau: [-6, 26, 0], duiT: [-60, 38, 14], ongT: [80, 0, 0], duiP: [-30, -42, -18], ongP: [74, 0, 0] };
const PALM: Pose = { ...LUNGE, hong: [8, 16, 0], nguc: [8, 16, 0], dau: [-12, -28, 0], duiT: [-70, -8, 6], duiP: [34, -60, -12], vaiP: [-98, -22, 0], tayP: [-4, 0, 0], banP: [-74, 0, 0], vaiT: [24, 0, 18], tayT: [-112, 0, 0], nam: [0.06, 0.06] };
const PALM_WIND: Pose = { ...GUARD, hong: [2, -52, 0], nguc: [0, -14, 0], dau: [-4, 58, 0], vaiP: [28, 0, -24], tayP: [-122, 0, 0], banP: [-40, 0, 0], vaiT: [-80, 34, 0], tayT: [-30, 0, 0] };
const CHAMBER: Pose = { ...GUARD, hong: [-4, -30, 0], dau: [0, 30, 0], duiT: [-92, 26, 6], ongT: [112, 0, 0], duiP: [2, -26, -8], ongP: [18, 0, 0], up: [1, 0], nam: [0.95, 0.95] };
const KICK: Pose = { hong: [-16, -34, 0], nguc: [-4, -8, 0], dau: [8, 40, 0], duiT: [-82, 34, 4], ongT: [4, 0, 0], chanT: [-14, 0, 0], duiP: [16, -30, -8], ongP: [10, 0, 0], vaiT: [-24, 0, 44], tayT: [-50, 0, 0], vaiP: [-46, 20, -14], tayP: [-96, 0, 0], up: [1, 0], nam: [0.95, 0.95] };
const THRUST: Pose = { ...LUNGE, hong: [6, -48, 0], nguc: [4, -14, 0], dau: [-8, 60, 0], duiT: [-76, 50, 8], vaiT: [-96, 62, 0], tayT: [0, 0, 0], banT: [-4, 0, 0], vaiP: [-40, -66, -46], tayP: [-24, 0, 0], banP: [-30, 0, 0], nam: [0.02, 0.6] };
const COIL: Pose = { ...HORSE, hong: [6, 14, 0], nguc: [6, 14, 0], dau: [-8, -26, 0], vaiT: [-78, -46, 0], tayT: [-62, 0, 0], vaiP: [-20, 0, -30], tayP: [-70, 0, 0] };
const SWEEP: Pose = { ...LUNGE, hong: [6, -52, 0], nguc: [2, -16, 0], dau: [-8, 66, 0], duiT: [-66, 54, 10], vaiT: [-90, 84, 6], tayT: [-4, 0, 0], banT: [-24, 0, 0], vaiP: [-30, -10, -58], tayP: [-28, 0, 0] };
const SKY: Pose = { ...GUARD, hong: [-8, -30, 0], nguc: [-12, 0, 0], dau: [-14, 24, 0], duiT: [-22, 28, 10], ongT: [20, 0, 0], duiP: [6, -26, -14], ongP: [16, 0, 0], vaiT: [-158, 8, 16], tayT: [-22, 0, 0], banT: [-30, 0, 0], vaiP: [-158, -8, -16], tayP: [-22, 0, 0], banP: [-30, 0, 0] };
const SLAM: Pose = { ...LUNGE, hong: [22, -26, 0], nguc: [22, -2, 0], dau: [-34, 26, 0], duiT: [-88, 34, 10], ongT: [84, 0, 0], vaiT: [-92, 24, 0], tayT: [-10, 0, 0], banT: [-64, 0, 0], vaiP: [-92, 28, 0], tayP: [-14, 0, 0], banP: [-64, 0, 0], nam: [0.06, 0.06] };
const KNEE: Pose = { duiT: [-104, 22, 6], ongT: [92, 0, 0], duiP: [-18, -14, -6], ongP: [100, 0, 0], quy: [0, 1] }; // một gối chạm đất
const GROUND: Pose = { ...KNEE, hong: [30, -26, 0], nguc: [30, 0, 0], dau: [-36, 22, 0], duiT: [-122, 26, 10], vaiT: [-76, 14, 6], tayT: [-8, 0, 0], banT: [-70, 0, 0], vaiP: [48, 0, -36], tayP: [-24, 0, 0], nam: [0.06, 0.06] };
const SEAL: Pose = { hong: [0, -40, 0], nguc: [0, 0, 0], dau: [4, 30, 0], duiT: [-10, 20, 8], ongT: [10, 0, 0], duiP: [-4, -20, -10], ongP: [10, 0, 0], vaiT: [-46, -28, 14], tayT: [-104, 0, 0], vaiP: [-46, 28, -14], tayP: [-104, 0, 0] };
const OPEN: Pose = { ...SEAL, hong: [-4, -40, 0], nguc: [-10, 0, 0], dau: [-14, 30, 0], vaiT: [-44, 30, 52], tayT: [-46, 0, 0], banT: [30, 0, 0], vaiP: [-44, -30, -52], tayP: [-46, 0, 0], banP: [30, 0, 0], nam: [0.06, 0.06] };
const SLIP: Pose = { hong: [-6, -66, -8], nguc: [-14, -10, -12], dau: [4, 62, 10], duiT: [-26, 40, 10], ongT: [34, 0, 0], duiP: [-34, -30, -24], ongP: [70, 0, 0], vaiT: [-34, 10, 34], tayT: [-70, 0, 0], vaiP: [-14, 0, -52], tayP: [-56, 0, 0] };
const BLOCK: Pose = { ...HORSE, hong: [12, -26, 0], nguc: [12, 0, 0], dau: [4, 24, 0], vaiT: [-82, -26, 6], tayT: [-88, 0, 0], vaiP: [-76, 30, -6], tayP: [-94, 0, 0], nam: [0.95, 0.95] };
const FOLD: Pose = { hong: [22, -34, 0], nguc: [30, 6, 4], dau: [22, 14, 6], duiT: [-52, 28, 12], ongT: [54, 0, 0], duiP: [-20, -26, -18], ongP: [56, 0, 0], vaiT: [-38, -30, 14], tayT: [-96, 0, 0], vaiP: [-30, 30, -14], tayP: [-100, 0, 0] }; // gập người vì trúng đòn
const HURT: Pose = { ...KNEE, hong: [16, -30, 0], nguc: [22, 2, 3], dau: [8, 20, 4], duiT: [-110, 28, 8], vaiT: [-62, 4, 6], tayT: [-34, 0, 0], banT: [-20, 0, 0], vaiP: [-26, 38, -6], tayP: [-112, 0, 0] }; // tay chống gối, tay ôm ngực
const DOWN: Pose = { hong: [28, -34, 0], nguc: [32, 0, 0], dau: [24, 10, 6], duiT: [-52, 14, 8], ongT: [104, 0, 0], duiP: [-52, -14, -8], ongP: [104, 0, 0], quy: [1, 1], vaiT: [-82, 10, 10], tayT: [-6, 0, 0], banT: [-64, 0, 0], vaiP: [-78, -8, -10], tayP: [-16, 0, 0], banP: [-60, 0, 0], nam: [0.06, 0.06] }; // hai gối, hai tay chống đất
const WIN: Pose = { hong: [0, -46, 0], nguc: [2, 0, 0], dau: [8, 10, 0], duiT: [-3, 10, 7], ongT: [4, 0, 0], duiP: [0, -10, -7], ongP: [4, 0, 0], vaiT: [-54, -30, 20], tayT: [-84, 0, 0], banT: [-6, 0, 0], vaiP: [-54, 30, -20], tayP: [-84, 0, 0], banP: [-6, 0, 0] }; // chắp tay thi lễ
const blend = (a: Pose, b: Pose, k: number): Pose => { const o: Pose = {}; for (const n of NAMES) { if (!a[n] && !b[n]) continue; const p = a[n] ?? [0, 0, 0], q = b[n] ?? [0, 0, 0]; o[n] = [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * k) as [number, number, number]; } o.lift = (a.lift ?? 0) + ((b.lift ?? 0) - (a.lift ?? 0)) * k; for (const w of ["up", "quy", "nam"] as const) { const d = w === "nam" ? 0.3 : 0, p = a[w] ?? [d, d], q = b[w] ?? [d, d]; o[w] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; } return o; };
/** Chuỗi thế: [giây tới nơi, thế]. Bắt đầu từ thế thủ, giữ thế cuối. Con số tự đặt; đòn phải chạm trước khi hết một nhịp nhanh (230 ms) */
const MOVES: Partial<Record<HeroPose, [number, Pose][]>> = {
  dam: [[0.09, WIND], [0.17, PUNCH]], chuong: [[0.09, PALM_WIND], [0.18, PALM]], da: [[0.1, CHAMBER], [0.18, KICK], [0.34, KICK], [0.46, CHAMBER], [0.62, GUARD]],
  chieu: [[0.09, DRAW], [0.17, PUSH]], xuyen: [[0.09, WIND], [0.17, THRUST]], quat: [[0.09, COIL], [0.24, SWEEP]], no: [[0.13, SKY], [0.24, SLAM]], giang: [[0.1, SKY], [0.22, GROUND]],
  van: [[0.16, SEAL], [0.5, OPEN]], ne: [[0.12, SLIP]], do: [[0.08, BLOCK]], trung: [[0.08, FOLD], [0.3, HURT]], guc: [[0.1, FOLD], [0.4, HURT], [0.95, DOWN]],
};
const LEAD: Partial<Record<Bone, number>> = { nguc: 0.86, dau: 0.7, vaiT: 0.78, vaiP: 0.78, tayT: 0.62, tayP: 0.62, banT: 0.48, banP: 0.48 }; // lực đi từ hông ra: ngực, vai, khuỷu, bàn tay tới sau dần
const LOOPS = new Set<HeroPose>(["chay", "luot", "tu"]), CALMING = new Set<HeroPose>(["thu", "thang"]);
function poseAt(name: HeroPose, t: number): Pose {
  const keys = MOVES[name];
  if (keys) {
    let at = 0, from = GUARD;
    for (const [end, to] of keys) { if (t < end) return blend(from, to, ease((t - at) / (end - at))); at = end; from = to; }
    const p = blend(from, {}, 0), pant = ST((t - at) / (name === "trung" || name === "guc" ? 0.9 : 2.4)) * (name === "trung" || name === "guc" ? 3 : 1); // giữ thế vẫn thở; bị thương thì thở dốc
    p.nguc![0] += pant; p.dau![0] -= pant * 0.6; return p;
  }
  if (name === "luot") return { hong: [38, 0, 0], nguc: [12, -10, 0], dau: [-40, 8, 0], duiT: [-92, 4, 3], ongT: [66, 0, 0], duiP: [22, -4, -3], ongP: [26, 0, 0], chanP: [40, 0, 0], vaiT: [44, 0, 26], tayT: [-14, 0, 0], vaiP: [52, 0, -26], tayP: [-10, 0, 0], lift: 0.05 };
  if (name === "tu") { // hai tay ôm vòng tụ khí trước bụng, người trầm dần xuống
    const a = ST(t / 1.5), b = Math.cos((t / 1.5) * Math.PI * 2), sink = ease(t / 0.6);
    return blend(GUARD, { ...HORSE, hong: [6 + a, -28 + b * 5, 0], nguc: [4, b * 7, 0], vaiT: [-58 + a * 26, 8 + b * 20, 14], tayT: [-72 - b * 18, 0, 0], banT: [-20 + a * 24, 0, 0], vaiP: [-58 - a * 26, -8 + b * 20, -14], tayP: [-72 + b * 18, 0, 0], banP: [-20 - a * 24, 0, 0] }, sink);
  }
  // thở, dồn trọng tâm từ chân này sang chân kia, đầu đảo nhìn: các nhịp lệch nhau nên không lặp máy móc
  const s = ST(t / 2.6), w = ST(t / 6.1), g = ST(t / 9.7), p = blend(name === "thang" ? WIN : GUARD, {}, 0);
  p.hong![1] += w * 3; p.hong![2] += w * 1.6; p.nguc![0] += s * 2; p.nguc![1] -= w * 2; p.nguc![2] -= w * 1.2; p.dau![1] += g * 6; p.dau![0] -= s; p.vaiT![0] += s * 2.6; p.vaiP![0] += s * 2.2; p.tayT![0] -= ST(t / 2.6 - 0.12) * 3; p.tayP![0] -= ST(t / 2.6 - 0.18) * 3;
  p.ongT![0] += s * 2 + w * 3; p.duiT![0] -= s + w * 1.5; return p;
}

/** Một thế đã tính xong: góc xoay từng xương; high = hông cao bao nhiêu theo chuyển động thu sẵn */
interface Stand { q: THREE.Quaternion[]; up: [number, number]; quy: [number, number]; lift: number; high?: number }
const RAD = Math.PI / 180, turn = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, "YXZ")), part = (q: THREE.Quaternion, k: number) => new THREE.Quaternion().slerp(q, k);
/** Thế viết tay thành góc xoay: lưng cong đều hai đốt, cổ và đầu chia nhau, bàn tay nắm theo `nam` */
function solve(p: Pose): Stand {
  const q = NAMES.map((n) => { const a = p[n]; return a ? turn(...a) : new THREE.Quaternion(); }), set = (n: Bone, v: THREE.Quaternion) => { q[ID[n]] = v; };
  if (!p.lung) { const n = q[ID.nguc]; set("lung", part(n, 0.5)); set("nguc", part(n, 0.5)); }
  if (!p.co) { const n = q[ID.dau]; set("co", part(n, 0.4)); set("dau", part(n, 0.6)); }
  SIDES.forEach((k, i) => grip(q, k, p.nam?.[i] ?? 0.3));
  return { q, up: p.up ?? [0, 0], quy: p.quy ?? [0, 0], lift: p.lift ?? 0 };
}
/** 0 xoè thẳng, 1 nắm chặt. Lòng bàn tay quay vào người */
function grip(q: THREE.Quaternion[], k: Side, much: number) { const s = k === "T" ? -1 : 1; q[ID[`ngon${k}`]] = turn(0, 0, s * much * 82); q[ID[`dot${k}`]] = turn(0, 0, s * much * 105); q[ID[`cai${k}`]] = turn(-much * 20, 0, s * much * 55); }
const TWIN = NAMES.map((n) => ID[(/[TP]$/.test(n) ? n.slice(0, -1) + (n.endsWith("T") ? "P" : "T") : n) as Bone]);
const flip = (s: Stand): Stand => ({ ...s, q: TWIN.map((j) => { const a = s.q[j]; return new THREE.Quaternion(a.x, -a.y, -a.z, a.w); }), up: [s.up[1], s.up[0]], quy: [s.quy[1], s.quy[0]] });

const GLOW = 0.75; // tự sáng một phần để áo đen không chìm vào sân
const span = (name: HeroPose) => MOVES[name]?.at(-1)![0] ?? 0;
const FPS = 20, STRIDE = model.chay as [number, number[][]][]; // chạy: chuyển động thu từ người thật (Meshy), khung cuối trùng khung đầu
/** Dáng chạy ở giây t, nội suy giữa hai khung */
function running(t: number): Stand {
  const at = (t * FPS) % (STRIDE.length - 1), i = Math.floor(at), k = at - i, a = STRIDE[i], b = STRIDE[i + 1], q = NAMES.map(() => new THREE.Quaternion());
  model.chayBones.forEach((n, j) => q[ID[n as Bone]].fromArray(a[1][j]).slerp(new THREE.Quaternion().fromArray(b[1][j]), k));
  for (const s of SIDES) grip(q, s, 0.6);
  return { q, up: [0, 0], quy: [0, 0], lift: 0, high: a[0] + (b[0] - a[0]) * k };
}
const standAt = (name: HeroPose, t: number): Stand => (name === "chay" ? running(t) : solve(poseAt(name, t)));

/** Chuỗi đòn không nghỉ của bóng Vạn Ngã: lấy đà rồi ra đòn nối nhau thành vòng, đã làm mượt nên không có nhịp dừng. TỰ CHẾ */
export const COMBO = { beat: 0.6, wind: 0.24, hit: 0.44 }; // giây: mỗi đòn dài bao lâu · lấy đà xong lúc nào · đòn tới đích lúc nào
const CHAIN: [Pose, Pose][] = [[WIND, PUNCH], [CHAMBER, KICK], [PALM_WIND, PALM], [WIND, THRUST], [COIL, SWEEP]], TICK = 40, SOFT = 0.055; // TICK: khung mỗi giây · SOFT: độ làm mượt (giây)
export const COMBO_SPAN = CHAIN.length * COMBO.beat;
let chain: Stand[] | null = null, tall: number[] | null = null; // tall: hông cao bao nhiêu ở từng khung, làm mượt để đổi chân trụ không nấc
function combo(): Stand[] {
  if (chain) return chain;
  const keys = CHAIN.flatMap(([a, b], i): [number, Pose][] => [[i * COMBO.beat + COMBO.wind, a], [i * COMBO.beat + COMBO.hit, b]]), n = Math.round(COMBO_SPAN * TICK);
  const raw = Array.from({ length: n }, (_, f) => { const t = f / TICK; let j = keys.findIndex(([at]) => at > t); if (j < 0) j = keys.length; const [a, from] = keys[(j + keys.length - 1) % keys.length], [b, to] = keys[j % keys.length], t0 = j === 0 ? a - COMBO_SPAN : a, t1 = j === keys.length ? b + COMBO_SPAN : b; return solve(blend(from, to, (t - t0) / (t1 - t0))); });
  const wide = Math.ceil(SOFT * 3 * TICK), near = Array.from({ length: wide * 2 + 1 }, (_, i) => i - wide), at = (f: number) => raw[((f % n) + n) % n];
  const mean = (f: number, late: number, read: (s: Stand) => number) => { let v = 0, all = 0; for (const d of near) { const w = Math.exp(-(((d + late) / (SOFT * TICK)) ** 2) / 2); v += read(at(f + d)) * w; all += w; } return v / all; };
  return (chain = raw.map((s, f) => { const two = (k: "up" | "quy", i: 0 | 1) => mean(f, 0, (o) => o[k][i]);
    return { q: NAMES.map((b, i) => { const c = s.q[i], late = (1 - (LEAD[b] ?? 1)) * 0.07 * TICK, side = (o: Stand) => (o.q[i].dot(c) < 0 ? -1 : 1); return new THREE.Quaternion(mean(f, late, (o) => o.q[i].x * side(o)), mean(f, late, (o) => o.q[i].y * side(o)), mean(f, late, (o) => o.q[i].z * side(o)), mean(f, late, (o) => o.q[i].w * side(o))).normalize(); }), up: [two("up", 0), two("up", 1)], quy: [two("quy", 0), two("quy", 1)], lift: mean(f, 0, (o) => o.lift) }; }));
}

const SOLE = 0.058; // cổ chân cao hơn đế giày
let shared: { geo: THREE.BufferGeometry; map: THREE.Texture | null } | null = null;
let thin: THREE.BufferGeometry | null = null, fair: THREE.BufferGeometry | null = null; // lưới cho bóng: máy yếu, máy khoẻ
export const HERO_TALL = 1.75, HERO_LEAN = 0.3; // cao mấy ô, ngả ra sau mấy radian cho đỡ bẹp khi nhìn từ trên cao
export class Hero3D {
  root = new THREE.Group(); private bones: THREE.Bone[]; private skeleton: THREE.Skeleton; private mats: THREE.Material[] = [];
  private now: Stand; private name: HeroPose = "thu"; private beat?: string; private t = 0; private wave = 0; private rise = 0; private yaw = 0; aim = 0;
  /** ready: gọi khi ảnh màu tải xong, để sân vẽ lại */
  constructor(line: number, rim: number, ready?: () => void, bare = false) { // bare: chỉ lấy bộ xương, da do HeroShades khoác
    if (!shared) { const map = typeof skinUrl === "string" ? new THREE.TextureLoader().load(skinUrl, ready) : null; if (map) { map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; } shared = { geo: body(), map }; }
    this.bones = model.bones.map(([n, , x, y, z]) => { const b = new THREE.Bone(); b.name = n as string; b.position.set(x as number, y as number, z as number); return b; });
    model.bones.forEach(([, up], i) => { if (up) this.bones[ID[up as Bone]].add(this.bones[i]); });
    this.root.add(this.bones[0]);
    const one = new THREE.Vector3(1, 1, 1), sk = (this.skeleton = new THREE.Skeleton(this.bones, model.bind.map(([x, y, z, a, b, c, d]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(a, b, c, d), one).invert())));
    this.now = solve(GUARD); if (bare) { this.step(0, true); return; }
    const add = (m: THREE.Material, order: number) => { const q = new THREE.SkinnedMesh(shared!.geo, m); q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; q.renderOrder = order; this.mats.push(m); this.root.add(q); return q; };
    add(shell("#fff4dc", rim, false), 1); add(shell("#1d1816", line), 2);
    add(new THREE.MeshLambertMaterial({ map: shared.map, emissiveMap: shared.map, emissive: shared.map ? "#ffffff" : "#000000", emissiveIntensity: GLOW, fog: false, transparent: true, side: THREE.DoubleSide }), 3).castShadow = true;
    this.step(0, true);
  }
  /** Da của một cái bóng khoác lên bộ xương này, đặt đâu cũng được. Khối bao đặt sẵn, kẻo three.js duyệt từng đỉnh lúc bóng vừa hiện làm khựng một nhịp */
  cloak(m: THREE.Material, light: boolean) { const q = new THREE.SkinnedMesh(light ? (thin ??= slim(shared!.geo, 0.026)) : (fair ??= slim(shared!.geo, 0.013)), m); q.bindMode = "detached"; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1); q.bind(this.skeleton, new THREE.Matrix4()); q.frustumCulled = false; return q; }
  /** Dáng ở giây t của chuỗi đòn liên tục. Chỉ phụ thuộc t nên hai bộ xương cùng t thì giống hệt nhau */
  flow(t: number) {
    const all = combo();
    if (!tall) { const raw = all.map((s) => { this.now = s; this.bones.forEach((o, j) => o.quaternion.copy(s.q[j])); this.stand(false); return this.bones[0].position.y; }), n = raw.length, wide = Math.round(SOFT * 4 * TICK); tall = raw.map((_, i) => { let v = 0, sum = 0; for (let d = -wide; d <= wide; d++) { const w = Math.exp(-((d / (SOFT * 1.4 * TICK)) ** 2) / 2); v += raw[(i + d + n) % n] * w; sum += w; } return v / sum; }); }
    const f = (((t % COMBO_SPAN) + COMBO_SPAN) % COMBO_SPAN) * TICK, i = Math.floor(f) % all.length, k = f - Math.floor(f), back = Math.sin(this.aim) < -0.01, a = back ? flip(all[i]) : all[i], b = back ? flip(all[(i + 1) % all.length]) : all[(i + 1) % all.length], two = (p: [number, number], q: [number, number]): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    this.now = { q: a.q.map((q, j) => q.clone().slerp(b.q[j], k)), up: two(a.up, b.up), quy: two(a.quy, b.quy), lift: 0, high: tall[i] + (tall[(i + 1) % all.length] - tall[i]) * k }; this.root.rotation.y = this.yaw = this.aim; this.wave = t;
    this.bones.forEach((o, j) => o.quaternion.copy(this.now.q[j])); this.bones[ID.dau].quaternion.multiply(turn(-CHIN_UP, 0, 0)); this.stand(false); this.drape(true); this.settle();
  }
  settle() { this.root.updateMatrixWorld(true); }
  /** beat đổi mà thế không đổi thì ra đòn lại từ đầu (hai đòn liền nhau); chạy và đứng thì nối tiếp */
  play(name: HeroPose, beat?: string) {
    if (name === this.name && (beat === this.beat || LOOPS.has(name) || CALMING.has(name))) return;
    if (this.name === "trung" || this.name === "giang") this.rise = 0.7; // đang quỳ thì chống gối đứng dậy từ từ
    this.name = name; this.beat = beat; this.t = 0;
  }
  set opacity(o: number) { for (const m of this.mats) m.opacity = o; }
  /** Trả về true khi còn đang diễn (cần vẽ đủ nhịp); false là chỉ còn thở. snap: vào thế ngay, không chuyển dần */
  step(dt: number, snap = false): boolean {
    this.t += dt; this.wave += dt; this.rise = Math.max(0, this.rise - dt);
    const s = standAt(this.name, this.t), goal = Math.sin(this.aim) < -0.01 ? flip(s) : s;
    const quick = CALMING.has(this.name) ? (this.rise ? 5 : 9) : this.name === "tu" ? 12 : 34, near = (lead = 1) => (snap ? 1 : 1 - Math.exp(-dt * quick * lead)), k = near(), mix = (a: number, b: number) => a + (b - a) * k, two = (a: [number, number], b: [number, number]): [number, number] => [mix(a[0], b[0]), mix(a[1], b[1])];
    NAMES.forEach((n, i) => this.now.q[i].slerp(goal.q[i], near(LEAD[n])));
    this.now = { q: this.now.q, up: two(this.now.up, goal.up), quy: two(this.now.quy, goal.quy), lift: mix(this.now.lift, goal.lift), high: goal.high };
    let d = this.aim - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * (snap ? 1 : 1 - Math.exp(-dt * 14)); this.root.rotation.y = this.yaw;
    this.bones.forEach((b, i) => b.quaternion.copy(this.now.q[i]));
    if (this.name !== "trung" && this.name !== "guc") this.bones[ID.dau].quaternion.multiply(turn(-CHIN_UP, 0, 0));
    const run = this.name === "chay" || this.name === "luot"; this.stand(run || goal.high != null); this.drape(run);
    return LOOPS.has(this.name) || this.t < span(this.name) + 0.7;
  }
  /** Hướng của một xương so với cả người: [cúi về trước, quay sang trái], tính bằng radian */
  private facing(n: Bone): [number, number] { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.bones[ID[n]].getWorldQuaternion(new THREE.Quaternion())).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw); return [Math.atan2(-f.y, Math.hypot(f.x, f.z)), Math.atan2(f.x, f.z)]; }
  /** Vải và tóc: vạt áo nằm theo đùi, tóc buông thẳng dù cúi hay ngả nhưng không xuyên vào lưng */
  private drape(run: boolean) {
    const b = (n: Bone) => this.bones[ID[n]], w = this.wave * (run ? 13 : 2.6), much = run ? 0.14 : 0.04, blow = run ? 0.5 : 0, sway = (lag: number) => Math.sin(w - lag) * much;
    const hip = b("hong"), low = Math.max(0.5, Math.min(1, (hip.position.y - 0.03) / 0.4)), knee = (k: Side) => hip.worldToLocal(b(`ong${k}`).getWorldPosition(new THREE.Vector3())), K = { T: knee("T"), P: knee("P") };
    for (const [k, s] of [["T", 1], ["P", -1]] as const) {
      const q = K[k], fore = Math.max(0, Math.atan2(q.z, Math.max(0.02, -q.y))), out = Math.max(0, Math.atan2(s * q.x - 0.07, Math.max(0.05, -q.y)));
      b(`vat${k}`).rotation.set(-fore * 0.95 + sway(k === "P" ? 0.8 : 0), 0, s * out * 0.8); b(`gau${k}`).rotation.set(fore * 0.5 + blow * 0.6 + sway(1.2) * 1.6, 0, -s * out * 0.3);
      b(`be${k}`).rotation.set(-Math.atan2(q.z, Math.max(0.1, -q.y)) * 0.8 + blow * 0.3 + sway(0.5), 0, s * out * 1.05); b(`lau${k}`).rotation.set(blow * 0.5 + sway(1.6) * 1.6, 0, -s * out * 0.35);
      b(`vat${k}`).scale.y = b(`be${k}`).scale.y = low; // xuống tấn thấp thì vạt áo dồn lại, không cắm vào đất
    }
    const back = Math.max(0, Math.atan2(-Math.min(K.T.z, K.P.z), 0.22)); b("vatS").rotation.x = back * (run ? 0.6 : 0.85) + blow * 0.4 + sway(0.3); b("vatS").scale.y = low; b("gauS").rotation.x = -back * 0.3 + blow * 0.5 + sway(1.4) * 1.6;
    const [bend, face] = this.facing("nguc"), [nod, look] = this.facing("dau"), twist = Math.atan2(Math.sin(face - look), Math.cos(face - look)) * 0.6;
    b("toc1").rotation.set(bend - nod + Math.max(0, -bend) * 0.8 + 0.04 + blow * 0.5 + sway(0) * 1.2, twist, sway(0.6) * 0.8); b("toc2").rotation.x = blow * 0.3 + sway(0.9) * 1.8; b("toc3").rotation.x = -blow * 0.3 + sway(1.8) * 2.4;
    for (const k of SIDES) b(`mai${k}`).rotation.set(bend - nod - Math.max(0, bend) * 0.5 + blow * 0.3 + sway(0.7), twist, 0);
  }
  private stand(run: boolean) {
    // chân thấp nhất chạm đất; đứng thế thì cả hai bàn chân cùng đặt phẳng trên đất
    const hip = this.bones[0]; hip.position.y = 0.5; this.root.updateMatrixWorld(true);
    const inv = this.root.matrixWorld.clone().invert(), at = (b: THREE.Bone, v = new THREE.Vector3()) => v.applyMatrix4(b.matrixWorld).applyMatrix4(inv), up = this.now.up ?? [0, 0], quy = this.now.quy ?? [0, 0], feet = (["T", "P"] as const).map((k, i) => ({ k, b: this.bones[ID[`chan${k}`]], up: up[i], quy: quy[i], sole: SOLE + quy[i] * 0.03 })); // gối chạm đất thì mũi chân chống, cổ chân nhấc lên
    if (run) { hip.position.y -= Math.min(...feet.flatMap(({ b }) => [-0.04, 0.1].map((z) => at(b, new THREE.Vector3(0, -0.055, z)).y))) - this.now.lift; if (this.now.high) hip.position.y = Math.max(hip.position.y, this.now.high); this.root.updateMatrixWorld(true); return; }
    if (this.now.high != null) { hip.position.y = this.now.high; this.root.updateMatrixWorld(true); } else {
    hip.position.y -= Math.min(...feet.map(({ b, up, sole }) => at(b).y - sole + up * 0.6)); this.root.updateMatrixWorld(true);
    // chân nào duỗi hết vẫn không tới đất thì hạ hông xuống thêm
    hip.position.y -= Math.max(0, ...feet.map(({ k, b, up, sole }) => { if (up > 0.3) return 0; const h = at(this.bones[ID[`dui${k}`]]), f = at(b), long = this.bones[ID[`ong${k}`]].position.length() + b.position.length() - 1e-3; return h.y - sole - Math.sqrt(Math.max(0, long ** 2 - (h.x - f.x) ** 2 - (h.z - f.z) ** 2)); })); this.root.updateMatrixWorld(true);
    }
    for (const { k, b, up: free, quy: down, sole } of feet) {
      if (free > 0.98) continue;
      const own = b.quaternion.clone(), foot = at(b), thigh = this.bones[ID[`dui${k}`]], shin = this.bones[ID[`ong${k}`]], h = at(thigh), to = foot.clone().setY(sole).lerp(foot, free), a = shin.position.length(), c = b.position.length(), far = Math.min(a + c - 1e-3, h.distanceTo(to));
      shin.rotation.set(Math.PI - Math.acos((a * a + c * c - far * far) / (2 * a * c)), 0, 0); this.root.updateMatrixWorld(true);
      const base = this.root.getWorldQuaternion(new THREE.Quaternion()).invert(), up = thigh.parent!.getWorldQuaternion(new THREE.Quaternion()).premultiply(base);
      const turn = new THREE.Quaternion().setFromUnitVectors(at(b).sub(h).normalize(), to.sub(h).normalize());
      thigh.quaternion.copy(up.clone().invert().multiply(turn).multiply(up).multiply(thigh.quaternion)); this.root.updateMatrixWorld(true);
      const leg = shin.getWorldQuaternion(new THREE.Quaternion()).premultiply(base), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(leg);
      b.quaternion.copy(leg.invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(ahead.x, ahead.z))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), down * 1.05))).slerp(own, free);
      this.bones[ID[`mui${k}`]].rotation.x -= down * 0.9; // quỳ thì ngón chân gập chống đất
    }
    this.root.updateMatrixWorld(true);
  }
  dispose() { this.bones[0].removeFromParent(); this.skeleton.dispose(); } // lưới và màu do Stage.free dọn
}

// ── Bóng của chính nhân vật (Vạn Ngã): cùng khuôn mặt, tóc, áo, phủ một lớp khí lực đạo ──
/** Lưới thưa cho đám đông: gộp các đỉnh nằm chung một ô nhỏ */
function slim(g: THREE.BufferGeometry, cell: number) {
  const p = g.attributes.position, uv = g.attributes.uv, box = new Map<string, number>(), to = new Uint32Array(p.count), idx: number[] = [], src = g.index!.array;
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${Math.floor(uv.getX(i) * 2)}`, o = box.get(k); if (o == null) box.set(k, i); to[i] = o ?? i; }
  for (let i = 0; i < src.length; i += 3) { const a = to[src[i]], b = to[src[i + 1]], c = to[src[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const n of ["position", "normal", "uv", "skinIndex", "skinWeight"]) o.setAttribute(n, g.attributes[n].clone()); o.setIndex(idx); return o;
}
/** line > 0: lớp vỏ phình ra làm nét viền, 0: thân */
export const shadeMat = (color: string, line = 0) => new THREE.ShaderMaterial({ transparent: true, depthWrite: !line, side: line ? THREE.BackSide : THREE.DoubleSide, uniforms: { line: { value: line }, k: { value: 0 }, t: { value: 0 }, map: { value: shared?.map ?? null }, aura: { value: new THREE.Color(color) } },
  vertexShader: `uniform float line; varying vec2 vUv; varying vec3 vN, vW, vR;
#include <skinning_pars_vertex>
void main() { vUv = uv; vR = position;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position + normalize(normal) * line;
  #include <skinning_vertex>
  vec4 q = modelMatrix * vec4(transformed, 1.); vW = q.xyz; vN = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * q; }`,
  fragmentShader: `uniform float k, t, line; uniform sampler2D map; uniform vec3 aura; varying vec2 vUv; varying vec3 vN, vW, vR;
float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + 1.), f.x), f.y), f.z); }
void main() { vec3 N = normalize(vN), E = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; vec3 c = texture2D(map, vUv).rgb; float nl = max(0., dot(N, normalize(vec3(-.5, .78, .3)))), edge = pow(1. - max(0., dot(N, E)), 3.);
  vec3 col = line > 0. ? aura * 1.15 : mix(c * (.95 + nl * 1.15), aura * (.05 + dot(c, vec3(.35, .5, .15)) * 1.4), .1) + aura * edge * .1;
  float gone = max(1. - k, 0.), n = noise(vR * 11.) * .6 + noise(vR * 23.) * .4; if (n < gone * 1.1 - .05) discard; col += aura * step(.001, gone) * smoothstep(.16, 0., n - gone * 1.1 + .05) * 1.6;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}` }); // k: 0 chưa hiện, 1 hiện đủ
