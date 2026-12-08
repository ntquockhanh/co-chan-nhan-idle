import { GU } from "../src/data/gu";
import { MOVE_CODEX } from "../src/data/moveCodex";
import { KILLER_MOVES, MOVE_BY_ID } from "../src/data/killerMoves";
import { GU_GAME, ITEMS } from "../src/data/guGame";
import { PATHS } from "../src/data/paths";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } };
// Cổ phổ
const ids = new Set<string>(); for (const g of GU) { ok(!ids.has(g.id), "trùng id " + g.id); ids.add(g.id); ok(g.rank >= 1 && g.rank <= 5, "rank " + g.name); if (g.path) ok(PATHS[g.path], "path " + g.name); }
const by = (n: string) => GU.find((g) => g.name === n);
ok(by("Bạch Ngân Xá Lợi Cổ")?.rank === 3, "Bạch Ngân 3");
ok(by("Quỷ Hỏa Cổ")?.rank === 1 && by("Quỷ Hỏa Cổ")?.src === "sog", "Quỷ Hỏa 1");
ok(by("Lôi Thuẫn Cổ")?.rank === 3, "Lôi Thuẫn 3");
ok(by("Hồn Bạo Cổ")?.rank === 5, "Hồn Bạo 5");
ok(by("Lão Địa Thủ Thi Cổ")?.rank === 5, "Lão Địa 5");
ok(by("Ngự Lang Cổ (Tứ)")?.rank === 4, "Ngự Lang tứ");
ok(by("Thâu Thiên Thủ Cổ")?.path === "thau", "Thâu Thiên Thủ");
ok(GU.filter((g) => g.name.toLowerCase().startsWith("tinh tiễn cổ")).length === 1, "Tinh Tiễn không trùng");
ok((by("Nguyệt Quang Cổ")?.owners ?? []).includes("Phương Nguyên"), "owners");
ok(GU.filter((g) => g.han).length > 150, "han " + GU.filter((g) => g.han).length);
console.log("Cổ phổ", GU.length, "· sog", GU.filter((g) => g.src === "sog").length, "· ctl", GU.filter((g) => g.src === "ctl").length,
  "· có người sở hữu", GU.filter((g) => g.owners).length, "· Hán tự", GU.filter((g) => g.han).length);
// Sát chiêu phổ
const mids = new Set<string>(); for (const m of MOVE_CODEX) { ok(!mids.has(m.id), "trùng id chiêu " + m.id); mids.add(m.id); for (const p of m.paths) ok(PATHS[p], "path chiêu " + m.name); if (m.playable) ok(MOVE_BY_ID[m.playable], "playable " + m.playable); }
ok(MOVE_CODEX.filter((m) => m.name === "Phát Giáp").length === 0, "Phát Giáp đã gộp");
ok(MOVE_CODEX.filter((m) => m.playable).length === 9, "9 chiêu chơi được trong phổ");
console.log("Sát chiêu phổ", MOVE_CODEX.length, "· sog", MOVE_CODEX.filter((m) => m.src === "sog").length, "· ctl", MOVE_CODEX.filter((m) => m.src === "ctl").length);
// Sát chiêu chơi được
const sig = new Map<string, string>();
for (const m of KILLER_MOVES) {
  ok(GU_GAME[m.core], "core " + m.id);
  for (const s of m.supports) if (s.gu) ok(GU_GAME[s.gu], "support " + m.id + " " + s.gu);
  for (const it of Object.keys(m.items ?? {})) ok(ITEMS[it], "item " + it);
  const k = m.core + "|" + m.supports.map((s) => s.gu ?? s.anyOf?.join("/") ?? s.role ?? s.path ?? "*").sort().join(",");
  ok(!sig.has(k), `trùng công thức ${m.id} vs ${sig.get(k)}`); sig.set(k, m.id);
  if (m.bookPrice) { const b = ITEMS["ct-" + m.id]; ok(b && b.name === "Chiêu thư: " + m.name, "sách " + m.id); }
}
ok(MOVE_BY_ID["tinh-tien-lien-chau"].name === "Tinh Tiễn Tề Phát", "đổi tên 1");
ok(MOVE_BY_ID["cuu-diep-hoi-xuan"].name === "Thanh Diệp Liệu Thương", "đổi tên 2");
const ctlNames = new Set(MOVE_CODEX.filter((m) => m.src === "ctl").map((m) => m.name));
for (const m of KILLER_MOVES) if (m.canon === "tu-che") ok(!ctlNames.has(m.name), "chiêu tự chế trùng tên Cổ Tiên Lộ: " + m.name);
console.log("Sát chiêu chơi được", KILLER_MOVES.length, fail ? `— ${fail} LỖI` : "— OK");
process.exit(fail ? 1 : 0);
