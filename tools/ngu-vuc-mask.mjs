// Tạo ranh giới + lớp tô mép loang cho bản đồ Ngũ Vực từ chính màu của tranh.
// Dùng: node tools/ngu-vuc-mask.mjs [ảnh-xem-trước.jpg]
// Cần Microsoft Edge (chạy ngầm, xử lý ảnh bằng canvas). Chạy lại mỗi khi thay ban-do-ngu-vuc.jpg.
// Ghi ra: src/assets/art/ngu-vuc/<vực>.webp và src/screens/worldMapShapes.ts
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const MAP = join(ROOT, "src/assets/art/ban-do-ngu-vuc.jpg");
const OUT_IMG = join(ROOT, "src/assets/art/ngu-vuc");
const OUT_TS = join(ROOT, "src/screens/worldMapShapes.ts");
const preview = process.argv[2];

// Khung chia vực dò tay (toạ độ ảnh gốc 1536×1024), bám vực bích và vành tranh.
// Bước xử lý màu sẽ sửa lại mép theo tranh; chỉ cần đúng đại thể.
const POLYS = {
  "bac-nguyen": [[250, 228], [300, 200], [340, 172], [400, 145], [460, 125], [560, 118], [700, 110], [820, 112], [960, 108], [1050, 128], [1150, 145], [1240, 165], [1290, 200], [1210, 225], [1150, 240], [1100, 262], [1045, 290], [860, 272], [680, 268], [550, 280], [420, 275], [380, 258], [330, 240]],
  "tay-mac": [[0, 232], [120, 226], [250, 228], [330, 240], [380, 258], [420, 275], [410, 330], [402, 400], [405, 460], [400, 520], [395, 560], [385, 585], [330, 612], [280, 640], [220, 655], [150, 650], [80, 650], [0, 660]],
  "trung-chau": [[420, 275], [550, 280], [680, 268], [860, 272], [1045, 290], [1060, 350], [1075, 420], [1085, 480], [1075, 550], [1055, 605], [860, 622], [650, 612], [450, 600], [385, 585], [395, 560], [400, 520], [405, 460], [402, 400], [410, 330]],
  "dong-hai": [[1290, 200], [1350, 212], [1450, 218], [1536, 215], [1536, 770], [1450, 785], [1380, 795], [1310, 800], [1270, 770], [1230, 735], [1170, 690], [1100, 645], [1055, 605], [1075, 550], [1085, 480], [1075, 420], [1060, 350], [1045, 290], [1100, 262], [1150, 240], [1210, 225]],
  "nam-cuong": [[0, 760], [90, 720], [150, 685], [220, 655], [280, 640], [330, 612], [385, 585], [450, 600], [650, 612], [860, 622], [1055, 605], [1100, 645], [1170, 690], [1230, 735], [1270, 770], [1310, 800], [1345, 840], [1355, 880], [1340, 930], [1345, 975], [1340, 1024], [0, 1024]],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// máy chủ nhỏ phục vụ ảnh bản đồ (trang about:blank không đọc được file:// vào canvas)
const server = createServer((req, res) => {
  if (req.url === "/map.jpg") { res.writeHead(200, { "content-type": "image/jpeg" }); res.end(readFileSync(MAP)); }
  else { res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>mask</title>"); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}`;

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const port = 9344;
const profile = join(tmpdir(), "ngu-vuc-mask-edge");
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, "--no-first-run", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });

let ws, id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

try {
  let targets;
  for (let i = 0; i < 120 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
  ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  await send("Page.enable");
  await send("Page.navigate", { url: base + "/" });
  await sleep(800);
  const code = readFileSync(join(ROOT, "tools/ngu-vuc-mask.page.js"), "utf8");
  const r = await send("Runtime.evaluate", { expression: `(${code})(${JSON.stringify({ url: "/map.jpg", polys: POLYS })})`, awaitPromise: true, returnByValue: true, timeout: 120000 });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  const out = JSON.parse(r.result.result.value);

  rmSync(OUT_IMG, { recursive: true, force: true });
  mkdirSync(OUT_IMG, { recursive: true });
  for (const [vuc, o] of Object.entries(out.overlays)) writeFileSync(join(OUT_IMG, `${vuc}.webp`), Buffer.from(o.webp, "base64"));
  const ts = [
    "// TỰ SINH bởi tools/ngu-vuc-mask.mjs từ màu của tranh ban-do-ngu-vuc.jpg — không sửa tay, chạy lại công cụ khi đổi tranh.",
    "// path: ranh giới vực (vùng bấm), toạ độ ảnh gốc 1536×1024. tint: lớp tô mép loang (ảnh trắng + độ trong) và khung đặt ảnh.",
    'import type { RegionId } from "../data/regions";',
    ...Object.keys(out.paths).map((v, i) => `import tint${i} from "../assets/art/ngu-vuc/${v}.webp";`),
    "",
    "export interface RegionShape { path: string; tint: { url: string; x: number; y: number; w: number; h: number } }",
    "",
    "export const WORLD_SHAPES: Record<RegionId, RegionShape> = {",
    ...Object.keys(out.paths).map((v, i) => {
      const o = out.overlays[v];
      return `  "${v}": {\n    path: "${out.paths[v]}",\n    tint: { url: tint${i}, x: ${o.x}, y: ${o.y}, w: ${o.w}, h: ${o.h} },\n  },`;
    }),
    "};",
    "",
  ].join("\n");
  writeFileSync(OUT_TS, ts);
  if (preview) writeFileSync(preview, Buffer.from(out.preview, "base64"));
  console.log("xong:", Object.entries(out.paths).map(([v, p]) => `${v} ${p.split("L").length} đỉnh`).join(", "));
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  ws?.close(); server.close();
  spawn("taskkill", ["/PID", String(edge.pid), "/T", "/F"], { stdio: "ignore" });
}
