/**
 * Túi đồ (tab Nhân vật): mọi thứ nhân vật sở hữu trừ Cổ trùng — nguyên thạch, vật phẩm, vật liệu, Cổ phương.
 * Bấm vào một món để xem mô tả + cách tìm. (Sau này: giới hạn sức chứa, tiền trang.)
 */
import { useState } from "react";
import type { Progress } from "../../game/types";
import { itemHelp } from "../../game/gameStore";
import { ITEMS, RECIPES } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { RARITY_TIERS, goodRarity, rarityMeta } from "../../data/itemRarity";
import GoodThumb from "./GoodThumb";

type Seg = "all" | "item" | "mat" | "recipe";
const SEG: [Seg, string][] = [["all", "Tất cả"], ["item", "Vật phẩm"], ["mat", "Vật liệu"], ["recipe", "Cổ phương"]];

export default function BagCard({ p }: { p: Progress }) {
  const [seg, setSeg] = useState<Seg>("all");
  const items = Object.entries(p.items).filter(([, n]) => n > 0).sort((a, b) =>
    goodRarity("item", b[0]) - goodRarity("item", a[0]) || (ITEMS[a[0]]?.name ?? a[0]).localeCompare(ITEMS[b[0]]?.name ?? b[0], "vi")
  );
  const mats = Object.entries(p.materials).filter(([, n]) => n > 0).sort((a, b) =>
    goodRarity("mat", b[0]) - goodRarity("mat", a[0]) || b[1] - a[1]
  );
  const recipes = RECIPES.filter((r) => (p.knownRecipes ?? []).includes(r.id)).sort((a, b) =>
    goodRarity("recipe", b.id) - goodRarity("recipe", a.id)
  );
  const count = items.length + mats.length + recipes.length;
  const show = (s: Seg) => seg === "all" || seg === s;

  return (
    <div className="card bag">
      <div className="row-between">
        <h4>Túi · {count} loại</h4>
        <span className="bag-stones" title="Nguyên thạch">◆ {Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</span>
      </div>
      <div className="seg bag-seg">
        {SEG.map(([id, label]) => (
          <button key={id} className={seg === id ? "on" : ""} onClick={() => setSeg(id)}>{label}</button>
        ))}
      </div>
      <div className="rarity-legend" aria-label="Chú thích màu phẩm cấp theo nguyên tác">
        {([1, 2, 3, 4, 5] as const).map((t) => {
          const m = RARITY_TIERS[t];
          return (
            <span key={t} className={`rarity-pill rarity-${t}`} title={`Bậc ${t} · ${m.essence} (${m.label})`}>
              <i aria-hidden="true" />{m.essence} · {m.label}
            </span>
          );
        })}
      </div>
      <p className="muted small bag-note">Bấm vào một món để xem mô tả và cách tìm thêm.</p>

      {show("item") && items.length > 0 && <>
        {seg === "all" && <h5>Vật phẩm</h5>}
        <div className="inventory">
          {items.map(([id, n]) => {
            const m = rarityMeta("item", id);
            return (
              <button key={id} type="button" className={`inv-item rarity-${m.tier}`} title={`${ITEMS[id]?.name ?? id} · ${m.essence} (${m.label})`} onClick={() => itemHelp.set({ kind: "item", id })}>
                <GoodThumb kind="item" id={id} still />
                <small>{ITEMS[id]?.name ?? id}</small>
                <b>×{n}</b>
              </button>
            );
          })}
        </div>
      </>}

      {show("mat") && mats.length > 0 && <>
        {seg === "all" && <h5>Vật liệu</h5>}
        <div className="inventory">
          {mats.map(([id, n]) => {
            const m = rarityMeta("mat", id);
            return (
              <button key={id} type="button" className={`inv-item mat-item rarity-${m.tier}`} title={`${lootName(id)} · ${m.essence} (${m.label})`} onClick={() => itemHelp.set({ kind: "mat", id })}>
                <GoodThumb kind="mat" id={id} still />
                <small>{lootName(id)}</small>
                <b>×{n}</b>
              </button>
            );
          })}
        </div>
      </>}

      {show("recipe") && recipes.length > 0 && <>
        {seg === "all" && <h5>Cổ phương</h5>}
        <div className="inventory">
          {recipes.map((r) => {
            const m = rarityMeta("recipe", r.id);
            return (
              <button key={r.id} type="button" className={`inv-item recipe-item rarity-${m.tier}`} title={`${r.name} · ${m.essence} (${m.label})`} onClick={() => itemHelp.set({ kind: "recipe", id: r.id })}>
                <GoodThumb kind="recipe" id={r.id} still />
                <small>{r.name}</small>
              </button>
            );
          })}
        </div>
      </>}

      {((seg === "all" && count === 0) || (seg === "item" && !items.length) || (seg === "mat" && !mats.length) || (seg === "recipe" && !recipes.length)) && (
        <p className="muted small">Trống — thám hiểm, làm nhiệm vụ hoặc mua ở tab Giao dịch.</p>
      )}
    </div>
  );
}
