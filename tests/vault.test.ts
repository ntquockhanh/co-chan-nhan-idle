const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity, tick } from "../src/game/progression";
import { claimVital, hasVital } from "../src/game/guSystem";
import { game, startNewGame } from "../src/game/gameStore";
import { ACADEMY_GIFT_STONES, GU_GAME, VITAL_START_FOOD, academyChoices } from "../src/data/guGame";
import { CLAN_MAP, spotOf, subSpotOf } from "../src/data/navMap";
import { GO } from "../src/screens/main/MainQuestCard";
import { addContrib } from "../src/game/contrib";
import { caveGu, claimTideToken, cheapestCost, donate, donateValue, exchangeGood, goodLeft, takeFromCave, vaultAccess, vaultGoods } from "../src/game/clanVault";
import { DONATE_DAILY_CAP, R2_PER_WEEK, TOKEN_PER_CONTRIB, VAULT_GOODS, WEEK_MS } from "../src/data/clanVault";
import { SIGNATURE_GU } from "../src/data/tide";
import { basePrice } from "../src/game/trade";
import { newGu } from "../src/game/guSystem";
import { loadSave } from "../src/game/save";
import { claimMainStep } from "../src/game/mainQuest";
import { MAIN_STEPS } from "../src/data/mainQuest";
import { turnInQuest } from "../src/game/questBoard";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const choices = academyChoices(c.factionId);

// vào game: chưa có Cổ, đã nhận nguyên thạch tặng
startNewGame(c);
const p0 = game.get().progress!;
ok(p0.gu.length === 0 && !hasVital(p0), "vào game chưa có bản mệnh Cổ");
ok(p0.nguyenThach === newProgress(c).nguyenThach + ACADEMY_GIFT_STONES, "học đường tặng nguyên thạch ngay khi vào game");
ok(p0.log[0].includes("Kho gia tộc"), "nhật ký chỉ đường tới Kho gia tộc");

// nhận ở kho
const id = choices[1]; const food = GU_GAME[id].food.item;
const p1 = claimVital(p0, id, choices);
ok(hasVital(p1) && p1.gu[0].defId === id && !p1.gu[0].refined && p1.gu[0].source === "hoc-duong", "nhận đúng Cổ làm bản mệnh, chưa luyện hóa");
ok((p1.items[food] ?? 0) === (p0.items[food] ?? 0) + VITAL_START_FOOD, `kèm ${VITAL_START_FOOD} thức ăn`);
ok(p1.nguyenThach === p0.nguyenThach, "nhận Cổ không cộng thêm nguyên thạch (tránh nhận lại nhiều lần)");
ok(p0.gu.length === 0, "không sửa object cũ");
ok(claimVital(p1, choices[0], choices) === p1, "đã có bản mệnh thì không nhận thêm");
ok(claimVital(p0, "wolf-enslave-gu", choices) === p0, "Cổ ngoài danh sách kho thì không nhận");

// điều hướng: trang Kho gia tộc thuộc Gia tộc, công trình Kho đã mở, nút chính tuyến dẫn tới đó
ok(spotOf("kho-gia-toc").id === "gia-toc", "Kho gia tộc nằm trong Gia tộc");
ok(subSpotOf("kho-gia-toc")?.id === "kho" && CLAN_MAP.spots.find((s) => s.id === "kho")!.tabs.length > 0, "công trình Kho đã mở");
ok(GO.hasVital[0] === "kho-gia-toc", "chính tuyến: nút Đi tới dẫn tới Kho gia tộc");

// chưa có Cổ vẫn chơi được: tu luyện, thám hiểm không lỗi
let q: any = setActivity({ ...p0 }, "tham-hiem");
for (let i = 0; i < 600; i++) q = tick(c, q, 1);
q = setActivity(q, "tu-luyen");
for (let i = 0; i < 60; i++) q = tick(c, q, 1);
ok(q && !hasVital(q), "chưa có Cổ: thám hiểm 10 phút + tu luyện không lỗi");


// ── Kho khoá / cống hiến / lệnh bài ──
const NOW = Date.UTC(2026, 11, 14, 5);
const pv: any = { ...p1, clan: { contrib: 0, earned: 0, tokens: 0, bought: {}, donated: {} } };
ok(vaultAccess(c, p0, NOW) === "thuong", "chưa có bản mệnh: vào kho chọn Cổ thưởng");
ok(vaultAccess(c, pv, NOW) === null, "có bản mệnh, không cống hiến, không lệnh bài: kho khoá");
ok(cheapestCost(c, pv, NOW) === 1, "món rẻ nhất 1 cống hiến");
const rich: any = { ...pv, clan: { ...pv.clan, contrib: 1000, earned: 1000 } };
ok(vaultAccess(c, rich, NOW) === "cong-hien", "đủ cống hiến: kho mở");
ok(vaultAccess(c, { ...pv, clan: { ...pv.clan, tokens: 1 } } as any, NOW) === "lenh-bai", "có lệnh bài: kho mở");

// Cổ đặc trưng không có trên quầy; Nguyệt Mang chỉ phe Cổ Nguyệt
ok(!VAULT_GOODS.some((g) => SIGNATURE_GU.includes(g.id)), "Cổ đặc trưng không đổi được");
ok(vaultGoods({ ...c, factionId: "bach" }).every((g) => g.id !== "moonglow-gu" && g.id !== "moonglow"), "Nguyệt Mang chỉ phe Cổ Nguyệt");
// không mua rẻ đổi lời: giá kho ≥ giá mua thấp nhất ở chợ (0,8 giá gốc) > cống hiến nhận khi nộp (≤ 0,44 giá gốc)
ok(VAULT_GOODS.every((g) => g.cost >= basePrice(g.kind, g.id) * 0.8 - 0.001), "giá kho không thấp hơn giá chợ thấp nhất");

// đổi Cổ nhị chuyển: 1 con mỗi tuần (chung)
const r2 = VAULT_GOODS.filter((g) => g.limit === "r2");
let e: any = exchangeGood(c, rich, r2[0], NOW);
ok(e.clan.contrib === 1000 - r2[0].cost && e.gu.length === rich.gu.length + 1, "đổi Cổ nhị chuyển trừ cống hiến, thêm Cổ");
ok(exchangeGood(c, e, r2[1], NOW) === e && goodLeft(e, r2[1], NOW) === 0, `Cổ nhị chuyển ${R2_PER_WEEK}/tuần`);
ok(goodLeft(e, r2[1], NOW + WEEK_MS) === R2_PER_WEEK, "tuần sau đổi lại được");
ok(rich.clan.contrib === 1000 && rich.gu.length === p1.gu.length, "không sửa object cũ");
const rc = VAULT_GOODS.find((g) => g.kind === "recipe" && g.id === "white-jade")!;
e = exchangeGood(c, e, rc, NOW);
ok(e.knownRecipes.includes("white-jade") && goodLeft(e, rc, NOW) === 0, "Cổ phương đổi một lần");
ok(exchangeGood(c, { ...pv, clan: { ...pv.clan, contrib: 10 } } as any, r2[0], NOW).clan.contrib === 10, "thiếu cống hiến thì không đổi");

// lệnh bài: tích luỹ đủ mốc thì được ban
const t: any = { ...pv, clan: { ...pv.clan } };
ok(addContrib(t, TOKEN_PER_CONTRIB - 1) === 0 && addContrib(t, 1) === 1 && t.clan.tokens === 1, `mỗi ${TOKEN_PER_CONTRIB} cống hiến tích luỹ ban 1 lệnh bài`);
// hầm Cổ
const cave = caveGu(NOW);
ok(cave.length === 5 && new Set(cave).size === 5 && cave.every((id) => GU_GAME[id].rank === 3), "hầm Cổ: 5 Cổ tam chuyển khác nhau");
ok(caveGu(NOW + 3600_000).join() === cave.join(), "cùng tuần cùng hàng");
const tk = takeFromCave(t, cave[0], NOW);
ok(tk.clan.tokens === 0 && tk.gu.some((g) => g.defId === cave[0]), "dùng lệnh bài lấy Cổ, lệnh bài mất");
ok(takeFromCave(tk, cave[1], NOW) === tk, "hết lệnh bài thì không lấy được");
ok(takeFromCave(t, "moonlight-gu", NOW) === t, "Cổ không bày trong hầm thì không lấy được");
// lệnh bài từ Lang triều: top 3, mỗi đợt một lần
const tt = claimTideToken(pv, "thanh-mao-1", 2);
ok(tt.clan.tokens === 1 && claimTideToken(tt, "thanh-mao-1", 0) === tt, "top 3 công trạng: 1 lệnh bài mỗi đợt");
ok(claimTideToken(pv, "thanh-mao-1", 3) === pv, "ngoài top 3 thì không có");

// nộp cho tộc
const dg = newGu("bone-spear-gu", "mua", 1);
const pd: any = { ...pv, gu: [...pv.gu, dg], materials: { ...pv.materials, "wolf-fur": 30 } };
const vg = donateValue("gu", "bone-spear-gu", pd, dg.uid);
let d = donate(pd, "gu", "bone-spear-gu", 1, dg.uid, NOW);
ok(d.clan.contrib === vg && vg > 0 && vg < basePrice("gu", "bone-spear-gu") * 0.8 && !d.gu.some((g) => g.uid === dg.uid), "nộp Cổ: cống hiến < giá mua thấp nhất");
ok(donate(pd, "gu", p1.gu[0].defId, 1, p1.gu[0].uid, NOW) === pd, "không nộp được bản mệnh");
const matId = Object.keys(pd.materials).find((k) => donateValue("mat", k) > 0);
if (matId) {
  d = donate(pd, "mat", matId, 30, undefined, NOW);
  ok(d.materials[matId] === pd.materials[matId] - Math.min(30, DONATE_DAILY_CAP.mat), `nộp vật liệu tối đa ${DONATE_DAILY_CAP.mat}/ngày`);
  ok(donate(d, "mat", matId, 1, undefined, NOW) === d, "đủ hạn mức ngày thì không nhận thêm");
}

// nhiệm vụ gia tộc thưởng thêm cống hiến
const qp: any = { ...pv, quests: { ...pv.quests, board: pv.quests.board.map((q: any, i: number) => i ? q : { ...q, kind: "tham-hiem", accepted: true, progress: q.n }) } };
const q0 = qp.quests.board[0];
const done = turnInQuest(qp, q0.uid);
ok(done.clan.contrib === Math.round(q0.reward * 0.5), "trả nhiệm vụ gia tộc: +50% thưởng thành cống hiến");
// chính tuyến: bước có thưởng cống hiến / lệnh bài
const iTok = MAIN_STEPS.findIndex((s) => s.reward.tokens);
ok(iTok >= 0 && MAIN_STEPS[iTok].chapter === 3, "qua chương Lang triều có lệnh bài");
// save cũ thiếu cống hiến → mặc định
const old: any = { ...newProgress(c) }; delete old.clan;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const ld: any = loadSave();
ok(ld && ld.progress.clan && ld.progress.clan.contrib === 0 && ld.progress.clan.tokens === 0, "save cũ: cống hiến 0, lệnh bài 0");

console.log(fail ? `${fail} LỖI` : "vault: qua hết");
if (fail) process.exit(1);
