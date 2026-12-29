/**
 * Màn trận bàn cờ lục giác với dã thú: xếp việc vào các nhịp của lượt, xem bóng mờ, bấm Ra tay rồi xem hai bên cùng diễn.
 * Luật nằm ở combat/board.ts và combat/boardField.ts; ở đây chỉ vẽ và nhận thao tác. Kết quả trả về như ManualBattle.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import type { BattleResult, EnemyDef } from "../../combat/battle";
import { CAST_BASE, CAST_MAX, CTRL_BEATS, GUARD_DRAIN, GUARD_PIERCED, GU_BEATS, POUNCE_BASE, SPIT_REACH, TURN_LIMIT, advice, autoPlan, createBoard, type BoardSession, type Option } from "../../combat/board";
import { BEATS, CELLS, COLS, DASH_CELLS, ESCAPE_BEATS, HIDE_BEATS, HILL_RANGE, NEXT, SPEED_GAP, SWAMP_COST, actBeats, frameAt, herdCells, hexDist, packCells, pathTo, reachWhy, stood, toward, type Act, type BeatEvent, type Field } from "../../combat/boardField";
import { DASH_COST, HIDE_COST } from "../../combat/dodge";
import { playBattleSfx, playFoe, warmBattleSfx } from "../../combat/battleSfx";
import SoundButton from "../SoundButton";
import { guForm, moveForm } from "../../data/skillForms";
import { stageOf } from "../../art/skillMotif";
import type { Kit } from "../../art/skillWarm";
import { BEAST_ART } from "../../data/beastArt";
import { PACKS } from "../../data/packs";
import { guArtOf } from "../../data/guArt";
import { GU_GAME } from "../../data/guGame";
import { FAR, MID, RANGE_NAME } from "../../data/guRange";
import { CONE_LEN, SHAPES, type Shape } from "../../data/guShape";
import { itemArtOf } from "../../data/itemArt";
import { MOVE_BY_ID } from "../../data/killerMoves";
import type { Terrain } from "../../data/hexTerrain";
import BoardStage, { POP_LIFT, RISE, groundOf, warmArmy, type BoardBar, type BoardShot, type BoardUnit, type HeroPose } from "./BoardStage";
import VanNgaFilm from "./VanNgaFilm";
import { UiIcon } from "../../art/uiIcons";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import { hexGrid } from "../../game/hexMap";
import { updateProgress } from "../../game/gameStore";
import { useFx } from "../../game/fxLevel";
import { hexHere } from "../../game/worldTravel";
import { Coach, FirstScene, HelpTip, type CoachStep } from "./Help";
import { INTENT_UI, normVi, statusText } from "./ManualBattle";

/** Thế ra đòn của người chơi: đòn kề thay nhau đấm, chưởng, đá; chiêu xa theo kiểu phạm vi */
const FISTS: HeroPose[] = ["dam", "chuong", "da"], SHAPE_POSE = { don: "chieu", xuyen: "xuyen", quat: "quat", no: "no", lon: "no", giang: "giang" } as const;
const poseOf = (a: Act, n: number): HeroPose => (a.k === "danh" && a.ref === ARMY_MOVE ? "vannga" : a.k !== "danh" ? "thu" : a.range > 1 ? SHAPE_POSE[a.shape ?? "don"] : a.kind === "fist" ? FISTS[n] : "chuong");
const BEAT_MS = 460, IDLE_MS = 130; // thời gian diễn một nhịp có chuyện / không có chuyện
const CHARGE_MS = { beat: 280, idle: 80 }; // như trên, lúc ngươi đang tụ lực: dồn nhanh cho chiêu ra gọn; nhịp có thú đánh vẫn giữ đủ BEAT_MS (TỰ ĐẶT)
/** Chiêu ngươi đang tụ lực ở nhịp `beat` */
const chargingAt = (events: BeatEvent[], beat: number) => events.find((e) => e.type === "act" && e.act.k === "danh" && e.act.range > 0 && e.beat > beat && e.beat - e.act.beats < beat);
/** Nhịp `beat` diễn mấy mili giây (ở tốc độ 1×). `slow`: chiêu có con vật thì lúc tụ lực kéo dài ra cho nó kịp hiện hình */
const beatMs = (events: BeatEvent[], beat: number, slow: (a: Act) => { gather: number } | null) => {
  const now = events.filter((e) => e.beat === beat && e.type !== "hp"), up = chargingAt(events, beat), quick = up && !now.some((e) => e.type === "strike"), long = up?.type === "act" && up.act.k === "danh" ? (slow(up.act)?.gather ?? 0) / Math.max(1, up.act.beats - 1) : 0;
  return Math.max(long, now.length ? (quick ? CHARGE_MS.beat : BEAT_MS) : quick ? CHARGE_MS.idle : IDLE_MS);
};
const AURA_MS = 1000; // hào quang khi vận công lên mình
const STUN_MS = 1100; // dừng lại cho kịp đọc bảng báo choáng
const GLIDE_MS = 260; // vồ tới, dạt đi ở nhịp ngắn vẫn trượt chừng này, không giật
/** Vạn Ngã: chiếu phim, đại quân đứng sẵn trên sân `stand`, rồi lao vào suốt `rush` mới tính máu (mili giây, TỰ ĐẶT) */
const ARMY_MOVE = "van-nga", ARMY_MS = { stand: 900, rush: 1300 };
/** Đang tụ lực Vạn Ngã mà từ nhịp `beat` tới lúc ra đòn thú không đánh nữa: trả về nhịp ra đòn để nhảy thẳng tới phim, không thì 0 */
const armyLeap = (events: BeatEvent[], beat: number) => { const e = chargingAt(events, beat); return e?.type === "act" && e.act.k === "danh" && e.act.ref === ARMY_MOVE && e.area.length > 0 && !events.some((x) => x.type === "strike" && x.beat >= beat && x.beat < e.beat) ? e.beat : 0; };
const AUTO_WAIT_MS = 350, WIN_WAIT_MS = 1300;
const COACH_ID = "ban-co-day";
const KIT_MAX = 16; // chuẩn bị hình sẵn cho nhiều nhất ngần này chiêu, để không tốn bộ nhớ (TỰ ĐẶT)
const W = 40; // bề ngang một ô khi đo cỡ tranh người và thú; BoardStage nhận theo đơn vị ô
const colX = (n: number) => (n % COLS) + (Math.floor(n / COLS) % 2) / 2; // vị trí ngang của ô, để biết bên nào ở trái
/** Cầm máy dọc: sân dựng đứng, ngươi ở dưới, thú ở trên */
const UPRIGHT = "(orientation: portrait)";
const TERRAIN_NAME: Partial<Record<Terrain, string>> = { rung: "rừng", dam: "đầm", nui: "núi", vuc: "vực" };
const COACH: CoachStep[] = [
  { sel: ".bb-tip", text: "Không biết làm gì thì nhìn dòng này: nó luôn chỉ việc nên làm tiếp, chỗ cần bấm sẽ sáng viền vàng." },
  { sel: ".bb-foe-row", text: "Ô đỏ là đòn của thú: đầu ô là lúc nó nhắm, cuối ô là lúc nó đánh. Chữ Trúng đổi thành Né được là ngươi đã xếp đúng." },
  { sel: ".bb-board", text: "Chạm một ô để đi tới đó, đi khắp sân được. Chạm vào thú để lại gần nó. Chạm nhầm thì chạm ô khác để đổi." },
  { sel: ".bb-cards", text: "Chạm một thẻ, rồi chạm ô muốn đánh trên sân. Ô xa quá thì ngươi tự đi tới tầm rồi mới đánh. Nhiều Cổ thì lọc theo loại hoặc gõ tên để tìm." },
  { sel: ".bb-bag", text: "Đồ hồi khí huyết và vật phẩm nằm riêng ở đây, chạm là dùng." },
  { sel: ".bb-btns", text: "Chờ, Hộ thể, Bỏ chạy và các nút khác đều nằm ở đây." },
  { sel: ".bb-me-row", text: "Việc đã xếp nằm ở dòng này. Chạm vào để bỏ. Chạm số nhịp ở dòng của thú để xem lúc đó ai đứng đâu." },
  { sel: ".bb-go", text: "Xếp xong thì bấm Ra tay: hai bên cùng làm một lúc. Lưỡng lự thì bấm Gợi ý để xem một cách xếp hay." },
];

const HELP_TIP = <HelpTip id="ban-co" vars={{ beats: BEATS, gap: SPEED_GAP, gu: GU_BEATS, ctrl: CTRL_BEATS, cast: CAST_BASE, castMax: CAST_MAX, mid: MID, far: FAR, pounce: 1 + POUNCE_BASE, spit: SPIT_REACH, swamp: SWAMP_COST, hill: HILL_RANGE, dash: DASH_CELLS, hide: HIDE_BEATS, drain: GUARD_DRAIN * 100, pierced: GUARD_PIERCED * 100, escape: ESCAPE_BEATS, limit: TURN_LIMIT, cone: CONE_LEN, rim: SHAPES.no.rim * 100, net: SHAPES.giang.rim * 100, bigR: SHAPES.lon.r, bigRim: SHAPES.lon.rim * 100 }} />;
const terrainHere = (c: Character, p: Progress): Terrain => { const g = hexGrid(c.regionId); return g ? g.terrain[hexHere(c, p)] : "dat"; };
interface Show { base: Field; acts: Act[]; events: BeatEvent[]; beat: number; from: [me: number, foe: number]; stunned?: boolean; turn: number; meLine: string; foeLine: string; next: string; army?: { beat: number; step: "stand" | "rush" | "done" } }

/** Biểu tượng phạm vi trên thẻ */
const SHAPE_ICON: Partial<Record<Shape, string>> = {
  xuyen: "M2 8h11M9.5 4.5 13 8l-3.5 3.5",
  quat: "M2.5 8 12 2.5M2.5 8 12 13.5M12 2.5q3 5.5 0 11",
  no: "M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2 2M10.6 10.6l2 2M12.6 3.4l-2 2M5.4 10.6l-2 2",
  giang: "M8 1.8 13.5 5v6L8 14.2 2.5 11V5zM2.5 5l11 6M13.5 5l-11 6M8 1.8v12.4",
  lon: "M8 .8v4M8 11.2v4M.8 8h4M11.2 8h4M2.9 2.9l2.6 2.6M10.5 10.5l2.6 2.6M13.1 2.9l-2.6 2.6M5.5 10.5l-2.6 2.6M8 6.4a1.6 1.6 0 1 0 .01 0",
};
/** Bộ lọc thẻ chiêu. `ready` = xếp được ngay lúc này */
type Hit = Extract<Act, { k: "danh" }>;
const FILTERS: [id: string, name: string, test: (a: Hit, ready: boolean) => boolean][] = [
  ["all", "Tất cả", () => true],
  ["ready", "Dùng được ngay", (_, ready) => ready],
  ["move", "Sát chiêu", (a) => a.kind === "move"],
  ["gu", "Cổ công kích", (a) => a.kind === "gu" && a.est > 0],
  ["ctrl", "Khống chế", (a) => a.breaks],
  ["wide", "Trùm nhiều ô", (a) => !!a.shape && a.shape !== "don"],
  ["near", "Đánh kề", (a) => a.range === 1],
  ["far", "Tầm xa", (a) => a.range >= FAR],
  ["self", "Lên bản thân", (a) => a.range === 0],
];
const MATE_SIZE = 0.72; // con theo vẽ nhỏ hơn con đầu đàn

/** Tên và hình của một việc */
function actLook(a: Act, o: Option | undefined, p: Progress): { name: string; art?: string } {
  const guArt = (uid: string) => { const g = p.gu.find((x) => x.uid === uid); return g && guArtOf(g.defId, GU_GAME[g.defId]?.path); };
  if (a.k === "di") return { name: `Đi ${a.path.length}` };
  if (a.k === "luot") return { name: "Lướt", art: guArt(a.ref) };
  if (a.k === "ho") return { name: a.ref ? "Hộ thể" : "Tắt hộ thể", art: a.ref ? guArt(a.ref) : undefined };
  if (a.k === "an") return { name: "Ẩn thân", art: guArt(a.ref) };
  if (a.k === "thoat") return { name: "Rời trận" };
  if (a.k === "cho") return { name: "Chờ" };
  const core = a.kind === "move" ? MOVE_BY_ID[a.ref].core : null;
  return { name: o?.name ?? "Quyền cước", art: a.kind === "gu" ? guArt(a.ref) : a.kind === "item" ? itemArtOf(a.ref) : core ? guArtOf(core, GU_GAME[core]?.path) : undefined };
}

export default function BoardBattle({ c, p, enemy, onFinish, onCancel }: { c: Character; p: Progress; enemy: EnemyDef; onFinish: (r: BattleResult) => void; onCancel: () => void }) {
  const ref = useRef<BoardSession | null>(null);
  if (!ref.current) ref.current = createBoard(c, p, enemy, terrainHere(c, p));
  const b = ref.current;
  const box = useRef<HTMLDivElement>(null);
  const [petIds] = useState(() => (p.pets ?? []).filter((x) => x.hp > 1).map((x) => x.enemyId)); // cùng thứ tự với thú trên sân
  const [started, setStarted] = useState(false);
  const [plan, setPlan] = useState<Act[]>([]);
  const [picked, setPicked] = useState<number | null>(null); // việc đang chọn trong dòng nhịp
  const [dash, setDash] = useState(false);                   // đang chọn ô để lướt
  const [aimFor, setAimFor] = useState<Option | null>(null); // thẻ đang chờ chọn ô
  const [hover, setHover] = useState<number | null>(null);   // ô đang rê chuột tới lúc chọn ô
  const [filter, setFilter] = useState("all"), [query, setQuery] = useState("");
  const [look, setLook] = useState<number | null>(null);     // nhịp đang xem trước
  const [cursor, setCursor] = useState<number | null>(null); // ô đang chọn bằng phím mũi tên
  const [show, setShow] = useState<Show[]>([]);              // các lượt đang diễn, lượt đầu danh sách diễn trước
  const [auto, setAuto] = useState(false);
  const [fast, setFast] = useState(false);
  const [hinted, setHinted] = useState<Act[] | null>(null); // kế hoạch do nút Gợi ý xếp
  const [note, setNote] = useState("");
  const [ground] = useState(() => groundOf(c, p, enemy.id)); // nền tranh của sân
  const [coached, setCoached] = useState(() => hasSeenHelp(p, COACH_ID));

  const v = b.s.view(), f = b.field(), done = b.done(), real = show[0];
  const actName = (a: Act) => (a.k !== "danh" ? "" : a.kind === "move" ? MOVE_BY_ID[a.ref]?.name ?? "" : a.kind === "gu" ? GU_GAME[p.gu.find((g) => g.uid === a.ref)?.defId ?? ""]?.name ?? "" : "");
  /** Hình của việc đang diễn: màu và kiểu theo lưu phái, thú ảnh và Vạn Ngã theo tên (data/skillForms) */
  const castLook = (a: Act) => {
    if (a.k !== "danh") return {};
    const move = a.kind === "move" ? MOVE_BY_ID[a.ref] : undefined, gu = GU_GAME[(a.kind === "gu" ? p.gu.find((g) => g.uid === a.ref)?.defId : move?.core) ?? ""], name = actName(a), path = gu?.path ?? null;
    return { name, path, form: move ? moveForm(name, gu) : guForm(name, path), self: a.range === 0, heal: a.kind === "item", big: !!move };
  };
  /** Chiêu có con vật (rồng, rắn, hạc…): cần bao lâu để nhìn rõ. null: chiêu thường */
  const beastOf = (a: Act) => { const l = castLook(a); return l.form && !l.self ? stageOf(l.form, l.path ?? null) : null; };
  // Vạn Ngã, hoặc chiêu có con vật sắp ra đòn: sân dừng ở nhịp trước đó cho tới khi phim chiếu xong, đại quân hay con vật chạm đích rồi mới tính máu
  const still = useFx() === "tat" || matchMedia("(prefers-reduced-motion: reduce)").matches; // tắt hiệu ứng thì không chiếu phim
  const armyHit = real?.events.find((e) => e.type === "act" && e.beat === real.beat && e.act.k === "danh" && e.area.length > 0 && (e.act.ref === ARMY_MOVE || !!beastOf(e.act))), legion = armyHit?.type === "act" && armyHit.act.k === "danh" && armyHit.act.ref === ARMY_MOVE, wild = armyHit?.type === "act" && !legion ? beastOf(armyHit.act) : null;
  const armyStep = armyHit?.type !== "act" ? null : real.army?.beat === real.beat ? real.army.step : !legion ? "rush" : still ? "stand" : "film", army = armyStep && armyStep !== "done" && armyHit?.type === "act" ? { ...armyHit, step: armyStep } : null;
  const cur: Show | undefined = army ? { ...real, beat: real.beat - 1 } : real;
  const busy = !!cur || done || !started;
  const r = done && !cur ? b.result() : null, won = r?.outcome === "win";
  const held = useRef(b.tools()); // đang diễn thì giữ nguyên các nút, trận đã ngã ngũ cũng không biến mất giữa chừng
  if (!busy) held.current = b.tools();
  const tools = held.current, turn = b.turn(), { plan: foePlan, hidden } = b.shown();
  const base = useMemo(() => b.preview(plan), [b, plan, turn]);
  // chọn ô cho thẻ vừa chạm, hoặc nhắm lại chiêu đã xếp. Ô đang rê tới thì xem trước luôn như đã xếp
  const picking = picked == null ? null : plan[picked], target: Hit | null = aimFor ? (aimFor.act as Hit) : picking?.k === "danh" && picking.range > 0 ? picking : null;
  const tryCell = (n: number) => b.castAt(plan, target!, n, aimFor ? undefined : picked!), spot = hover ?? cursor;
  const trial = useMemo(() => (target && spot != null && !busy ? tryCell(spot) : null), [b, target, plan, spot, busy, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  const trialActs = trial && "acts" in trial ? trial : null;
  const pre = useMemo(() => (trialActs ? b.preview(trialActs.acts) : base), [b, base, trialActs]);
  const opts = b.options();
  const optOf = (a: Act) => (a.k === "danh" ? opts.find((o) => o.act.k === "danh" && o.act.kind === a.kind && o.act.ref === a.ref) : undefined);
  const heroEnd = base.field.hero.cell;

  // ── Diễn ──
  const play = (acts: Act[]) => {
    const base = f, from: Show["from"] = [v.player.hp, v.enemy.hp], sure = b.aimed(acts), events = b.resolve(sure);
    const list: Show[] = [{ base, acts: sure, events, beat: 1, from, turn, meLine, foeLine, next: nextLine }];
    for (const lost of b.missed()) { // lượt choáng: diễn tiếp từ chỗ lượt trước dừng
      const last = list[list.length - 1], end = frameAt(last.base, last.events, BEATS);
      list.push({ acts: [], base: {  ...last.base, hero: { ...last.base.hero, cell: end.hero }, foe: { ...last.base.foe, cell: end.foe }, pets: last.base.pets.map((q, i) => ({ ...q, cell: end.pets[i] })) }, events: lost, beat: 1, from: end.hp ? [end.hp.me, end.hp.foe] : last.from, stunned: true, turn: turn + list.length, meLine: "Choáng, mất lượt", foeLine: "", next: "" });
    }
    setShow(list); setPlan([]); setPicked(null); setDash(false); setAimFor(null); setHover(null); setLook(null);
    const lostTurns = list.slice(1).map((x) => x.turn);
    setNote(lostTurns.length ? `Ngươi bị choáng, đã mất lượt ${lostTurns.join(", ")}` : "");
  };
  const lastBeat = cur ? Math.max(1, ...cur.events.map((e) => e.beat)) : 0;
  const now = cur ? cur.events.filter((e) => e.beat === cur.beat && e.type !== "hp") : [];
  const pace = fast ? 2 : 1, leap = cur && !army && !still && !(cur.stunned && cur.beat === 1) ? armyLeap(cur.events, cur.beat) : 0, wait = (cur?.stunned && cur.beat === 1 ? STUN_MS : leap ? RISE.ms * pace : cur ? Math.max(beatMs(cur.events, cur.beat, beastOf), wild && !army ? wild.hold - wild.land : 0) : IDLE_MS) / pace; // bay lên thì 2× cũng không dồn, để kịp lên tới nơi
  /** Vạn Ngã sang bước kế */
  const armyTo = (step: NonNullable<Show["army"]>["step"]) => setShow((s) => (s[0] ? [{ ...s[0], army: { beat: s[0].beat, step } }, ...s.slice(1)] : s));
  useEffect(() => {
    if (!cur) return;
    if (army) {
      if (army.step === "film") return;
      const t = setTimeout(() => armyTo(army.step === "stand" ? "rush" : "done"), wild ? wild.land / pace : ARMY_MS[army.step === "stand" ? "stand" : "rush"]);
      return () => clearTimeout(t);
    }
    for (const e of now) {
      if (e.type === "act" && e.act.k === "ho") playBattleSfx("shield"); // tiếng ra chiêu do BoardStage phát khớp với hình
      else if (e.type === "strike") playFoe(enemy.id, e.hit, e.far); // thú vồ: tiếng của loài nó
    }
    const t = setTimeout(() => setShow((s) => (cur.beat < lastBeat ? [{ ...cur, beat: leap || cur.beat + 1 }, ...s.slice(1)] : s.slice(1))), wait);
    return () => clearTimeout(t);
  }, [real, army?.step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (p.moves.known[ARMY_MOVE]) warmArmy(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- tải sẵn hình Vạn Ngã từ lúc vào trận
  const coaching = started && !coached;
  useEffect(() => {
    if (!auto || busy || coaching) return;
    const t = setTimeout(() => play(autoPlan(b)), AUTO_WAIT_MS / (fast ? 2 : 1));
    return () => clearTimeout(t);
  }, [auto, busy, coaching, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  const sent = useRef(false);
  const finish = () => { if (r && !sent.current) { sent.current = true; onFinish(r); } };
  useEffect(() => {
    if (!r) return;
    playBattleSfx(won ? "victory" : "defeat");
    if (!won) return;
    const t = setTimeout(finish, WIN_WAIT_MS);
    return () => clearTimeout(t);
  }, [!!r]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Xếp việc ──
  const put = (acts: Act[]) => { setPlan(acts); setPicked(null); setDash(false); setAimFor(null); setHover(null); setLook(null); setNote(""); };
  const add = (a: Act) => { const why = b.planWhy([...plan, a]); if (why) setNote(why); else put([...plan, a]); };
  /** Bỏ một việc. Bỏ bước đi thì các việc xếp sau không còn đúng chỗ đứng, bỏ luôn */
  const drop = (i: number) => put(plan[i].k === "di" || plan[i].k === "luot" ? plan.slice(0, i) : plan.filter((_, k) => k !== i));
  const tapCell = (n: number) => {
    if (busy || auto) return;
    setCursor(null);
    if (target) { const r = tryCell(n); if ("acts" in r) put(r.acts); else setNote(r.why); return; }
    if (dash) {
      const mid = NEXT[heroEnd].find((m) => NEXT[m].includes(n) && f.terrain[m] !== "vuc");
      const path = NEXT[heroEnd].includes(n) ? [n] : hexDist(heroEnd, n) === 2 && mid != null ? [mid, n] : null;
      if (!path || f.terrain[n] === "vuc") setNote(`Lướt được tới ${DASH_CELLS} ô`); else add({ k: "luot", path, ref: tools.luot!.uid });
      return;
    }
    // chạm liền hai ô thì ô sau thay ô trước, để chạm nhầm là sửa được ngay; riêng ô né (tô xanh) tính từ chỗ đang đứng nên nối thêm
    const head = plan[plan.length - 1]?.k === "di" && !tip?.safe?.includes(n) ? plan.slice(0, -1) : plan, from = b.preview(head).field.hero.cell;
    if (n === from) { put(head); return; }
    if (f.terrain[n] === "vuc") { setNote("Vực, không vào được"); return; }
    const onFoe = n === f.foe.cell || n === base.field.foe.cell || herd.includes(n);
    const path = onFoe ? toward(f.terrain, from, n, 1, stood(f)) : pathTo(f.terrain, from, (m) => m === n, stood(f)) ?? pathTo(f.terrain, from, (m) => m === n); // vòng qua thú, không vòng được thì cứ đi thẳng
    if (!path?.length) { setNote(path ? "Đã đứng gần nhất có thể" : "Không có đường tới"); return; }
    while (path.length && b.planWhy([...head, { k: "di", path }])) path.pop();
    if (!path.length) { setNote("Hết nhịp"); return; }
    const next: Act[] = [...head, { k: "di", path }];
    put(next);
    if (b.preview(next).field.hero.cell !== path[path.length - 1]) setNote("Có kẻ chắn đường, không đi hết được");
  };
  const move = (e: KeyboardEvent) => {
    const d = (tall ? { ArrowLeft: -COLS, ArrowRight: COLS, ArrowUp: 1, ArrowDown: -1 } : { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS })[e.key], at = cursor ?? heroEnd;
    if (d != null) { e.preventDefault(); if (at + d >= 0 && at + d < CELLS) setCursor(at + d); }
    else if ((e.key === "Enter" || e.key === " ") && cursor != null) { e.preventDefault(); tapCell(cursor); }
    else if (e.key === "Escape" && (target || dash)) { e.stopPropagation(); setAimFor(null); setPicked(null); setDash(false); setHover(null); setCursor(null); setNote(""); }
  };
  /** Chạm thẻ: chiêu lên bản thân thì xếp luôn, chiêu đánh thì chờ chọn ô (chạm lại thẻ để thôi) */
  const useCard = (o: Option) => {
    if ((o.act as Hit).range === 0) { add(o.act); return; }
    setPicked(null); setDash(false); setLook(null); setHover(null); setCursor(null); setNote(""); setAimFor(aimFor === o ? null : o);
  };
  const inRange = useMemo(() => { const from = picked == null ? heroEnd : b.preview(plan.slice(0, picked)).field.hero.cell; return new Set(target ? f.terrain.flatMap((_, n) => (n !== from && !reachWhy(f, from, n, target.range) ? [n] : [])) : []); }, [b, target, plan, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  const guardOn = plan.reduce<string | null>((g, a) => (a.k === "ho" ? a.ref : g), f.guard);

  // ── Cảnh đang vẽ: lúc diễn thì theo nhịp, lúc xếp thì theo nhịp đang xem ──
  const scene = cur ? frameAt(cur.base, cur.events, cur.beat) : frameAt(f, pre.events, look ?? 0);
  const ghost = !cur && look == null && !done ? frameAt(f, pre.events, BEATS) : null;
  // hai dòng nhịp: lúc xếp là bóng mờ, lúc diễn là chuyện thật (đòn của thú hiện dần khi nó thu mình)
  const line = cur ? cur.events : pre.events, acts = cur ? cur.acts : plan, carry = cur ? cur.base.carry : f.carry;
  const aims = line.filter((e) => e.type === "aim" && (!cur || e.beat <= cur.beat)) as Extract<BeatEvent, { type: "aim" }>[], strikes = line.filter((e) => e.type === "strike");
  const zones = cur || look != null ? scene.zones : done ? [] : aims.map((e) => ({ zone: e.zone, at: e.at }));
  const danger = new Map<number, number>();
  for (const z of zones) for (const n of z.zone) if (!danger.has(n)) danger.set(n, z.at);
  const route = ghost ? [f.hero.cell, ...pre.events.flatMap((e) => (e.type === "step" && e.who === "hero" ? [e.to] : []))] : [];
  const hud = cur ? { me: scene.hp?.me ?? cur.from[0], foe: scene.hp?.foe ?? cur.from[1], essence: scene.hp?.essence ?? v.essence } : { me: v.player.hp, foe: v.enemy.hp, essence: v.essence };
  const has = (t: BeatEvent["type"], who?: string) => now.some((e) => e.type === t && (!who || ("who" in e && e.who === who)));
  const hurt = now.some((e) => e.type === "strike" && e.hit && e.target < 0), shots = now.flatMap((e) => (e.type === "act" && e.act.k === "danh" && e.act.range > 0 ? [e] : []));
  // vùng trúng của chiêu: lúc xếp là chiêu đang chọn (không chọn thì chiêu xếp sau cùng), lúc diễn thì lóe lên đúng nhịp ra đòn
  const aimAct = cur ? null : trialActs ? trialActs.act : (picked != null ? plan[picked] : [...plan].reverse().find((a) => a.k === "danh" && a.range > 0)) ?? null;
  const blast = new Set([...(cur ? shots.flatMap((e) => (e.act.k === "danh" && e.act.shape !== "don" ? e.area : [])) : look != null ? [] : pre.events.flatMap((e) => (e.type === "act" && e.act === aimAct && e.act.k === "danh" && (trialActs || e.act.shape !== "don") ? e.area : [])))]);
  const mine = now.flatMap((e) => (e.type === "act" ? [e] : [])), next = cur && chargingAt(cur.events, cur.beat); // next: chiêu đang tụ lực
  const lostHp = !!cur && (scene.hp?.me ?? cur.from[0]) < (cur.beat > 1 ? frameAt(cur.base, cur.events, cur.beat - 1).hp?.me ?? cur.from[0] : cur.from[0]);
  const pose: HeroPose = army ? (legion ? "vannga" : poseOf(army.act, 0)) : done && !cur ? (won ? "thang" : "guc") : hurt ? (lostHp ? "trung" : "do") : shots.length ? poseOf(shots[0].act, (cur!.turn + cur!.beat) % FISTS.length) : now.some((e) => e.type === "step" && e.who === "hero" && e.leap) ? "luot" : has("step", "hero") ? "chay"
    : now.some((e) => e.type === "strike" && !e.hit) ? "ne" : mine.some((e) => e.act.k === "ho") ? "do" : mine.some((e) => e.act.k === "an" || (e.act.k === "danh" && e.act.range === 0)) ? "van" : next?.type === "act" && poseOf(next.act, 0) === "vannga" ? "vannga" : next ? "tu" : "thu";
  const herdHp = scene.herd ?? [1], crowd = [scene.hero, ...scene.pets], cells = herdCells(f.terrain, scene.foe, scene.herd, crowd), slots = packCells(f.terrain, scene.foe, herdHp.length - 1, crowd);
  const living = herdHp.flatMap((hp, i) => (hp > 0 ? [i] : []));
  const herd = cells.filter((n) => n >= 0 && n !== scene.foe);
  const spit = now.find((e) => e.type === "strike" && e.far), bites = now.flatMap((e) => (e.type === "bite" ? [e.i] : []));
  /** Chữ nổi ở một nhịp */
  const popsAt = (s: Show, beat: number) => {
    const out: { at: number; text: string; tone: string; low?: boolean }[] = [], here = frameAt(s.base, s.events, beat), was = beat > 1 ? frameAt(s.base, s.events, beat - 1).hp : null;
    const me = here.hp ? (was?.me ?? s.from[0]) - here.hp.me : 0, foe = here.hp ? (was?.foe ?? s.from[1]) - here.hp.foe : 0;
    if (here.herd) { // bầy: số riêng trên đầu từng con
      const old = (beat > 1 ? frameAt(s.base, s.events, beat - 1).herd : s.base.herd)!, at = herdCells(s.base.terrain, here.foe, old, [here.hero, ...here.pets]);
      old.forEach((hp, i) => { const left = here.herd![i]; if (hp > 0 && left < hp) out.push({ at: at[i], text: left < 0 ? "Bỏ chạy" : `−${Math.round(hp - left)}`, tone: left < 0 ? "miss" : "foe", low: true }); });
      if (old[0] > 0 && here.herd[0] <= 0 && here.herd.some((hp) => hp > 0)) out.push({ at: here.foe, text: "Đầu đàn ngã, bầy rối loạn!", tone: "foe" });
    } else if (foe > 0) out.push({ at: here.foe, text: `−${Math.round(foe)}`, tone: "foe" });
    if (me > 0) out.push({ at: here.hero, text: `−${Math.round(me)}`, tone: "me" });
    if (me < 0) out.push({ at: here.hero, text: `+${Math.round(-me)}`, tone: "heal" });
    for (const e of s.events) {
      if (e.beat !== beat) continue;
      if (e.type === "strike" && !e.hit) out.push({ at: here.hero, text: "Né!", tone: "heal" });
      if (e.type === "strike" && e.hit && e.target < 0 && me <= 0) out.push({ at: here.hero, text: "Đỡ hết", tone: "heal" });
      if (e.type === "act" && !e.hit) out.push({ at: e.cell, text: e.why ?? "Trượt", tone: "miss" });
      if (e.type === "cut") out.push({ at: e.who === "foe" ? here.foe : here.hero, text: e.who === "foe" ? "Ngắt đòn!" : "Đứt chiêu!", tone: e.who === "foe" ? "foe" : "me" });
    }
    return out;
  };
  // chữ của nhịp trước mờ dần chứ không tắt phụt
  const pops = cur ? [cur.beat - 1, cur.beat].flatMap((beat) => (beat < 1 ? [] : popsAt(cur, beat).map((q, i, all) => ({ ...q, i: q.low ? 0 : all.slice(0, i).filter((o) => o.at === q.at && !o.low).length, key: `${cur.turn}-${beat}-${i}`, old: beat < cur.beat })))) : [];

  // ── Sân rộng hết bề ngang; chữ báo nằm ở hai góc trên ──
  const area = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }), [tall, setTall] = useState(() => matchMedia(UPRIGHT).matches);
  useLayoutEffect(() => {
    const mq = matchMedia(UPRIGHT), turn = () => setTall(mq.matches);
    const read = () => setSize({ w: area.current!.clientWidth, h: area.current!.clientHeight });
    const ro = new ResizeObserver(read);
    read(); ro.observe(area.current!); mq.addEventListener("change", turn);
    return () => { ro.disconnect(); mq.removeEventListener("change", turn); };
  }, []);

  const mate = BEAST_ART[PACKS[enemy.id]?.member ?? enemy.id], mateW = Math.min(88, (mate?.w ?? 140) * 0.44) * MATE_SIZE, beast = BEAST_ART[enemy.id], beastW = Math.min(88, (beast?.w ?? 140) * 0.44);

  let spent = 0; // chân nguyên các việc đã xếp
  for (const a of plan) spent += a.k === "luot" ? v.cap * DASH_COST : a.k === "an" ? v.cap * HIDE_COST : optOf(a)?.cost ?? 0;
  let start = carry?.left ?? 0;
  const chips = acts.map((a) => { const from = start, n = actBeats(cur?.base ?? f, a); start += n; return { a, from, n }; });
  const free = Math.max(0, BEATS - start);
  const hitOf = (a: Act) => line.find((e) => e.type === "act" && e.act === a);
  const chosen = picked == null ? null : plan[picked];
  const intent = foePlan?.intent, est = b.nextIntent() && foePlan ? Math.round(b.foeEst() * foePlan.strikes.reduce((s, k) => s + k.mult, 0)) : 0;
  const foeLine = done ? "" : [b.open() ? "Lộ sơ hở" : "", intent ? `${INTENT_UI[intent].icon} ${INTENT_UI[intent].name}${est ? ` ~${est}` : ""}` : "Choáng, mất lượt", foePlan ? `${foePlan.strikes[0].far ? "đánh" : "vồ"} xa ${foePlan.strikes[0].reach} ô` : "", hidden ? `+${hidden} đòn giấu` : "", statusText(v.enemy.st)].filter(Boolean).join(" · ");
  const nextLine = b.nextIntent() && !done ? `Lượt sau: ${INTENT_UI[b.nextIntent()!].name.toLowerCase()}` : "";
  const meLine = [statusText(v.player.st), f.guard ? "Hộ thể đang bật" : "", f.hide > 0 ? `Ẩn thân ${f.hide} nhịp` : ""].filter(Boolean).join(" · ");
  /** Dòng trạng thái lúc chọn ô: rê tới ô nào thì báo trúng hay không */
  const aimHint = () => {
    if (trial && "why" in trial) return trial.why;
    const e = trialActs && pre.events.find((x) => x.type === "act" && x.act === trialActs.act), walk = trialActs && aimFor ? trialActs.acts.slice(plan.length).find((a) => a.k === "di") : null;
    if (e?.type === "act") return `${walk?.k === "di" ? `Đi ${walk.path.length} ô rồi đánh: ` : ""}${e.hits.length ? (f.herd ? `trúng ${e.hits.length} con` : "trúng") : "không trúng con nào"}`;
    return `${aimFor?.name ?? actLook(target!, optOf(target!), p).name}: ${aimFor ? "chọn ô để đánh" : "chọn ô khác để nhắm lại"}`;
  };
  const hint = cur ? `Nhịp ${cur.beat}`
    : done ? "" : note || (target ? aimHint() : chosen ? actLook(chosen, optOf(chosen), p).name
      : dash ? `Chọn ô để lướt, tối đa ${DASH_CELLS} ô` : look != null ? `Đang xem nhịp ${look}` : `Còn ${free} nhịp${spent ? ` · tốn ${Math.round(spent)} chân nguyên` : ""}`);
  const rank = (o: Option) => (o.act.k !== "danh" ? 9 : o.act.kind === "move" ? 0 : o.act.kind === "gu" ? 1 : o.act.kind === "fist" ? 2 : 3);
  const chipTone = (a: Act) => (a.k === "di" || a.k === "luot" ? "k-di" : a.k === "danh" ? (a.range === 0 ? "k-phu" : "k-danh") : "k-phu");
  const terrainTags = useMemo(() => [...new Set(f.terrain.map((t) => TERRAIN_NAME[t]).filter(Boolean))], [f.terrain]);
  const idleStatus = !cur && !done && !note && !chosen && !aimFor && !dash && look == null;
  const coachDone = useCallback(() => { setCoached(true); updateProgress((_c, pp) => markHelpSeen(pp, COACH_ID)); }, []);
  const lock = busy || auto;
  // chỗ thẻ không đổi khi xếp thêm việc; đang diễn thì giữ nguyên, khỏi vẽ lại vài trăm thẻ mỗi nhịp
  const skills = useMemo(() => opts.filter((o) => (o.act as Hit).kind !== "item").sort((x, y) => rank(x) - rank(y)), [opts]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kit] = useState<Kit[]>(() => skills.slice(0, KIT_MAX).flatMap((o) => { const l = castLook(o.act); return l.form && !l.self ? [{ name: l.name ?? "", form: l.form, path: l.path ?? null, big: !!l.big }] : []; })); // nhuộm màu sẵn hình của các chiêu này lúc đầu trận
  const cards = useMemo(() => {
    const test = FILTERS.find((x) => x[0] === filter)![2], find = normVi(query.trim());
    return skills.flatMap((o) => {
    const a = o.act as Hit, why = lock ? null : b.planWhy([...plan, a]);
    if (!test(a, o.ok && !why) || !normVi(o.name).includes(find)) return [];
    const l = actLook(a, o, p);
    return [
      <button key={a.kind + a.ref} type="button" disabled={lock || !!why} aria-pressed={a.range > 0 ? aimFor === o : undefined} className={`dodge-act${aimFor === o ? " on" : ""} k-${a.kind === "move" ? "chieu" : "co"}${a.breaks && intent === "nang" && !why && !lock ? " cut" : ""}`} onClick={() => useCard(o)}>
        {l.art ? <img src={l.art} alt="" draggable={false} /> : <UiIcon name="fight" />}
        <b>{o.name}</b>
        {a.shape && SHAPE_ICON[a.shape] && <svg className="bb-shape" viewBox="0 0 16 16" aria-hidden="true"><path d={SHAPE_ICON[a.shape]} /></svg>}
        <small>{a.beats} nhịp · {a.range === 0 ? "bản thân" : RANGE_NAME[a.range].toLowerCase()}{a.shape && a.shape !== "don" ? ` · ${a.shape === "lon" ? "lớn" : SHAPES[a.shape].name.toLowerCase()}` : ""}</small>
        <small className={why ? "bb-why" : o.cost ? "is-cost" : ""}>{why ?? (o.cost ? `${o.cost}${o.hit ? ` · ~${o.hit}` : ""}` : `~${o.hit}`)}</small>
        {o.fail > 0 && <small className="bb-fail">{o.fail}% hỏng</small>}
      </button>,
    ];
    });
  }, [skills, plan, lock, aimFor, filter, query]); // eslint-disable-line react-hooks/exhaustive-deps
  // vật phẩm: hồi nhiều xếp trước, bom xếp cuối
  const goods = useMemo(() => opts.filter((o) => (o.act as Hit).kind === "item").map((o) => ({ o, a: o.act as Hit, item: v.items.find((i) => i.id === (o.act as Hit).ref)! })).sort((x, y) => (y.item.heal ?? 0) - (x.item.heal ?? 0)).map(({ o, a, item }) => {
    const l = actLook(a, o, p), why = lock ? null : item.heal && v.player.hp >= v.player.maxHp ? "Khí huyết đầy" : b.planWhy([...plan, a]);
    return (
      <button key={a.ref} type="button" disabled={lock || !!why} aria-pressed={a.range > 0 ? aimFor === o : undefined} className={`bb-q${aimFor === o ? " on" : ""}`} onClick={() => useCard(o)}>
        {l.art ? <img src={l.art} alt="" draggable={false} /> : <UiIcon name="bag" />}<b>{o.name}</b>
        <small>{why ?? `${item.heal ? `+${item.heal}` : `Ném, tầm ${a.range}`} · còn ${item.left}`}</small>
      </button>
    );
  }), [opts, plan, lock, aimFor]); // eslint-disable-line react-hooks/exhaustive-deps
  const tip = useMemo(() => (lock ? null : target ? { text: "Chạm ô muốn đánh, hoặc chạm thẳng con thú.", at: "foe" as const, safe: undefined } : plan === hinted ? { text: "Đây là một cách xếp hay. Xem bóng mờ rồi bấm Ra tay, hoặc sửa lại.", at: "go" as const, safe: undefined } : advice(b, plan)), [b, plan, turn, lock, hinted, target]);
  // ô còn nhịp đi tới: ẩn khi đang chọn việc khác trên sân, để khỏi rối
  const reach = useMemo(() => new Set(lock || dash || aimFor || picked != null || look != null ? [] : b.reach(plan)), [b, plan, turn, lock, dash, aimFor, picked, look]);
  const cast = useMemo(() => (busy ? null : b.forecast(trialActs?.acts ?? plan)), [b, plan, trialActs, turn, busy]);
  const castLine = !cast?.deal ? "" : `Dự kiến −${cast.deal}${cast.all ? ` · ${cast.sure ? "đủ" : "có thể"} hạ${f.herd ? " cả bầy" : ""}` : cast.down ? ` · có thể hạ ${cast.down} con` : ""}`;
  const glow = (at: string) => (tip?.at === at ? " bb-glow" : "");

  const marks = f.terrain.map((_, n) => `${reach.has(n) ? " go" : ""}${inRange.has(n) ? " fit" : ""}${danger.has(n) ? " red" : ""}${blast.has(n) ? (cur ? " blast flash" : " blast") : ""}${dash && hexDist(heroEnd, n) <= DASH_CELLS && n !== heroEnd && f.terrain[n] !== "vuc" ? " can" : ""}${tip?.safe?.includes(n) ? " can" : ""}${cursor === n || (target && hover === n) ? " cur" : ""}`);
  const boardLabel = `Sân đấu. Phím mũi tên chọn ô, Enter để ${target ? "đánh vào đó, Escape để thôi" : "đi tới"}.${cursor != null ? ` Ô ${(cursor % COLS) + 1}, hàng ${Math.floor(cursor / COLS) + 1}${TERRAIN_NAME[f.terrain[cursor]] ? `, ${TERRAIN_NAME[f.terrain[cursor]]}` : ""}` : ""}`;
  /** Con thứ i trong bầy đứng đâu lúc này; con đã ngã vẫn vẽ tại chỗ cho nó mờ dần */
  const herdAt = (i: number) => {
    const lead = cells[i] === scene.foe, home = cells[i] >= 0 ? cells[i] : i ? slots[i - 1] ?? scene.foe : scene.foe;
    return { cell: home, point: lead && tip?.at === "foe", dead: herdHp[i] <= 0 || won };
  };
  const petAt = (i: number) => (bites.includes(i) ? NEXT[scene.foe].find((n) => n !== scene.hero)! : scene.pets[i]);
  const left = (a: number, z: number) => (tall ? Math.floor(z / COLS) < Math.floor(a / COLS) : colX(z) < colX(a));
  const units = (): BoardUnit[] => {
    const hero = (cell: number, face: number, key: string, ps: HeroPose): BoardUnit => ({ key, cell, w: 0, h: 0, flip: false, hero: { pose: ps, face, beat: cur ? `${cur.turn}-${cur.beat}` : undefined } });
    const wild = (cell: number, to: number, key: string, src?: string, w = beastW): BoardUnit => ({ key, src, cell, w: w / W, h: w / W, flip: !left(cell, to), foe: true });
    return [
      ...(ghost && ghost.foe !== scene.foe ? [{ ...wild(ghost.foe, ghost.hero, "gf", beast?.src), ghost: true }] : []),
      ...(ghost && ghost.hero !== scene.hero ? [{ ...hero(ghost.hero, ghost.foe, "gh", "thu"), ghost: true }] : []),
      ...f.pets.flatMap((_, i) => (petAt(i) >= 0 ? [{ ...wild(petAt(i), scene.foe, `p${i}`, (petIds[i] && BEAST_ART[petIds[i]]?.src) || beast?.src, 44), foe: false }] : [])),
      ...herdHp.map((hp, i) => { const q = herdAt(i); return { ...wild(q.cell, scene.hero, `h${i}`, i ? mate?.src : beast?.src, i ? mateW : beastW), dead: q.dead, point: q.point, crouch: scene.zones.length > 0, hurt: struck.has(i) ? `${cur?.turn}-${cur?.beat}` : undefined, hp: scene.herd && hp / b.herdMax[i] }; }),
      { ...hero(scene.hero, shots[0]?.cell ?? scene.foe, "me", pose), faded: f.hide > 0 && !cur },
    ];
  };
  /** Tụ lực: hiện từ nhịp đầu của chiêu, dài tới lúc ra đòn. Vận công lên mình: hiện đúng nhịp đó */
  const auras: BoardShot[] = !cur ? [] : [
    ...(next?.type === "act" && next.act.k === "danh" ? [{ key: `${cur.turn}-t${next.beat}`, from: scene.hero, to: next.cell, gather: leap ? RISE.ms + 450 : Array.from({ length: next.beat - cur.beat }, (_, i) => beatMs(cur.events, cur.beat + i, beastOf)).reduce((a, b) => a + b, 0) / pace, ...castLook(next.act) }] : []),
    ...mine.flatMap((e, i) => (e.act.k === "danh" && e.act.range === 0 && e.hit ? [{ key: `${cur.turn}-${cur.beat}-v${i}`, from: scene.hero, to: scene.hero, gather: AURA_MS, ...castLook(e.act) }] : [])),
  ];
  /** Chiêu bay ra ở nhịp `beat`, việc đánh thứ `i` của nhịp đó */
  const shotOf = (e: (typeof shots)[number], i: number, beat: number): BoardShot => ({ key: `${cur!.turn}-${beat}-${i}`, from: scene.hero, to: e.cell, area: e.area, ...castLook(e.act), shape: e.act.k === "danh" && e.area.length ? e.act.shape : undefined });
  if (army && army.step !== "film") auras.push(army.step === "rush" ? shotOf(army, 0, army.beat) : { key: `${cur!.turn}-${army.beat}-q`, from: scene.hero, to: army.cell, gather: ARMY_MS.stand, formed: true, ...castLook(army.act) });
  const struck = new Set(cur ? shots.flatMap((e) => (e.hit ? e.hits.map((h) => h.i) : [])) : []);
  const aimRings = cur ? [] : plan.flatMap((a, i) => { const e = pre.events.find((x) => x.type === "act" && x.act === a); return e?.type === "act" && a.k === "danh" && (a.range > 1 || a.cell != null) ? [{ cell: e.cell, on: picked === i }] : []; });

  // thanh máu treo trên đầu; bầy thì mỗi con đã có thanh riêng dưới chân, tổng cả bầy ghi ở góc phải
  const bars: BoardBar[] = [
    { key: "me", name: c.name, hp: hud.me, max: v.player.maxHp, shield: cur ? 0 : v.player.shield, essence: [hud.essence, Math.round(v.cap)] },
    ...(scene.herd || hud.foe <= 0 ? [] : [{ key: "h0", name: enemy.name, hp: hud.foe, max: v.enemy.maxHp, shield: cur ? 0 : v.enemy.shield }]),
  ];

  return createPortal(
    <div className="modal-backdrop bdark-backdrop dodge-backdrop">
      <div className="modal dodge bb" role="dialog" aria-label={`Trận bàn cờ với ${enemy.name}`} ref={box}>
        <div className="bb-board" ref={area}>
          <BoardStage w={size.w} h={size.h} tall={tall} stepMs={Math.max(wait, GLIDE_MS / pace)} rate={pace} terrain={f.terrain} ground={ground} foeId={enemy.id} marks={marks} units={units()} route={route} aims={aimRings}
            shots={cur ? [...auras, ...shots.map((e, i) => shotOf(e, i, cur.beat)), ...(spit?.type === "strike" ? [{ key: `${cur.turn}-${cur.beat}-s`, from: scene.foe, to: spit.cell, spit: true }] : [])] : []}
            pops={pops.map((q) => ({ key: q.key, at: q.at, text: q.text, tone: q.tone, old: q.old, lift: q.low ? -14 : POP_LIFT + q.i * 16 }))} bars={bars} label={boardLabel} kit={kit} onCell={tapCell} onHover={target && !lock ? setHover : undefined} onKeyDown={move} />
          <div className="bb-info is-me">
            <span className="bb-turn">Lượt {cur?.turn ?? turn}/{TURN_LIMIT}<SoundButton /></span>
            <small className="dodge-st">{cur?.meLine ?? meLine}</small>
          </div>
          <div className="bb-info is-foe">
            <b>{enemy.king ? "♛ " : ""}{enemy.name}</b>
            {enemy.pack && <small className="dodge-st">Còn {living.length}/{herdHp.length} con{herdHp[0] > 0 ? "" : ", mất đầu đàn"} · cả bầy {Math.max(0, Math.round(hud.foe))}/{v.enemy.maxHp}</small>}
            <small className="dodge-st">{cur?.foeLine ?? foeLine}</small>
            <small className="dodge-st">{cur?.next ?? nextLine}</small>
            {castLine && <small className={`dodge-st bb-cast${cast!.all ? " is-kill" : ""}`} role="status">{castLine}</small>}
          </div>
          {cur?.stunned && cur.beat === 1 && <div className="bb-stun" role="alert"><b>Choáng!</b><span>Ngươi mất lượt {cur.turn}</span></div>}
        </div>

        <div className="bb-line">
          <p className={`bb-status${note ? " is-note" : ""}`} role="status">
            {idleStatus ? <>Còn <b>{free}</b> nhịp{spent > 0 && <> · tốn {Math.round(spent)} chân nguyên</>}</> : hint}
          </p>
          <p className="bb-tip" role="status">{tip && <><b>Mẹo</b><span>{tip.text}</span></>}</p>
        </div>

        <div className="bb-btns" role="group" aria-label="Các nút trong trận">
            <button type="button" className={`bb-q${glow("wait")}`} disabled={lock || !!b.planWhy([...plan, { k: "cho" }])} onClick={() => add({ k: "cho" })}><UiIcon name="clock" /><b>Chờ</b><small>1 nhịp</small></button>
            {tools.luot && <button type="button" className={`bb-q${dash ? " on" : ""}`} disabled={lock || !!b.planWhy([...plan, { k: "luot", path: [heroEnd], ref: tools.luot.uid }])} aria-pressed={dash} onClick={() => { setDash(!dash); setPicked(null); setAimFor(null); setLook(null); }}>
                <img src={actLook({ k: "luot", path: [], ref: tools.luot.uid }, undefined, p).art} alt="" draggable={false} /><b>Lướt</b><small className="is-cost">{Math.round(v.cap * DASH_COST)} · 1 nhịp</small></button>}
            {(tools.ho || guardOn) && <button type="button" className={`bb-q${guardOn ? " on" : ""}`} disabled={lock || !!b.planWhy([...plan, { k: "ho", ref: null }])} aria-pressed={!!guardOn} onClick={() => add({ k: "ho", ref: guardOn ? null : tools.ho!.uid })}>
                <UiIcon name="shield" /><b>{guardOn ? "Tắt hộ thể" : "Hộ thể"}</b><small>{guardOn ? "1 nhịp" : `đỡ ${b.blockOf(tools.ho!.uid)}`}</small></button>}
            {tools.an && <button type="button" className="bb-q" disabled={lock || !!b.planWhy([...plan, { k: "an", ref: tools.an.uid }])} onClick={() => add({ k: "an", ref: tools.an!.uid })}>
                <img src={actLook({ k: "an", ref: tools.an.uid }, undefined, p).art} alt="" draggable={false} /><b>Ẩn thân</b><small className="is-cost">{Math.round(v.cap * HIDE_COST)} · 1 nhịp</small></button>}
            <button type="button" className={`bskill-mini-btn${glow("flee")}`} disabled={lock} onClick={() => { const out = b.flee(); put(out); setNote(!out.length ? "Bị vây, không có đường ra mép" : out[out.length - 1].k === "thoat" ? "Rời trận trong lượt này" : "Chưa tới mép, lượt sau chạy tiếp"); }}>Bỏ chạy</button>
            <i className="bb-wrap" />
            <button type="button" className={`bskill-mini-btn${auto ? " on" : ""}`} aria-pressed={auto} disabled={done || !started} onClick={() => { put([]); setAuto(!auto); }}>{auto ? "Dừng" : "Tự đánh"}</button>
            {cur || auto ? <button type="button" className="bskill-mini-btn bb-pace" aria-label={`Tốc độ diễn ${pace}×`} onClick={() => setFast(!fast)}>{pace}×</button> : HELP_TIP}
            {cur ? <button type="button" className="bskill-mini-btn" onClick={() => setShow([])}>Bỏ qua</button>
              : <button type="button" className="bskill-mini-btn" disabled={lock} onClick={() => { const out = autoPlan(b); put(out); setHinted(out); }}>Gợi ý</button>}
            <button type="button" className="bskill-mini-btn" disabled={lock || !plan.length} onClick={() => drop(picked ?? plan.length - 1)}>{chosen ? "Bỏ việc này" : "Hoàn tác"}</button>
            <button type="button" className={`btn btn-primary bb-go${plan.length > 0 && !lock ? " is-ready" : ""}${glow("go")}`} disabled={lock} onClick={() => play(plan)}>Ra tay</button>
        </div>

        <div className={`bb-deck${cur ? " playing" : ""}`}>
          <div className="bb-time">
            <div className="bb-row bb-foe-row" aria-label="Việc của thú">
              <i className="bb-row-lbl is-foe">Thú</i>
              {Array.from({ length: BEATS }, (_, i) => (
                <button key={i} type="button" disabled={busy} aria-pressed={look === i + 1} aria-label={`Xem nhịp ${i + 1}`} style={{ gridColumn: i + 2 }} onClick={() => setLook(look === i + 1 ? null : i + 1)}>{i + 1}</button>
              ))}
              {(cur || !done) && aims.map((e, i) => { const s = strikes.find((x) => x.beat === e.at); return (
                <span key={i} className={(!cur || cur.beat >= e.at) && !s?.hit ? "miss" : ""} style={{ gridColumn: `${e.beat + 1} / ${e.at + 2}` }}>{cur && cur.beat < e.at ? "Thu mình" : s ? (s.hit ? (s.target < 0 ? "Trúng" : "Cắn thú ta") : "Né được") : "Bị ngắt"} {e.at}</span>
              ); })}
              {!cur && !done && !aims.length && <small>{foePlan ? "Không đánh tới ngươi" : "Choáng, đứng yên"}</small>}
              {(cur || look != null) && <em style={{ gridColumn: (cur ? cur.beat : look!) + 1 }} />}
            </div>
            <div className="bb-row bb-me-row" aria-label="Việc của ngươi">
              <i className="bb-row-lbl is-me">Ta</i>
              {carry && <span style={{ gridColumn: `2 / ${Math.min(BEATS, carry.left) + 2}` }}>{actLook(carry.act, optOf(carry.act), p).name}</span>}
              {chips.map(({ a, from, n }, i) => { const l = actLook(a, optOf(a), p), e = hitOf(a), miss = e?.type === "act" && !e.hit; return (
                <button key={i} type="button" className={`${chipTone(a)}${picked === i ? " on" : ""}${miss ? " miss" : ""}`} disabled={lock} style={{ gridColumn: `${from + 2} / ${Math.min(BEATS, from + n) + 2}` }} aria-label={`${l.name}, nhịp ${from + 1} đến ${from + n}${miss ? ", sẽ trượt" : ""}`} onClick={() => { setPicked(picked === i ? null : i); setAimFor(null); setHover(null); setCursor(null); setNote(""); }}>
                  {l.art ? <img src={l.art} alt="" draggable={false} /> : null}{(!l.art || n > 1) && <b>{l.name}</b>}
                </button>
              ); })}
              {!cur && !plan.length && !carry && !done && <small>Chạm sân để đi, hoặc chọn thẻ</small>}
            </div>
          </div>
          <section className={`bb-cards${glow("cards")}`} aria-label="Cổ và sát chiêu">
            <div className="bb-find">
              <select aria-label="Lọc theo loại" value={filter} onChange={(e) => setFilter(e.target.value)}>{FILTERS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
              <input type="search" aria-label="Tìm theo tên" placeholder="Tìm tên…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="bb-tools">{cards.length ? cards : <p className="bb-none">Không có thẻ nào khớp. <button type="button" className="bskill-mini-btn" onClick={() => { setFilter("all"); setQuery(""); }}>Bỏ lọc</button></p>}</div>
          </section>
          {(!tall || goods.length > 0) && <section className="bb-bag" aria-label="Đồ hồi khí huyết và vật phẩm">{goods.length ? goods : <p className="bb-none">Không có đồ hồi khí huyết</p>}</section>}
        </div>

        {!started && (
          <div className="dodge-cover">
            <div className="bb-cover-card">
              {beast?.src && <img className="bb-cover-art" src={beast.src} alt="" draggable={false} />}
              <h3>{enemy.king ? "♛ " : ""}{enemy.name} {HELP_TIP}</h3>
              <p>Xếp việc vào {BEATS} nhịp, rồi hai bên cùng ra tay.</p>
              {terrainTags.length > 0 && <small className="bb-cover-meta">Địa hình sân: {terrainTags.join(" · ")}</small>}
              <div className="bb-cover-acts">
                <button type="button" className="btn btn-primary bb-go" onClick={() => { warmBattleSfx(); setStarted(true); }}>Vào trận</button>
                <button type="button" className="btn btn-sm" onClick={onCancel}>Quay lại</button>
              </div>
            </div>
          </div>
        )}
        {r && (
          <div className="dodge-cover end">
            <div className={`bb-cover-card is-${r.outcome}`}>
              <h3>{{ win: `Trảm sát ${enemy.name}!`, retreat: "Đã thoát thân an toàn", draw: "Bất phân thắng bại", death: "Thân tử đạo tiêu…" }[r.outcome]}</h3>
              <p>Trận kéo dài {turn} lượt.</p>
              {!won && <div className="bb-cover-acts"><button type="button" className="btn btn-primary bb-go" onClick={finish}>Xong</button></div>}
            </div>
          </div>
        )}
        {coaching && <Coach root={box} steps={COACH} onDone={coachDone} />}
      </div>
      {army?.step === "film" && <VanNgaFilm left={left(scene.hero, army.cell)} rate={pace} onDone={() => armyTo("stand")} />}
      <FirstScene c={c} p={p} id="ban-co" />
    </div>,
    document.body,
  );
}
