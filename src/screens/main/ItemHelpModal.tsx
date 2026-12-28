import { goTo, itemHelp, game, updateProgress } from "../../game/gameStore";
import { atVillage } from "../../game/home";
import { moveOfBook } from "../../data/killerMoves";
import { readBook } from "../../game/killerMoves";
import { MIX_BOOKS, enterDream, pathOfDream, pathOfInherit, readInheritance, readMixBook, realmName, realmOf } from "../../game/paths";
import { MORTAL_REALM_CAP } from "../../data/pathTraits";
import { PATHS } from "../../data/paths";
import { maxHpOf } from "../../game/vitality";
import { effectText } from "./KillerMovesCard";
import { useStore } from "../../game/store";
import type { ReactNode } from "react";
import { findSources, goodName, type SourceKind } from "../../game/trade";
import { GU_GAME, ITEMS, RECIPES } from "../../data/guGame";
import { LOOT_BY_ID, lootName } from "../../data/exploreLoot";
import { materialById } from "../../data/materials";
import { RANK_NAMES } from "../../data/gu";
import { rarityMeta } from "../../data/itemRarity";
import type { Progress } from "../../game/types";
import SellPanel from "./SellPanel";
import GoodThumb from "./GoodThumb";

const ACTION: Partial<Record<SourceKind, { label: string; go: () => void }>> = {
  "cho": { label: "Tới Chợ", go: () => goTo("giao-dich") },
  "cho-luan-phien": { label: "Tới Chợ", go: () => goTo("giao-dich") },
  "thuong-doan": { label: "Xem Thương đoàn", go: () => goTo("thuong-doan") },
  "dau-gia": { label: "Xem Đấu giá", go: () => goTo("dau-gia") },
  "tham-hiem": { label: "Đi thám hiểm", go: () => goTo("tham-hiem") },
  "nhiem-vu": { label: "Bảng nhiệm vụ", go: () => goTo("nhiem-vu") },
  "hop-luyen": { label: "Hợp luyện", go: () => goTo("co-trung") },
  "hoc-duong": { label: "Tu luyện", go: () => goTo("tu-luyen") },
};
const ICON: Record<SourceKind, string> = {
  "cho": "⚖", "cho-luan-phien": "⟳", "thuong-doan": "◈", "dau-gia": "⚑", "tham-hiem": "⛰", "nhiem-vu": "✎", "cay": "❀", "hop-luyen": "◎", "hoc-duong": "✦",
};

/** Mô tả + số đang có của một món */
function describe(p: Progress, kind: "item" | "mat" | "gu" | "recipe", id: string) {
  if (kind === "item") return { desc: ITEMS[id]?.desc, have: p.items[id] ?? 0 };
  if (kind === "mat") return { desc: materialById(id)?.desc ?? (LOOT_BY_ID[id] ? "Vật liệu thu được khi thám hiểm." : undefined), have: p.materials[id] ?? 0 };
  if (kind === "gu") {
    const d = GU_GAME[id];
    return { desc: d && `${RANK_NAMES[d.rank]} · ${d.desc}`, have: p.gu.filter((g) => g.defId === id).length };
  }
  const r = RECIPES.find((x) => x.id === id);
  const need = r && [
    r.gu.map((g) => GU_GAME[g].name).join(" + "),
    ...Object.entries(r.items).map(([k, n]) => `${ITEMS[k]?.name ?? k} ×${n}`),
    ...Object.entries(r.mats ?? {}).map(([k, n]) => `${lootName(k)} ×${n}`),
    `${r.stones} nguyên thạch`,
  ].join(" · ");
  return { desc: r && `Hợp luyện ra ${GU_GAME[r.result].name}. Cần: ${need}.`, have: (p.knownRecipes ?? []).includes(id) ? 1 : 0 };
}

/** Popup thông tin + "cách tìm": hiện khi chạm vào bất kỳ Cổ / vật phẩm / vật liệu / Cổ phương nào */
export default function ItemHelpModal() {
  const help = useStore(itemHelp);
  const { character: c, progress: p } = useStore(game);
  if (!help || !c || !p) return null;
  const info = describe(p, help.kind, help.id);
  const sources = findSources(c, help.kind, help.id);
  const inVillage = atVillage(c, p);
  const close = () => itemHelp.set(null);
  const book = help.kind === "item" ? moveOfBook(help.id) : undefined;
  const mixN = help.kind === "item" ? MIX_BOOKS[help.id] : undefined;
  const inhPath = help.kind === "item" ? pathOfInherit(help.id) : undefined;
  const dreamPath = help.kind === "item" ? pathOfDream(help.id) : undefined;
  const meta = rarityMeta(help.kind, help.id);
  return (
    <div className="modal-backdrop" onClick={close}>
      <div className={`modal item-help rarity-${meta.tier}`} role="dialog" aria-label={`Cách tìm ${goodName(help.kind, help.id)}`} onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div className="item-help-head">
            <h3>{goodName(help.kind, help.id)}</h3>
            <span className={`rarity-pill rarity-${meta.tier}`}><i aria-hidden="true" />{meta.essence} · {meta.label}</span>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Đóng">✕</button>
        </div>
        <GoodThumb kind={help.kind} id={help.id} big still />
        <p className="small">
          <b>{help.kind === "recipe" ? (info.have ? "Đã sở hữu" : "Chưa sở hữu") : `Đang có: ${info.have}`}</b>
          {info.desc && <span className="muted"> · {info.desc}</span>}
        </p>
        {book && (
          <div className="book-box">
            <p className="small"><b>{book.name}</b> · {effectText(book.effect)}</p>
            <button className="btn btn-primary btn-sm" disabled={info.have < 1 || p.moves.known[book.id] != null}
              onClick={() => { updateProgress((_c, pp) => readBook(pp, help.id)); close(); }}>
              {p.moves.known[book.id] != null ? "Đã học" : info.have < 1 ? "Chưa có chiêu thư" : "Đọc và học"}
            </button>
          </div>
        )}
        {(inhPath || dreamPath) && (
          <div className="book-box">
            <p className="small">{PATHS[(inhPath ?? dreamPath)!].name}: hiện {realmName(realmOf(p, (inhPath ?? dreamPath)!))}{dreamPath ? " · nhập mộng 50% thành, thất bại thì trọng thương" : ""}.</p>
            <button className="btn btn-primary btn-sm" disabled={info.have < 1 || realmOf(p, (inhPath ?? dreamPath)!) >= MORTAL_REALM_CAP || (!!dreamPath && p.injured)}
              onClick={() => {
                if (inhPath) updateProgress((_c, pp) => readInheritance(pp, help.id));
                else updateProgress((_c, pp) => enterDream(pp, help.id, maxHpOf(pp)).progress);
                close();
              }}>
              {realmOf(p, (inhPath ?? dreamPath)!) >= MORTAL_REALM_CAP ? "Đã tới trần phàm cấp" : inhPath ? "Đọc chân truyền" : p.injured ? "Đang trọng thương" : "Nhập mộng"}
            </button>
          </div>
        )}
        {mixN && (
          <div className="book-box">
            <p className="small">Lĩnh ngộ: sát chiêu được trộn Cổ của {mixN} lưu phái (hiện {p.paths.mix}).</p>
            <button className="btn btn-primary btn-sm" disabled={info.have < 1 || p.paths.mix >= mixN}
              onClick={() => { updateProgress((_c, pp) => readMixBook(pp, help.id)); close(); }}>
              {p.paths.mix >= mixN ? "Đã lĩnh ngộ" : "Lĩnh ngộ"}
            </button>
          </div>
        )}
        <SellPanel p={p} kind={help.kind} id={help.id} />
        <h4 className="help-sub">Cách tìm</h4>
        {sources.length === 0 ? (
          <p className="muted">Chưa có nguồn nào trong game cho món này.</p>
        ) : (
          <ul className="source-list">
            {sources.map((s, i) => {
              const a = ACTION[s.kind];
              const locked = !!a && s.kind !== "tham-hiem" && s.kind !== "hoc-duong" && !inVillage; // bản đồ và Tu luyện thì ở đâu cũng mở được
              return (
                <li key={i}>
                  <span className="source-icon" aria-hidden="true">{ICON[s.kind]}</span>
                  <span className="source-text">{s.text}</span>
                  {a && (
                    <button className="btn btn-sm" disabled={locked} title={locked ? "Cần về sơn trại gia tộc trước" : undefined}
                      onClick={() => { close(); a.go(); }}>
                      {locked ? "Về trại" : a.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Tên một món, bấm vào để xem thông tin + cách tìm. `short`: đỏ khi đang thiếu. */
export function ItemLink({ kind, id, children, short }: { kind: "item" | "mat" | "gu" | "recipe"; id: string; children?: ReactNode; short?: boolean }) {
  const m = rarityMeta(kind, id);
  return (
    <button type="button" className={`item-link rarity-${m.tier} ${short ? "short" : ""}`} title={`${goodName(kind, id)} · ${m.essence} (${m.label})`} onClick={(e) => { e.stopPropagation(); itemHelp.set({ kind, id }); }}>
      {children ?? goodName(kind, id)}
    </button>
  );
}
