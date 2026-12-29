/**
 * Phòng tập chiêu (mở từ bảng DEV): chọn Cổ hoặc sát chiêu bất kỳ rồi tung thử trên đúng sân bàn cờ của trận.
 * Tìm chiêu bằng thứ nhìn thấy (rồng, lửa, băng…) hoặc việc cần làm, không phải nhớ tên; mỗi chiêu gọi bằng lời thường kèm một câu công dụng (skillInfo.ts). Chọn chiêu nào thì sân tô luôn các ô sẽ trúng.
 * Chỉ diễn hình: không tính sát thương, không tốn chân nguyên, không đụng bản lưu.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GUARD_MS } from "../art/skillGuard";
import { stageOf } from "../art/skillMotif";
import BoardStage, { RISE, warmArmy, type BoardShot, type BoardUnit, type HeroPose } from "../screens/main/BoardStage";
import { CELLS, COLS, areaOf, hexDist } from "../combat/boardField";
import type { Terrain } from "../data/hexTerrain";
import { BEAST_ART } from "../data/beastArt";
import { RANK_NAMES } from "../data/gu";
import type { Shape } from "../data/guShape";
import VanNgaFilm from "../screens/main/VanNgaFilm";
import { useFx } from "../game/fxLevel";
import SoundButton from "../screens/SoundButton";
import { LOOKS, SKILLS, USES, matches, type Look, type Skill, type Use } from "./skillInfo";
import SkillThumb from "./SkillThumb";
import "./trainRoom.css";

const TERRAIN = Array.from({ length: CELLS }, (_, n): Terrain => (n % 37 === 9 ? "nui" : n % 41 === 7 ? "dam" : "dat")), FLAT = Array<Terrain>(CELLS).fill("dat");
const POSE: Record<Shape, HeroPose> = { don: "chieu", xuyen: "xuyen", quat: "quat", no: "no", lon: "no", giang: "giang" };
const HERO = COLS * 4 + 6, FOE = HERO + 3, CHARGE_MS = 520, CAST_MS = 1100, AURA_MS = 900, REST_MS = 900, STAND_MS = 900, ARMY_MS = 1800; // người và bù nhìn đứng ô nào; tụ lực, ra đòn, vận công, nghỉ rồi sang chiêu kế; Vạn Ngã bay lên rồi chiếu phim
const SAMPLE = new Map(LOOKS.map((l) => [l.id, SKILLS.find((s) => s.name === l.like)!]));

/** Hình ô lục giác thu nhỏ: ngươi đứng ô xanh, ô đỏ là chỗ trúng (nhạt hơn là trúng nhẹ hơn) */
function HexHint({ shape, range, self }: { shape: Shape; range: number; self: boolean }) {
  const me = COLS * 4 + 3, hit = self ? new Map<number, number>() : areaOf(FLAT, me, me + Math.min(range, 4), range, shape), cells: { n: number; x: number; y: number }[] = [];
  for (let n = 0; n < CELLS; n++) { const j = Math.floor(n / COLS), i = n % COLS; if (j >= 2 && j <= 6 && i >= 2 && i <= 9) cells.push({ n, x: (i - 2 + (j % 2) / 2) * 10 + 6, y: (j - 2) * 8.7 + 6 }); }
  return (
    <svg className="train-hex" viewBox="0 0 88 47" role="img" aria-label={self ? "Lên bản thân" : `Trúng ${hit.size} ô`}>
      {cells.map(({ n, x, y }) => <path key={n} d={`M${x} ${y - 5.4}l4.7 2.7v5.4l-4.7 2.7l-4.7 -2.7v-5.4z`} className={n === me ? "me" : hit.has(n) ? "hit" : ""} style={hit.has(n) ? { opacity: 0.35 + 0.65 * hit.get(n)! } : undefined} />)}
    </svg>
  );
}

export default function TrainRoom({ onClose }: { onClose: () => void }) {
  const area = useRef<HTMLDivElement>(null), timers = useRef<number[]>([]), count = useRef(0);
  const [size, setSize] = useState({ w: 0, h: 0 }), [look, setLook] = useState<Look | null>(null), [use, setUse] = useState<Use | null>(null), [text, setText] = useState(""), [cur, setCur] = useState(SKILLS[0]), [foe, setFoe] = useState(FOE), [auto, setAuto] = useState(false);
  const [now, setNow] = useState<{ pose: HeroPose; shots: BoardShot[]; beat: string; hurt?: string }>({ pose: "thu", shots: [], beat: "0" });
  const still = useFx() === "tat", [film, setFilm] = useState<{ left: boolean; go: () => void } | null>(null); // phim Vạn Ngã đang chiếu, xong thì `go`
  const typed = useMemo(() => SKILLS.filter((s) => !text.trim() || matches(s, text)).sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title, "vi")), [text]);
  const found = typed.filter((s) => (!look || s.looks.includes(look)) && (!use || s.uses.includes(use))), shelves = USES.map((u) => ({ ...u, list: found.filter((s) => (use ? u.id === use : s.uses[0] === u.id)) })).filter((u) => u.list.length), list = shelves.flatMap((u) => u.list);
  const looks = LOOKS.map((l) => ({ ...l, n: typed.filter((s) => s.looks.includes(l.id) && (!use || s.uses.includes(use))).length })).filter((l) => l.n), uses = USES.map((u) => ({ ...u, n: typed.filter((s) => s.uses.includes(u.id) && (!look || s.looks.includes(look))).length })).filter((u) => u.n);
  const shelf = useRef<HTMLDivElement>(null), pick = (l: Look | null) => { setLook(l); requestAnimationFrame(() => (l ? shelf : area).current?.scrollIntoView({ block: "nearest" })); };
  useEffect(() => { const read = () => setSize({ w: area.current!.clientWidth, h: area.current!.clientHeight }), o = new ResizeObserver(read); read(); o.observe(area.current!); return () => o.disconnect(); }, []);
  useEffect(() => { warmArmy(); const all = timers; return () => all.current.forEach(clearTimeout); }, []);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, [onClose]);

  const target = cur.near ? HERO + 1 : foe, far = !cur.self && hexDist(HERO, target) > cur.range; // chiêu cận thân thì bù nhìn đứng sát
  /** Chiêu có con vật thì diễn lâu hơn, cho nhìn rõ */
  const spell = (s: Skill) => stageOf(s.form, s.path) ?? { gather: CHARGE_MS, land: 0, hold: CAST_MS };
  const play = (s: Skill, at = s.near ? HERO + 1 : foe) => {
    timers.current.forEach(clearTimeout); const k = `t${++count.current}`, later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms)), look = { name: s.name, path: s.path, form: s.form, big: s.big }, legion = s.id === "van-nga", { gather, hold } = spell(s);
    timers.current = []; setCur(s); setFilm(null);
    if (s.self) { setNow({ pose: "van", beat: k, shots: [{ key: k, from: HERO, to: HERO, gather: AURA_MS, self: true, ...look }] }); later(GUARD_MS, () => setNow({ pose: "thu", shots: [], beat: k })); return; }
    setNow({ pose: legion ? "vannga" : "tu", beat: `${k}a`, shots: [{ key: `${k}a`, from: HERO, to: at, gather: legion ? RISE.ms + 450 : gather, ...look }] });
    const strike = () => { setNow({ pose: legion ? "vannga" : s.near ? "chuong" : POSE[s.shape], beat: `${k}b`, hurt: k, shots: [{ key: `${k}b`, from: HERO, to: at, area: [...areaOf(TERRAIN, HERO, at, s.range, s.shape).keys()], shape: s.shape, ...look }] }); later(legion ? ARMY_MS : hold, () => setNow({ pose: "thu", shots: [], beat: k })); };
    if (!legion) return later(gather, strike);
    const stand = () => { setFilm(null); setNow({ pose: "vannga", beat: `${k}a`, shots: [{ key: `${k}q`, from: HERO, to: at, gather: STAND_MS, formed: true, ...look }] }); later(STAND_MS, strike); };
    later(RISE.ms, still ? stand : () => setFilm({ left: at % COLS < HERO % COLS, go: stand }));
  };
  useEffect(() => { if (!auto || film) return; const { gather, hold } = spell(cur), id = window.setTimeout(() => play(list[(list.findIndex((s) => s.id === cur.id) + 1) % list.length] ?? cur), gather + hold + REST_MS); return () => clearTimeout(id); }, [auto, cur, list, film]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (n: number) => { if (n === HERO) return play(cur); setFoe(n); if (!cur.near) play(cur, n); };

  const zone = useMemo(() => { const hit = cur.self ? null : areaOf(TERRAIN, HERO, target, cur.range, cur.shape); return TERRAIN.map((_, n) => (hit?.has(n) ? "blast" : "")); }, [cur, target]);
  const beast = BEAST_ART["heo-rung"], units: BoardUnit[] = [
    { key: "h0", src: beast.src, cell: target, w: 1.6, h: 1.6, flip: target % COLS < HERO % COLS, foe: true, hurt: now.hurt },
    { key: "me", cell: HERO, w: 0, h: 0, flip: false, hero: { pose: now.pose, face: target, beat: now.beat } },
  ];
  const chips = (s: Skill) => s.plus.map((t) => <i key={t} className={/choáng|trói/i.test(t) ? "is-lock" : /hộ thể|né|hồi/i.test(t) ? "is-care" : ""}>{t}</i>);
  return createPortal(
    <div className="train" role="dialog" aria-modal="true" aria-label="Phòng tập chiêu">
      <div className="train-board" ref={area}>
        <BoardStage w={size.w} h={size.h} stepMs={420} terrain={TERRAIN} ground="co" foeId="heo-rung" marks={zone} units={units} route={[]} aims={[]} shots={now.shots} pops={[]} label="Sân tập. Ô xanh lam là chỗ sẽ trúng. Chạm một ô để dời bù nhìn tới đó và tung chiêu." onCell={tap} onKeyDown={() => {}} />
        <div className="train-acts">
          <button type="button" className="is-main" onClick={() => play(cur)}>Tung chiêu</button>
          <button type="button" aria-pressed={auto} disabled={!list.length} onClick={() => setAuto(!auto)}>{auto ? "Dừng" : "Diễn lần lượt"}</button>
        </div>
      </div>
      <section className="train-side">
        <header>
          <input type="search" value={text} onChange={(e) => { setText(e.target.value); setLook(null); setUse(null); }} placeholder="Gõ: rồng, lửa, hồi máu…" aria-label="Tìm chiêu theo thứ nhìn thấy, công dụng hoặc tên. Gõ không dấu cũng được" />
          <SoundButton /><button type="button" className="is-x" onClick={onClose} aria-label="Đóng phòng tập">×</button>
        </header>
        <article className="train-now" aria-live="polite">
          <SkillThumb s={cur} />
          <div>
            <h3>{cur.title}</h3>
            <small>{cur.name} · {cur.big ? "sát chiêu" : "Cổ"} {RANK_NAMES[cur.rank].toLowerCase()}</small>
          </div>
          {cur.uses[0] !== "ngoai" && <HexHint shape={cur.shape} range={cur.near ? 1 : cur.range} self={cur.self} />}
          <p>{cur.does}</p>
          {cur.plus.length > 0 && <div className="train-chips">{chips(cur)}</div>}
          <p className="train-desc">{cur.desc}{far ? " Bù nhìn đang đứng ngoài tầm." : ""}</p>
        </article>
        <div className="train-find" ref={shelf}>
          {look ? <button type="button" className="train-back" onClick={() => pick(null)}><SkillThumb s={SAMPLE.get(look)!} /><b>{LOOKS.find((l) => l.id === look)!.name}</b><span>Chọn hình khác</span></button>
            : !text.trim() && <>
              <h4>Bạn muốn xem gì?</h4>
              <div className="train-looks">{looks.map((l) => <button key={l.id} type="button" onClick={() => pick(l.id)}><SkillThumb s={SAMPLE.get(l.id)!} />{l.name}</button>)}</div>
            </>}
          <div className="train-uses" role="group" aria-label="Dùng để làm gì">{uses.map((u) => <button key={u.id} type="button" aria-pressed={use === u.id} onClick={() => setUse(use === u.id ? null : u.id)}>{u.name} <small>{u.n}</small></button>)}</div>
        </div>
        <div className="train-list">
          {shelves.map((u) => (
            <section key={u.id} aria-label={u.name}>
              <h4>{u.name}<small>{u.tell}</small></h4>
              {u.list.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === cur.id} onClick={() => play(s)}>
                  <SkillThumb s={s} />
                  <span><b>{s.title}</b><small>{s.name}{s.big ? " · sát chiêu" : ""}</small><em>{s.does}</em>{s.plus.length > 0 && <span className="train-chips">{chips(s)}</span>}</span>
                </button>
              ))}
            </section>
          ))}
          {!list.length && <p>Không thấy chiêu nào. Thử gõ một chữ ngắn hơn, ví dụ “băng” hay “choáng”.</p>}
        </div>
      </section>
      {film && <VanNgaFilm left={film.left} onDone={film.go} />}
    </div>, document.body);
}
