// Đồng bộ ván chơi với máy chủ: bảng quyết định, mất trả lời, hai máy, xoá nhân vật, tải về vẫn qua đường nạp save cũ
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { briefOf, decideSync, makeSync, SAME_MS, type Ask, type Brief, type Mark } from "../src/game/cloudSync";
import { newProgress, OFFLINE_CAP } from "../src/game/progression";
import { SAVE_EPOCH, readRaw, writeRaw } from "../src/game/save";
import { game, reloadSave, renamed } from "../src/game/gameStore";
import { playerTag } from "../src/game/worldStore";
import { tidyName, validateName } from "../src/screens/CreateCharacter";
import { emailOf, loginError, passError } from "../src/game/account";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };

// ── bảng quyết định ──
const b = (savedAt: number, epoch = 1): Brief => ({ savedAt, epoch, name: "Giáp", rank: 1, stage: 0, stones: 5 });
const mk = (x: Partial<Mark> = {}): Mark => ({ user: "A", rev: 3, savedAt: 1000, pending: null, ...x });
const d = (local: Brief | null, mark: Mark | null, head: any) => { const s = decideSync({ user: "A", epoch: 1, local, mark, head }); return s.do === "hoi" ? `hoi:${s.why}` : s.do; };
const T = 1000 + SAME_MS + 1;
ok(d(null, null, null) === "khong", "hai bên trống: không làm gì");
ok(d(null, null, { rev: 1, brief: b(5) }) === "tai", "máy mới: tải về");
ok(d(b(5), null, null) === "gui", "máy có ván, máy chủ trống: gửi");
ok(d(b(5), null, { rev: 1, brief: b(9) }) === "hoi:khac-may", "ván chưa thuộc ai gặp ván máy chủ: hỏi");
ok(d(b(9), null, { rev: 1, brief: b(9) }) === "gui", "mất dấu đồng bộ nhưng hai ván y hệt: không hỏi");
ok(d(b(5), mk({ user: "B" }), null) === "hoi:khac-tai-khoan", "ván của tài khoản khác: hỏi");
ok(d(b(5), mk({ user: "B" }), { rev: 1, brief: b(9) }) === "hoi:khac-tai-khoan", "ván của tài khoản khác, máy chủ có ván: hỏi");
ok(d(b(T), mk(), { rev: 3, brief: b(1000) }) === "gui", "cùng phiên bản: gửi");
ok(d(b(T), mk({ pending: 2000 }), { rev: 4, brief: b(2000) }) === "gui", "mất trả lời lần gửi trước: nhận ra bản của mình");
ok(d(b(1000 + SAME_MS), mk(), { rev: 4, brief: b(9e6) }) === "tai", "chưa chơi thêm, máy chủ mới hơn: tải");
ok(d(b(T), mk(), { rev: 4, brief: b(9e6) }) === "hoi:khac-may", "đã chơi thêm, máy chủ mới hơn: hỏi");
ok(d(b(T), mk(), { rev: 4, brief: null }) === "hoi:da-xoa", "máy khác đã xoá nhân vật: hỏi");
ok(d(null, mk(), { rev: 4, brief: null }) === "khong", "đã xoá ở cả hai bên: không làm gì");
ok(d(null, mk({ deleted: true }), { rev: 3, brief: b(1000) }) === "gui", "xoá ở máy này chưa báo được: báo xoá");
ok(d(null, mk({ deleted: true }), { rev: 4, brief: b(2000) }) === "tai", "xoá ở máy này nhưng máy khác đã chơi tiếp: lấy ván còn sống");
ok(d(b(T), mk({ deleted: true }), { rev: 4, brief: null }) === "gui", "báo xoá xong rồi tạo nhân vật mới: gửi, không hỏi");
ok(d(null, null, { rev: 2, brief: b(9, 0) }) === "khong", "ván đợt chơi cũ trên máy chủ: coi như trống");
ok(d(b(T), mk(), { rev: 4, brief: b(9, 0) }) === "gui", "ván đợt chơi cũ trên máy chủ: ghi đè");

// ── tên và mật khẩu ──
ok(!loginError("Phuong_01") && emailOf(" Phuong_01 ") === emailOf("phuong_01"), "tên: không phân biệt hoa thường, bỏ khoảng trắng đầu cuối");
ok(["ab", "a".repeat(21), "phương", "a b", "a@b", "a+b"].every(loginError), "tên: quá ngắn, quá dài, có dấu, ký tự lạ đều bị chặn");
ok(passError("1234567") && !passError("12345678") && passError("a".repeat(73)) && passError("ộ".repeat(30)), "mật khẩu: từ 8 ký tự, không quá 72 byte");

// ── đổi tên ──
const c0: any = { name: "Giáp", pid: 123456 }, c1 = renamed(c0, "Ất"), c2 = renamed(c1, "Bính");
ok(c2.name === "Bính" && c2.firstName === "Giáp" && c2.pid === 123456 && c0.name === "Giáp", "đổi tên hai lần: giữ tên lúc tạo và ID, không đổi bản cũ");
ok(playerTag(c2) === playerTag(c0), "đổi tên: mã trong tổ đội, xếp hạng không đổi");
ok(validateName("A#1") && validateName("x") && !validateName("Cổ  Nguyệt") && tidyName(" Cổ  Nguyệt ") === "Cổ Nguyệt", "tên mới theo đúng luật lúc tạo, không gõ được dấu #");

// ── hai máy cùng một máy chủ giả ──
const save = (at: number, name = "Giáp") => JSON.stringify({ version: 1, epoch: 1, character: { name }, progress: { rank: 1, stage: 0, nguyenThach: 5 }, lastSaved: at });
function server() {
  const s = { rev: 0, raw: null as string | null, down: false, dropReply: false };
  const port = {
    async head() { if (s.down) throw new Error("mạng"); return s.rev ? { rev: s.rev, brief: briefOf(s.raw) } : null; },
    async read() { if (s.down) throw new Error("mạng"); return s.rev ? { rev: s.rev, raw: s.raw } : null; },
    async write(rev: number, raw: string | null) {
      if (s.down) throw new Error("mạng");
      if (rev !== s.rev) return null;
      s.rev++; s.raw = raw;
      if (s.dropReply) { s.dropReply = false; throw new Error("mất trả lời"); }
      return s.rev;
    },
  };
  return { s, port };
}
function device(port: any, user = "A") {
  const x = { raw: null as string | null, mark: null as Mark | null, ask: null as Ask | null, backup: null as string | null, bad: false };
  const io = { user, epoch: 1, raw: () => x.raw, load: (r: string | null) => { if (x.bad) return false; x.raw = r; return true; }, backup: (r: string) => { x.backup = r; }, mark: () => x.mark, setMark: (m: Mark) => { x.mark = m; }, ask: (a: Ask | null) => { x.ask = a; } };
  return Object.assign(x, makeSync(port, io), { io });
}
const boom = async (f: Promise<unknown>) => { try { await f; return false; } catch { return true; } };

async function main() {
  const { s, port } = server(), m1 = device(port), m2 = device(port);
  m1.raw = save(1000); await m1.sync();
  ok(s.rev === 1 && s.raw === m1.raw && m1.mark?.rev === 1, "lần đầu đăng nhập: ván lên máy chủ");
  await m2.sync();
  ok(m2.raw === s.raw && m2.mark?.savedAt === 1000, "máy hai tải về nguyên vẹn, giữ lastSaved");
  m2.raw = save(100_000); await m2.push();
  m1.raw = save(200_000); await m1.push();
  ok(m1.ask?.why === "khac-may" && briefOf(s.raw)?.savedAt === 100_000, "máy một gửi trễ: hỏi, không ghi đè máy hai");
  await m1.choose("may");
  ok(briefOf(s.raw)?.savedAt === 200_000 && briefOf(m1.backup)?.savedAt === 100_000 && !m1.ask, "chọn ván trên máy: ghi lên, cất ván máy chủ");
  m2.raw = save(300_000); await m2.push(); await m2.choose("may-chu");
  ok(briefOf(m2.raw)?.savedAt === 200_000 && briefOf(m2.backup)?.savedAt === 300_000, "chọn ván máy chủ: tải về, cất ván trên máy");

  s.dropReply = true; m1.raw = save(400_000);
  ok(await boom(m1.push()) && m1.mark?.pending === 400_000, "mất trả lời: còn dấu chờ");
  m1.raw = save(500_000); await m1.push();
  ok(!m1.ask && briefOf(s.raw)?.savedAt === 500_000, "gửi lại sau khi mất trả lời: không hỏi nhầm");

  s.down = true; const before = m1.raw = save(600_000);
  ok(await boom(m1.push()) && m1.raw === before, "máy chủ lỗi: ván trên máy còn nguyên");
  s.down = false; await m1.push(); ok(briefOf(s.raw)?.savedAt === 600_000, "có mạng lại: gửi bù");

  const [r1, r2] = [device(port), device(port)]; await r1.sync(); await r2.sync();
  r1.raw = save(700_000); r2.raw = save(700_500); await Promise.all([r1.push(), r2.push()]);
  ok([r1, r2].filter((r) => r.ask).length === 1, "hai máy gửi cùng lúc: đúng một máy bị hỏi");

  const w = r1.ask ? r2 : r1; const rev = s.rev;
  w.raw = null; w.mark = { ...w.mark!, deleted: true }; await w.push();
  ok(s.raw === null && s.rev === rev + 1 && !w.mark?.deleted, "xoá nhân vật: máy chủ ghi đã xoá");
  w.raw = save(800_000, "Ất"); await w.push();
  ok(briefOf(s.raw)?.name === "Ất" && !w.ask, "tạo nhân vật mới sau khi xoá: gửi lên bình thường");

  const other = device(port, "A"); other.raw = save(1, "Bính"); other.mark = mk({ user: "B" }); await other.sync();
  ok(other.ask?.why === "khac-tai-khoan" && briefOf(s.raw)?.name === "Ất", "đổi tài khoản trên cùng máy: hỏi trước");
  other.bad = true; ok(await boom(other.choose("may-chu")) && briefOf(other.raw)?.name === "Bính" && other.ask, "ván tải về hỏng: giữ ván trên máy, vẫn còn hỏi");

  // ── đường nạp thật: save cũ thiếu trường, vắng mặt tính một lần ──
  const c: any = { name: "Đinh", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { grade: "giap", percent: 90 }, createdAt: 1 };
  const p: any = newProgress(c); delete p.seenHelp; delete p.party;
  const raw = JSON.stringify({ version: 1, epoch: SAVE_EPOCH, character: c, progress: p, lastSaved: Date.now() - 3600_000 });
  writeRaw(raw); ok(reloadSave(), "nạp ván tải về");
  const g = game.get();
  ok(Array.isArray(g.progress?.seenHelp) && g.progress?.party, "save cũ thiếu trường: được bổ sung khi tải về");
  ok(g.offline && Math.abs(g.offline.away - 3600) < 5 && g.offline.seconds <= OFFLINE_CAP, "vắng mặt tính theo lastSaved gốc");
  ok(readRaw() === raw, "nạp xong chưa ghi lại save: mở lại không cộng dồn vắng mặt");
  writeRaw(JSON.stringify({ version: 1, epoch: SAVE_EPOCH - 1, character: c, progress: p, lastSaved: 1 })); ok(!reloadSave(), "ván đợt chơi cũ: không nạp");

  console.log(fail ? `cloud: ${fail} lỗi` : "cloud: qua hết");
  if (fail) process.exit(1);
}
void main();
