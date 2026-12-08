import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore } from "../../game/worldStore";
import { GU_GAME, RECIPES } from "../../data/guGame";
import { KV_EXIT_EVERY, KV_ROUNDS } from "../../data/khuyenVuong";
import { TV_APPROACH, TV_FLATTER_UNTIL, TV_REWARD_FROM, TV_STAMINA, TV_TRUE_GU, type TvApproach } from "../../data/tinVuong";
import { trueClaimText, useTrueClaim } from "./useTrueClaim";
import { kvBoard, kvClock, kvReport, type KvBoard } from "../../game/khuyenVuong";
import { TV_ENTRIES_PER_DAY, tvCanExit, tvEnter, tvEnterBlock, tvExit, tvMaxInvest, tvMustLeave, tvOdds, tvPower, tvRound, tvTask, type TvRound } from "../../game/tinVuong";

/** Truyền thừa Tam Vương — cột lam Tín Vương (đấu luyện Cổ với mao nhân) */
export default function TinVuongCard({ c, p }: { c: Character; p: Progress }) {
  const s = p.tinVuong;
  const [approach, setApproach] = useState<TvApproach>("binh-thuong");
  const [invest, setInvest] = useState(0);
  const [flatter, setFlatter] = useState(true);
  const [msg, setMsg] = useState("");
  const [board, setBoard] = useState<KvBoard | null>(null);
  const clock = kvClock();
  const here = p.areaKey === "tam-xoa";
  useTrueClaim(c, p, "tin", s.season ?? clock.season, setMsg);
  useEffect(() => { if (tvMustLeave(s)) updateProgress((_c, pp) => tvExit(pp)); }, [s]);
  useEffect(() => { if (!here) return; void worldStore().then((st) => kvBoard(st, clock.season, "tin")).then(setBoard).catch(() => {}); }, [here, clock.season, s.best]);
  if (!here && !s.inside) return null;

  const round = s.round + 1;
  const task = tvTask(s, round);
  const maxInv = Math.min(tvMaxInvest(round), s.mats);
  const inv = Math.min(invest, maxInv);
  const canFlatter = round <= TV_FLATTER_UNTIL;
  const odds = s.inside ? tvOdds(p, round, inv, approach, flatter && canFlatter) : 0;
  const block = tvEnterBlock(p);
  const go = () => {
    let r: TvRound | null = null;
    updateProgress((_cc, pp) => { const o = tvRound(pp, inv, approach, flatter && canFlatter); r = o.result; return o.progress; });
    const rr = r as TvRound | null;
    if (!rr) return;
    if (rr.tooHigh) setMsg(`Đề là Cổ ${task.rank} chuyển — chuyển của ta chưa luyện nổi. Bị loại khỏi truyền thừa.`);
    else if (rr.win) {
      setMsg(`Thắng vòng ${round}${rr.caught ? " (mao nhân nhìn thấu lời nịnh nhưng ta vẫn hơn)" : ""}: +${rr.mats} vật liệu, +${rr.stones} nguyên thạch${rr.recipe ? `, cổ phương ${RECIPES.find((x) => x.id === rr.recipe)?.name}` : ""}.`);
      void worldStore().then((st) => kvReport(st, clock.season, playerTag(c.name), c.name, round, Date.now(), "tin")).catch(() => {});
    } else setMsg(`Thua: mao nhân luyện hơn ta${rr.caught ? " (bị nhìn thấu lời nịnh)" : ""}. Bị đẩy khỏi truyền thừa, mất vật liệu đã tích; lần sau làm lại từ vòng 1.`);
  };
  const top = board ? Object.values(board.best).sort((a, b) => b.round - a.round).slice(0, 5) : [];

  return (
    <div className="card">
      <h4>Truyền thừa Tam Vương · cột lam Tín Vương</h4>
      <p className="small muted">Nguyên tác: cột lam là Tín Vương (Luyện đạo). Mỗi vòng đấu luyện Cổ với mao nhân, càng về sau mao nhân càng to lớn khôn ngoan;
        khoảng 20 vòng đầu có thể nịnh cho chúng phân tâm. Vật liệu thắng được giữ lại cho vòng sau; từ vòng {TV_REWARD_FROM} có thưởng lớn (cổ phương, nguyên thạch).
        Muốn vào phải có Chỉ Hạc Cổ. Chân truyền vòng {KV_ROUNDS} (chỉ người đầu tiên mỗi mùa): {GU_GAME[TV_TRUE_GU]?.name}. {trueClaimText(p, "tin")}</p>
      <p className="small">{clock.open ? "Đang mở (cùng lịch cột vàng)." : "Đang đóng."} Vào: −{TV_STAMINA} thể lực, {TV_ENTRIES_PER_DAY} lần mỗi ngày; lối ra sau mỗi {KV_EXIT_EVERY} vòng.</p>
      <p className="small">Đã qua <b>{s.round}</b>/{KV_ROUNDS} vòng{s.checkpoint ? ` · mốc lưu ${s.checkpoint}` : ""} · cao nhất {s.best} · vật liệu {s.mats}
        {" "}· sức luyện gốc {tvPower(p).toFixed(1)} (theo chuyển và cảnh giới Luyện đạo){board?.claimedBy && <> · <b>cột lam đã có chủ: {board.claimedBy.name}</b></>}</p>
      {msg && <p className="small">{msg}</p>}
      {!s.inside ? (
        <>
          <button className="btn btn-primary" disabled={!!block} onClick={() => { updateProgress((_c, pp) => tvEnter(pp)); setMsg(""); setInvest(0); }}>
            Vào cột lam{s.checkpoint ? ` (tiếp từ vòng ${s.checkpoint + 1})` : ""}
          </button>
          {block && <p className="small muted">{block}</p>}
        </>
      ) : (
        <>
          <p className="small">Vòng {round}: luyện <b>{task.name}</b> ({task.rank} chuyển) — sức mao nhân khoảng {task.mao.toFixed(1)}.</p>
          <div className="row-gap" role="radiogroup" aria-label="Cách luyện">
            {(Object.keys(TV_APPROACH) as TvApproach[]).map((a) => (
              <button key={a} className={`btn btn-sm ${approach === a ? "btn-primary" : ""}`} aria-pressed={approach === a} onClick={() => setApproach(a)}>{TV_APPROACH[a].name}</button>
            ))}
          </div>
          <p className="small muted">{TV_APPROACH[approach].desc}</p>
          <label className="small">Bỏ vật liệu: {inv}/{maxInv}{" "}
            <input type="range" min={0} max={maxInv} value={inv} onChange={(e) => setInvest(Number(e.target.value))} aria-label="Số vật liệu bỏ vào" style={{ width: "100%" }} />
          </label>
          {canFlatter && <label className="small"><input type="checkbox" checked={flatter} onChange={(e) => setFlatter(e.target.checked)} /> Nịnh mao nhân cho phân tâm (đôi khi bị nhìn thấu)</label>}
          <p className="small">Cửa thắng ước chừng: <b>{Math.round(odds * 100)}%</b></p>
          <div className="row-gap">
            <button className="btn btn-primary" onClick={go}>Luyện</button>
            {tvCanExit(s) && <button className="btn" onClick={() => { updateProgress((_c, pp) => tvExit(pp)); setMsg(`Rời cột lam, lưu mốc vòng ${s.round}.`); }}>Ra (lưu mốc {s.round})</button>}
          </div>
        </>
      )}
      {top.length > 0 && <p className="small muted">Mùa này: {top.map((x) => `${x.name} ${x.round}`).join(" · ")}</p>}
    </div>
  );
}
