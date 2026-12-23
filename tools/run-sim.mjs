// Chạy bot đo cân bằng trong tests/sim/<tên>.ts (bundle bằng esbuild rồi chạy bằng node).
// Dùng: node tools/run-sim.mjs bv [tham số của bot]
//   kv = Khuyển Vương · tv = Tín Vương · bv = Bạo Vương · fs = hợp luyện mô phỏng · rf = luyện hoá chủ động · ne = trận tự né đòn · bc = trận bàn cờ
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const [name, ...args] = process.argv.slice(2);
if (!name) { console.log("Dùng: node tools/run-sim.mjs <kv|tv|bv|fs|rf|ne|bc> [tham số]"); process.exit(1); }
const root = resolve(import.meta.dirname, "..");
const out = join(tmpdir(), "ccn-sim");
mkdirSync(out, { recursive: true });
const js = join(out, `${name}.cjs`);
await build({ entryPoints: [join(root, "tests", "sim", `${name}.ts`)], bundle: true, platform: "node", outfile: js, logLevel: "error",
  // import.meta.glob (gom ảnh) chỉ có trong Vite: coi như không có ảnh nào (như run-tests.mjs)
  define: { "import.meta.glob": "__viteGlob" }, banner: { js: "const __viteGlob = () => ({});" },
  loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".css": "empty" } });
execFileSync(process.execPath, [js, ...args], { stdio: "inherit" });
