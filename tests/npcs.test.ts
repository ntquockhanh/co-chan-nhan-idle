// NPC đợt 1 (Thanh Mao sơn): chỗ đứng, việc mỗi ngày, nhận / trả, đếm săn, sương, save cũ
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { LIEN_MINH, NPCS, NPC_BY_ID, NPC_ROAM_MS } from "../src/data/npcs";
import { acceptNpcJob, jobReward, lienMinhDuty, npcDay, npcJob, npcOnKill, npcServes, npcStatus, npcToday, npcZone, turnInNpcJob } from "../src/game/npcs";
import { npcNear, npcSpots } from "../src/game/npcPlace";
import { soloClear } from "../src/game/worldTravel";
import { loadSave } from "../src/game/save";
import { LOOT_BY_ID } from "../src/data/exploreLoot";
import { ENEMIES } from "../src/combat/battle";
import { ITEMS } from "../src/data/guGame";
import { ZONE_BY_ID } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const mk = (factionId: string): any => ({ name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId, aptitude: { percent: 50 }, createdAt: 0 });
const cH = mk("hung"), cB = mk("bach"), cV = mk("vo");
const T0 = new Date(2026, 11, 27, 9, 30).getTime(), DAY = 86400_000;

// ── dữ liệu ──
for (const n of NPCS) {
  ok(n.jobs.every((j) => (j.kind === "san-thu" ? ENEMIES.some((e) => e.id === j.target) : !!(LOOT_BY_ID[j.target] || ITEMS[j.target]))), `${n.name}: việc nhờ trỏ đúng thú / đồ có thật`);
}
ok(LIEN_MINH.rotate.every((id) => NPC_BY_ID[id]?.factions?.length === 1), "ba tuần tra thay phiên ở Dốc Liên Minh");

// ── chỗ đứng ──
const day = (i: number) => T0 + i * DAY;
let dHung = 0; while (lienMinhDuty(day(dHung)) === "hung-thiet-tru") dHung++;
let dDuty = 0; while (lienMinhDuty(day(dDuty)) !== "hung-thiet-tru") dDuty++;
const hung = NPC_BY_ID["hung-thiet-tru"];
ok(npcZone(hung, day(dHung)) === "tms-rung-truc" && npcZone(hung, day(dDuty)) === LIEN_MINH.at, "tuần tra đứng chỗ mình, tới phiên thì ra Dốc Liên Minh");
ok(npcJob(hung, day(dDuty)).target === "dien-lang" && npcJob(hung, day(dHung)).target !== "dien-lang", "ở Dốc Liên Minh thì treo thưởng săn Điện Lang");
ok(new Set(LIEN_MINH.rotate.map((id) => npcZone(NPC_BY_ID[id], day(0)))).has(LIEN_MINH.at), "ngày nào cũng có một người đứng Dốc Liên Minh");
const aThao = NPC_BY_ID["a-thao"], zones = new Set<string | null>(), present: boolean[] = [];
for (let w = 0; w < 60; w++) { zones.add(npcZone(aThao, T0 + w * NPC_ROAM_MS)); present.push(npcZone(NPC_BY_ID["vuong-lao-han"], T0 + w * NPC_ROAM_MS) !== null); }
ok([...zones].every((z) => aThao.roam!.includes(z!) && ZONE_BY_ID[z!].minRank === 1) && zones.size >= 3, "A Thảo đổi chỗ theo khung, chỉ trong các vùng của mình");
const share = present.filter(Boolean).length / present.length;
ok(share > 0.25 && share < 0.75, `Vương lão hán lúc có lúc không (${Math.round(share * 100)}% khung)`);
ok(npcZone(aThao, T0) === npcZone(aThao, T0 + 1000), "cùng khung thì mọi người thấy cùng chỗ");

// ── ai được giao việc ──
const base: any = newProgress(cH);
ok(base.npc && base.npc.done.length === 0, "nhân vật mới có trạng thái NPC rỗng");
const t = day(dHung);
ok(npcServes(cH, base, hung, t) && !npcServes(cB, base, hung, t) && !npcServes(cH, { align: "ma" }, hung, t), "tuần tra Hùng gia chỉ giao việc cho người Hùng gia còn ở gia tộc");
ok(npcServes(cB, base, hung, day(dDuty)) && !npcServes(cV, base, hung, day(dDuty)), "phiên Dốc Liên Minh: cả ba nhà Thanh Mao nhận được, nhà khác thì không");
ok(npcServes(cV, base, NPC_BY_ID["ly-lao-ung"], t), "phàm nhân nhờ việc ai cũng được");
ok(npcStatus(cB, base, "hung-thiet-tru", t) === "chao", "người ngoài chỉ được chào");

// ── nhận / làm / trả ──
ok(acceptNpcJob(cH, base, "hung-thiet-tru", t, false) === base, "ở xa không nhận được việc");
ok(acceptNpcJob(cB, base, "hung-thiet-tru", t, true) === base, "người ngoài không nhận được việc");
let p = acceptNpcJob(cH, base, "hung-thiet-tru", t, true);
const q = p.npc.jobs["hung-thiet-tru"];
ok(q && q.accepted && npcStatus(cH, p, "hung-thiet-tru", t) === "dang", "nhận việc");
ok(acceptNpcJob(cH, p, "hung-thiet-tru", t, true) === p, "đang làm thì không nhận thêm");
ok(turnInNpcJob(cH, p, "hung-thiet-tru", t, true) === p, "chưa đủ thì không trả được");
for (let i = 0; i < q.n + 2; i++) npcOnKill(p, q.target, t);
npcOnKill(p, "chim-ung", t);
ok(p.npc.jobs["hung-thiet-tru"].progress === q.n, "săn đúng loài thì đếm, đủ thì dừng; loài khác không đếm");
const st0 = p.nguyenThach, ct0 = p.clan.contrib;
p = turnInNpcJob(cH, p, "hung-thiet-tru", t, true);
ok(p.nguyenThach === st0 + q.reward && p.clan.contrib > ct0, "trả việc tuần tra: nguyên thạch và cống hiến");
ok(npcStatus(cH, p, "hung-thiet-tru", t) === "da-tra" && acceptNpcJob(cH, p, "hung-thiet-tru", t, true) === p, "mỗi ngày một việc mỗi người");
ok(npcStatus(cH, p, "hung-thiet-tru", t + DAY) !== "da-tra" && npcToday(p, t + DAY).day === npcDay(t + DAY), "qua ngày thì nhờ việc mới");

// giao đồ: phàm nhân, trừ túi, không cống hiến
const ung = NPC_BY_ID["ly-lao-ung"], job = npcJob(ung, t);
let g: any = { ...base, materials: { ...base.materials, [job.target]: job.n + 1 }, items: { ...base.items } };
g = acceptNpcJob(cV, g, "ly-lao-ung", t, true);
ok(npcStatus(cV, g, "ly-lao-ung", t) === "xong-du", "đủ đồ trong túi thì trả được ngay");
const gs = g.nguyenThach, gc = g.clan.contrib;
g = turnInNpcJob(cV, g, "ly-lao-ung", t, true);
ok(g.materials[job.target] === 1 && g.nguyenThach === gs + jobReward(job, g.rank) && g.clan.contrib === gc, "giao đồ: trừ đúng số, phàm nhân chỉ trả nguyên thạch");
// thịt thú là đồ ăn (items)
const meat: any = { ...base, items: { ...base.items, "thit-thu": 3 } };
const vl = NPC_BY_ID["vuong-lao-han"];
let dMeat = 0; while (npcJob(vl, day(dMeat)).target !== "thit-thu" || npcZone(vl, day(dMeat)) === null) dMeat++;
const m2 = turnInNpcJob(cV, acceptNpcJob(cV, meat, "vuong-lao-han", day(dMeat), true), "vuong-lao-han", day(dMeat), true);
ok(m2.items["thit-thu"] === 0 && m2.nguyenThach > meat.nguyenThach, "giao thịt thú (đồ ăn) cho Vương lão hán");
let dAway = 0; while (npcZone(vl, day(dAway)) !== null) dAway += 0.1;
ok(acceptNpcJob(cV, base, "vuong-lao-han", day(dAway), true) === base, "Vương lão hán vắng mặt thì không nhận việc được");
ok(jobReward({ kind: "giao", target: "jade-rock", n: 1 }, 2) === 2 * jobReward({ kind: "giao", target: "jade-rock", n: 1 }, 1), "thưởng giao đồ nhân theo chuyển như bảng nhiệm vụ");

// ── bản đồ, sương ──
const spots = npcSpots(cH, base, t);
ok(spots.length >= 3, `có NPC trên bản đồ riêng Nam Cương (${spots.length})`);
const s1 = spots.find((s) => s.def.id === "hung-thiet-tru")!;
ok(!!s1 && s1.zone === "tms-rung-truc", "Hùng Thiết Trụ đứng ở Rừng trúc tiền sơn");
ok(s1.seen === soloClear(cH, base, s1.at), "thấy người khi chỗ đó tan sương");
const same = spots.filter((s) => s.zone === s1.zone);
ok(same.length < 2 || Math.hypot(same[0].at[0] - same[1].at[0], same[0].at[1] - same[1].at[1]) >= 20, "hai người chung chỗ thì đứng lệch nhau");
const atNpc: any = { ...base, soloAt: s1.at };
ok(npcNear(cH, atNpc, "hung-thiet-tru", t) && !npcNear(cH, { ...base, soloAt: [s1.at[0] + 200, s1.at[1]] }, "hung-thiet-tru", t), "đứng cạnh mới nói chuyện được");
ok(npcSpots({ ...cH, regionId: "bac-nguyen" }, base, t).length === 0, "vực khác chưa có NPC đợt 1");

// ── save cũ ──
const old: any = { ...newProgress(cH) }; delete old.npc;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: cH, progress: old, lastSaved: Date.now() });
const ld: any = loadSave();
ok(ld && ld.progress.npc && Array.isArray(ld.progress.npc.done), "save cũ: có trạng thái NPC rỗng");
console.log(fail ? `npcs: ${fail} lỗi` : "npcs: qua hết");
if (fail) process.exit(1);
