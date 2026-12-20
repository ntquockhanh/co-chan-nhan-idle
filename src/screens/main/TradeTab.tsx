import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { confirmSpend, itemHelp, pushToast, updateProgress } from "../../game/gameStore";
import {
  AUCTION_SESSION_MS, CARAVAN_STAY_MS, MARKET_ROTATE_MS, auctionLots, auctionSession, buyGood, caravanGoods,
  caravanState, dailyFactor, goodName, leftOf, marketFixed, marketRotating, minBid, npcBid, placeBid, type Good, type Lot,
} from "../../game/trade";
import { areaOfFaction } from "../../data/localAreas";
import { GU_GAME } from "../../data/guGame";
import { RARITY_TIERS, goodRarity, rarityMeta } from "../../data/itemRarity";
import { RANK_NAMES } from "../../data/gu";
import { formatDuration } from "../../game/progression";
import { CONSIGN_MAX, SELL_DAILY_CAP, cancelListing, sellGood, sellLeftToday, sellPrice } from "../../game/trade";
import { ITEMS } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import GoodThumb from "./GoodThumb";
import DoThachCard from "./DoThachCard";
import { marketPenalty } from "../../game/tidePenalty";
import { CARAVAN_SCENE } from "../../data/navMap";

const secs = (ms: number) => formatDuration(Math.max(0, Math.round(ms / 1000)));

/** Một mục buôn bán: Chợ (nơi Giao dịch), Thương đoàn hoặc Đấu giá; mỗi mục là một nơi riêng trên bản đồ */
export default function TradeTab({ sub, c, p }: { sub: "cho" | "thuong-doan" | "dau-gia"; c: Character; p: Progress }) {
  return (
    <div className="tab-content">
      <p className="small muted" style={{ textAlign: "right" }}>Đang có <b>{Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</b> nguyên thạch</p>
      {sub === "cho" && <Market c={c} p={p} />}
      {sub === "thuong-doan" && <Caravan c={c} p={p} />}
      {sub === "dau-gia" && <Auction p={p} />}
    </div>
  );
}

function priceTrend(id: string) {
  const f = dailyFactor(id);
  return f > 1.08 ? <span className="trend up" title="Hôm nay đắt hơn thường">▲</span>
    : f < 0.92 ? <span className="trend down" title="Hôm nay rẻ hơn thường">▼</span> : null;
}

function GoodRow({ g: g0, p, multi = false, trend = false }: { g: Good; p: Progress; multi?: boolean; trend?: boolean }) {
  // làng bị phá: thiếu lương thực / chợ ít hàng → giá cao hơn
  const pm = marketPenalty(p, g0.kind === "item" && ITEMS[g0.id]?.heal != null);
  const g = pm === 1 ? g0 : { ...g0, price: Math.ceil(g0.price * pm) };
  const left = leftOf(p, g);
  const sold = left <= 0;
  const owned = g.kind === "recipe" && p.knownRecipes.includes(g.id) && !p.recipeGaps?.[g.id]?.length;
  const bagCount = g.kind === "item" ? (p.items[g.id] ?? 0) : g.kind === "mat" ? (p.materials[g.id] ?? 0) : g.kind === "gu" ? p.gu.filter((x) => x.defId === g.id).length : 0;
  const doBuy = (times: number) => confirmSpend(g.price * times, `Mua ${goodName(g.kind, g.id)}${times * g.qty > 1 ? ` ×${times * g.qty}` : ""}`, () => {
    let ok = false;
    updateProgress((_c, pp) => {
      const next = buyGood(pp, g, times);
      ok = next !== pp;
      return next;
    });
    if (ok) {
      const totalQty = times * g.qty;
      pushToast(`Đã mua ${goodName(g.kind, g.id)}${totalQty > 1 ? ` ×${totalQty}` : ""} (−◆${(g.price * times).toLocaleString("vi-VN")})`, "buy");
    }
  });
  const tier = Math.max(g.rarity, goodRarity(g.kind, g.id)) as 1 | 2 | 3 | 4 | 5;
  const meta = RARITY_TIERS[tier];
  return (
    <div className={`shop-row rarity-${tier} ${sold ? "sold" : ""}`}>
      <div className="shop-head">
        <GoodThumb kind={g.kind} id={g.id} />
        <span className="shop-name">
          <b>{goodName(g.kind, g.id)}{g.qty > 1 && ` ×${g.qty}`}</b>
          <small className="muted">
            <span className={`rarity-tag rarity-${tier}`}>{meta.essence} · {meta.label}</span>
            {g.kind === "gu" ? ` · ${RANK_NAMES[GU_GAME[g.id].rank]}` : ""}
            {g.stock != null && ` · còn ${Math.max(0, left)}`}
            {bagCount > 0 && ` · có ${bagCount}`}
          </small>
        </span>
      </div>
      <div className="shop-foot">
        <span className="price">◆{g.price}{trend && priceTrend(g.id)}</span>
        <span className="row-gap">
          {sold ? <span className="small muted">Hết hàng</span> : owned ? <span className="small muted">Đã biết</span> : (
            <>
              <button className="btn btn-sm" disabled={p.nguyenThach < g.price} onClick={() => doBuy(1)}>Mua</button>
              {multi && left >= 10 && <button className="btn btn-sm" disabled={p.nguyenThach < g.price * 10} onClick={() => doBuy(10)}>×10</button>}
            </>
          )}
        </span>
      </div>
    </div>
  );
}

function Market({ c, p }: { c: Character; p: Progress }) {
  const [cat, setCat] = useState<"all" | "item" | "mat" | "gu" | "sell">("all");
  const city = p.areaKey === "thuong-doi";
  const area = city ? { ...areaOfFaction(c.factionId), name: "thành Thương gia" } : areaOfFaction(c.factionId);
  const fixed = marketFixed(c, Date.now(), p.areaKey);
  const rot = marketRotating();
  const nextRot = MARKET_ROTATE_MS - (Date.now() % MARKET_ROTATE_MS);
  const groups: ["item" | "mat" | "gu", string, Good[]][] = [
    ["item", "Thức ăn & rượu", fixed.filter((g) => g.kind === "item")],
    ["mat", "Vật liệu", fixed.filter((g) => g.kind === "mat")],
    ["gu", "Cổ trùng", fixed.filter((g) => g.kind === "gu")],
  ];
  const sellRows: ["item" | "mat", string, number][] = [
    ...Object.entries(p.items).filter(([, n]) => n > 0).map(([id, n]) => ["item", id, n] as ["item", string, number]),
    ...Object.entries(p.materials).filter(([, n]) => n > 0).map(([id, n]) => ["mat", id, n] as ["mat", string, number]),
  ];
  const visible = cat === "all" ? groups : groups.filter(([k]) => k === cat);
  return (
    <div className="hall-col span-all">
      <div className="card">
        <div className="row-between" style={{ marginBottom: 6 }}>
          <h4 style={{ margin: 0 }}>Quầy luân phiên</h4>
          <span className="small muted">Vài món khó tìm · đổi sau {secs(nextRot)}</span>
        </div>
        <div className="shop-grid">{rot.map((g) => <GoodRow key={g.key} g={g} p={p} />)}</div>
      </div>

      <div className="card">
        <div className="home-top-bar" style={{ marginBottom: 8 }}>
          <div className="sub-pills">
            <h4 style={{ margin: "0 6px 0 0" }}>Chợ {area.name}</h4>
            <button type="button" className={`sub-pill${cat === "all" ? " on" : ""}`} onClick={() => setCat("all")}>Tất cả</button>
            {groups.map(([k, title, list]) => list.length > 0 && (
              <button key={k} type="button" className={`sub-pill${cat === k ? " on" : ""}`} onClick={() => setCat(k)}>
                {title} <span className="pill-n">{list.length}</span>
              </button>
            ))}
            <button type="button" className={`sub-pill${cat === "sell" ? " on" : ""}`} onClick={() => setCat("sell")}>
              Bán cho chợ <span className="pill-n">{sellRows.length}</span>
            </button>
          </div>
          <span className="small muted">{cat === "sell" ? `Thu mua ~40% giá gốc · mỗi loại bán tối đa ${SELL_DAILY_CAP.mat} món/ngày · đồ quý nên ký gửi đấu giá` : "Giá theo ngày: ▲ đắt · ▼ rẻ"}</span>
        </div>
        {cat === "sell" ? (
          sellRows.length === 0 ? <p className="small muted">Túi trống.</p> : (
            <div className="shop-grid scroll-pane tall">
              {sellRows.map(([kind, id, n]) => {
                const price = sellPrice(kind, id);
                const left = sellLeftToday(p, kind, id);
                const label = kind === "item" ? ITEMS[id]?.name ?? id : lootName(id);
                const doSell = (qty: number) => {
                  const actual = Math.min(qty, n, left);
                  if (actual <= 0 || price <= 0) return;
                  let ok = false;
                  updateProgress((_c, pp) => {
                    const next = sellGood(pp, kind, id, qty);
                    ok = next !== pp;
                    return next;
                  });
                  if (ok) pushToast(`Đã bán ${label} ×${actual} (+◆${(price * actual).toLocaleString("vi-VN")})`, "sell");
                };
                return (
                  <div key={kind + id} className="shop-row">
                    <div className="shop-head">
                      <GoodThumb kind={kind} id={id} />
                      <span className="shop-name">
                        <button type="button" className="item-link shop-title-btn" onClick={() => itemHelp.set({ kind, id })}>
                          {label}
                        </button>
                        <small className="muted">Có ×{n}{left > 0 ? ` · còn bán ${left}` : " · hết lượt"}</small>
                      </span>
                    </div>
                    <div className="shop-foot">
                      <span className="price">{price > 0 ? `◆${price}` : <span className="muted">Không thu</span>}</span>
                      <span className="row-gap">
                        <button className="btn btn-sm" disabled={!left || price <= 0} onClick={() => doSell(1)}>Bán 1</button>
                        <button className="btn btn-sm" disabled={!left || n < 2 || price <= 0} onClick={() => doSell(n)}>{n > left ? `Bán ${left}` : "Hết"}</button>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="scroll-pane tall">
            {visible.map(([k, title, list]) => list.length > 0 && (
              <div key={k} style={{ marginBottom: cat === "all" ? 10 : 0 }}>
                {cat === "all" && <div className="shop-group">{title}</div>}
                <div className="shop-grid">{list.map((g) => <GoodRow key={g.key} g={g} p={p} multi={g.kind !== "gu"} trend />)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Caravan({ c, p }: { c: Character; p: Progress }) {
  const st = caravanState();
  const { name, goods } = caravanGoods();
  const now = Date.now();
  if (!st.here) {
    return (
      <div className="card center caravan-away span-all">
        <img className="caravan-scene" src={CARAVAN_SCENE} alt="" draggable={false} />
        <h4>Thương đoàn chưa tới</h4>
        <p className="muted">Đoàn buôn sẽ ghé sau <b>{secs(st.nextAt - now)}</b> và ở lại {Math.round(CARAVAN_STAY_MS / 60000)} phút.</p>
        <p className="small muted">Mang hàng từ thông dụng tới hiếm: rượu quý, vật liệu thú, Cổ trùng ít gặp.</p>
      </div>
    );
  }
  return (
    <div className="caravan-split span-all">
      <div className="card">
        <div className="caravan-head">
          <img className="caravan-thumb" src={CARAVAN_SCENE} alt="" draggable={false} />
          <div className="caravan-meta">
            <div className="row-between" style={{ gap: 8, flexWrap: "wrap" }}>
              <h4 style={{ margin: 0 }}>{name}</h4>
              <span className="small muted">rời đi sau {secs(st.leavesAt - now)}</span>
            </div>
            <p className="small muted" style={{ margin: "2px 0 0" }}>Hàng mỗi chuyến một khác, số lượng có hạn.</p>
          </div>
        </div>
        <div className="shop-grid scroll-pane tall">{goods.map((g) => <GoodRow key={g.key} g={g} p={p} />)}</div>
      </div>
      <DoThachCard c={c} p={p} />
    </div>
  );
}

function Auction({ p }: { p: Progress }) {
  const now = Date.now();
  const sess = auctionSession(now);
  const lots = auctionLots(sess);
  const endsIn = lots[0].endsAt - now;
  return (
    <>
      <div className="card span-all">
        <div className="row-between"><h4>Phiên đấu giá</h4><span className="small muted">kết thúc sau {secs(endsIn)} · mỗi phiên {Math.round(AUCTION_SESSION_MS / 60000)} phút</span></div>
        <p className="small muted" style={{ margin: "4px 0 0" }}>
          Đặt giá sẽ giữ cọc nguyên thạch; thua thì hoàn lại khi phiên kết thúc.
        </p>
      </div>
      <div className="compact-grid span-all">
        {lots.map((l) => <LotCard key={l.key} lot={l} p={p} now={now} />)}
      </div>
      <MyListings p={p} now={now} />
    </>
  );
}

function LotCard({ lot, p, now }: { lot: Lot; p: Progress; now: number }) {
  const mine = p.trade.bids[lot.key] ?? 0;
  const other = npcBid(lot, mine, now);
  const leading = mine > 0 && mine > other;
  const min = minBid(lot, mine, now);
  const [amount, setAmount] = useState(min);
  useEffect(() => { setAmount((a) => Math.max(a, min)); }, [min]);
  const known = lot.kind === "recipe" && p.knownRecipes.includes(lot.id) && !p.recipeGaps?.[lot.id]?.length;
  const need = amount - mine;
  const tier = Math.max(lot.rarity, goodRarity(lot.kind, lot.id)) as 1 | 2 | 3 | 4 | 5;
  const meta = rarityMeta(lot.kind, lot.id);
  const showMeta = tier > meta.tier ? RARITY_TIERS[tier] : meta;
  return (
    <div className={`card lot rarity-${tier}`}>
      <div className="row-between">
        <GoodThumb kind={lot.kind} id={lot.id} />
        <div className="lot-main">
          <small className={`lot-rarity rarity-tag rarity-${tier}`}>{showMeta.essence} · {showMeta.label}</small>
          <h4 style={{ margin: 0 }}>{goodName(lot.kind, lot.id)}{lot.qty > 1 ? ` ×${lot.qty}` : ""}</h4>
          {lot.kind === "gu" && <small className="muted">{RANK_NAMES[GU_GAME[lot.id].rank]} · cần luyện hóa</small>}
          {known && <small className="muted">Ngươi đã biết Cổ phương này</small>}
        </div>
        <div className="lot-price">
          <small className="muted">Giá cao nhất</small>
          <b>◆{Math.max(other, mine)}</b>
        </div>
      </div>
      <p className={`small ${leading ? "lead" : mine ? "error" : "muted"}`}>
        {leading ? `Ngươi đang dẫn đầu với ◆${mine}.` : mine ? `Đã bị trả giá cao hơn (ngươi: ◆${mine}). Trả thêm để giành lại.` : `Giá khởi điểm ◆${lot.start}.`}
      </p>
      <div className="bid-row">
        <button className="btn btn-sm" onClick={() => setAmount((a) => Math.max(min, a - Math.ceil(min * 0.1)))} aria-label="Giảm giá đặt">−</button>
        <input type="number" inputMode="numeric" min={min} value={amount} onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))} aria-label="Giá đặt" />
        <button className="btn btn-sm" onClick={() => setAmount((a) => a + Math.ceil(min * 0.1))} aria-label="Tăng giá đặt">+</button>
        <button className="btn btn-primary btn-sm" disabled={amount < min || p.nguyenThach < need || known}
          onClick={() => confirmSpend(need, `Đặt giá ◆${amount.toLocaleString("vi-VN")} cho ${goodName(lot.kind, lot.id)} (giữ cọc, thua thì hoàn lại)`, () => {
            let ok = false;
            updateProgress((_c, pp) => { const next = placeBid(pp, lot, amount); ok = next !== pp; return next; });
            if (ok) pushToast(`Đã đặt giá ◆${amount.toLocaleString("vi-VN")} cho ${goodName(lot.kind, lot.id)}`, "buy");
          })}>
          Đặt giá
        </button>
      </div>
      <small className="muted">Tối thiểu ◆{min}{mine ? ` · trừ thêm ◆${Math.max(0, need)}` : ""}</small>
    </div>
  );
}


/** Món đang ký gửi của ta */
function MyListings({ p, now }: { p: Progress; now: number }) {
  const ls = p.trade.listings ?? [];
  return (
    <div className="card span-all">
      <div className="row-between"><h4>Hàng ký gửi của ta</h4><span className="small muted">{ls.length}/{CONSIGN_MAX}</span></div>
      {ls.length === 0 ? (
        <p className="small muted">Chưa ký gửi gì. Bấm vào một món quý trong Túi hoặc một con Cổ để ký gửi lên sàn.</p>
      ) : ls.map((l) => (
        <div key={l.uid} className="shop-row">
          <GoodThumb kind={l.kind} id={l.id} />
          <span className="shop-name">{goodName(l.kind, l.id)}{l.qty > 1 ? ` ×${l.qty}` : ""}</span>
          <span className="small muted">sàn ◆{l.reserve} · chốt sau {secs(l.endsAt - now)}</span>
          <button className="btn btn-sm" onClick={() => {
            updateProgress((_c, pp) => cancelListing(pp, l.uid));
            pushToast(`Đã rút ký gửi ${goodName(l.kind, l.id)}`, "info");
          }}>Rút</button>
        </div>
      ))}
    </div>
  );
}
