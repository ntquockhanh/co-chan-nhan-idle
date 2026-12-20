// Sửa nhanh theo feedback (2026-12-20): thời gian luyện hóa, số lĩnh ngộ thực nhận, hộp kết quả suy diễn, tỉ lệ suy diễn
import { newProgress } from "../src/game/progression";
import { refineEtaSeconds } from "../src/game/guSystem";
import { gainPathXp, pathXpGain, xpOf } from "../src/game/paths";
import { readBook } from "../src/game/academyLecture";
import { deduceChanceRange, dismissDeduce, tickDeduce } from "../src/game/killerMoves";
import { loadSave } from "../src/game/save";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };

// ── thời gian luyện hóa: tính cả lúc bể chân nguyên cạn ──
ok(refineEtaSeconds(100, 1000, 10, 2) === 10, "bể đủ: ý chí / tốc độ rút");
// bể 80, rút 10, hồi 2 → cạn sau 10 giây (đã luyện 100), còn 200 luyện bằng phần hồi 2/giây = 100 giây
ok(Math.abs(refineEtaSeconds(300, 80, 10, 2) - 110) < 1e-9, "bể cạn giữa chừng: chậm lại theo tốc độ hồi");
ok(refineEtaSeconds(50, 0, 1, 2) === 50, "hồi nhanh hơn rút: không bao giờ cạn");
ok(refineEtaSeconds(0, 0, 1, 1) === 0 && refineEtaSeconds(10, 0, 0, 1) === Infinity, "biên: xong rồi / không rút");

// ── lĩnh ngộ thực nhận: lưu phái phụ một nửa ──
{
  const p: any = newProgress(c);
  p.paths = { ...p.paths, xp: { thuy: 500 }, realm: {} }; // lưu phái chính: thủy
  ok(pathXpGain(p, "thuy", 60) === 60 && pathXpGain(p, "am", 60) === 30, "giảng lưu phái chính +60, phụ +30");
  const q: any = { ...p, paths: { ...p.paths, xp: { ...p.paths.xp } }, clan: { ...p.clan, contrib: 100 } };
  const before = xpOf(q, "am");
  const r = readBook(q, "am" as any);
  ok(xpOf(r, "am") - before === 50 && /lĩnh ngộ \+50\./.test(r.log[0]), "đọc Cổ kinh lưu phái phụ: nhật ký ghi đúng +50");
  const z: any = { ...p, paths: { ...p.paths, xp: { ...p.paths.xp } } };
  gainPathXp(z, "am", 60); ok(xpOf(z, "am") === 30, "gainPathXp khớp pathXpGain");
}

// ── suy diễn: hộp kết quả (cả khi thất bại) ──
{
  const p: any = newProgress(c);
  p.gu = [{ uid: "g1", defId: "moonlight-gu", refined: true, will: 0, willMax: 1, satiety: 100, durability: 100, source: "hoc-duong", vital: true }];
  p.activity = "suy-dien"; p.moves = { ...p.moves, deduce: { core: "g1", supports: [], elapsed: 0, need: 10 } };
  tickDeduce(c, p, 20, false, () => 0.99);
  ok(p.activity === "nghi" && p.moves.lastDeduce && !p.moves.lastDeduce.learned && p.moves.lastDeduce.hint.length > 0, "suy diễn xong không thành: có kết quả + gợi ý để hiện hộp");
  ok(dismissDeduce(p).moves.lastDeduce === null, "đóng hộp kết quả");
  const [lo, hi] = deduceChanceRange(c, { ...p, rank: 3 }, 1);
  ok(lo > 0 && hi >= lo && hi <= 0.9, `tỉ lệ khi đúng tổ hợp: ${Math.round(lo * 100)}–${Math.round(hi * 100)}%`);
  const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: () => {} };
  const old: any = newProgress(c); delete old.moves.lastDeduce;
  LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
  ok((loadSave() as any).progress.moves.lastDeduce === null, "save cũ: thêm lastDeduce = null");
}

console.log(fail ? `${fail} LỖI` : "quickfix: qua hết");
if (fail) process.exit(1);
