import { useEffect, useState } from "react";
import { trueClaimText, useTrueClaim } from "./useTrueClaim";
import { FirstScene, HelpTip, Stat } from "./Help";
import PillarStatus from "./PillarStatus";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore } from "../../game/worldStore";
import { CAU_DAM_RANGE, DOG_BREEDS, FORMATIONS, KING_NAME, KV_ENTRIES_PER_DAY, KV_STAMINA, NO_KHUYEN_CAP, type Formation } from "../../data/khuyenVuong";
import {
  dogCap, dogCount, kingSlots, kvBoard, kvCanExit, kvClock, kvCommand, kvEnter, kvEnterBlock, kvExit, kvFight, kvMorale, kvMustLeave, kvOffers, kvReport,
  type KvBoard, type KvFight, type KvOffer,
} from "../../game/khuyenVuong";

const rewardText = (o: KvOffer) => o.reward.kind === "no-khuyen" ? `Nô Khuyển Cổ ${o.reward.rank} chuyển ×${o.reward.n}`
  : o.reward.kind === "cau-dam" ? `Cẩu Đảm Cổ ${o.reward.rank} chuyển` : `${o.reward.n} nguyên thạch`;
const lostText = (f: KvFight) => Object.entries(f.lost).filter(([, n]) => n).map(([b, n]) => `${n} ${DOG_BREEDS[b as keyof typeof DOG_BREEDS].name}`).join(", ") || "không mất con nào";

/** Truyền thừa Tam Vương — cột vàng Khuyển Vương (ở Tam Xoa sơn) */
export default function KhuyenVuongCard({ c, p }: { c: Character; p: Progress }) {
  const [form, setForm] = useState<Formation>("giu");
  const [msg, setMsg] = useState("");
  const [board, setBoard] = useState<KvBoard | null>(null);
  const s = p.khuyenVuong;
  const clock = kvClock();
  const here = p.areaKey === "tam-xoa";
  // đợt đóng mà còn ở trong: thiên lực đưa ra ở mốc đã lưu
  useEffect(() => { if (kvMustLeave(s)) updateProgress((_c, pp) => kvExit(pp)); }, [s]);
  useTrueClaim(c, p, "khuyen", s.season ?? clock.season, setMsg);
  useEffect(() => { if (!here) return; void worldStore().then((st) => kvBoard(st, clock.season)).then(setBoard).catch(() => {}); }, [here, clock.season, s.best]);
  if (!here && !s.inside) return null;

  const block = kvEnterBlock(p);
  const offers = s.inside ? kvOffers(s, s.round + 1) : [];
  const total = dogCount(s);
  const fight = (pick: number) => {
    let f: KvFight | null = null, round = 0;
    updateProgress((_cc, pp) => { const r = kvFight(pp, pick, form); f = r.fight; round = r.progress.khuyenVuong.round; return r.progress; });
    const ff = f as KvFight | null;
    if (!ff) return;
    if (ff.win) {
      setMsg(`Thắng vòng ${round}: mất ${lostText(ff)}; nô dịch thêm ${ff.captured} con${ff.capturedKing ? " và một thú vương" : ""}${ff.reward ? ` · nhận ${ff.reward.kind === "no-khuyen" ? `Nô Khuyển Cổ ${ff.reward.rank} chuyển ×${ff.reward.n}` : ff.reward.kind === "cau-dam" ? `Cẩu Đảm Cổ ${ff.reward.rank} chuyển` : "nguyên thạch"}` : ""}.`);
      void worldStore().then((st) => kvReport(st, clock.season, playerTag(c.name), c.name, round)).catch(() => {});
    } else setMsg(`Thua — cả bầy chó tan tác, bị đẩy khỏi truyền thừa. Lần sau phải làm lại từ vòng 1 (Cổ đã nhận vẫn giữ).`);
  };
  const top = board ? Object.values(board.best).sort((a, b) => b.round - a.round).slice(0, 5) : [];
  const capText = Object.entries(NO_KHUYEN_CAP).slice(0, Math.min(5, p.rank)).map(([r, v]) => `${r} chuyển ${v.dogs} con${v.king ? ` + ${KING_NAME[v.king]}` : ""}`).join(", ");
  const nk = Object.entries(s.noKhuyen).filter(([, n]) => n).map(([r, n]) => `${r} chuyển ×${n}${Number(r) > p.rank ? " (chưa dùng được)" : ""}`).join(", ");

  return (
    <div className="card">
      <FirstScene c={c} p={p} id="tam-vuong" />
      <h4>Cột vàng · Khuyển Vương <HelpTip id="kv" vars={{ cap: capText }} /></h4>
      {trueClaimText(p, "khuyen") && <p className="small">{trueClaimText(p, "khuyen")}</p>}
      <PillarStatus s={s} clock={clock} stamina={KV_STAMINA} perDay={KV_ENTRIES_PER_DAY} owner={board?.claimedBy?.name} />
      <p className="small">Bầy chó {total}/{dogCap(p, s)}: {Object.entries(s.dogs).filter(([, n]) => n).map(([b, n]) => `${DOG_BREEDS[b as keyof typeof DOG_BREEDS].name} ${n}`).join(", ") || "chưa có"}
        {s.kings.length > 0 && <> · thú vương: {s.kings.map((k) => `${DOG_BREEDS[k.breed].name} ${KING_NAME[k.tier]}`).join(", ")} ({s.kings.length}/{kingSlots(p, s).length} ô)</>}</p>
      <div className="chip-row">
        <Stat icon="mind" label="Sĩ khí">{Math.round(kvMorale(p, s) * 100)}%</Stat>
        <Stat icon="flag" label="Chỉ huy (theo cảnh giới Nô đạo)">×{kvCommand(p).toFixed(1)}</Stat>
        {s.cauDam ? <Stat icon="shield" label={`Cẩu Đảm Cổ ${s.cauDam} chuyển — xóa sợ cho ${CAU_DAM_RANGE[s.cauDam]} con`}>{CAU_DAM_RANGE[s.cauDam]} con</Stat> : null}
      </div>
      {nk && <p className="small muted">Nô Khuyển Cổ: {nk}</p>}
      {msg && <p className="small">{msg}</p>}
      {!s.inside ? (
        <>
          <button className="btn btn-primary" disabled={!!block} onClick={() => { updateProgress((_c, pp) => kvEnter(pp)); setMsg(""); }}>
            Vào cột vàng{s.checkpoint ? ` (tiếp từ vòng ${s.checkpoint + 1})` : ""}
          </button>
          {block && <p className="small muted">{block}</p>}
        </>
      ) : (
        <>
          <div className="row-gap" role="radiogroup" aria-label="Đội hình">
            {(Object.keys(FORMATIONS) as Formation[]).map((f) => (
              <button key={f} className={`btn btn-sm ${form === f ? "btn-primary" : ""}`} aria-pressed={form === f} onClick={() => setForm(f)} title={FORMATIONS[f].desc}>{FORMATIONS[f].name}</button>
            ))}
          </div>
          <p className="small muted">{FORMATIONS[form].desc}</p>
          <p className="small">Vòng {s.round + 1} — chọn một bầy:</p>
          <ul className="inh-list">
            {offers.map((o, i) => (
              <li key={i} className="inh-item">
                <span className="small"><b>{o.count} {DOG_BREEDS[o.breed].name}</b>{o.king ? ` + ${KING_NAME[o.king]}` : ""}<br />
                  <span className="muted">{DOG_BREEDS[o.breed].note} Thưởng: {rewardText(o)}.</span></span>
                <button className="btn btn-sm" disabled={total === 0 && s.kings.length === 0} onClick={() => fight(i)}>Đánh</button>
              </li>
            ))}
          </ul>
          {kvCanExit(s) && <button className="btn" onClick={() => { updateProgress((_c, pp) => kvExit(pp)); setMsg(`Rời truyền thừa, lưu mốc vòng ${s.round}.`); }}>Ra (lưu mốc {s.round})</button>}
        </>
      )}
      {top.length > 0 && <p className="small muted">Mùa này: {top.map((x) => `${x.name} ${x.round}`).join(" · ")}</p>}
    </div>
  );
}
