// Chuỗi ảnh chiêu quay sẵn: đủ tờ, số khung khớp, khung nằm trọn trong tờ, tên ứng với chiêu thật, dung lượng không phình
import { readFileSync, readdirSync, statSync } from "node:fs";
import { GU_GAME } from "../src/data/guGame";
import { KILLER_MOVES } from "../src/data/killerMoves";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } };
const dir = "src/assets/art/skills/", slug = (n: string) => n.replace(/ Cổ$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/ /g, "-");
const names = new Set([...Object.values(GU_GAME), ...KILLER_MOVES].map((g) => slug(g.name))), MAX_KB = 1200, MAX_SIDE = 4096; // cạnh tờ lớn hơn thì vài điện thoại không vẽ được
/** Cỡ ảnh webp có nền trong (khối VP8X) */
const sizeOf = (f: string) => { const b = readFileSync(f); ok(b.toString("ascii", 12, 16) === "VP8X", `${f}: webp có nền trong`); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
const sheets = readdirSync(dir).filter((f) => f.endsWith(".webp"));
ok(sheets.length > 0, "có tờ ảnh");
for (const f of sheets) {
  const id = f.replace(".webp", ""), m = JSON.parse(readFileSync(`${dir}${id}.json`, "utf8")), [w, h] = sizeOf(dir + f), used = m.frames.filter((q: number[]) => q.length);
  ok(names.has(id.slice(0, -2)), `${id}: có chiêu tên như vậy`); ok(sheets.includes(`${id.slice(0, -1)}0.webp`), `${id}: có hướng ngang`);
  ok(used.length > 10 && used.every((q: number[]) => q[0] + q[2] <= w && q[1] + q[3] <= h), `${id}: khung nằm trọn trong tờ`);
  ok(m.from[0] < 0 && m.move[1] > m.move[0] && m.move[1] < (m.frames.length * 1000) / m.fps, `${id}: nhịp bay hợp lệ`);
  ok(w <= MAX_SIDE && h <= MAX_SIDE && statSync(dir + f).size < MAX_KB * 1024, `${id}: tờ không quá to (${w}×${h})`);
}
console.log(fail ? `${fail} lỗi` : `skillClip: ${sheets.length} tờ, qua hết`); if (fail) process.exit(1);
