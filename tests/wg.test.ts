import { rollWildGu } from "../src/game/wildGuHost";
import { GU_GAME } from "../src/data/guGame";
import { simulateBattle, ENEMIES } from "../src/combat/battle";
import { newProgress } from "../src/game/progression";
import { resolveEvent } from "../src/game/explore";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
for (let i = 0; i < 200; i++) { const w = rollWildGu("loi-quan-lang", 3, [1, 2]); if (!(w.length >= 1 && w.length <= 2 && w.every((id) => GU_GAME[id] && GU_GAME[id].rank >= 2 && GU_GAME[id].rank <= 3))) { ok(false, "roll " + w); break; } }
ok(true, "bốc 1–2 dã Cổ chuyển 2–3");
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };
const p: any = newProgress(c); p.rank = 3; p.body = { hp: 400, str: 10, def: 1, speed: 6 }; p.hp = 400;
const e = { ...ENEMIES.find((x) => x.id === "cuong-dien-lang")!, wildGu: [Object.values(GU_GAME).find((g) => g.name === "Lôi Thuẫn Cổ")!.id, Object.values(GU_GAME).find((g) => g.name === "Tuyết Cầu Cổ")!.id] };
const r = simulateBattle(c, p, e); const t = JSON.stringify(r.events);
ok(/mang dã Cổ ký sinh: Lôi Thuẫn Cổ, Tuyết Cầu Cổ/.test(t) && !/hộ thể/.test(t), "báo dã Cổ; Lôi Thuẫn Cổ (bị động) không thành hộ thể");
ok(/Dã Cổ · Tuyết Cầu/.test(t), "dã Cổ công kích ra tay");
// bắt dã Cổ khi thắng
let caught = 0;
for (let i = 0; i < 300; i++) {
  const q: any = newProgress(c); q.rank = 5; q.body = { hp: 800, str: 100, def: 50, speed: 30 }; q.hp = 999; q.chanNguyen = 1e6;
  q.pendingEvent = { id: "da-thu", enemyId: "dien-lang", king: true, wildGu: ["moonlight-gu"] };
  const n0 = q.gu.length; const out = resolveEvent(c, q, "danh");
  if ((out.progress.lootDrop?.gu.length ?? 0) > 0 && out.progress.gu.length === n0) caught++;
}
ok(caught > 50 && caught < 130, `bắt được dã Cổ ~30%: ${caught}/300`);
console.log(fail ? fail + " LỖI" : "TẤT CẢ OK"); process.exit(fail ? 1 : 0);
