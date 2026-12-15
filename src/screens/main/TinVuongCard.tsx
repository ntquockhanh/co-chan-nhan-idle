import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore } from "../../game/worldStore";
import { RECIPES } from "../../data/guGame";
import { TV_APPROACH, TV_FLATTER_UNTIL, TV_STAMINA, type TvApproach } from "../../data/tinVuong";
import { trueClaimText, useTrueClaim } from "./useTrueClaim";
import { HelpTip, Stat } from "./Help";
import PillarStatus from "./PillarStatus";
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
      <h4>Cột lam · Tín Vương <HelpTip id="tv" /></h4>
      {trueClaimText(p, "tin") && <p className="small">{trueClaimText(p, "tin")}</p>}
      <PillarStatus s={s} clock={clock} stamina={TV_STAMINA} perDay={TV_ENTRIES_PER_DAY} owner={board?.claimedBy?.name}>
        <Stat icon="bag" label="Vật liệu đã tích">{s.mats}</Stat>
        <Stat icon="essence" label="Sức luyện gốc (theo chuyển và cảnh giới Luyện đạo)">{tvPower(p).toFixed(1)}</Stat>
      </PillarStatus>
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
          {canFlatter && <label className="small"><input type="checkbox" checked={flatter} onChange={(e) => setFlatter(e.target.checked)} /> Nịnh mao nhân</label>}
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
