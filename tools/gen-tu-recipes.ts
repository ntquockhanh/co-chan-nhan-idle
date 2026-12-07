/**
 * Sinh src/data/recipesTu.ts: cổ phương ra Cổ tứ chuyển, lấy từ docs/ref/cotienlo/co-phuong-day-du.tsv
 * (người chơi duyệt 2026-12-06: "tạm thời theo nguyên tác / Cổ Tiên Lộ / Saga of Gu").
 * Chạy: bundle bằng esbuild rồi node (cần import dữ liệu game để tra tên Cổ → id).
 */
import { readFileSync, writeFileSync } from "fs";
import { GU_GAME, ITEMS } from "../src/data/guGame";
import { CTL_MATS, LOOT_BY_ID } from "../src/data/exploreLoot";

const ROOT = process.argv[2] ?? ".";
const gu = new Map(Object.values(GU_GAME).map((g) => [g.name.toLowerCase(), g]));
/** Vật liệu Cổ Tiên Lộ → vật phẩm / vật liệu đã có trong game */
const SAME: Record<string, { kind: "item" | "mat"; id: string }> = {
  "than": { kind: "mat", id: "charcoal-stones" },
  "thịt thú": { kind: "item", id: "thit-thu" },
  "lợn rừng (cả con)": { kind: "item", id: "thit-heo" },
  "lá cửu diệp sinh cơ thảo": { kind: "item", id: "sinh-co-diep" },
  "ngọc vụn": { kind: "item", id: "ngoc-thach" },
  "da sói": { kind: "mat", id: "fresh-beast-skins" },
  "nanh sói": { kind: "mat", id: "nanh-thu" },
};
for (const m of CTL_MATS) SAME[m.name.toLowerCase()] = { kind: "mat", id: m.id };

const rows = readFileSync(`${ROOT}/docs/ref/cotienlo/co-phuong-day-du.tsv`, "utf8").split("\n").filter((l) => l && !l.startsWith("#")).slice(1).map((l) => l.split("\t"));
const out: string[] = []; const skipped: string[] = [];
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
for (const [outName, main, sub, rate] of rows) {
  const res = gu.get(outName.trim().toLowerCase());
  if (!res || res.rank !== 4) continue;
  const parts = [main, ...sub.split(",")].map((x) => x.trim()).filter(Boolean);
  const g: string[] = []; const items: Record<string, number> = {}; const mats: Record<string, number> = {};
  let bad = "";
  for (const x of parts) {
    const m = x.match(/^(.*?)(?: ×(\d+))?$/)!;
    const nm = m[1].trim().toLowerCase(), n = Number(m[2] ?? 1);
    const gg = gu.get(nm);
    if (gg) { for (let i = 0; i < n; i++) g.push(gg.id); continue; }
    const s = SAME[nm];
    if (!s) { bad = x; break; }
    if (s.kind === "item") items[s.id] = (items[s.id] ?? 0) + n; else mats[s.id] = (mats[s.id] ?? 0) + n;
  }
  if (bad || !g.length) { skipped.push(`${outName}: ${bad || "không có Cổ chính"}`); continue; }
  for (const k of Object.keys(items)) if (!ITEMS[k]) throw new Error(k);
  for (const k of Object.keys(mats)) if (!LOOT_BY_ID[k]) throw new Error(k);
  out.push(`  { id: ${JSON.stringify("tu-" + slug(res.name))}, name: ${JSON.stringify(res.name)}, result: ${JSON.stringify(res.id)}, gu: ${JSON.stringify(g)}, items: ${JSON.stringify(items)}, mats: ${JSON.stringify(mats)}, stones: TU_RECIPE_STONES, minRank: 4, rate: ${Number(rate.replace("%", "")) / 100}, src: "ctl", note: "Cổ phương theo wiki Cổ Tiên Lộ." },`);
}
const file = `// SINH TỰ ĐỘNG bởi tools/gen-tu-recipes.ts — đừng sửa tay.
// Cổ phương ra Cổ tứ chuyển theo wiki Cổ Tiên Lộ (Cổ, vật liệu, tỉ lệ thành công gốc); nguyên thạch do game đặt.
// Bỏ qua (Cổ nguyên liệu chưa có trong game): ${skipped.length} — ${skipped.join("; ")}
import type { RecipeDef } from "./guGame";

/** Nguyên thạch mỗi lần hợp luyện Cổ tứ chuyển (game) */
export const TU_RECIPE_STONES = 1000;

export const RECIPES_TU_CTL: RecipeDef[] = [
${out.join("\n")}
];
`;
writeFileSync(`${ROOT}/src/data/recipesTu.ts`, file);
console.log("ok", out.length, "bỏ qua", skipped.length);
