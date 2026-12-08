import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore } from "../../game/worldStore";
import { GU_GAME } from "../../data/guGame";
import { KV_EXIT_EVERY, KV_ROUNDS } from "../../data/khuyenVuong";
import { BV_DOOR_ROUND, BV_HP, BV_STAMINA, BV_TACTICS, BV_TRUE_GU, type BvTactic } from "../../data/baoVuong";
import { trueClaimText, useTrueClaim } from "./useTrueClaim";
import { kvBoard, kvClock, kvReport, type KvBoard } from "../../game/khuyenVuong";
import {
  BV_ENTRIES_PER_DAY, bvCanExit, bvEnter, bvEnterBlock, bvExit, bvMustLeave, bvOdds, bvPower, bvRound, eggPower, isEmpress, type BvRound,
} from "../../game/baoVuong";

/** Truyền thừa Tam Vương — cột đỏ Bạo Vương (diệt Hồng Đản nhân bằng Bạo Đản Cổ) */
export default function BaoVuongCard({ c, p }: { c: Character; p: Progress }) {
  const s = p.baoVuong;
  const [tactic, setTactic] = useState<BvTactic>("xa");
  const [msg, setMsg] = useState("");
  const [board, setBoard] = useState<KvBoard | null>(null);
  const clock = kvClock();
  const here = p.areaKey === "tam-xoa";
  useTrueClaim(c, p, "bao", s.season ?? clock.season, setMsg);
  useEffect(() => { if (bvMustLeave(s)) updateProgress((_c, pp) => bvExit(pp)); }, [s]);
  useEffect(() => { if (!here) return; void worldStore().then((st) => kvBoard(st, clock.season, "bao")).then(setBoard).catch(() => {}); }, [here, clock.season, s.best]);
  if (!here && !s.inside) return null;

  const round = s.round + 1;
  const odds = s.inside ? bvOdds(p, round, tactic) : null;
  const block = bvEnterBlock(p);
  const foe = round === BV_DOOR_ROUND ? "Cửa đá — phải phá nổ trong một đòn" : isEmpress(round) ? "Đản Hậu che chở cả bầy" : "Bầy Hồng Đản nhân";
  const go = () => {
    let r: BvRound | null = null;
    updateProgress((_cc, pp) => { const o = bvRound(pp, tactic); r = o.result; return o.progress; });
    const rr = r as BvRound | null;
    if (!rr) return;
    if (rr.out) setMsg(`Khí huyết cạn (−${Math.round(rr.hp)}) — bị đẩy khỏi truyền thừa; lần sau làm lại từ vòng 1.`);
    else if (rr.win) {
      const gu = rr.gu ? `, nhận ${GU_GAME[rr.gu]?.name}` : "";
      setMsg(`${round === BV_DOOR_ROUND ? "Cửa đá nổ tung" : `Diệt sạch vòng ${round}`}: −${Math.round(rr.hp)} khí huyết, +${rr.stones} nguyên thạch${gu}.`);
      void worldStore().then((st) => kvReport(st, clock.season, playerTag(c.name), c.name, round, Date.now(), "bao")).catch(() => {});
    } else setMsg(`Chưa diệt được bầy: −${Math.round(rr.hp)} khí huyết, ở lại vòng ${round}.`);
  };
  const top = board ? Object.values(board.best).sort((a, b) => b.round - a.round).slice(0, 5) : [];

  return (
    <div className="card">
      <h4>Truyền thừa Tam Vương · cột đỏ Bạo Vương</h4>
      <p className="small muted">Nguyên tác: cột đỏ là Bạo Vương (Viêm đạo). Bên trong là Hồng Đản thôn — Hồng Đản nhân đánh theo bầy, phải dùng Bạo Đản Cổ diệt sạch
        mới sang vòng sau; tám Đản Hậu che chở các bầy; cuối cùng là cửa đá phải phá nổ. Muốn vào phải có Bạo Đản Cổ.
        Chân truyền vòng {BV_DOOR_ROUND} (chỉ người đầu tiên mỗi mùa): {GU_GAME[BV_TRUE_GU]?.name}. {trueClaimText(p, "bao")}</p>
      <p className="small">{clock.open ? "Đang mở (cùng lịch cột vàng)." : "Đang đóng."} Vào: −{BV_STAMINA} thể lực, {BV_ENTRIES_PER_DAY} lần mỗi ngày; lối ra sau mỗi {KV_EXIT_EVERY} vòng.
        Khí huyết trong truyền thừa đầy {BV_HP} mỗi lần vào; về 0 là làm lại từ vòng 1.</p>
      <p className="small">Đã qua <b>{s.round}</b>/{KV_ROUNDS} vòng{s.checkpoint ? ` · mốc lưu ${s.checkpoint}` : ""} · cao nhất {s.best}
        {" "}· sức phá gốc {bvPower(p).toFixed(1)} (theo chuyển và cảnh giới Viêm đạo){board?.claimedBy && <> · <b>cột đỏ đã có chủ: {board.claimedBy.name}</b></>}</p>
      {msg && <p className="small">{msg}</p>}
      {!s.inside ? (
        <>
          <button className="btn btn-primary" disabled={!!block} onClick={() => { updateProgress((_c, pp) => bvEnter(pp)); setMsg(""); }}>
            Vào cột đỏ{s.checkpoint ? ` (tiếp từ vòng ${s.checkpoint + 1})` : ""}
          </button>
          {block && <p className="small muted">{block}</p>}
        </>
      ) : (
        <>
          <p className="small">Vòng {round}: <b>{foe}</b> — sức khoảng {eggPower(round).toFixed(1)}.</p>
          <div className="fsim-gauge">
            <small>Khí huyết</small>
            <div className="fsim-bar will"><span className="fsim-fill now" style={{ width: `${Math.max(0, (s.hp / BV_HP) * 100)}%` }} /></div>
          </div>
          <p className="small">Khí huyết {Math.ceil(s.hp)}/{BV_HP}</p>
          <div className="row-gap" role="radiogroup" aria-label="Chiến thuật">
            {(Object.keys(BV_TACTICS) as BvTactic[]).map((t) => (
              <button key={t} className={`btn btn-sm ${tactic === t ? "btn-primary" : ""}`} aria-pressed={tactic === t} onClick={() => setTactic(t)}>{BV_TACTICS[t].name}</button>
            ))}
          </div>
          <p className="small muted">{BV_TACTICS[tactic].desc}</p>
          {odds && (
            <p className="small">Cửa thắng ước chừng: <b>{Math.round(odds.win * 100)}%</b> · thắng mất ~{Math.round(odds.hpWin)} khí huyết, thua mất ~{Math.round(odds.hpLose)}
              {s.hp - odds.hpLose <= 0 && <b className="warn"> — thua là chết!</b>}</p>
          )}
          <div className="row-gap">
            <button className="btn btn-primary" onClick={go}>{round === BV_DOOR_ROUND ? "Phá cửa" : "Ra tay"}</button>
            {bvCanExit(s) && <button className="btn" onClick={() => { updateProgress((_c, pp) => bvExit(pp)); setMsg(`Rời cột đỏ, lưu mốc vòng ${s.round}.`); }}>Ra (lưu mốc {s.round})</button>}
          </div>
        </>
      )}
      {top.length > 0 && <p className="small muted">Mùa này: {top.map((x) => `${x.name} ${x.round}`).join(" · ")}</p>}
    </div>
  );
}
