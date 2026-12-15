const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { loadSave } from "../src/game/save";
import { exploreTurn } from "../src/game/explore";
import { LORE_TIERS, TRACK_FOLLOW, TRACK_START, TRACK_STEPS, ensureForks, forkKey, takeFork, trackHere } from "../src/game/exploreForks";
import { NEST_COUNT, NEST_WINDOW_MS, nestHere, regionNests } from "../src/game/siteBoons";
import { WORLD_SITES } from "../src/data/worldSites";
import { SITE_AREA, SITE_REGION, ZONE_BY_ID } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const W = {} as any;

// ── save ──
const old: any = { version: 1, character: c, progress: { ...newProgress(c) } }; delete old.progress.track; delete old.progress.beastLore;
LS["ccn-save-v1"] = JSON.stringify(old);
const ld = loadSave()!.progress;
ok(ld.track === null && JSON.stringify(ld.beastLore) === "{}", "save cũ: chưa lần dấu, chưa hiểu loài nào");

// ── lần dấu thú vương ──
const site = WORLD_SITES.map(([id]) => id).find((id) => SITE_REGION[id] === "nam-cuong" && ZONE_BY_ID[id].danger >= 2 && Object.keys(ZONE_BY_ID[id].beasts).length)!;
const at = (): any => ({ ...newProgress(c), rank: 5, stamina: 500, areaKey: SITE_AREA, exploreZone: site, activity: "tham-hiem", autoExplore: false });
const p: any = at();
p.exploreForks = { zone: forkKey(p), steps: [[TRACK_START, "yen-binh"], ["yen-binh", "yen-binh"]] };
const s0 = p.stamina;
takeFork(c, p, 0, null, W, false, () => 0.5);
ok(p.track && p.track.left === TRACK_STEPS && p.stamina < s0, "gặp dấu chân: lần theo 4 bước, tốn thể lực một lượt");
ok(p.exploreForks.steps[0].includes(TRACK_FOLLOW) && !p.exploreForks.steps[0].includes(TRACK_START), "đang lần dấu: bước sau có lối theo dấu");
const prey = p.track.enemyId;
let n = 0;
while (p.track && n++ < 10) takeFork(c, p, p.exploreForks.steps[0].indexOf(TRACK_FOLLOW), null, W, false, () => 0.5);
ok(n === TRACK_STEPS && p.pendingEvent?.id === "da-thu" && p.pendingEvent.king && p.pendingEvent.enemyId === prey, "đi hết dấu: gặp đúng con thú vương đã lần");
// đi lối khác giữa chừng: dấu vẫn còn; đổi vùng thì mất dấu
const q: any = at(); q.exploreForks = { zone: forkKey(q), steps: [[TRACK_START], ["yen-binh", "yen-binh"]] };
takeFork(c, q, 0, null, W, false, () => 0.5);
takeFork(c, q, 0, null, W, false, () => 0.5);
ok(q.track && q.track.left === TRACK_STEPS, "rẽ lối khác: dấu vẫn chờ");
ok(trackHere({ ...q, exploreZone: WORLD_SITES.find(([id]) => id !== site)![0] }) === null, "sang vùng khác: mất dấu");
// hiểu biết loài: đủ mốc thì bớt bước
const r: any = at(); r.exploreForks = { zone: forkKey(r), steps: [[TRACK_START], ["yen-binh"]] };
const probe: any = at(); probe.exploreForks = { zone: forkKey(probe), steps: [[TRACK_START], ["yen-binh"]] };
takeFork(c, probe, 0, null, W, false, () => 0.5);
r.beastLore = { [probe.track.enemyId]: LORE_TIERS[1] };
takeFork(c, r, 0, null, W, false, () => 0.5);
ok(r.track.enemyId === probe.track.enemyId && r.track.left === TRACK_STEPS - 2, "hiểu loài đủ hai mốc: bớt 2 bước");
// vùng an toàn (độ hiểm 1): không có dấu thú vương
const safe = WORLD_SITES.map(([id]) => id).find((id) => ZONE_BY_ID[id].danger === 1 && Object.keys(ZONE_BY_ID[id].beasts).length);
if (safe) {
  const sp: any = { ...at(), exploreZone: safe, exploreForks: null };
  let seen = false;
  for (let i = 0; i < 200; i++) { sp.exploreForks = null; if (ensureForks(sp, () => 0).steps.flat().includes(TRACK_START)) seen = true; }
  ok(!seen, "vùng an toàn: không có dấu thú vương");
}

// ── tổ dã Cổ ──
const now = 1_800_000_000_000;
const n1 = regionNests("nam-cuong", now), n2 = regionNests("nam-cuong", now + 3600_000);
ok(n1.length === NEST_COUNT && JSON.stringify(n1) === JSON.stringify(n2), "cùng khung: mọi người thấy cùng tổ");
ok(n1.every((x) => ZONE_BY_ID[x.site].wildGu.includes(x.gu) && x.endsAt - now <= NEST_WINDOW_MS), "tổ đúng loài dã Cổ của nơi đó, hết hạn cuối khung");
const live = regionNests("nam-cuong", Date.now())[0];
if (live) {
  const np: any = { ...at(), exploreZone: live.site };
  ok(nestHere(np, Date.now())?.gu === live.gu, "đứng ở tổ: biết tổ loài gì");
  const before = np.gu.length;
  exploreTurn(c, np, null, W, false, "co-hoang");
  ok(np.gu.length === before + 1 && np.gu[np.gu.length - 1].defId === live.gu, "bắt dã Cổ ở tổ: đúng loài của tổ");
}

if (fail) { console.log(`${fail} lỗi`); process.exit(1); } else console.log("hunt: qua hết");
