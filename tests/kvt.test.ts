import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
import { loadSave } from "../src/game/save";
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { kvEnter, kvEnterBlock, kvFight, kvOffers, kvCanExit, kvExit, kvMustLeave, kvClock, dogCap, kingSlots, canHold, usableNoKhuyen, kvReport, kvBoard, newKvState } from "../src/game/khuyenVuong";
import { KV_EPOCH, KV_STAMINA, KV_START_DOGS } from "../src/data/khuyenVuong";
import type { WorldStore, Doc } from "../src/game/worldStore";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const T = KV_EPOCH + 3600_000; // đang mở
const base = () => { const p: any = newProgress(c); p.rank = 4; p.areaKey = "tam-xoa"; p.stamina = 200; p.gu = [{ ...newGu("dog-enslave-gu", "mua", 1), refined: true }]; return p; };
(async () => {
  ok(newProgress(c).khuyenVuong && newProgress(c).khuyenVuong.round === 0, "save mới có trạng thái truyền thừa");
  const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.khuyenVuong;
  LS["ccn-save-v1"] = JSON.stringify(old); const m = loadSave(); ok(m?.progress.khuyenVuong?.round === 0, "save cũ: tự thêm trạng thái");
  let p = base();
  ok(kvEnterBlock({ ...p, gu: [] }, T) === "Phải luyện hóa Nô Khuyển Cổ nhất chuyển mới vào được cột vàng.", "chưa có Nô Khuyển Cổ thì không vào");
  ok(kvEnterBlock({ ...p, areaKey: "thuong-doi" }, T) === "Phải tới Tam Xoa sơn.", "phải ở Tam Xoa sơn");
  ok(kvEnterBlock({ ...p, stamina: 10 }, T) === `Cần ${KV_STAMINA} thể lực.`, "thiếu thể lực");
  ok(kvEnterBlock(p, KV_EPOCH + 4.2 * 86400_000)?.startsWith("Truyền thừa đang đóng"), "ngày thứ 5 đóng");
  ok(kvClock(T).open && kvClock(KV_EPOCH + 3.5 * 86400_000).open && !kvClock(KV_EPOCH + 4.5 * 86400_000).open && kvClock(KV_EPOCH + 7.1 * 86400_000).open, "lịch: mở 4 ngày, nghỉ 3 ngày");
  ok(kvClock(T).season === 0 && kvClock(KV_EPOCH + 21.5 * 86400_000).wave === 4 && kvClock(KV_EPOCH + 28.1 * 86400_000).season === 1, "mùa 4 tuần = 4 đợt");
  p = kvEnter(p, T, () => 0.5);
  ok(p.khuyenVuong.inside && p.stamina === 200 - KV_STAMINA && p.khuyenVuong.dogs["loi-van"] === KV_START_DOGS, "vào: trừ thể lực, nhận chó hoang khởi đầu");
  ok(JSON.stringify(kvOffers(p.khuyenVuong, 1)) === JSON.stringify(kvOffers(p.khuyenVuong, 1)) && kvOffers(p.khuyenVuong, 1).length === 2, "mỗi vòng 2 bầy, cố định theo lần vào");
  ok(!kvCanExit(p.khuyenVuong, T), "vòng 0: chưa có lối ra");
  ok(dogCap(p, p.khuyenVuong) === 10, "1 Nô Khuyển nhất: giữ 10 con");
  // Nô Khuyển cao hơn chuyển người chơi không dùng được
  const s5 = { ...p.khuyenVuong, noKhuyen: { 5: 1, 2: 1 } };
  ok(usableNoKhuyen(p, s5)[5] === undefined && kingSlots(p, s5).length === 1, "Nô Khuyển ngũ chuyển: tứ chuyển chưa dùng được");
  ok(!canHold([1], [2]) && canHold([2, 1], [1, 2]), "ô thú vương: bậc thấp không giữ được thú vương bậc cao");
  // thua → làm lại từ đầu, giữ Cổ
  const weak = { ...p, khuyenVuong: { ...p.khuyenVuong, round: 30, checkpoint: 30, dogs: { "loi-van": 1 }, noKhuyen: { 2: 3 } } };
  const lose = kvFight(weak, 0, "xong", () => 0.5);
  ok(!lose.fight.win && !lose.progress.khuyenVuong.inside && lose.progress.khuyenVuong.round === 0 && lose.progress.khuyenVuong.checkpoint === 0 && lose.progress.khuyenVuong.noKhuyen[2] === 3, "thua: bị đẩy ra, về vòng 0, giữ Cổ đã nhận");
  // thắng vòng 1
  const w = kvFight(p, 0, "giu", () => 0.5);
  ok(w.fight.win && w.progress.khuyenVuong.round === 1 && w.progress.nguyenThach > p.nguyenThach, "thắng vòng 1: nhận thưởng");
  // mốc 10: được ra, lưu tiến độ; hôm đó không vào lại
  const at10 = { ...p, khuyenVuong: { ...p.khuyenVuong, round: 10 } };
  ok(kvCanExit(at10.khuyenVuong, T), "vòng 10: có lối ra");
  const out = kvExit(at10);
  ok(!out.khuyenVuong.inside && out.khuyenVuong.checkpoint === 10, "ra: lưu mốc 10");
  ok(kvEnterBlock({ ...out, stamina: 200 }, T) === "Hôm nay đã vào rồi — thiên lực không cho vào lại.", "mỗi ngày vào 1 lần");
  const next = kvEnter({ ...out, stamina: 200 }, T + 86400_000, () => 0.3);
  ok(next.khuyenVuong.round === 10 && next.khuyenVuong.dogs["loi-van"] === KV_START_DOGS, "hôm sau vào tiếp từ vòng 11, giữ bầy");
  // đợt đóng mà còn bên trong
  ok(kvMustLeave(at10.khuyenVuong, KV_EPOCH + 4.2 * 86400_000), "đợt đóng: bị đưa ra");
  // sang mùa mới: làm lại
  const late = kvEnter({ ...out, stamina: 200, khuyenVuong: { ...out.khuyenVuong, season: 0, noKhuyen: { 2: 5 } } }, KV_EPOCH + 28.1 * 86400_000, () => 0.3);
  ok(late.khuyenVuong.round === 0 && late.khuyenVuong.season === 1 && !late.khuyenVuong.noKhuyen[2] && late.khuyenVuong.dogs["loi-van"] === KV_START_DOGS, "mùa mới: làm lại từ vòng 1, bầy và Cổ bên trong làm mới");
  // bảng xếp hạng
  const db: Record<string, Doc> = {};
  const store: WorldStore = { kind: "may", async get(_c, id) { return db[id] ?? null; }, async mutate(_c, id, fn) { const n = fn(db[id] ? JSON.parse(JSON.stringify(db[id])) : null); if (n) db[id] = n; return db[id] ?? null; }, async query() { return []; }, watch() { return () => {}; } };
  await kvReport(store, 0, "a#1", "A", 20); await kvReport(store, 0, "a#1", "A", 15); await kvReport(store, 0, "b#1", "B", 100); await kvReport(store, 0, "c#1", "C", 100);
  const b = await kvBoard(store, 0);
  ok(b!.best["a#1"].round === 20 && b!.claimedBy?.name === "B", "bảng: giữ vòng cao nhất; người qua 100 đầu tiên lấy chân truyền");
  ok(newKvState().cauDam === 0, "trạng thái mới");
  console.log(fail ? `${fail} FAIL` : "TẤT CẢ OK");
})();
