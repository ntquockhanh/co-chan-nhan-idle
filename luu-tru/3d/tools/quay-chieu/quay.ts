/** Phòng quay: diễn chiêu 3D từng khung trên nền đen rồi nền trắng, trừ nhau ra màu và độ trong, xếp vào một tờ. Xem README.md */
import * as THREE from "three";
import { castSkill, type Fx, type Sky } from "../../src/art/skill3d";
import { CELLS, COLS, NEXT, SIZE, areaOf } from "../../../../src/combat/boardField";
import { SHAPES, moveShape, type Shape } from "../../../../src/data/guShape";
import { guForm, moveForm } from "../../../../src/data/skillForms";
import { GU_GAME } from "../../../../src/data/guGame";
import { KILLER_MOVES } from "../../../../src/data/killerMoves";
import type { PathId } from "../../../../src/data/paths";

interface Job { id: string; name: string; big: boolean; shape?: Shape; range: number; path?: PathId; px?: number; fps?: number; ways?: number[]; move?: [number, number] } // move: vật bay từ người tới đích trong khoảng mili giây nào (sân 2D dựa vào đó để kéo hình cho khớp khoảng cách thật) · ways: quay mấy hướng (mặc định cả ba)
const JOBS: Job[] = [
  { id: "nguyet-quang", name: "Nguyệt Quang Cổ", big: false, shape: "quat", range: 3, path: "nguyet" as PathId },
  { id: "hoa-hai-song-long-sat", name: "Hỏa Hải Song Long Sát", big: true, range: 3, px: 62, fps: 22, ways: [0], move: [120, 820] }, // rồng vòng quanh đích nên một hướng là đủ; tờ cao dưới 4096
  { id: "bat-thu-anh", name: "Bát Thú Ảnh", big: true, range: 3, move: [260, 870] },
];
let PX = 72; const FPS = 24, FAR = 3, SQUASH = 0.74; // điểm ảnh mỗi ô, khung mỗi giây, quay ở cách đích mấy ô, độ bẹp của sân 2D (BoardStage)
const SHEET = 2048, VIEW = { w: 13, up: 7, down: 4 }; // bề ngang tờ; khung quay tính theo ô quanh đích
const HEX_R = 1 / Math.sqrt(3), ROW = HEX_R * 1.5, log = (s: string) => { document.getElementById("log")!.textContent += s + "\n"; };
const pos = (n: number) => { const j = Math.floor(n / COLS); return new THREE.Vector3((n % COLS) + (j % 2) / 2, 0, j * ROW); };
const LAND = Array(CELLS).fill("dat") as "dat"[], MID = COLS * ((SIZE - 1) / 2) + 9;
const WAY = [[1, 0], [0.5, -0.87], [0.5, 0.87]] as const;
const SCAR = 16; // vết nứt đất nằm lại rất lâu: sân 2D tự vẽ, khỏi quay
let seed = 1; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // quay lại lần nữa vẫn ra đúng hình cũ

let W = 0, H = 0; const gl = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.shadowMap.enabled = true; // vẽ gấp đôi rồi thu nhỏ cho mịn
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-VIEW.w / 2, VIEW.w / 2, VIEW.up, -VIEW.down, 0.1, 80), tilt = Math.asin(SQUASH);
const sun = new THREE.DirectionalLight("#ffe9c4", 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false })); floor.receiveShadow = true;
scene.add(new THREE.HemisphereLight("#fff6e2", "#6b5a44", 1.9), sun, sun.target, floor);

const flat = document.createElement("canvas"); const fg = flat.getContext("2d", { willReadFrequently: true })!; fg.imageSmoothingQuality = "high";
const shot = (bg: string) => { scene.background = new THREE.Color(bg); gl.render(scene, cam); fg.drawImage(gl.domElement, 0, 0, W, H); return fg.getImageData(0, 0, W, H).data; };
const frame = (px: number) => { PX = px; W = VIEW.w * PX; H = (VIEW.up + VIEW.down) * PX; gl.setSize(W * 2, H * 2, false); flat.width = W; flat.height = H; fg.imageSmoothingQuality = "high"; };
interface Cut { x: number; y: number; w: number; h: number; img: ImageData }
function grab(): Cut | null {
  const b = shot("#000000"), w = shot("#ffffff"), out = new ImageData(W, H), o = out.data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < o.length; i += 4) {
    const a = 255 - Math.max(0, Math.min(w[i] - b[i], w[i + 1] - b[i + 1], w[i + 2] - b[i + 2])); if (a < 6) continue;
    for (let c = 0; c < 3; c++) o[i + c] = Math.min(255, (b[i + c] * 255) / a); o[i + 3] = a;
    if (a > 9) { const x = (i / 4) % W, y = (i / 4 / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null; const cw = x1 - x0 + 1, ch = y1 - y0 + 1; fg.putImageData(out, 0, 0);
  return { x: x0 - W / 2, y: y0 - VIEW.up * PX, w: cw, h: ch, img: fg.getImageData(x0, y0, cw, ch) };
}
async function bake(job: Job, way: number, keep: boolean) {
  const core = GU_GAME[KILLER_MOVES.find((m) => m.name === job.name)?.core ?? ""], shape = job.shape ?? moveShape(job.name, core);
  seed = 77; const to = MID; let from = to; for (let i = 0; i < FAR; i++) from = NEXT[from].slice().sort((a, b) => { const f = pos(from), s = (n: number) => { const d = pos(n).sub(f); return d.x * WAY[way][0] + d.z * WAY[way][1]; }; return s(a) - s(b); })[0]; // lùi ngược hướng đánh
  const list: Fx[] = [], at = (n: number) => pos(n), z = at(to), lights: number[][] = [], tints: string[] = [], shakes: number[][] = []; let dim = 0;
  cam.position.copy(z).add(new THREE.Vector3(0, Math.sin(tilt) * 30, Math.cos(tilt) * 30)); cam.lookAt(z); cam.updateMatrixWorld(); sun.position.copy(z).add(new THREE.Vector3(-7, 11, 4)); sun.target.position.copy(z); floor.position.set(z.x, 0.002, z.z);
  const sky: Sky = { field: Array.from({ length: CELLS }, (_, n) => at(n)), add: (f) => { if (((f.obj as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.mode?.value === SCAR) return; f.obj.visible = false; f.obj.traverse((o) => { o.renderOrder = o.userData.first ? 3.9 : 4; }); scene.add(f.obj); list.push(f); }, dim: (much) => { dim = Math.max(dim, much); }, shake: (much, wait) => { shakes.push([+much.toFixed(3), Math.round(wait)]); }, glow: (p, color, much, wait, ms) => { lights.push([+(p.x - z.x).toFixed(2), +(p.z - z.z).toFixed(2), much, Math.round(wait), Math.round(ms)]); tints.push(color); }, eye: cam.quaternion, wake: () => {}, lite: false };
  const form = job.big ? moveForm(job.name, core) : guForm(job.name, job.path ?? null);
  castSkill({ from: at(from), to: z, cells: [...areaOf(LAND, from, to, job.range, shape).keys()].map(at), shape, form, big: job.big, near: false, r: SHAPES[shape].r + 0.5 }, sky);
  const fps = job.fps ?? FPS, end = Math.max(...list.map((f) => f.wait + f.ms)), cuts: (Cut | null)[] = [];
  for (let t = 0; t < end; t += 1000 / fps) { for (const f of list) { const k = (t - f.wait) / f.ms; f.obj.visible = k >= 0 && k < 1; if (f.obj.visible) f.tick(k); } if (keep) cuts.push(grab()); else { gl.render(scene, cam); if (t > 900) break; } }
  for (const f of list) scene.remove(f.obj); if (!keep) return;
  while (cuts.length && !cuts.at(-1)) cuts.pop();
  // xếp từng hàng, cao trước thấp sau
  const order = cuts.map((c, i) => ({ c, i })).filter((q) => q.c).sort((a, b) => b.c!.h - a.c!.h), frames: number[][] = cuts.map(() => []); let x = 0, y = 0, row = 0, wide = 0;
  for (const { c, i } of order) { if (x + c!.w > SHEET) { x = 0; y += row + 2; row = 0; } frames[i] = [x, y, c!.w, c!.h, c!.x, c!.y]; row = Math.max(row, c!.h); x += c!.w + 2; wide = Math.max(wide, x); }
  const sheet = document.createElement("canvas"); sheet.width = wide; sheet.height = y + row; const g = sheet.getContext("2d")!; cuts.forEach((c, i) => c && g.putImageData(c.img, frames[i][0], frames[i][1]));
  const name = `${job.id}-${way}`, png = await new Promise<Blob>((r) => sheet.toBlob((b) => r(b!), "image/png")), post = (n: string, body: BodyInit) => fetch(`http://127.0.0.1:5198/${n}`, { method: "POST", body }).then((r) => r.text());
  const d = at(from).sub(z), kb = Math.round(Number(await post(`${name}.webp`, png)) / 1024);
  await post(`${name}.json`, JSON.stringify({ px: PX, fps, from: [+d.x.toFixed(3), +d.z.toFixed(3)], dim, move: job.move ?? [120, 380], shakes, lights: lights.map((l, i) => [...l, tints[i]]), frames }));
  log(`${name} (${shape}): ${cuts.length} khung, tờ ${sheet.width}×${sheet.height}, ${kb} kB`);
}
const only = new URLSearchParams(location.search).get("chi");
for (const job of JOBS) if (!only || only.split(",").includes(job.id)) { frame(job.px ?? 72); await bake(job, 0, false); await new Promise((r) => setTimeout(r, 1200)); for (const way of job.ways ?? [0, 1, 2]) await bake(job, way, true); } // lượt đầu chỉ để tải lông, da thú
log("XONG");
