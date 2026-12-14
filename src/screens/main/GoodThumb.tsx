/**
 * Hình nhỏ cạnh tên món đồ (chợ, thương đoàn, đấu giá, nhà, túi, popup cách tìm) — người chơi nhận ra bằng mắt thay vì đọc chữ.
 * Nguồn hình: public/art/{gu,materials,items}/<id>.webp nếu có (ảnh tự vẽ / Gemini), không thì hình Saga of Gu (cần mạng),
 * hết nguồn thì còn ấn mực chữ đầu tên. Chạm vào hình mở popup cách tìm.
 */
import { itemHelp } from "../../game/gameStore";
import { ITEMS, GU_GAME, RECIPES } from "../../data/guGame";
import { ESSENCE_COLORS } from "../../data/realms";
import { LOCAL_ART, guArtSrcs, materialArtSrcs } from "../../data/art";
import { goodName, type GoodKind } from "../../game/trade";
import CodexArt from "./CodexArt";

/** Màu ấn mực theo loại (Cổ thì theo màu chân nguyên của chuyển) */
const KIND_COLOR: Record<GoodKind, string> = { item: "#8c7236", mat: "#7a6a4a", gu: ESSENCE_COLORS[0], recipe: "#ad4336" };

/** Vật phẩm cùng loại dùng chung một hình (chiêu thư, chân truyền, mộng cảnh, bí pháp trộn) */
const SHARED_ITEM_ART: [string, string][] = [["ct-", "_chieu-thu"], ["chan-truyen-", "_chan-truyen"], ["mong-canh-", "_mong-canh"], ["bi-phap-", "_bi-phap"]];

export function goodArt(kind: GoodKind, id: string): string[] {
  if (kind === "gu") return guArtSrcs(id);
  if (kind === "mat") return materialArtSrcs(id);
  if (kind === "item") {
    const m = ITEMS[id]?.materialId;
    const shared = SHARED_ITEM_ART.find(([pre]) => id.startsWith(pre))?.[1];
    return [`${LOCAL_ART}items/${shared ?? id}.webp`, ...(m ? materialArtSrcs(m) : [])];
  }
  const r = RECIPES.find((x) => x.id === id);
  return r ? guArtSrcs(r.result) : [];
}

export default function GoodThumb({ kind, id, big, still }: { kind: GoodKind; id: string; big?: boolean; still?: boolean }) {
  const name = goodName(kind, id).replace(/^Cổ phương: /, "");
  const rank = kind === "gu" ? GU_GAME[id]?.rank : kind === "recipe" ? GU_GAME[RECIPES.find((x) => x.id === id)?.result ?? ""]?.rank : undefined;
  const color = rank ? ESSENCE_COLORS[rank - 1] : KIND_COLOR[kind];
  const glyph = kind === "recipe" ? "方" : name.split(" ")[0];
  const art = <CodexArt src={goodArt(kind, id)} alt={name} glyph={glyph} color={color} big={big} />;
  if (still) return <span className={`good-thumb ${big ? "big" : ""}`} aria-hidden="true">{art}</span>;
  return (
    <button type="button" className="good-thumb" aria-label={`Xem ${name}`} onClick={(e) => { e.stopPropagation(); itemHelp.set({ kind, id }); }}>
      {art}
    </button>
  );
}
