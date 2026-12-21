// Đồ rơi sau trận với thú: chọn lấy hoặc lấy hết; bỏ chỉ số bị động không khớp nguyên tác (người chơi chốt 2026-12-20)
import { newProgress, tick } from "../src/game/progression";
import { resolveEvent } from "../src/game/explore";
import { dropLoot, lootLines, takeLoot } from "../src/game/loot";
import { applyWaveFight } from "../src/game/tide";
import { ENEMIES, playerFighter, simulateBattle } from "../src/combat/battle";
import { GU_GAME } from "../src/data/guGame";
import { newGu } from "../src/game/guSystem";
import { maxHpOf } from "../src/game/vitality";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "T", gender: "nam", aptitude: { grade: "binh", percent: 50 }, regionId: "nam-cuong", factionId: "co-nguyet", createdAt: 0 };
const strong = (): any => { const q: any = newProgress(c); q.rank = 5; q.body = { hp: 800, str: 100, def: 50, speed: 30 }; q.hp = 999; q.chanNguyen = 1e6; return q; };

// ── thắng thú khi thám hiểm: đồ rơi ra, chưa vào túi ──
{
  const q = strong(); q.pendingEvent = { id: "da-thu", enemyId: "dien-lang", king: true, wildGu: ["moonlight-gu"] };
  const meat0 = q.items["thit-thu"] ?? 0, gu0 = q.gu.length;
  const out = resolveEvent(c, q, "danh", () => 0.01).progress;
  const d = out.lootDrop!;
  ok(d && (d.items["thit-thu"] ?? 0) > 0 && (out.items["thit-thu"] ?? 0) === meat0, "thắng thú: thịt rơi ra, chưa vào túi");
  ok(d.gu.length === 1 && out.gu.length === gu0, "dã Cổ bắt được cũng chờ chọn");
  ok(out.nguyenThach === q.nguyenThach, "thú vương không rơi nguyên thạch (nguyên tác)");
  const lines = lootLines(d);
  const some = takeLoot(out, [lines[0].key]);
  ok(!some.lootDrop && (some.items["thit-thu"] ?? 0) === meat0 + d.items["thit-thu"] && some.gu.length === gu0, "chọn một món: chỉ lấy món đó, bỏ lại phần còn lại");
  ok(/bỏ lại/.test(some.log[0]), "nhật ký ghi số món bỏ lại");
  const all = takeLoot(out, "all");
  ok(all.gu.length === gu0 + 1 && all.gu[all.gu.length - 1].source === "hoang" && !all.gu[all.gu.length - 1].refined, "lấy hết: dã Cổ vào không khiếu, chưa luyện hóa");
  const none = takeLoot(out, []);
  ok(!none.lootDrop && (none.items["thit-thu"] ?? 0) === meat0, "bỏ lại hết");
}
// ── gộp đồ rơi, đồ rỗng không mở bảng ──
{
  const q: any = newProgress(c);
  dropLoot(q, "A", {}); ok(!q.lootDrop, "không rơi gì thì không mở bảng chọn");
  dropLoot(q, "A", { items: { "thit-thu": 1 } }); dropLoot(q, "B", { items: { "thit-thu": 2 }, materials: { x: 1 } });
  ok(q.lootDrop.items["thit-thu"] === 3 && q.lootDrop.materials.x === 1, "trận sau chưa chọn xong thì gộp chung");
}
// ── tự thám hiểm dừng chờ chọn ──
{
  const q: any = { ...newProgress(c), activity: "tham-hiem", stamina: 100, autoExplore: true, lootDrop: { from: "A", items: { "thit-thu": 1 }, materials: {}, gu: [] } };
  const after = tick(c, q, 60);
  ok(after.totalExplores === q.totalExplores && after.lootDrop, "còn đồ chờ chọn: tự thám hiểm không đi tiếp");
}
// ── lang triều: mắt sói rơi ra ──
{
  const q: any = newProgress(c); q.tide = { ...q.tide, fights: {} };
  const e = ENEMIES.find((x) => x.id === "dien-lang")!;
  const r: any = { outcome: "win", hpAfter: 50, guWear: {}, moveUses: {}, itemsUsed: {}, pathXp: {}, petHp: {}, essenceUsed: 0 };
  const x = applyWaveFight(q, "w1", { ...e, id: "dan-dien-lang" } as any, r);
  ok(x.kill && Object.values(x.progress.lootDrop?.items ?? {}).some((n) => n > 0), "thủ làng: mắt sói rơi ra chờ chọn");
}

// ── bỏ chỉ số bị động không khớp nguyên tác ──
{
  const byName = (n: string) => Object.values(GU_GAME).find((g) => g.name === n)!;
  for (const n of ["Băng Tinh Cổ", "Viêm Tâm Cổ", "Bích Phong Luân Cổ", "Ưng Trảo Cổ"]) ok(!byName(n).passive?.hp, `${n}: không còn +khí huyết khi giữ trong người`);
  ok((byName("Quân Lực Cổ").passive?.atk ?? 0) > 0, "Cổ lực đạo vẫn tăng sức (đúng công dụng)");
  ok((byName("Thanh Phong Luân Cổ").passive?.speed ?? 0) > 0, "Cổ di chuyển vẫn tăng tốc (đúng công dụng)");
  ok((byName("Tiểu Quang Cổ").passive?.moonBoost ?? 0) > 0, "Tiểu Quang Cổ vẫn tăng nguyệt nhận (nguyên tác)");
  const q: any = newProgress(c); const hp0 = maxHpOf(q);
  q.gu = [{ ...newGu(byName("Băng Tinh Cổ").id, "mua", 3), refined: true, will: 0 }];
  ok(maxHpOf(q) === hp0, "giữ Băng Tinh Cổ không tăng khí huyết tối đa");
}


// ── Cổ bị động không có tác dụng trong trận (người chơi chốt 2026-12-21) ──
{
  const byName = (n: string) => Object.values(GU_GAME).find((g) => g.name === n)!;
  const gu = (n: string) => ({ ...newGu(byName(n).id, "mua", 3), refined: true, will: 0 });
  const bare: any = strong(); const f0 = playerFighter(c, bare);
  const armed: any = strong(); armed.gu = ["Quân Lực Cổ", "Thanh Phong Luân Cổ", "Tiểu Quang Cổ", "Ngọc Bì Cổ", "Thiên Bồng Cổ"].map(gu);
  const f1 = playerFighter(c, armed);
  ok(f1.atk === f0.atk && f1.def === f0.def && f1.speed === f0.speed && f1.hp === f0.hp, "Cổ bị động không cộng công / thủ / tốc / khí huyết");
  const e = ENEMIES.find((x) => x.rank === 1)!;
  const r = simulateBattle(c, armed, e, () => 0.5);
  ok(!JSON.stringify(r.events).includes(" đỡ "), "Cổ phòng ngự bị động không đỡ đòn");
  const wild = simulateBattle(c, bare, { ...e, wildGu: ["jade-skin-gu", "white-boar-gu"] }, () => 0.5);
  const plain = simulateBattle(c, bare, e, () => 0.5);
  const hits = (b: any) => JSON.stringify(b.events.filter((x: any) => x.type === "attack").map((x: any) => x.damage));
  ok(hits(wild) === hits(plain), "dã Cổ bị động không tăng sức thú");
}
console.log(fail ? `${fail} LỖI` : "loot: qua hết");
if (fail) process.exit(1);
