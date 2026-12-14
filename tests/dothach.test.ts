// Sòng đổ thạch: tỉ lệ đúng nguyên tác, sòng luôn có lời (không có cách mua đá kiếm lời), các trường hợp chặn, save cũ
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { DEN_COUNTERS, DEN_DEAD_SHARE, DEN_EMPTY, DEN_POWDER_CHANCE, DEN_MAX_ROCKS } from "../src/data/doThach";
import { acceptOffer, buyBlock, buyRock, denOpen, grindBlock, grindCost, keepOffer, openRock, rollRock } from "../src/game/doThach";
import { basePrice, sellPrice, CARAVAN_EVERY_MS } from "../src/game/trade";
import { GU_GAME } from "../src/data/guGame";
import { newGu } from "../src/game/guSystem";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 60 } };
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const OPEN = 5 * CARAVAN_EVERY_MS + 1000, SHUT = 5 * CARAVAN_EVERY_MS + CARAVAN_EVERY_MS - 1000;
ok(denOpen(OPEN) && !denOpen(SHUT), "sòng mở khi thương đoàn ghé, đóng khi đi");

// tỉ lệ
const rand = seeded(42); let empty = 0, dead = 0, live = 0; const N = 200000;
for (let i = 0; i < N; i++) { const r = rollRock("tu-kim", rand); r.gu ? live++ : r.dead ? dead++ : empty++; }
ok(Math.abs(empty / N - DEN_EMPTY) < 0.005, `đá đặc ${(empty / N * 100).toFixed(1)}% (nguyên tác: chín phần mười)`);
ok(Math.abs(live / N - (1 - DEN_EMPTY) * (1 - DEN_DEAD_SHARE)) < 0.003, `Cổ sống ${(live / N * 100).toFixed(2)}%`);

// mọi Cổ trong quầy đều có trong game, không có Cổ chuyển ≥ 3
for (const k of DEN_COUNTERS) ok(k.pool.every(([id]) => GU_GAME[id] && GU_GAME[id].rank <= 2), `${k.name}: Cổ hợp lệ, ≤ nhị chuyển`);

// sòng luôn có lời: giá trị kỳ vọng một viên (bán lại chủ quán đúng giá gốc + bột đá bán chợ) < giá mua
const liveP = (1 - DEN_EMPTY) * (1 - DEN_DEAD_SHARE);
for (const k of DEN_COUNTERS) {
  const tw = k.pool.reduce((s, [, w]) => s + w, 0);
  const avg = k.pool.reduce((s, [id, w]) => s + basePrice("gu", id) * w, 0) / tw;
  const powder = k.powder ? DEN_POWDER_CHANCE * sellPrice("mat", k.powder, OPEN) * 1.25 : 0; // giá chợ dao động tới ×1.25
  const ev = liveP * avg + powder;
  console.log(`   ${k.name} ${k.price}◆: kỳ vọng ${ev.toFixed(2)}◆ = ${(ev / k.price * 100).toFixed(0)}% giá mua`);
  ok(ev < k.price * 0.75, `${k.name}: mua đá không có lời`);
}

// chặn
const base: any = { ...newProgress(c), activity: "nghi", pendingEvent: null, nguyenThach: 100 };
ok(buyBlock(base, "cao", SHUT) && buyRock(base, "cao", seeded(1), SHUT) === base, "sòng đóng thì không mua được");
ok(buyBlock({ ...base, nguyenThach: 4 }, "thuong", OPEN), "thiếu nguyên thạch");
ok(buyBlock({ ...base, rocks: Array.from({ length: DEN_MAX_ROCKS }, (_, i) => ({ uid: "r" + i, counter: "thuong", boughtAt: 0, gu: null })) }, "thuong", OPEN), "đầy số viên mang theo");
ok(buyBlock({ ...base, activity: "tham-hiem" }, "thuong", OPEN), "đang thám hiểm thì không tới sòng");
const b1 = buyRock(base, "tu-kim", seeded(3), OPEN);
ok(b1.nguyenThach === 90 && b1.rocks.length === 1 && base.rocks.length === 0, "mua: trừ đúng giá, bản cũ không đổi");

// nhờ sòng mở ra Cổ sống → chủ quán trả giá; bán hoặc giữ
const withToad: any = { ...base, rocks: [{ uid: "t", counter: "tu-kim", boughtAt: 0, gu: "mudskin-toad" }] };
const o1 = openRock(c, withToad, "t", "song", seeded(1), OPEN);
ok(o1.out?.kind === "gu" && o1.progress.denOffer?.price === 500 && o1.progress.gu.length === base.gu.length, "nhờ sòng mở Nê Bì Thiềm: chủ quán trả 500 (nguyên tác), Cổ chưa vào khiếu");
ok(openRock(c, o1.progress, "t", "song", seeded(1), OPEN).out === null, "đang có giá trả dở thì chưa mở tiếp");
ok(acceptOffer(o1.progress).nguyenThach === 600 && acceptOffer(o1.progress).denOffer === null, "bán cho chủ quán");
const kept = keepOffer(o1.progress);
ok(kept.gu.length === base.gu.length + 1 && kept.gu.at(-1)!.defId === "mudskin-toad" && !kept.gu.at(-1)!.refined && kept.gu.at(-1)!.satiety < 50, "giữ lại: vào khiếu chưa luyện hóa, đang đói");
ok(openRock(c, withToad, "t", "song", seeded(1), SHUT).out === null, "sòng đi rồi thì không nhờ mở được");

// tự mài
const noFight: any = { ...withToad, gu: [], chanNguyen: 1000 };
ok(grindBlock(c, noFight), "không có Cổ chiến đấu thì không mài được");
const fighter: any = { ...withToad, gu: [{ ...newGu("bone-spear-gu", "mua", 1), refined: true, will: 0 }], chanNguyen: 1000 };
ok(!grindBlock(c, fighter), "có Cổ chiến đấu đã luyện hóa thì mài được");
const m1 = openRock(c, fighter, "t", "mai", () => 0, SHUT);
ok(m1.out?.kind === "gu" && m1.progress.denOffer === null && m1.progress.gu.some((g) => g.defId === "mudskin-toad"), "tự mài (kể cả lúc sòng đi rồi): Cổ vào thẳng khiếu");
ok(m1.progress.chanNguyen === 1000 - grindCost(c, fighter) && m1.powder && m1.progress.materials["purple-gold-rock"] === 1, "tự mài tốn chân nguyên, tử kim có bột đá");
ok(grindBlock(c, { ...fighter, chanNguyen: 1 }), "thiếu chân nguyên thì không mài");

// save cũ
const old: any = { ...newProgress(c) }; delete old.rocks; delete old.denOffer;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const ld: any = loadSave(); ok(ld && Array.isArray(ld.progress.rocks) && ld.progress.denOffer === null, "save cũ: rocks = [], denOffer = null");
console.log(fail ? `${fail} LỖI` : "dothach: qua hết");
if (fail) process.exit(1);
