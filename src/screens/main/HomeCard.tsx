import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { capacityOf, setActivity } from "../../game/progression";
import { UiIcon } from "../../art/uiIcons";
import { essenceCostMult } from "../../game/vitality";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import {
  HOME_REST_MULT, HOUSE_LEVELS, atHome, atVillage, buyHouse, capacityOfHome, lodgingName, moveGood, moveStones,
  LEAF_COST_RATIO, leafGrass, leafLimit, leavesToday, nurtureLeaf,
  restAtHome, restingAtHome, stashMatsAndStones, storedCount,
} from "../../game/home";
import { goodName } from "../../game/trade";
import { goodRarity } from "../../data/itemRarity";
import {
  FEATURE_LEVEL, FEATURE_NAME, GARDEN_YIELD, RENT_INCOME_MAX_HOURS, RENT_INCOME_PER_HOUR, SECRET_ROOM_CAPACITY,
  collectRent, growHours, harvest, hasFeature, plant, plantable, plotCount, rentIncome,
  FENCE_LEVELS, buildFence, fenceLevel, fenceName,
} from "../../game/home";
import { matchMove, moveCostRatio, practiceMove, PRACTICE_GAIN_MULT } from "../../game/killerMoves";
import { MOVE_BY_ID } from "../../data/killerMoves";
import { GARDEN_ART, GARDEN_BEDS } from "../../data/navMap";
import GoodThumb from "./GoodThumb";
import type { HouseFeature } from "../../game/home";

const hrs = (h: number) => (h >= 1 ? `${Math.round(h * 10) / 10} giờ` : `${Math.round(h * 60)} phút`);

/** Hàng rào, hình nộm, vườn: mỗi phần mở từ công trình tương ứng trên bản đồ nhà */
export function HomePart({ c, p, part }: { c: Character; p: Progress; part: "rao" | "nom" | "vuon" }) {
  const ok = atHome(p);
  const now = Date.now();
  const known = Object.keys(p.moves.known).filter((id) => MOVE_BY_ID[id]);
  const garden = p.home.garden ?? [];
  const seeds = [
    ...Object.entries(p.items).filter(([id, n]) => n > 0 && plantable("item", id)).map(([id]) => ["item", id] as const),
    ...Object.entries(p.materials).filter(([id, n]) => n > 0 && plantable("mat", id)).map(([id]) => ["mat", id] as const),
    ...Object.entries(p.home.items).filter(([id, n]) => n > 0 && plantable("item", id) && !(p.items[id] > 0)).map(([id]) => ["item", id] as const),
    ...Object.entries(p.home.materials).filter(([id, n]) => n > 0 && plantable("mat", id) && !(p.materials[id] > 0)).map(([id]) => ["mat", id] as const),
  ];
  const ripe = garden.filter((x) => x.readyAt <= now).length;
  return <div className="card">
    {!ok && <p className="small error">Đang ở ngoài làng — về làng (dừng thám hiểm) mới dùng được.</p>}
    {part === "rao" && (() => {
      const nx = FENCE_LEVELS[fenceLevel(p)];
      return <>
        <h4>Hàng rào · {fenceName(p)}</h4>
        <p className="small muted">
          Sói tràn vào làng: không rào thì mất vườn và mất 20% đồ cất ngoài mật thất; {FENCE_LEVELS.map((f) => `${f.name.toLowerCase()} giảm tổn thất còn ${Math.round(f.lossMult * 100)}%`).join(", ")}. Sau này còn chống trộm.
        </p>
        {nx && <button className="btn btn-sm" disabled={!ok || p.nguyenThach + p.home.stones < nx.price} onClick={() => confirmSpend(nx.price, `${fenceLevel(p) ? "Gia cố thành" : "Dựng"} ${nx.name} (trừ túi trước, thiếu lấy ở nhà)`, () => updateProgress((_c, pp) => buildFence(pp)))}>
          {fenceLevel(p) ? "Gia cố thành" : "Dựng"} {nx.name} · ◆ {nx.price}
        </button>}
      </>;
    })()}
    {part === "nom" && <>
      <h4>Hình nộm</h4>
      <p className="small muted">Luyện sát chiêu ở nhà: tốn chân nguyên như đánh thật, thuần thục tăng bằng {Math.round(PRACTICE_GAIN_MULT * 100)}% đánh thật, Cổ không hao mòn.</p>
      {known.length === 0 && <p className="small muted">Chưa biết sát chiêu nào.</p>}
      <ul className="home-list">
        {known.map((id) => {
          const def = MOVE_BY_ID[id];
          const parts = matchMove(def, p.gu);
          const prof = p.moves.known[id];
          const cost = parts ? moveCostRatio(def, parts, prof, (r) => essenceCostMult(p, r)) * capacityOf(c, p) : Infinity;
          return (
            <li key={id} className="home-row">
              <span>{def.name} <b>{Math.floor(prof)}%</b></span>
              <button className="btn btn-sm" disabled={!ok || !parts || p.chanNguyen < cost || p.rank < def.minRank}
                onClick={() => updateProgress((cc, pp) => {
                  const pr = matchMove(def, pp.gu);
                  return pr ? practiceMove(pp, id, moveCostRatio(def, pr, pp.moves.known[id], (r) => essenceCostMult(pp, r)) * capacityOf(cc, pp)) : pp;
                })}>
                {parts ? `Luyện · ${Math.round(cost)} chân nguyên` : "Thiếu Cổ"}
              </button>
            </li>
          );
        })}
      </ul>
    </>}
    {part === "vuon" && <>
      <h4>Vườn · {garden.length}/{plotCount(p)} luống</h4>
      <p className="small muted">Gieo 1 cây / vật liệu thảo mộc làm giống, chín thì thu {GARDEN_YIELD[0]}–{GARDEN_YIELD[1]}. Có giếng tưới nên cây mọc nhanh hơn; cây càng quý càng lâu. Không có hàng rào thì sói tràn vào làng sẽ phá sạch vườn.</p>
      {/* cảnh vườn: luống đã gieo hiện cây, luống chưa mở (theo bậc nhà) thì mờ */}
      <div className="garden">
        <img src={GARDEN_ART} alt="" draggable={false} />
        {GARDEN_BEDS.map(([x, y], i) => {
          const g = garden[i];
          return <div key={i} className={`garden-bed${i >= plotCount(p) ? " is-locked" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}>
            {g ? <><GoodThumb kind={g.kind} id={g.id} still /><small>{g.readyAt <= now ? "Đã chín" : `còn ${hrs((g.readyAt - now) / 3600_000)}`}</small></>
              : i >= plotCount(p) ? <UiIcon name="lock" /> : <small>trống</small>}
          </div>;
        })}
      </div>
      <div className="row-gap home-stones">
        <button className="btn btn-sm btn-primary" disabled={!ok || ripe === 0} onClick={() => updateProgress((_c, pp) => harvest(pp))}>Thu hoạch ({ripe})</button>
      </div>
      {garden.length < plotCount(p) && (seeds.length === 0
        ? <p className="small muted">Không có gì để gieo (cần cây cỏ: thảo dược, trúc, nấm, quả, hoa…).</p>
        : <ul className="home-list">
          {seeds.map(([k, id]) => (
            <li key={k + id} className="home-row">
              <span>{goodName(k, id)} <small className="muted">· {hrs(growHours(k, id))}</small></span>
              <button className="btn btn-sm" disabled={!ok} onClick={() => updateProgress((_c, pp) => plant(pp, k, id))}>Gieo</button>
            </li>
          ))}
        </ul>)}
    </>}
  </div>;
}

function Features({ p, ok }: { p: Progress; ok: boolean }) {
  const now = Date.now();
  const locked = (Object.keys(FEATURE_LEVEL) as HouseFeature[]).filter((f) => !hasFeature(p, f));
  const income = rentIncome(p, now);
  return <>
    {hasFeature(p, "mat-that") && <>
      <h4 className="help-sub">Mật thất</h4>
      <p className="small muted">Thêm {SECRET_ROOM_CAPACITY} chỗ cất kín (đã cộng vào sức chứa). Không ảnh hưởng tu luyện hay luyện Cổ.</p>
    </>}
    {hasFeature(p, "cho-thue") && <>
      <h4 className="help-sub">Cho thuê phòng</h4>
      <p className="small muted">Thu ◆ {RENT_INCOME_PER_HOUR}/giờ, dồn tối đa {RENT_INCOME_MAX_HOURS} giờ — nhớ về thu.</p>
      <button className="btn btn-sm btn-primary" disabled={!ok || income <= 0} onClick={() => updateProgress((_c, pp) => collectRent(pp))}>Thu tiền · ◆ {income}</button>
    </>}
    {locked.length > 0 && (
      <p className="small muted">Nâng nhà để mở: {locked.map((f) => `${FEATURE_NAME[f]} (${HOUSE_LEVELS[FEATURE_LEVEL[f] - 1].name})`).join(" · ")}.</p>
    )}
  </>;
}

function Row({ kind, id, n, toHome, disabled }: { kind: "item" | "mat"; id: string; n: number; toHome: boolean; disabled: boolean }) {
  const tier = goodRarity(kind, id);
  return (
    <li className="home-row">
      <span className="home-good"><GoodThumb kind={kind} id={id} /><span><span className={`rarity-name rarity-${tier}`}>{goodName(kind, id)}</span> <b>×{n}</b></span></span>
      <span className="row-gap">
        <button className="btn btn-sm" disabled={disabled} onClick={() => updateProgress((_c, pp) => moveGood(pp, kind, id, 1, toHome))}>{toHome ? "Cất 1" : "Lấy 1"}</button>
        <button className="btn btn-sm" disabled={disabled} onClick={() => updateProgress((_c, pp) => moveGood(pp, kind, id, n, toHome))}>{toHome ? "Cất hết" : "Lấy hết"}</button>
      </span>
    </li>
  );
}

/** Nhà ở: đồ cất ở nhà an toàn khi tử vong lúc thám hiểm; đồ mang theo thì mất sạch */
export default function HomeCard({ c, p }: { c: Character; p: Progress }) {
  const [amt, setAmt] = useState(50);
  const ok = atVillage(c, p); // cất / lấy đồ phải về tới nhà ở sơn trại (người chơi chốt 2026-12-20)
  const lv = p.home.house;
  const nextHouse = HOUSE_LEVELS[lv];
  const funds = p.nguyenThach + p.home.stones;
  const homeItems = Object.entries(p.home.items).filter(([, n]) => n > 0);
  const homeMats = Object.entries(p.home.materials).filter(([, n]) => n > 0);
  const bagItems = Object.entries(p.items).filter(([, n]) => n > 0);
  const bagMats = Object.entries(p.materials).filter(([, n]) => n > 0);
  return (
    <>
      <div className="card span-all">
        <div className="home-top-bar">
          <div>
            <h4 style={{ margin: 0 }}>Nhà ở · {lodgingName(p)}</h4>
            <span className="small muted">Cất ở nhà: ◆ {Math.floor(p.home.stones).toLocaleString("vi-VN")} · đồ {storedCount(p)}/{capacityOfHome(p)}</span>
          </div>
          <div className="row-gap home-stones">
            {restingAtHome(p)
              ? <span className="stat-chip"><UiIcon name="stamina" /> Đang nghỉ ở nhà · ×{HOME_REST_MULT}</span>
              : <button className="btn btn-sm" disabled={!ok} onClick={() => updateProgress((_c, pp) => restAtHome(setActivity(pp, "nghi")))}>
                  <UiIcon name="stamina" /> Nghỉ · ×{HOME_REST_MULT}
                </button>}
            {nextHouse ? (
              <button className="btn btn-sm btn-primary" disabled={!ok || funds < nextHouse.price} onClick={() => confirmSpend(nextHouse.price, `${lv === 0 ? "Mua" : "Nâng"} ${nextHouse.name} (trừ túi trước, thiếu lấy ở nhà)`, () => updateProgress((_c, pp) => buyHouse(pp)))}>
                {lv === 0 ? "Mua" : "Nâng"} {nextHouse.name} · ◆ {nextHouse.price.toLocaleString("vi-VN")} ({nextHouse.capacity} chỗ)
              </button>
            ) : <span className="small muted">Nhà đã bậc cao nhất.</span>}
          </div>
        </div>
        {!ok && <p className="small error" style={{ margin: "6px 0 0" }}>Đang ở ngoài — về tới nhà ở sơn trại mới cất / lấy được.</p>}
        <Features p={p} ok={ok} />
        {leafGrass(p) > 0 && (() => {
          const cost = capacityOf(c, p) * LEAF_COST_RATIO * essenceCostMult(p, 2);
          const left = leafLimit(p) - leavesToday(p);
          return (
            <div className="row-between" style={{ marginTop: 8, gap: 8, flexWrap: "wrap" }}>
              <span className="small muted"><b>Thúc lá sinh cơ</b> · hôm nay còn {left}/{leafLimit(p)} lá</span>
              <button className="btn btn-sm" disabled={!ok || left <= 0 || p.chanNguyen < cost} onClick={() => updateProgress((cc, pp) => nurtureLeaf(pp, capacityOf(cc, pp) * LEAF_COST_RATIO * essenceCostMult(pp, 2)))}>
                Thúc 1 lá · {Math.round(cost)} chân nguyên{cost > capacityOf(c, p) ? " (vượt sức)" : ""}
              </button>
            </div>
          );
        })()}
        <div className="row-gap home-stones" style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed var(--line)" }}>
          <input type="number" min={1} value={amt} onChange={(e) => setAmt(Math.max(1, Number(e.target.value) || 1))} aria-label="Số nguyên thạch" />
          <button className="btn btn-sm" disabled={!ok} onClick={() => updateProgress((_c, pp) => moveStones(pp, amt, true))}>Cất ◆</button>
          <button className="btn btn-sm" disabled={!ok} onClick={() => updateProgress((_c, pp) => moveStones(pp, amt, false))}>Lấy ◆</button>
          <button className="btn btn-sm btn-primary" disabled={!ok} onClick={() => updateProgress((_c, pp) => stashMatsAndStones(pp))}>Cất hết nguyên thạch + vật liệu</button>
          <span className="small muted">Đồ cất ở nhà an toàn khi tử vong; đồ trong túi mất sạch.</span>
        </div>
      </div>

      <div className="hall-split is-even span-all">
        <div className="card">
          <div className="home-inv-head">
            <h4>Trong nhà</h4>
            <span className="small muted">{storedCount(p)}/{capacityOfHome(p)}</span>
          </div>
          {homeItems.length + homeMats.length === 0 ? (
            <p className="small muted">Chưa cất gì.</p>
          ) : (
            <ul className="home-list scroll-pane">
              {homeItems.map(([id, n]) => <Row key={"i" + id} kind="item" id={id} n={n} toHome={false} disabled={!ok} />)}
              {homeMats.map(([id, n]) => <Row key={"m" + id} kind="mat" id={id} n={n} toHome={false} disabled={!ok} />)}
            </ul>
          )}
        </div>
        <div className="card">
          <div className="home-inv-head">
            <h4>Mang theo (túi)</h4>
            <span className="small muted">{bagItems.length + bagMats.length} loại</span>
          </div>
          {bagItems.length + bagMats.length === 0 ? (
            <p className="small muted">Túi trống.</p>
          ) : (
            <ul className="home-list scroll-pane">
              {bagItems.map(([id, n]) => <Row key={"i" + id} kind="item" id={id} n={n} toHome disabled={!ok} />)}
              {bagMats.map(([id, n]) => <Row key={"m" + id} kind="mat" id={id} n={n} toHome disabled={!ok} />)}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
