import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { GU_GAME } from "../../data/guGame";
import { RANK_NAMES } from "../../data/gu";
import { ESSENCE_COLORS } from "../../data/realms";
import { guArtSrcs } from "../../data/art";
import { WEEK_MS } from "../../data/clanVault";
import { ELDER_RANK, SECRET_PASS_COST, SECRET_PASS_MS, SPRING_DAILY_S, SPRING_MULT } from "../../data/secretGround";
import { weekKey } from "../../game/clanVault";
import { buyPass, caveGu, copyRecipe, libraryOpen, libraryRecipes, recipeCost, recipeKnown, takeFromCave, viewRank } from "../../game/secretGround";
import { enterSpring, leaveSpring, springActive, springLeft } from "../../game/spring";
import { setActivity } from "../../game/progression";
import { updateProgress } from "../../game/gameStore";
import CodexArt from "./CodexArt";
import GoodThumb from "./GoodThumb";
import { Countdown, HelpTip, Stat, fmtLeft } from "./Help";
import { UiIcon } from "../../art/uiIcons";

/**
 * Bí địa gia tộc: Hầm Cổ (lệnh bài), Tàng phương thất (chép Cổ phương), Nguyên tuyền (trưởng lão tu luyện).
 * Nguyên tác và số liệu: data/secretGround.ts.
 */
type Zone = "ham" | "phuong" | "tuyen";

export default function SecretGround({ c, p }: { c: Character; p: Progress }) {
  const [zone, setZone] = useState<Zone>(p.clan.tokens > 0 ? "ham" : "phuong");
  const zones: [Zone, string, boolean][] = [
    ["ham", "Hầm Cổ", p.clan.tokens > 0],
    ["phuong", "Tàng phương", libraryOpen(p)],
    ["tuyen", "Nguyên tuyền", p.rank >= ELDER_RANK],
  ];
  return (
    <div className="tab-content">
      <div className="card span-all">
        <h4>Bí địa <HelpTip id="bi-dia" /></h4>
        <div className="chip-row">
          <Stat icon="flag" label="Lệnh bài đặc cách">lệnh bài {p.clan.tokens}</Stat>
          <Stat icon="reward" label="Cống hiến">{p.clan.contrib}</Stat>
          {p.rank >= ELDER_RANK && <Stat icon="peak" label="Trưởng lão (từ tam chuyển)" tone="ok">trưởng lão</Stat>}
        </div>
      </div>
      <div className="segmented span-all" role="group" aria-label="Bí địa">
        {zones.map(([id, label, open]) => (
          <button key={id} className={zone === id ? "on" : ""} aria-pressed={zone === id} onClick={() => setZone(id)}>
            {!open && <UiIcon name="lock" />}{label}
          </button>
        ))}
      </div>
      {zone === "ham" ? <Cave p={p} /> : zone === "phuong" ? <Library c={c} p={p} /> : <Spring p={p} />}
    </div>
  );
}

/** Hầm Cổ: mỗi lệnh bài chọn một Cổ trong số Cổ bày tuần này */
function Cave({ p }: { p: Progress }) {
  const now = Date.now();
  // chưa có lệnh bài thì không xuống được, cũng không biết trong hầm có Cổ gì
  if (p.clan.tokens < 1) return (
    <div className="card center vault-locked span-all">
      <span className="vault-lock" aria-hidden="true"><UiIcon name="lock" /></span>
      <p className="small">Cửa hầm đóng. Có lệnh bài đặc cách mới được xuống chọn Cổ.</p>
    </div>
  );
  const list = caveGu(p, now);
  return (
    <div className="card span-all">
      <Countdown to={(weekKey(now) + 1) * WEEK_MS} label="Hầm đổi Cổ sau" prefix="đổi Cổ sau" />
      {p.rank < ELDER_RANK && <p className="small muted">Từ tam chuyển hầm bày thêm Cổ tứ chuyển.</p>}
      <div className="academy-list">
        {list.map((id) => {
          const d = GU_GAME[id];
          return (
            <div key={id} className="faction-card academy-card">
              <div className="academy-top">
                <div className="gu-mini-art"><CodexArt src={guArtSrcs(id)} alt={d.name} glyph={d.name.split(" ")[0]} color={ESSENCE_COLORS[d.rank - 1]} /></div>
                <div><b>{d.name}</b> <small className="muted">{RANK_NAMES[d.rank]}</small><p className="small academy-trait">{d.desc}</p></div>
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => updateProgress((_c, pp) => takeFromCave(pp, id))}>Chọn · dùng 1 lệnh bài</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Tàng phương thất: chép Cổ phương (nhất, nhị chuyển trả phí vào; trưởng lão vào tự do) */
function Library({ c, p }: { c: Character; p: Progress }) {
  const open = libraryOpen(p);
  if (!open) return (
    <div className="card center vault-locked span-all">
      <span className="vault-lock" aria-hidden="true"><UiIcon name="lock" /></span>
      <p className="small">Cổ Sư nhất, nhị chuyển phải nộp cống hiến mới được vào xem Cổ phương.</p>
      <button className="btn btn-primary" disabled={p.clan.contrib < SECRET_PASS_COST} onClick={() => updateProgress((_c, pp) => buyPass(pp))}>
        Vào {SECRET_PASS_MS / 60_000} phút · {SECRET_PASS_COST} cống hiến
      </button>
    </div>
  );
  return (
    <div className="card span-all">
      <div className="chip-row">
        {p.rank < ELDER_RANK && <Countdown to={p.secret.passUntil} label="Lượt vào còn" prefix="còn" />}
        <Stat icon="hint" label="Chuyển cao nhất của Cổ phương được xem">tới {RANK_NAMES[viewRank(p)]}</Stat>
      </div>
      {libraryRecipes(c, p).map((r) => {
        const known = recipeKnown(p, r.id);
        const cost = recipeCost(r);
        return (
          <div key={r.id} className={`shop-row ${known ? "sold" : ""}`}>
            <GoodThumb kind="recipe" id={r.id} />
            <span className="shop-name"><b>{r.name}</b><small className="muted"> {RANK_NAMES[r.minRank]}</small></span>
            <span className="row-gap">
              {known ? <span className="small muted">Đã có</span> : <>
                <button className="btn btn-sm" disabled={p.nguyenThach < cost} onClick={() => updateProgress((cc, pp) => copyRecipe(cc, pp, r.id, "stones"))}>◆ {cost}</button>
                <button className="btn btn-sm" disabled={p.clan.contrib < cost} onClick={() => updateProgress((cc, pp) => copyRecipe(cc, pp, r.id, "contrib"))}>{cost} cống hiến</button>
              </>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Nguyên tuyền: trưởng lão ngồi tu luyện, nhanh hơn, giới hạn mỗi ngày */
function Spring({ p }: { p: Progress }) {
  const left = springLeft(p);
  if (p.rank < ELDER_RANK) return (
    <div className="card center vault-locked span-all">
      <span className="vault-lock" aria-hidden="true"><UiIcon name="lock" /></span>
      <p className="small">Chỉ trưởng lão (từ tam chuyển) mới được ngồi tu luyện cạnh nguyên tuyền.</p>
    </div>
  );
  const on = springActive(p);
  return (
    <div className="card center span-all">
      <div className="chip-row">
        <Stat icon="essence" label="Tu luyện nhanh hơn">×{SPRING_MULT}</Stat>
        <Stat icon="clock" label="Còn dùng được hôm nay">còn {fmtLeft(left * 1000)}</Stat>
      </div>
      <div className="bar thin"><div className="bar-fill" style={{ width: `${(left / SPRING_DAILY_S) * 100}%` }} /></div>
      {on
        ? <button className="btn" onClick={() => updateProgress((_c, pp) => leaveSpring(pp))}>Rời nguyên tuyền</button>
        : <button className="btn btn-primary" disabled={left <= 0} onClick={() => updateProgress((_c, pp) => enterSpring(setActivity(pp, "tu-luyen")))}>
            {left > 0 ? "Ngồi tu luyện cạnh nguyên tuyền" : "Hôm nay đã dùng hết"}
          </button>}
    </div>
  );
}
