/**
 * Bán / ký gửi một món (dùng trong popup thông tin vật phẩm).
 *  - Bán cho chợ: ~40% giá gốc × giá hôm nay, giới hạn số lượng mỗi ngày.
 *  - Ký gửi đấu giá (đồ giá trị cao, Cổ nhị chuyển, Cổ phương): người chơi chọn giá sàn 60–150% giá trị.
 */
import { useState } from "react";
import type { GuInstance, Progress } from "../../game/types";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import {
  CONSIGN_FEE, CONSIGN_LIST_FEE, CONSIGN_MAX, CONSIGN_MAX_RESERVE, CONSIGN_MIN, consign, consignValue, consignable,
  guSellable, sellGood, sellLeftToday, sellPrice,
} from "../../game/trade";
import { defOf } from "../../game/guSystem";

type Kind = "item" | "mat" | "gu" | "recipe";

export default function SellPanel({ p, kind, id }: { p: Progress; kind: Kind; id: string }) {
  const have = kind === "item" ? p.items[id] ?? 0 : kind === "mat" ? p.materials[id] ?? 0 : 0;
  const gus = kind === "gu" ? p.gu.filter((g) => g.defId === id) : [];
  const knows = kind === "recipe" && (p.knownRecipes ?? []).includes(id);
  if (!have && !gus.length && !knows) return null;
  const left = kind === "recipe" ? 0 : sellLeftToday(p, kind, id);
  const canConsign = consignable(kind, id);
  const slotsFull = (p.trade.listings ?? []).length >= CONSIGN_MAX;

  return (
    <div className="sell-panel">
      <h4 className="help-sub">Bán</h4>
      {kind === "gu" ? (
        <ul className="sell-gu">
          {gus.map((g) => <GuSellRow key={g.uid} p={p} g={g} left={left} canConsign={canConsign && !slotsFull} />)}
        </ul>
      ) : kind === "recipe" ? (
        <ConsignBox p={p} kind={kind} id={id} qty={1} disabled={slotsFull} />
      ) : (
        <StackSell p={p} kind={kind} id={id} have={have} left={left} canConsign={canConsign && !slotsFull} />
      )}
      {slotsFull && canConsign && <p className="small muted">Đã ký gửi đủ {CONSIGN_MAX} món — chờ phiên kết thúc.</p>}
    </div>
  );
}

function StackSell({ p, kind, id, have, left, canConsign }: { p: Progress; kind: "item" | "mat"; id: string; have: number; left: number; canConsign: boolean }) {
  const [qty, setQty] = useState(1);
  const max = Math.max(1, Math.min(have, left || have));
  const q = Math.min(qty, max);
  const price = sellPrice(kind, id);
  return (
    <>
      <div className="sell-row">
        <div className="qty">
          <button className="btn btn-sm" onClick={() => setQty(Math.max(1, q - 1))} aria-label="Bớt">−</button>
          <b>{q}</b>
          <button className="btn btn-sm" onClick={() => setQty(Math.min(max, q + 1))} aria-label="Thêm">+</button>
          <button className="btn btn-sm" onClick={() => setQty(max)}>Tối đa</button>
        </div>
        <button className="btn btn-primary" disabled={left <= 0 || price <= 0} onClick={() => updateProgress((_c, pp) => sellGood(pp, kind, id, q))}>
          {price > 0 ? `Bán cho chợ ◆${price * q}` : "Chợ không thu"}
        </button>
      </div>
      <p className="small muted">{price > 0 ? `◆${price}/món theo giá hôm nay · chợ còn thu ${left} món loại này trong hôm nay.` : "Hàng quá rẻ, chợ không thu mua."}</p>
      {canConsign && <ConsignBox p={p} kind={kind} id={id} qty={q} />}
    </>
  );
}

function GuSellRow({ p, g, left, canConsign }: { p: Progress; g: GuInstance; left: number; canConsign: boolean }) {
  const [open, setOpen] = useState(false);
  const ok = guSellable(p, g);
  const why = g.vital ? "Bản mệnh Cổ — không bán được" : !ok ? "Đang luyện hóa" : "";
  return (
    <li>
      <div className="sell-row">
        <span className="small">{g.refined ? `Độ bền ${Math.round(g.durability)}%` : "Chưa luyện hóa"}{g.vital && " · Bản mệnh"}</span>
        {why ? <small className="muted">{why}</small> : (
          <span className="row-gap">
            <button className="btn btn-sm btn-primary" disabled={left <= 0}
              onClick={() => updateProgress((_c, pp) => sellGood(pp, "gu", g.defId, 1, g.uid))}>Bán ◆{sellPrice("gu", g.defId, Date.now(), g)}</button>
            {canConsign && <button className="btn btn-sm" onClick={() => setOpen(!open)}>Ký gửi</button>}
          </span>
        )}
      </div>
      {open && ok && <ConsignBox p={p} kind="gu" id={defOf(g).id} qty={1} gu={g} />}
    </li>
  );
}

function ConsignBox({ p, kind, id, qty, gu, disabled }: { p: Progress; kind: Kind; id: string; qty: number; gu?: GuInstance; disabled?: boolean }) {
  const value = consignValue(kind, id, qty, gu);
  const [pct, setPct] = useState(100);
  const reserve = Math.round((value * pct) / 100);
  const fee = Math.max(1, Math.round(value * CONSIGN_LIST_FEE));
  return (
    <div className="consign-box">
      <div className="row-between">
        <b className="small">Ký gửi đấu giá</b>
        <small className="muted">giá trị ~◆{value}</small>
      </div>
      <label className="small consign-range">
        Giá sàn ◆{reserve} ({pct}%)
        <input type="range" min={CONSIGN_MIN * 100} max={CONSIGN_MAX_RESERVE * 100} step={5} value={pct} onChange={(e) => setPct(+e.target.value)} />
      </label>
      <p className="small muted">
        Bán ở phiên đấu giá kế tiếp nếu có khách trả từ giá sàn trở lên (phí sàn {CONSIGN_FEE * 100}%). Không bán được thì trả lại túi.
        Phí ký gửi ◆{fee}, không hoàn. Sàn càng cao càng khó bán.
      </p>
      <button className="btn btn-block" disabled={disabled || p.nguyenThach < fee}
        onClick={() => confirmSpend(fee, "Phí ký gửi đấu giá (không hoàn)", () => updateProgress((_c, pp) => consign(pp, kind, id, qty, reserve, gu?.uid)))}>
        Ký gửi{qty > 1 ? ` ×${qty}` : ""} · giá sàn ◆{reserve}
      </button>
    </div>
  );
}
