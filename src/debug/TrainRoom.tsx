/**
 * Phòng tập chiêu (mở từ bảng DEV): chọn Cổ hoặc sát chiêu bất kỳ rồi tung thử trên đúng sân bàn cờ của trận.
 * Chỉ diễn hình: không tính sát thương, không tốn chân nguyên, không đụng bản lưu.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import BoardStage, { RISE, warmArmy, type BoardShot, type BoardUnit, type HeroPose } from "../screens/main/BoardStage";
import { CELLS, COLS, areaOf, hexDist } from "../combat/boardField";
import type { Terrain } from "../data/hexTerrain";
import { BEAST_ART } from "../data/beastArt";
import { GU_GAME } from "../data/guGame";
import { MID, guRange } from "../data/guRange";
import { SHAPES, guShape, moveShape, shapeRange, type Shape } from "../data/guShape";
import { KILLER_MOVES } from "../data/killerMoves";
import type { PathId } from "../data/paths";
import { AURA_FORMS, GU_FORMS, MOVE_FORMS, auraForm, guForm, moveForm, type AuraForm, type SkillForm } from "../data/skillForms";
import VanNgaFilm from "../screens/main/VanNgaFilm";
import { useFx } from "../game/fxLevel";
import SoundButton from "../screens/SoundButton";
import "./trainRoom.css";

interface Skill { id: string; name: string; big: boolean; shape: Shape; range: number; near: boolean; self: boolean; path: PathId | null; form: SkillForm; aura: AuraForm; ch?: number; listed: boolean }
const bare = (n: string) => n.replace(/ Cổ$/, "");
const SKILLS: Skill[] = [
  ...Object.values(GU_GAME).filter((g) => g.combat).map((g): Skill => { const n = bare(g.name), form = guForm(g.name, g.path ?? null); return { id: g.id, name: n, big: false, shape: guShape(g), range: shapeRange(guRange(g), guShape(g)), near: guRange(g) === 1, self: !!g.combat!.ctrl && !g.combat!.ctrl.slow, path: g.path ?? null, form, aura: auraForm(g.name, g.path ?? null), ch: form.ch, listed: n in GU_FORMS }; }),
  ...KILLER_MOVES.map((m): Skill => { const core = m.core ? GU_GAME[m.core] : undefined, form = moveForm(m.name, core), shape = moveShape(m.name, core), self = !m.effect.hits && !m.effect.stun && !m.effect.slow, // cùng luật với combat/board.ts
    path = core?.path ?? null, aura = auraForm(m.name, path); return { id: m.id, name: m.name, big: true, shape, range: shapeRange(core?.combat ? guRange(core) : MID, shape), near: shape === "don" && !!core?.combat && guRange(core) === 1, self, path, form, aura, ch: self ? aura.ch : MOVE_FORMS[m.name]?.ch, listed: m.name in (self ? AURA_FORMS : MOVE_FORMS) }; }),
];
const TERRAIN = Array.from({ length: CELLS }, (_, n): Terrain => (n % 37 === 9 ? "nui" : n % 41 === 7 ? "dam" : "dat")), PLAIN = Array<string>(CELLS).fill("");
const POSE: Record<Shape, HeroPose> = { don: "chieu", xuyen: "xuyen", quat: "quat", no: "no", lon: "no", giang: "giang" };
const HERO = COLS * 4 + 6, FOE = HERO + 3, CHARGE_MS = 520, CAST_MS = 1100, AURA_MS = 900, NEXT_MS = 2900, STAND_MS = 900, ARMY_MS = 1800; // người và bù nhìn đứng ô nào; tụ lực, Vạn Ngã bay lên rồi chiếu phim, ra đòn, vận công, chờ sang chiêu kế
const flatName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function TrainRoom({ onClose }: { onClose: () => void }) {
  const area = useRef<HTMLDivElement>(null), timers = useRef<number[]>([]), count = useRef(0);
  const [size, setSize] = useState({ w: 0, h: 0 }), [kind, setKind] = useState<"gu" | "move">("gu"), [text, setText] = useState(""), [cur, setCur] = useState(SKILLS[0]), [foe, setFoe] = useState(FOE), [auto, setAuto] = useState(false);
  const [now, setNow] = useState<{ pose: HeroPose; shots: BoardShot[]; beat: string; hurt?: string }>({ pose: "thu", shots: [], beat: "0" });
  const still = useFx() === "tat", [film, setFilm] = useState<{ left: boolean; go: () => void } | null>(null); // phim Vạn Ngã đang chiếu, xong thì `go`
  const list = useMemo(() => SKILLS.filter((s) => s.big === (kind === "move") && flatName(s.name).includes(flatName(text.trim()))), [kind, text]);
  useEffect(() => { const read = () => setSize({ w: area.current!.clientWidth, h: area.current!.clientHeight }), o = new ResizeObserver(read); read(); o.observe(area.current!); return () => o.disconnect(); }, []);
  useEffect(() => { warmArmy(); const all = timers; return () => all.current.forEach(clearTimeout); }, []);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, [onClose]);

  const target = cur.near ? HERO + 1 : foe; // chiêu cận thân thì bù nhìn đứng sát
  const play = (s: Skill, at = s.near ? HERO + 1 : foe) => {
    timers.current.forEach(clearTimeout); const k = `t${++count.current}`, later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
    timers.current = []; setCur(s); setFilm(null);
    if (s.self) { setNow({ pose: "van", beat: k, shots: [{ key: k, from: HERO, to: HERO, gather: AURA_MS, name: s.name, path: s.path, form: s.form, self: true, big: s.big }] }); later(AURA_MS + 600, () => setNow({ pose: "thu", shots: [], beat: k })); return; }
    setNow({ pose: s.id === "van-nga" ? "vannga" : "tu", beat: `${k}a`, shots: [{ key: `${k}a`, from: HERO, to: at, gather: s.id === "van-nga" ? RISE.ms + 450 : CHARGE_MS, name: s.name, path: s.path, form: s.form, big: s.big }] });
    const strike = () => { setNow({ pose: s.id === "van-nga" ? "vannga" : s.near ? "chuong" : POSE[s.shape], beat: `${k}b`, hurt: k, shots: [{ key: `${k}b`, from: HERO, to: at, area: [...areaOf(TERRAIN, HERO, at, s.range, s.shape).keys()], shape: s.shape, name: s.name, path: s.path, form: s.form, big: s.big }] }); later(s.id === "van-nga" ? ARMY_MS : CAST_MS, () => setNow({ pose: "thu", shots: [], beat: k })); };
    if (s.id !== "van-nga") return later(CHARGE_MS, strike);
    const stand = () => { setFilm(null); setNow({ pose: "vannga", beat: `${k}a`, shots: [{ key: `${k}q`, from: HERO, to: at, gather: STAND_MS, formed: true, name: s.name, path: s.path, form: s.form, big: true }] }); later(STAND_MS, strike); };
    later(RISE.ms, still ? stand : () => setFilm({ left: at % COLS < HERO % COLS, go: stand }));
  };
  useEffect(() => { if (!auto || film) return; const id = window.setTimeout(() => play(list[(list.findIndex((s) => s.id === cur.id) + 1) % list.length] ?? cur), NEXT_MS); return () => clearTimeout(id); }, [auto, cur, list, film]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (n: number) => { if (n === HERO) return play(cur); setFoe(n); if (!cur.near) play(cur, n); };

  const beast = BEAST_ART["heo-rung"], units: BoardUnit[] = [
    { key: "h0", src: beast.src, cell: target, w: 1.6, h: 1.6, flip: target % COLS < HERO % COLS, foe: true, hurt: now.hurt },
    { key: "me", cell: HERO, w: 0, h: 0, flip: false, hero: { pose: now.pose, face: target, beat: now.beat } },
  ];
  return createPortal(
    <div className="train" role="dialog" aria-modal="true" aria-label="Phòng tập chiêu">
      <div className="train-board" ref={area}>
        <BoardStage w={size.w} h={size.h} stepMs={420} terrain={TERRAIN} ground="co" foeId="heo-rung" marks={PLAIN} units={units} route={[]} aims={[]} shots={now.shots} pops={[]} label="Sân tập. Chạm một ô để dời bù nhìn tới đó và tung chiêu." onCell={tap} onKeyDown={() => {}} />
        <div className="train-info" aria-live="polite"><b>{cur.name}</b><small>{cur.self ? "Vận lên mình" : `${SHAPES[cur.shape].name}${cur.near ? ", cận thân" : `, tầm ${cur.range} ô${hexDist(HERO, target) > cur.range ? " (đang ngoài tầm)" : ""}`}`} · {cur.ch ? `hình theo truyện, chương ${cur.ch}` : cur.listed ? "hình theo truyện hoặc suy từ tên" : "hình suy từ tên, lưu phái"}</small></div>
      </div>
      <section className="train-side">
        <header><b>Phòng tập chiêu</b><SoundButton /><button type="button" onClick={onClose} aria-label="Đóng phòng tập">×</button></header>
        <div className="train-row">
          <button type="button" className="is-main" onClick={() => play(cur)}>Tung chiêu</button>
          <button type="button" aria-pressed={auto} disabled={!list.length} onClick={() => setAuto(!auto)}>{auto ? "Dừng" : "Diễn lần lượt"}</button>
        </div>
        <div className="train-row" role="group" aria-label="Loại chiêu">
          {([["gu", "Cổ"], ["move", "Sát chiêu"]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{name} ({SKILLS.filter((s) => s.big === (id === "move")).length})</button>)}
        </div>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm tên, gõ không dấu cũng được" aria-label="Tìm chiêu" />
        <div className="train-list">
          {list.map((s) => <button key={s.id} type="button" aria-pressed={s.id === cur.id} onClick={() => play(s)}><i style={{ background: s.self ? s.aura.c : s.form.c }} />{s.name}</button>)}
          {!list.length && <p>Không có chiêu nào tên như vậy.</p>}
        </div>
        <small className="train-note">Chạm một ô trên sân để dời thú tới đó. Phòng tập chỉ diễn hình, không tính sát thương.</small>
      </section>
      {film && <VanNgaFilm left={film.left} onDone={film.go} />}
    </div>, document.body);
}
