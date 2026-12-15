/**
 * Sân diễn trận đấu: nhân vật bên trái, dã thú bên phải; mỗi sự kiện trận diễn thành hoạt ảnh
 * (lao tới đánh, bị trúng rung lên, né, số sát thương bay lên, sát chiêu toả mực, bỏ chạy, ngã xuống).
 * Sự kiện mới xếp hàng diễn lần lượt; dồn nhiều quá thì diễn nhanh hơn để theo kịp trận.
 * Nhân vật: 6 dáng vẽ trọn người nhìn nghiêng (data/fightArt.ts): thủ thế, đấm, tung chiêu, trúng đòn, chạy, thắng.
 * Hiệu ứng chiêu theo màu lưu phái: đánh bằng Cổ có luồng mực bay tới; sát chiêu toả vầng mực; dã thú đánh để vết vuốt.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Character } from "../../game/types";
import type { BattleEvent, BattleOutcome, EnemyDef } from "../../combat/battle";
import { beastParts, figureParts, toDataUri } from "../../art/ink";
import { CHAR_ART } from "../../data/charArt";
import { BEAST_ART } from "../../data/beastArt";
import { GU_GAME } from "../../data/guGame";
import { KILLER_MOVES } from "../../data/killerMoves";
import { PATHS } from "../../data/paths";
import { FIGHT_ART, FIGHT_FRAME, type FightPose } from "../../data/fightArt";

/** Màu chiêu theo lưu phái của Cổ (tên Cổ) hoặc của Cổ hạch tâm (tên sát chiêu); quyền cước = mực */
const SKILL_COLOR: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const g of Object.values(GU_GAME)) if (g.path && PATHS[g.path]) m[g.name] = PATHS[g.path].color;
  for (const k of KILLER_MOVES) { const g = GU_GAME[k.core]; if (g?.path && PATHS[g.path]) m[k.name] = PATHS[g.path].color; }
  return m;
})();
const skillColor = (name: string) => SKILL_COLOR[name] ?? null;

/** Thời gian diễn một sự kiện (ms); hàng chờ dài hơn BEAT_RUSH thì rút còn BEAT_FAST */
const BEAT = 520, BEAT_FAST = 220, BEAT_RUSH = 3;
/** `w` trong BEAST_ART đo theo nhân vật cao HERO_REF_H px → bề rộng thú = chiều cao người × w / HERO_REF_H */
const HERO_REF_H = 121, BEAST_W_DEFAULT = 120;

type Float = { id: number; side: "p" | "e"; text: string; tone: "dmg" | "crit" | "heal" | "miss" | "info" | "move" };
type Act = { id: number; p: string; e: string; burst?: "p" | "e"; color?: string; proj?: "p" | "e"; claw?: "p" | "e" };

/** Đổi một sự kiện thành lớp hoạt ảnh hai bên + chữ bay */
function stage(ev: BattleEvent, id: number): { act: Act; floats: Omit<Float, "id">[] } {
  const act: Act = { id, p: "", e: "" };
  const floats: Omit<Float, "id">[] = [];
  if (ev.type === "attack") {
    const mine = ev.actor !== "enemy";
    const tgt: "p" | "e" = mine ? "e" : "p";
    act[mine ? "p" : "e"] = "atk";
    act[tgt] = ev.dodged ? "dodge" : "hit";
    const col = mine ? skillColor(ev.skill) : null;
    if (col) { act.proj = "p"; act.color = col; }          // đánh bằng Cổ: luồng mực màu lưu phái bay sang
    else if (!mine && !ev.dodged) act.claw = "p";            // dã thú cào / cắn
    else if (mine && !ev.dodged) act.claw = "e";             // quyền cước trúng: vệt mực
    floats.push(ev.dodged ? { side: tgt, text: "Né", tone: "miss" }
      : { side: tgt, text: `${ev.crit ? "Bạo kích " : ""}−${ev.damage}`, tone: ev.crit ? "crit" : "dmg" });
    if (ev.status && !ev.dodged) floats.push({ side: tgt, text: ev.status, tone: "info" });
  } else if (ev.type === "move") {
    act.p = ev.fail ? "fail" : "cast"; act.burst = "p"; act.color = skillColor(ev.name) ?? undefined;
    floats.push({ side: "p", text: ev.fail ? `${ev.name} hỏng` : ev.name, tone: "move" });
    if (ev.heal) floats.push({ side: "p", text: `+${ev.heal}`, tone: "heal" });
    if (ev.shield) floats.push({ side: "p", text: `Hộ thể ${ev.shield}`, tone: "heal" });
  } else if (ev.type === "escape") {
    act.p = ev.success ? "flee" : "stumble";
    floats.push({ side: "p", text: ev.success ? "Thoát!" : "Chạy không thoát", tone: "info" });
  } else if (ev.type === "status") {
    const side = ev.target === "enemy" ? "e" : "p";
    act[side] = "hit";
    floats.push({ side, text: ev.text.length > 22 ? ev.text.slice(0, 20) + "…" : ev.text, tone: "info" });
  }
  return { act, floats };
}

export default function BattleStage({ c, enemy, events, outcome }: {
  c: Character; enemy: EnemyDef; events: BattleEvent[]; outcome?: BattleOutcome;
}) {
  const seen = useRef(events.length);
  const queue = useRef<BattleEvent[]>([]);
  const nextId = useRef(0);
  const [act, setAct] = useState<Act>({ id: -1, p: "", e: "" });
  const [floats, setFloats] = useState<Float[]>([]);
  const [busy, setBusy] = useState(false);

  // sự kiện mới → vào hàng chờ
  if (events.length > seen.current) { queue.current.push(...events.slice(seen.current)); seen.current = events.length; }
  const pending = queue.current.length;

  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // không dọn hẹn giờ khi hàng chờ đổi giữa chừng (sự kiện mới tới lúc đang diễn) — chỉ dọn khi đóng sân
  useEffect(() => {
    if (busy || !queue.current.length) return;
    const ev = queue.current.shift()!;
    const id = nextId.current++;
    const { act: a, floats: fl } = stage(ev, id);
    setAct(a);
    setFloats((f) => [...f.slice(-6), ...fl.map((x, i) => ({ ...x, id: id * 10 + i }))]);
    setBusy(true);
    timer.current = window.setTimeout(() => setBusy(false), queue.current.length > BEAT_RUSH ? BEAT_FAST : BEAT);
  }, [busy, pending]);

  void c;
  const foeArt = enemy.human ? CHAR_ART[enemy.human.gender] : undefined;
  const beastImg = enemy.human ? undefined : BEAST_ART[enemy.id];
  const beast = useMemo(() => {
    if (beastImg || foeArt) return null;
    if (enemy.human) { const f = figureParts(enemy.human.gender, enemy.human.accent); return [f.armBack, f.body, f.head, f.armFront].map((s) => toDataUri(s)); }
    const b = beastParts(enemy.art.kind, enemy.art.tone, enemy.color);
    return [b.tail, b.legsBack, b.body, b.legsFront, b.head].map((s) => toDataUri(s));
  }, [beastImg, foeArt, enemy]);

  // kết thúc: chỉ diễn khi hàng chờ đã hết
  const end = !pending && !busy && outcome ? outcome : "";
  const pEnd = end === "death" ? "down" : end === "retreat" ? "gone" : "";
  const eEnd = end === "win" ? "down" : "";
  const POSE: Record<string, FightPose> = { atk: "dam", cast: "chieu", fail: "chieu", hit: "trung", stumble: "trung", flee: "chay" };
  const pose: FightPose = pEnd === "down" ? "trung" : end === "win" ? "thang" : POSE[act.p] ?? "thu";

  return (
    <div className="bstage" aria-hidden="true">
      <div className="bstage-ground" />
      {act.burst && <i key={`b${act.id}`} className={`bstage-burst at-${act.burst} ${act.p === "fail" ? "fail" : ""}`} style={act.color ? { ["--c" as string]: act.color } : undefined} />}
      {act.proj && <i key={`j${act.id}`} className={`bproj from-${act.proj}`} style={{ ["--c" as string]: act.color }} />}
      {act.claw && <i key={`c${act.id}`} className={`bclaw at-${act.claw}`} />}
      <div key={`p${act.id}`} className={`bfig bfig-p a-${act.p} ${pEnd ? `end-${pEnd}` : ""}`} style={{ ["--frame" as string]: String(FIGHT_FRAME) }}>
        <img className={`bfig-pose pose-${pose}`} src={FIGHT_ART[pose]} alt="" draggable={false} />
      </div>
      <div key={`e${act.id}`} className={`bfig bfig-e a-${act.e} ${eEnd ? `end-${eEnd}` : ""} ${beastImg?.fly ? "fly" : ""} ${enemy.human ? "human" : ""}`}
        style={{ ["--bw" as string]: String((beastImg?.w ?? BEAST_W_DEFAULT) / HERO_REF_H) }}>
        {foeArt ? <img src={foeArt[eEnd === "down" || act.e === "hit" || act.e === "stumble" ? "hurt" : "fight"].src} alt="" draggable={false} style={{ height: `calc(${foeArt.fight.h} * 100%)` }} />
          : beastImg ? <img src={beastImg.src} alt="" draggable={false} />
          : <span className="bfig-layers">{beast!.map((s, i) => <img key={i} src={s} alt="" />)}</span>}
      </div>
      {floats.map((f) => (
        <span key={f.id} className={`bfloat at-${f.side} t-${f.tone}`} style={{ ["--i" as string]: String(f.id % 10) }}
          onAnimationEnd={() => setFloats((all) => all.filter((x) => x.id !== f.id))}>{f.text}</span>
      ))}
      {end && <b className={`bstage-end o-${end}`}>{{ win: "Thắng", death: "Bại", retreat: "Rút", draw: "Hoà" }[end]}</b>}
    </div>
  );
}
