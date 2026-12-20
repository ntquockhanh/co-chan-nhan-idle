const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity, tick, cultivateRateOf } from "../src/game/progression";
import { maxHpOf } from "../src/game/vitality";
import { heal, healCost, herbMult } from "../src/game/medicineHall";
import { HEAL_FEE, HEAL_TIDE_MULT, HERB_TIDE_MULT } from "../src/data/medicineHall";
import { donate, donateValue } from "../src/game/clanVault";
import { buyPass, caveGu, copyRecipe, libraryOpen, libraryRecipes, recipeCost, takeFromCave, viewRank } from "../src/game/secretGround";
import { CAVE_PER_WEEK, CAVE_R4_PER_WEEK, ELDER_RANK, RECIPE_R4_MIN_PRICE, SECRET_PASS_COST, SECRET_PASS_MS, SPRING_DAILY_S, SPRING_MULT } from "../src/data/secretGround";
import { enterSpring, springActive, springLeft, springMult } from "../src/game/spring";
import { GU_GAME, RECIPES } from "../src/data/guGame";
import { basePrice } from "../src/game/trade";
import { spotOf, subSpotOf } from "../src/data/navMap";
import { loadSave } from "../src/game/save";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const NOW = Date.UTC(2026, 11, 15, 5);
const base: any = { ...newProgress(c), nguyenThach: 1000, clan: { contrib: 1000, earned: 1000, tokens: 0, bought: {}, donated: {} } };

// ── Dược đường ──
const max = maxHpOf(base);
const hurt: any = { ...base, hp: max * 0.2, injured: true };
const cost = healCost(hurt, false);
ok(cost === Math.ceil(0.8 * HEAL_FEE[1]), `phí trị thương = phần mất × ${HEAL_FEE[1]} (nhất chuyển)`);
ok(healCost(hurt, true) === Math.ceil(0.8 * HEAL_FEE[1] * HEAL_TIDE_MULT), "lang triều: phí ×2");
ok(healCost(base, false) === 0, "khí huyết đầy: không cần trị");
const h1 = heal(hurt, "stones", false);
ok(h1.hp === max && !h1.injured && h1.nguyenThach === 1000 - cost, "trị bằng nguyên thạch: hồi đầy, hết trọng thương");
const h2 = heal(hurt, "contrib", false);
ok(h2.clan.contrib === 1000 - cost && h2.nguyenThach === 1000, "trị bằng cống hiến");
ok(heal({ ...hurt, nguyenThach: 0 }, "stones", false).hp === hurt.hp, "thiếu tiền thì không trị");
ok(hurt.hp === max * 0.2, "không sửa object cũ");
const r3: any = { ...hurt, rank: 3 };
ok(healCost(r3, false) === Math.ceil(0.8 * HEAL_FEE[3]), "phí theo chuyển");
// trưng thu
const herb: any = { ...base, materials: { "thao-duoc": 10 }, items: { "sinh-co-diep": 5 } };
ok(herbMult(true) === HERB_TIDE_MULT && herbMult(false) === 1, "trưng thu ×1,5 khi lang triều");
const leaf = donateValue("item", "sinh-co-diep", herb, undefined, HERB_TIDE_MULT);
ok(leaf > donateValue("item", "sinh-co-diep") && leaf < basePrice("item", "sinh-co-diep") * 0.8, "lá sinh cơ: lang triều được nhiều hơn, vẫn dưới giá mua thấp nhất");
const d = donate(herb, "item", "sinh-co-diep", 5, undefined, NOW, HERB_TIDE_MULT);
ok(d.items["sinh-co-diep"] === 0 && d.clan.contrib === 1000 + leaf * 5, "nộp lá sinh cơ lấy cống hiến");
ok(donate(herb, "mat", "thao-duoc", 3, undefined, NOW).clan.contrib === 1003, "thảo dược rẻ vẫn được 1 cống hiến");

// ── Bí địa: Tàng phương ──
const r1: any = { ...base, knownRecipes: [] };
ok(!libraryOpen(r1, NOW), "nhất chuyển: Tàng phương khoá");
const pass = buyPass(r1, NOW);
ok(pass.clan.contrib === 1000 - SECRET_PASS_COST && libraryOpen(pass, NOW) && !libraryOpen(pass, NOW + SECRET_PASS_MS + 1), `phí vào ${SECRET_PASS_COST} cống hiến, mở ${SECRET_PASS_MS / 60000} phút`);
ok(viewRank(r1) === 2 && libraryRecipes(c, r1).every((r) => r.minRank <= 2), "nhất chuyển xem tới Cổ phương nhị chuyển");
const elder: any = { ...base, rank: 3, knownRecipes: [] };
ok(libraryOpen(elder, NOW) && libraryRecipes(c, elder).every((r) => r.minRank <= 3), "trưởng lão vào miễn phí, chưa xem được Cổ phương tứ chuyển");
ok(libraryRecipes({ ...c, factionId: "bach" }, r1).every((r) => r.id !== "moonglow"), "Cổ phương Nguyệt Mang chỉ phe Cổ Nguyệt");
const wj = RECIPES.find((r) => r.id === "white-jade")!;
ok(copyRecipe(c, r1, "white-jade", "stones", NOW) === r1, "chưa vào thì không chép được");
const cp = copyRecipe(c, pass, "white-jade", "contrib", NOW);
ok(cp.knownRecipes.includes("white-jade") && cp.clan.contrib === pass.clan.contrib - recipeCost(wj), "chép Cổ phương bằng cống hiến");
ok(copyRecipe(c, cp, "white-jade", "contrib", NOW) === cp, "đã có thì không chép lại");
const r4 = RECIPES.find((r) => r.minRank >= 4)!;
ok(recipeCost(r4) >= RECIPE_R4_MIN_PRICE && copyRecipe(c, pass, r4.id, "stones", NOW) === pass, "Cổ phương tứ chuyển: giá tối thiểu, nhất chuyển không chép được");

// ── Hầm Cổ ──
const cave1 = caveGu(r1, NOW), cave3 = caveGu(elder, NOW);
ok(cave1.length === CAVE_PER_WEEK && cave1.every((id) => GU_GAME[id].rank === 3), "hầm: Cổ tam chuyển");
ok(cave3.length === CAVE_PER_WEEK + CAVE_R4_PER_WEEK && cave3.filter((id) => GU_GAME[id].rank === 4).length === CAVE_R4_PER_WEEK, "trưởng lão: thêm suất Cổ tứ chuyển");
ok(cave3.every((id) => !GU_GAME[id].desc.includes("Cổ Tiên Lộ")), "không bày Cổ chỉ có ở wiki Cổ Tiên Lộ");
const tk: any = { ...elder, clan: { ...elder.clan, tokens: 1 } };
const r4gu = cave3.find((id) => GU_GAME[id].rank === 4)!;
const got = takeFromCave(tk, r4gu, NOW);
ok(got.clan.tokens === 0 && got.gu.some((g) => g.defId === r4gu), "dùng lệnh bài lấy Cổ tứ chuyển");
ok(takeFromCave({ ...r1, clan: { ...r1.clan, tokens: 1 } }, r4gu, NOW).clan.tokens === 1, "chưa tam chuyển thì không lấy được Cổ tứ chuyển");
ok(takeFromCave(got, cave3[0], NOW) === got, "hết lệnh bài thì không lấy được");

// ── Nguyên tuyền ──
let sp: any = setActivity({ ...elder }, "tu-luyen");
ok(enterSpring(setActivity({ ...r1 }, "tu-luyen"), NOW) .secret.spring === false, "nhất chuyển: không vào nguyên tuyền");
const rate0 = cultivateRateOf(c, sp);
sp = enterSpring(sp, NOW);
ok(springActive(sp, NOW) && Math.abs(cultivateRateOf(c, sp) / rate0 - SPRING_MULT) < 1e-9, `nguyên tuyền: tu luyện ×${SPRING_MULT}`);
for (let i = 0; i < 3700; i++) sp = tick(c, { ...sp, chanNguyen: 1e9, stage: elder.stage, tuVi: 0, crack: 0 }, 1); // giữ đầy chân nguyên, giữ nguyên cảnh giới để ngồi đủ giờ (đã bỏ tự hấp thu)
ok(!sp.secret.spring && springLeft(sp) === 0 && springMult(sp) === 1, `dùng hết ${SPRING_DAILY_S / 60} phút mỗi ngày thì tự rời`);
let sp2: any = enterSpring(setActivity({ ...elder }, "tu-luyen"), NOW);
sp2 = tick(c, setActivity(sp2, "nghi"), 1);
ok(!sp2.secret.spring, "thôi tu luyện thì rời nguyên tuyền");

// điều hướng + save cũ
ok(spotOf("duoc-duong").id === "gia-toc" && subSpotOf("duoc-duong")?.id === "duoc-duong", "Dược đường trong Gia tộc");
ok(spotOf("bi-dia").id === "gia-toc" && subSpotOf("bi-dia")?.id === "bi-dia", "Bí địa trong Gia tộc");
const old: any = { ...newProgress(c) }; delete old.secret;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: Date.now() });
const ld: any = loadSave();
ok(ld && ld.progress.secret && ld.progress.secret.spring === false && ld.progress.secret.passUntil === 0, "save cũ: bí địa mặc định");
console.log(fail ? `${fail} LỖI` : "bidia: qua hết");
if (fail) process.exit(1);
