import { useMemo, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import { ItemLink } from "./ItemHelpModal";
import { GU_GAME, ITEMS } from "../../data/guGame";
import { RANK_NAMES } from "../../data/gu";
import {
  DEDUCE_MAX_SUPPORTS, MOVE_BY_ID, TACTIC_LABEL, type KillerMoveDef, type MoveEffect, type Tactic,
  TAM_TAM_COST, TAM_TAM_ID, COMBO_COST,
} from "../../data/killerMoves";
import {
  cancelDeduce, deduceChanceRange, deduceSeconds, deduceStones, failChance, moveCostRatio, reqStatus, setTactic, startDeduce,
} from "../../game/killerMoves";
import { formatDuration } from "../../game/progression";
import { HelpTip } from "./Help";
import { essenceCostMult } from "../../game/vitality";

/** Mô tả ngắn hiệu quả sát chiêu */
export function effectText(e: MoveEffect) {
  const out: string[] = [];
  if (e.hits) out.push(e.hits > 1 ? `${e.hits} đòn × ${e.power} uy lực` : `1 đòn × ${e.power} uy lực`);
  if (e.defPierce) out.push(`bỏ qua ${Math.round(e.defPierce * 100)}% phòng thủ`);
  if (e.crit) out.push(`+${Math.round(e.crit * 100)}% bạo kích`);
  if (e.stun) out.push(`choáng ${e.stun} lượt`);
  if (e.slow) out.push(`trói chân ${e.slow} lượt`);
  if (e.shield) out.push(`hộ thể ${Math.round(e.shield * 100)}% khí huyết`);
  if (e.heal) out.push(`hồi ${Math.round(e.heal * 100)}% khí huyết`);
  if (e.costCut) out.push(`${e.costCut.casts} sát chiêu sau −${Math.round(e.costCut.ratio * 100)}% chi phí`);
  if (e.evade) out.push(`né hẳn ${e.evade} đòn kế tiếp`);
  if (e.flee) out.push("bỏ chạy chắc chắn thoát");
  if (e.petBuff) out.push(`thú nô dịch +${Math.round((e.petBuff.mult - 1) * 100)}% sát thương ${e.petBuff.turns} lượt`);
  if (e.teamBuff) out.push(`người ra chiêu +${Math.round((e.teamBuff.mult - 1) * 100)}% sát thương ${e.teamBuff.turns} lượt`);
  if (e.overuseHp) out.push(`dùng lần hai trong trận mất ${Math.round(e.overuseHp * 100)}% khí huyết`);
  return out.join(" · ");
}

const CANON_TAG = { "nguyen-tac": "Tên nguyên tác", "tu-che": "Tự chế" } as const;

function MoveRow({ p, def }: { p: Progress; def: KillerMoveDef }) {
  const prof = p.moves.known[def.id] ?? 0;
  const st = reqStatus(p, def);
  const parts = st.parts;
  const on = !!parts && st.rankOk; // đủ Cổ, đủ chuyển: tự mang vào trận
  const cost = parts ? Math.round(moveCostRatio(def, parts, prof, (r) => essenceCostMult(p, r)) * 100) : null;
  return (
    <div className={`move-row ${on ? "on" : ""}`}>
      <div className="move-main">
        <div className="gu-title">
          <b className="move-name">{def.name}</b>
          <span className="chip muted">{CANON_TAG[def.canon]}</span>
        </div>
        <small className="muted">{def.desc}</small>
        {def.field
          ? <small className="move-effect">Ngoài trận: {def.field.text} · có tác dụng khi giữ đủ Cổ thành phần đã luyện hóa</small>
          : def.party
          ? <small className="move-effect">Hợp kích {def.party.size} người · mỗi người tốn {Math.round((def.id === TAM_TAM_ID ? TAM_TAM_COST : COMBO_COST * def.costMult) * 100)}% chân nguyên · Cổ dưới đây do cả nhóm cùng giữ (dấu ✓ là Cổ ta đang giữ){def.effect.hits || def.effect.teamBuff || def.effect.stun ? ` · ${effectText(def.effect)}` : ""}</small>
          : <small className="move-effect">{effectText(def.effect)} · hồi {def.cooldown} lượt{cost != null ? ` · tốn ${cost}% chân nguyên` : ""}</small>}
        <ul className="small req-list">
          <li className={st.core ? "ok" : ""}>Hạch tâm: <ItemLink kind="gu" id={def.core} short={!st.core} /></li>
          {st.supports.map((s, i) => (
            <li key={i} className={s.ok ? "ok" : ""}>Cổ phụ: {s.req.gu ? <ItemLink kind="gu" id={s.req.gu} short={!s.ok} /> : s.req.label}</li>
          ))}
          {st.items.map((x) => <li key={x.id} className={x.ok ? "ok" : ""}>Tiêu hao: <ItemLink kind="item" id={x.id} short={!x.ok}>{ITEMS[x.id].name} ×{x.n}</ItemLink></li>)}
          {!st.rankOk && <li>Từ {RANK_NAMES[def.minRank]}</li>}
          {st.mix && st.mix.count > 1 && <li className={st.mixOk ? "ok" : ""}>Trộn {st.mix.count} lưu phái{st.mixOk ? "" : " — cần bí pháp trộn lưu phái"}{st.mix.counter ? " · lưu phái tương khắc: tốn thêm, dễ thất bại" : ""}</li>}
        </ul>
        <div className="gu-stat">
          <span>Thuần thục</span>
          <div className="bar thin"><div className="bar-fill" style={{ width: `${prof}%`, background: "#7a1f12" }} /></div>
          <b>{Math.floor(prof)}</b>
        </div>
        {!def.party && !def.field && <small className="muted">{failChance(prof) > 0 ? `Tỉ lệ thất bại ${Math.round(failChance(prof) * 100)}% (hết thất bại từ thuần thục 60)` : "Đã thuần thục, không còn thất bại"}</small>}
        {def.note && <small className="muted move-note">{def.note}</small>}
      </div>
    </div>
  );
}

function DeducePanel({ c, p }: { c: Character; p: Progress }) {
  const refined = p.gu.filter((g) => g.refined);
  const [core, setCore] = useState<string>("");
  const [sups, setSups] = useState<string[]>([]);
  const job = p.moves.deduce;
  if (job && p.activity === "suy-dien") {
    const g = p.gu.find((x) => x.uid === job.core);
    const pct = Math.min(100, (job.elapsed / job.need) * 100);
    return (
      <div className="deduce-box" data-viec>
        <p className="small">Đang suy diễn với <b>{g ? GU_GAME[g.defId].name : "?"}</b>{job.supports.length ? ` + ${job.supports.length} Cổ phụ` : ""} · còn {formatDuration(Math.max(0, job.need - job.elapsed))}</p>
        <div className="bar"><div className="bar-fill" style={{ width: `${pct}%`, background: "#7a1f12" }} /></div>
        <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => cancelDeduce(pp))}>Dừng suy diễn</button>
      </div>
    );
  }
  const coreG = refined.find((g) => g.uid === core);
  const toggle = (uid: string) => setSups((s) => (s.includes(uid) ? s.filter((x) => x !== uid) : s.length >= DEDUCE_MAX_SUPPORTS ? s : [...s, uid]));
  const stones = deduceStones(p);
  const canStart = !!coreG && p.nguyenThach >= stones && !p.injured;
  const [lo, hi] = deduceChanceRange(c, p, sups.length);
  const chanceText = lo === hi ? `~${Math.round(lo * 100)}%` : `~${Math.round(lo * 100)}–${Math.round(hi * 100)}%`;
  return (
    <div className="deduce-box">
      <p className="small muted">1 hạch tâm + tối đa {DEDUCE_MAX_SUPPORTS} Cổ phụ · ◆{stones}</p>
      <label className="small">Hạch tâm:{" "}
        <select value={core} onChange={(e) => { setCore(e.target.value); setSups((s) => s.filter((x) => x !== e.target.value)); }}>
          <option value="">— chọn Cổ —</option>
          {refined.map((g) => <option key={g.uid} value={g.uid}>{GU_GAME[g.defId].name}{g.vital ? " (bản mệnh)" : ""}</option>)}
        </select>
      </label>
      {coreG && (
        <div className="chips">
          {refined.filter((g) => g.uid !== core).map((g) => (
            <button key={g.uid} type="button" className={`chip ${sups.includes(g.uid) ? "picked" : "muted"}`} onClick={() => toggle(g.uid)}>
              {sups.includes(g.uid) ? "✓ " : ""}{GU_GAME[g.defId].name}
            </button>
          ))}
        </div>
      )}
      <div className="row-between">
        <small className="muted">{coreG ? `Thời gian ${formatDuration(deduceSeconds(sups.length))} · đúng tổ hợp thì thành ${chanceText}, sai thì được gợi ý` : ""}</small>
        <button className="btn btn-primary btn-sm" disabled={!canStart}
          onClick={() => confirmSpend(stones, "Suy diễn sát chiêu (không hoàn lại, kể cả khi thất bại)", () => { updateProgress((_c, pp) => startDeduce(pp, core, sups)); setSups([]); })}>
          {p.injured ? "Trọng thương" : p.nguyenThach < stones ? `Cần ${stones} ◆` : "Suy diễn"}
        </button>
      </div>
      {c.aptitude.percent < 40 && <small className="muted">Tư chất thấp: khó thành hơn.</small>}
    </div>
  );
}

/** Mục Sát chiêu trong tab Cổ trùng */
export default function KillerMovesCard({ c, p }: { c: Character; p: Progress }) {
  const known = Object.keys(p.moves.known).map((id) => MOVE_BY_ID[id]).filter(Boolean);
  // ghép Cổ cho mọi chiêu khá nặng khi có vài trăm Cổ: chỉ làm lại khi thứ nó dùng tới thay đổi, không phải mỗi giây
  const sig = JSON.stringify([p.rank, p.stage, p.paths?.mix, p.moves.known, p.items, p.gu.map((g) => (g.refined ? g.uid + Math.ceil(g.durability) : 0))]);
  const rows = useMemo(() => known.map((d) => <MoveRow key={d.id} p={p} def={d} />), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="card">
      <div className="row-between">
        <h4>Sát chiêu · đã học {known.length} <HelpTip id="sat-chieu" /></h4>
      </div>
      <div className="segmented" role="group" aria-label="Chiến thuật">
        {(Object.keys(TACTIC_LABEL) as Tactic[]).map((t) => (
          <button key={t} className={p.moves.tactic === t ? "on" : ""} onClick={() => updateProgress((_c, pp) => setTactic(pp, t))}>{TACTIC_LABEL[t].name}</button>
        ))}
      </div>
      <p className="small muted">{TACTIC_LABEL[p.moves.tactic].desc}.</p>
      {known.length === 0 && (
        <p className="small muted">Chưa học sát chiêu nào.</p>
      )}
      {rows}
      <h4 className="help-sub">Suy diễn <HelpTip id="suy-dien" /></h4>
      <DeducePanel c={c} p={p} />
    </div>
  );
}
