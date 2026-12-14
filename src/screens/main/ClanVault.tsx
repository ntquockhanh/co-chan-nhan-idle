import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { GU_GAME, ITEMS, VITAL_START_FOOD, academyChoices, isFactionSpecial } from "../../data/guGame";
import { ESSENCE_COLORS } from "../../data/realms";
import { RANK_NAMES } from "../../data/gu";
import { R2_PER_WEEK, TOKEN_PER_CONTRIB, WEEK_MS } from "../../data/clanVault";
import { claimVital } from "../../game/guSystem";
import { caveGu, cheapestCost, exchangeGood, goodLeft, goodName, takeFromCave, vaultAccess, vaultGoods, weekKey } from "../../game/clanVault";
import { goTo, updateProgress } from "../../game/gameStore";
import CodexArt from "./CodexArt";
import GoodThumb from "./GoodThumb";
import { guArtSrcs } from "../../data/art";
import { Countdown, HelpTip, Stat } from "./Help";
import { UiIcon } from "../../art/uiIcons";

/**
 * Kho gia tộc (trang trong Gia tộc), luôn khoá, chỉ vào khi:
 *  - chưa có bản mệnh: chọn một Cổ chiến đấu thưởng (mỗi con một sở trường), nhận kèm thức ăn;
 *  - có lệnh bài đặc cách: xuống hầm Cổ chọn một Cổ tam chuyển;
 *  - đủ cống hiến đổi ít nhất một món ở quầy.
 * Game: người chơi chốt 2026-12-14 (nguyên tác và số liệu: data/clanVault.ts).
 */

// thang so sánh sở trường (0–1) giữa các Cổ chiến đấu nhất chuyển
const MAX = { power: 2.4, cost: 0.14, wear: 3, crit: 0.25 };

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="gu-stat academy-stat">
      <span>{label}</span>
      <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.max(6, Math.min(1, value) * 100)}%` }} /></div>
    </div>
  );
}

function RewardPick({ c }: { c: Character }) {
  const choices = academyChoices(c.factionId);
  const [pick, setPick] = useState(choices[0]);

  return (
    <div className="tab-content">
      <div className="card soft span-all">
        <h4>Kho gia tộc · Cổ thưởng <HelpTip id="ban-menh" /></h4>
        <p className="small">Chọn một con Cổ chiến đấu làm <b>bản mệnh Cổ</b>.</p>
      </div>

      <div className="academy-list span-all">
        {choices.map((id) => {
          const d = GU_GAME[id];
          const cb = d.combat!;
          return (
            <button key={id} className={`faction-card academy-card ${pick === id ? "active" : ""}`} aria-pressed={pick === id} onClick={() => setPick(id)}>
              <div className="academy-top">
                <div className="gu-mini-art">
                  <CodexArt src={guArtSrcs(id)} alt={d.name} glyph={d.name.split(" ")[0]} color={ESSENCE_COLORS[0]} />
                </div>
                <div>
                  <b>{d.name}</b>{isFactionSpecial(c.factionId, id) && <span className="chip">Đặc trưng</span>}
                  <p className="small academy-trait">{cb.trait}</p>
                </div>
              </div>
              <Meter label="Sát thương" value={cb.power / MAX.power} />
              <Meter label="Tiết kiệm" value={1 - (cb.costRatio - 0.04) / (MAX.cost - 0.04)} />
              <Meter label="Độ bền" value={1 - (cb.wear - 0.5) / (MAX.wear - 0.5)} />
              <Meter label="Bạo kích" value={(0.12 + (cb.crit ?? 0)) / (0.12 + MAX.crit)} />
              <small className="muted">Thức ăn: {ITEMS[d.food.item].name}</small>
            </button>
          );
        })}
      </div>

      <div className="sticky-bottom span-all">
        <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => claimVital(pp, pick, choices))}>
          Nhận {GU_GAME[pick].name} · +{VITAL_START_FOOD} {ITEMS[GU_GAME[pick].food.item].name}
        </button>
      </div>
    </div>
  );
}

export default function ClanVault({ c, p }: { c: Character; p: Progress }) {
  const access = vaultAccess(c, p);
  const [tab, setTab] = useState<"quay" | "ham">(p.clan.tokens > 0 ? "ham" : "quay");
  if (access === "thuong") return <RewardPick c={c} />;
  const chips = (
    <div className="chip-row">
      <Stat icon="reward" label="Cống hiến">{p.clan.contrib}</Stat>
      <Stat icon="flag" label="Lệnh bài đặc cách">lệnh bài {p.clan.tokens}</Stat>
      <Stat icon="peak" label={`Mỗi ${TOKEN_PER_CONTRIB} cống hiến tích luỹ được ban một lệnh bài`}>{p.clan.earned % TOKEN_PER_CONTRIB}/{TOKEN_PER_CONTRIB}</Stat>
    </div>
  );
  if (!access) {
    const need = cheapestCost(c, p);
    return (
      <div className="tab-content">
        <div className="card center vault-locked span-all">
          <span className="vault-lock" aria-hidden="true"><UiIcon name="lock" /></span>
          <h4>Kho gia tộc đóng cửa <HelpTip id="kho-gia-toc" /></h4>
          {chips}
          {Number.isFinite(need) && (
            <div className="vault-need">
              <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (p.clan.contrib / need) * 100)}%` }} /></div>
              <small className="muted">còn thiếu {need - p.clan.contrib} cống hiến</small>
            </div>
          )}
          <button className="btn btn-primary" onClick={() => goTo("nhiem-vu")}>Kiếm cống hiến ở Bảng nhiệm vụ</button>
        </div>
      </div>
    );
  }
  return (
    <div className="tab-content">
      <div className="card span-all">
        <h4>Kho gia tộc <HelpTip id="kho-gia-toc" /></h4>
        {chips}
      </div>
      <div className="segmented span-all" role="group" aria-label="Kho gia tộc">
        <button className={tab === "quay" ? "on" : ""} aria-pressed={tab === "quay"} onClick={() => setTab("quay")}>Quầy cống hiến</button>
        <button className={tab === "ham" ? "on" : ""} aria-pressed={tab === "ham"} onClick={() => setTab("ham")}>
          Hầm Cổ{p.clan.tokens > 0 && <><i className="seg-dot" /><span className="sr-only"> — có lệnh bài</span></>}
        </button>
      </div>
      {tab === "quay" ? <Counter c={c} p={p} /> : <Cave p={p} />}
    </div>
  );
}

/** Quầy cống hiến */
function Counter({ c, p }: { c: Character; p: Progress }) {
  const now = Date.now();
  const r2Used = p.clan.bought[`r2:${weekKey(now)}`] ?? 0;
  return (
    <div className="card span-all">
      <p className="small muted">Cổ nhị chuyển: {Math.max(0, R2_PER_WEEK - r2Used)}/{R2_PER_WEEK} con tuần này.</p>
      {vaultGoods(c).map((g) => {
        const left = goodLeft(p, g, now);
        const kind = g.kind === "recipe" ? "recipe" : g.kind;
        return (
          <div key={`${g.kind}:${g.id}`} className={`shop-row ${left < 1 ? "sold" : ""}`}>
            <GoodThumb kind={kind} id={g.id} />
            <span className="shop-name">
              <b>{goodName(g)}</b>
              {g.kind === "gu" && <small className="muted"> {RANK_NAMES[GU_GAME[g.id].rank]}</small>}
            </span>
            <span className="row-gap">
              <span className="price">{g.cost} cống hiến</span>
              {left < 1
                ? <span className="small muted">{g.kind === "recipe" ? "Đã có" : "Hết lượt"}</span>
                : <button className="btn btn-sm" disabled={p.clan.contrib < g.cost} onClick={() => updateProgress((cc, pp) => exchangeGood(cc, pp, g))}>Đổi</button>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Hầm Cổ: mỗi lệnh bài chọn một Cổ tam chuyển trong số Cổ bày tuần này */
function Cave({ p }: { p: Progress }) {
  const now = Date.now();
  const list = caveGu(now);
  return (
    <div className="card span-all">
      <div className="chip-row">
        <Stat icon="flag" label="Lệnh bài đặc cách">{p.clan.tokens} lệnh bài</Stat>
        <Countdown to={(weekKey(now) + 1) * WEEK_MS} label="Hầm đổi Cổ sau" prefix="đổi Cổ sau" />
      </div>
      {p.clan.tokens < 1 && <p className="small muted">Cần lệnh bài đặc cách mới xuống hầm được.</p>}
      <div className="academy-list">
        {list.map((id) => {
          const d = GU_GAME[id];
          return (
            <div key={id} className="faction-card academy-card">
              <div className="academy-top">
                <div className="gu-mini-art"><CodexArt src={guArtSrcs(id)} alt={d.name} glyph={d.name.split(" ")[0]} color={ESSENCE_COLORS[d.rank - 1]} /></div>
                <div><b>{d.name}</b> <small className="muted">{RANK_NAMES[d.rank]}</small><p className="small academy-trait">{d.desc}</p></div>
              </div>
              <button className="btn btn-sm btn-primary" disabled={p.clan.tokens < 1} onClick={() => updateProgress((_c, pp) => takeFromCave(pp, id))}>Chọn · dùng 1 lệnh bài</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
