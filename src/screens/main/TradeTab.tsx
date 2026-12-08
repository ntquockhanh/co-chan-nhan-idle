import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { nav, updateProgress, type TradeSub } from "../../game/gameStore";
import { useStore } from "../../game/store";
import {
  AUCTION_SESSION_MS, CARAVAN_STAY_MS, MARKET_ROTATE_MS, RARITY_LABEL, auctionLots, auctionSession, buyGood, caravanGoods,
  caravanState, dailyFactor, goodName, leftOf, marketFixed, marketRotating, minBid, npcBid, placeBid, type Good, type Lot,
} from "../../game/trade";
import { areaOfFaction } from "../../data/localAreas";
import { GU_GAME } from "../../data/guGame";
import { RANK_NAMES } from "../../data/gu";
import { formatDuration } from "../../game/progression";
import { itemHelp } from "../../game/gameStore";
import { CONSIGN_MAX, cancelListing, sellGood, sellLeftToday, sellPrice } from "../../game/trade";
import { ITEMS } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { marketPenalty } from "../../game/tidePenalty";

const SUBS: { id: TradeSub; label: string }[] = [
  { id: "cho", label: "Chợ" },
  { id: "thuong-doan", label: "Thương đoàn" },
  { id: "dau-gia", label: "Đấu giá" },
];
const secs = (ms: number) => formatDuration(Math.max(0, Math.round(ms / 1000)));

export default function TradeTab({ c, p }: { c: Character; p: Progress }) {
  const [sub, setSub] = useState<TradeSub>("cho");
  const go = useStore(nav);
  useEffect(() => { if (go?.trade) setSub(go.trade); }, [go]);
  const car = caravanState();

  return (
    <div className="tab-content">
      <div className="seg" role="tablist" aria-label="Giao dịch">
        {SUBS.map((s) => (
          <button key={s.id} role="tab" aria-selected={sub === s.id} className={sub === s.id ? "on" : ""} onClick={() => setSub(s.id)}>
            {s.label}
            {s.id === "thuong-doan" && car.here && <span className="seg-dot" />}
            {s.id === "dau-gia" && Object.keys(p.trade.bids).length > 0 && <span className="seg-dot" />}
          </button>
        ))}
      </div>
      <p className="small muted" style={{ textAlign: "right" }}>Đang có <b>{Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</b> nguyên thạch</p>
      {sub === "cho" && <Market c={c} p={p} />}
      {sub === "thuong-doan" && <Caravan p={p} />}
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
  return (
    <div className={`shop-row ${sold ? "sold" : ""}`}>
      <span className="shop-name">
        <b>{goodName(g.kind, g.id)}</b>{g.qty > 1 && ` ×${g.qty}`}
        <small className="muted">
          {" "}{g.kind === "gu" ? `${RANK_NAMES[GU_GAME[g.id].rank]} · ` : ""}{RARITY_LABEL[g.rarity]}
          {g.stock != null && ` · còn ${Math.max(0, left)}`}
        </small>
      </span>
      <span className="row-gap">
        <span className="price">◆{g.price}{trend && priceTrend(g.id)}</span>
        {sold ? <span className="small muted">Hết hàng</span> : owned ? <span className="small muted">Đã biết</span> : (
          <>
            <button className="btn btn-sm" disabled={p.nguyenThach < g.price} onClick={() => updateProgress((_c, pp) => buyGood(pp, g, 1))}>Mua</button>
            {multi && left >= 10 && <button className="btn btn-sm" disabled={p.nguyenThach < g.price * 10} onClick={() => updateProgress((_c, pp) => buyGood(pp, g, 10))}>×10</button>}
          </>
        )}
      </span>
    </div>
  );
}

function Market({ c, p }: { c: Character; p: Progress }) {
  const city = p.areaKey === "thuong-doi";
  const area = city ? { ...areaOfFaction(c.factionId), name: "thành Thương gia" } : areaOfFaction(c.factionId);
  const fixed = marketFixed(c, Date.now(), p.areaKey);
  const rot = marketRotating();
  const nextRot = MARKET_ROTATE_MS - (Date.now() % MARKET_ROTATE_MS);
  const groups: [string, Good[]][] = [
    ["Thức ăn & rượu", fixed.filter((g) => g.kind === "item")],
    ["Vật liệu thông dụng", fixed.filter((g) => g.kind === "mat")],
    ["Cổ trùng", fixed.filter((g) => g.kind === "gu")],
  ];
  return (
    <>
      <div className="card">
        <div className="row-between"><h4>Quầy luân phiên</h4><span className="small muted">đổi sau {secs(nextRot)}</span></div>
        <p className="small muted">Vài món khó tìm, số lượng có hạn, đổi mỗi 5 phút.</p>
        <div className="shop-list">{rot.map((g) => <GoodRow key={g.key} g={g} p={p} />)}</div>
      </div>
      <SellToMarket p={p} />
      <div className="card">
        <h4>Chợ {area.name}</h4>
        <p className="small muted">Hàng dễ tìm, bán không giới hạn. Giá dao động theo ngày (▲ đắt hơn · ▼ rẻ hơn thường).</p>
        {groups.map(([title, list]) => list.length > 0 && (
          <div key={title}>
            <div className="shop-group">{title}</div>
            <div className="shop-list">{list.map((g) => <GoodRow key={g.key} g={g} p={p} multi={g.kind !== "gu"} trend />)}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function Caravan({ p }: { p: Progress }) {
  const st = caravanState();
  const { name, goods } = caravanGoods();
  const now = Date.now();
  if (!st.here) {
    return (
      <div className="card center caravan-away">
        <div className="caravan-glyph" aria-hidden="true">◈</div>
        <h4>Thương đoàn chưa tới</h4>
        <p className="muted">Đoàn buôn sẽ ghé sau <b>{secs(st.nextAt - now)}</b> và ở lại {Math.round(CARAVAN_STAY_MS / 60000)} phút.</p>
        <p className="small muted">Mang hàng từ thông dụng tới hiếm: rượu quý, vật liệu thú, Cổ trùng ít gặp.</p>
      </div>
    );
  }
  return (
    <div className="card">
      <div className="row-between"><h4>{name}</h4><span className="small muted">rời đi sau {secs(st.leavesAt - now)}</span></div>
      <p className="small muted">Hàng mỗi chuyến một khác, số lượng có hạn.</p>
      <div className="shop-list">{goods.map((g) => <GoodRow key={g.key} g={g} p={p} />)}</div>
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
      <div className="card">
        <div className="row-between"><h4>Phiên đấu giá</h4><span className="small muted">kết thúc sau {secs(endsIn)}</span></div>
        <p className="small muted">
          Vật phẩm hiếm tới cực hiếm: vật liệu quý, Cổ trùng, Cổ phương. Đặt giá sẽ giữ cọc nguyên thạch; thua thì hoàn lại khi phiên kết thúc.
          Mỗi phiên {Math.round(AUCTION_SESSION_MS / 60000)} phút.
        </p>
      </div>
      {lots.map((l) => <LotCard key={l.key} lot={l} p={p} now={now} />)}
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
  return (
    <div className={`card lot rarity-${lot.rarity}`}>
      <div className="row-between">
        <div>
          <small className="lot-rarity">{RARITY_LABEL[lot.rarity]}</small>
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
          onClick={() => updateProgress((_c, pp) => placeBid(pp, lot, amount))}>
          Đặt giá
        </button>
      </div>
      <small className="muted">Tối thiểu ◆{min}{mine ? ` · trừ thêm ◆${Math.max(0, need)}` : ""}</small>
    </div>
  );
}

/** Bán nhanh đồ trong túi cho chợ (Cổ trùng bán qua popup Cổ để chọn đúng con) */
function SellToMarket({ p }: { p: Progress }) {
  const [open, setOpen] = useState(false);
  const rows: ["item" | "mat", string, number][] = [
    ...Object.entries(p.items).filter(([, n]) => n > 0).map(([id, n]) => ["item", id, n] as ["item", string, number]),
    ...Object.entries(p.materials).filter(([, n]) => n > 0).map(([id, n]) => ["mat", id, n] as ["mat", string, number]),
  ];
  return (
    <div className="card">
      <div className="row-between">
        <h4>Bán cho chợ</h4>
        <button className="btn btn-sm" onClick={() => setOpen(!open)}>{open ? "Thu gọn" : `Xem túi (${rows.length})`}</button>
      </div>
      <p className="small muted">Chợ thu mua khoảng 40% giá gốc theo giá hôm nay, mỗi loại có hạn mức mỗi ngày. Đồ quý nên ký gửi đấu giá (bấm vào món đồ). Cổ trùng bán trong popup Cổ.</p>
      {open && (rows.length === 0 ? <p className="small muted">Túi trống.</p> : (
        <div className="shop-list">
          {rows.map(([kind, id, n]) => {
            const price = sellPrice(kind, id);
            const left = sellLeftToday(p, kind, id);
            return (
              <div key={kind + id} className="shop-row">
                <button type="button" className="item-link shop-name" onClick={() => itemHelp.set({ kind, id })}>
                  {kind === "item" ? ITEMS[id]?.name ?? id : lootName(id)} <small className="muted">×{n}</small>
                </button>
                <span className="small muted">{price > 0 ? `◆${price}` : "không thu"}</span>
                <span className="row-gap">
                  <button className="btn btn-sm" disabled={!left || price <= 0} onClick={() => updateProgress((_c, pp) => sellGood(pp, kind, id, 1))}>Bán 1</button>
                  <button className="btn btn-sm" disabled={!left || n < 2 || price <= 0} onClick={() => updateProgress((_c, pp) => sellGood(pp, kind, id, n))}>Hết</button>
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Món đang ký gửi của ta */
function MyListings({ p, now }: { p: Progress; now: number }) {
  const ls = p.trade.listings ?? [];
  return (
    <div className="card">
      <div className="row-between"><h4>Hàng ký gửi của ta</h4><span className="small muted">{ls.length}/{CONSIGN_MAX}</span></div>
      {ls.length === 0 ? (
        <p className="small muted">Chưa ký gửi gì. Bấm vào một món quý trong Túi (tab Nhân vật) hoặc một con Cổ để ký gửi lên sàn.</p>
      ) : ls.map((l) => (
        <div key={l.uid} className="shop-row">
          <span className="shop-name">{goodName(l.kind, l.id)}{l.qty > 1 ? ` ×${l.qty}` : ""}</span>
          <span className="small muted">sàn ◆{l.reserve} · chốt sau {secs(l.endsAt - now)}</span>
          <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => cancelListing(pp, l.uid))}>Rút</button>
        </div>
      ))}
    </div>
  );
}
