/**
 * Hình nhỏ cạnh tên món đồ (chợ, thương đoàn, đấu giá, nhà, túi, popup cách tìm) — người chơi nhận ra bằng mắt thay vì đọc chữ.
 * Nguồn hình: public/art/{gu,materials,items}/<id>.webp nếu có (ảnh tự vẽ / Gemini), không thì hình Saga of Gu (cần mạng),
 * hết nguồn thì còn ấn mực chữ đầu tên. Chạm vào hình mở popup cách tìm.
 */
import { itemHelp } from "../../game/gameStore";
import { GU_GAME, RECIPES } from "../../data/guGame";
import { guArtSrcs, materialArtSrcs } from "../../data/art";
import { itemArtOf } from "../../data/itemArt";
import { goodName, type GoodKind } from "../../game/trade";
import { rarityMeta } from "../../data/itemRarity";
import CodexArt from "./CodexArt";

export function goodArt(kind: GoodKind, id: string): string[] {
  if (kind === "gu") return guArtSrcs(id, GU_GAME[id]?.path);
  if (kind === "mat") return materialArtSrcs(id);
  if (kind === "item") return [itemArtOf(id)];
  const r = RECIPES.find((x) => x.id === id);
  return r ? guArtSrcs(r.result, GU_GAME[r.result]?.path) : [];
}

export default function GoodThumb({ kind, id, big, still }: { kind: GoodKind; id: string; big?: boolean; still?: boolean }) {
  const name = goodName(kind, id).replace(/^Cổ phương: /, "");
  const meta = rarityMeta(kind, id);
  const isGu = kind === "gu" || kind === "recipe";
  const art = <CodexArt src={goodArt(kind, id)} alt={name} color={meta.color} big={big} animated={isGu} noGlyph />;
  const cls = `good-thumb rarity-${meta.tier}${big ? " big" : ""}`;
  if (still) return <span className={cls} aria-hidden="true">{art}</span>;
  return (
    <button type="button" className={cls} aria-label={`Xem ${name} (${meta.essence} · ${meta.label})`} title={`${name} · ${meta.essence} (${meta.label})`} onClick={(e) => { e.stopPropagation(); itemHelp.set({ kind, id }); }}>
      {art}
    </button>
  );
}
