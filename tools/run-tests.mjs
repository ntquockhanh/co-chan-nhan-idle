// Chạy test logic: bundle từng tests/*.test.ts bằng esbuild (có sẵn qua vite) rồi chạy bằng node.
// Dùng: node tools/run-tests.mjs            (tất cả)
//       node tools/run-tests.mjs bvt fst    (chỉ vài file, theo tên không đuôi)
import { build } from "esbuild";
import { readdirSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const root = resolve(import.meta.dirname, "..");
const dir = join(root, "tests");
const want = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith(".test.ts")).filter((f) => !want.length || want.includes(f.replace(".test.ts", "")));
const out = join(tmpdir(), "ccn-tests");
mkdirSync(out, { recursive: true });
let fail = 0;
for (const f of files) {
  const js = join(out, f.replace(".ts", ".cjs"));
  try {
    await build({ entryPoints: [join(dir, f)], bundle: true, platform: "node", outfile: js, logLevel: "error",
      // import.meta.glob (gom ảnh) chỉ có trong Vite: khi test coi như không có ảnh nào
      define: { "import.meta.glob": "__viteGlob" }, banner: { js: "const __viteGlob = () => ({});" },
      loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".css": "empty", ".m4a": "empty" } });
    const r = execFileSync(process.execPath, [js], { encoding: "utf8" });
    // vài file test không trả mã lỗi khi hỏng: dòng bắt đầu bằng "FAIL" cũng tính là lỗi
    if (/^FAIL\b/m.test(r)) throw Object.assign(new Error("có dòng FAIL"), { stdout: r });
    const last = r.trim().split("\n").pop();
    console.log(`✓ ${f}  ${last ?? ""}`);
  } catch (e) {
    fail++;
    console.log(`✗ ${f}\n${(e.stdout ?? "") + (e.stderr ?? e.message)}`);
  }
}
console.log(fail ? `\n${fail}/${files.length} file lỗi` : `\nTất cả ${files.length} file qua`);
process.exit(fail ? 1 : 0);
