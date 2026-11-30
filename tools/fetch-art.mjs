#!/usr/bin/env node
/**
 * Tải hình Cổ trùng và vật liệu từ Saga of Gu về public/art/ để game dùng hình trên máy
 * (không phụ thuộc mạng / chặn tải hình từ trang ngoài).
 *
 *   node tools/fetch-art.mjs            # tải những hình còn thiếu
 *   node tools/fetch-art.mjs --force    # tải lại tất cả
 *
 * Cần Node 18+ (có sẵn fetch). Không cần cài thêm gói nào.
 * Kết quả: public/art/gu/<id>.webp, public/art/materials/<id>.webp và public/art/report.json
 * (danh sách hình trang không có). Trang không ghi giấy phép cho hình → chỉ dùng thử nghiệm.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "art");
const REMOTE = "https://sagaofgu.com/art/";
const FORCE = process.argv.includes("--force");
const CONCURRENCY = 6;

// id = slug tên tiếng Anh (giống src/data/gu.ts và src/data/materials.ts)
const slug = (s) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rowNames = (file) => [...readFileSync(join(ROOT, file), "utf8").matchAll(/^\s+\["([^"]+)"/gm)].map((m) => slug(m[1]));
const guGameIds = [...readFileSync(join(ROOT, "src/data/guGame.ts"), "utf8").matchAll(/^\s+id: "([a-z0-9-]+)", name: "[^"]+", rank:/gm)].map((m) => m[1]);

const jobs = [
  ...[...new Set([...rowNames("src/data/gu.ts"), ...guGameIds])].map((id) => ({ kind: "gu", id })),
  ...[...new Set(rowNames("src/data/materials.ts"))].map((id) => ({ kind: "materials", id })),
];

for (const k of ["gu", "materials"]) mkdirSync(join(OUT, k), { recursive: true });

const report = { ok: 0, skipped: 0, missing: [], errors: [] };
let done = 0;

async function run(job) {
  const file = join(OUT, job.kind, `${job.id}.webp`);
  if (!FORCE && existsSync(file)) { report.skipped++; return; }
  const url = `${REMOTE}${job.kind}/${job.id}.webp`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "co-chan-nhan-idle/fetch-art" } });
      if (res.status === 404) { report.missing.push(`${job.kind}/${job.id}`); return; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get("content-type") ?? "";
      if (!type.startsWith("image/")) { report.missing.push(`${job.kind}/${job.id}`); return; }
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      report.ok++;
      return;
    } catch (e) {
      if (attempt === 3) report.errors.push(`${job.kind}/${job.id}: ${e.message}`);
      else await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}

const queue = [...jobs];
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (queue.length) {
    await run(queue.shift());
    if (++done % 50 === 0 || done === jobs.length) process.stdout.write(`\r${done}/${jobs.length}`);
  }
}));

writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log(`\nTải mới ${report.ok}, đã có ${report.skipped}, trang không có ${report.missing.length}, lỗi ${report.errors.length}.`);
if (report.errors.length) console.log("Lỗi (chạy lại lệnh để thử lại):", report.errors.slice(0, 10).join("; "));
console.log(`Chi tiết: ${join("public", "art", "report.json")}`);
