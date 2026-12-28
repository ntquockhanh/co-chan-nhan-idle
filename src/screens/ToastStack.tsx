/** Thông báo nổi: mỗi câu một thẻ gọn ở giữa màn, ngay dưới thanh trên. Luật gộp và thời gian hiện ở game/toast.ts */
import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { findItemNameSpan } from "../data/itemRarity";
import { playAncientSfx } from "../game/ancientSfx";
import { dismissToast, toasts } from "../game/gameStore";
import { useStore } from "../game/store";
import { toastParts } from "../game/toast";

/** Câu tới ngần này chữ cái thì tiêu đề và phần sau chung một hàng (vừa bề ngang điện thoại), dài hơn thì hai hàng */
const ONE_ROW = 42;
const GLYPH = { buy: "✦", sell: "◆", warn: "!", info: "☾" };

/** Tên vật phẩm trong câu tô theo màu phẩm cấp */
function Named({ text }: { text: string }) {
  const hit = findItemNameSpan(text);
  if (!hit) return <>{text}</>;
  return <>{text.slice(0, hit.start)}<span className={hit.meta ? `rarity-name rarity-${hit.meta.tier}` : "rarity-stone"}>{text.slice(hit.start, hit.end)}</span>{text.slice(hit.end)}</>;
}

export default function ToastStack() {
  const list = useStore(toasts), box = useRef<HTMLDivElement>(null), heard = useRef(0), last = list.at(-1);
  useEffect(() => {
    if (!last || last.id <= heard.current) return;
    heard.current = last.id;
    if (last.tone === "buy") playAncientSfx("loot");
  }, [last]);
  // thanh trên cao thấp tuỳ màn nên đo thật; hàng huy hiệu của bản đồ mà vướng bề ngang thì nằm dưới hàng đó
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const left = el.getBoundingClientRect().left;
    const above = [...document.querySelectorAll(".top-bar, .zov-acts")].map((x) => x.getBoundingClientRect()).filter((r) => r.right > left);
    el.style.top = `${Math.max(0, ...above.map((r) => r.bottom)) + 8}px`;
  }, [list]);
  if (!list.length) return null;
  return (
    <div ref={box} className="toast-stack" role="status" aria-live="polite">
      {list.map((t) => {
        const { title, more } = toastParts(t), tone = t.tone ?? "info";
        return (
          <button key={t.id} type="button" className={`toast-item t-${tone}`} onClick={() => dismissToast(t.id)} title="Bấm để đóng thông báo">
            <span className="toast-seal" aria-hidden="true">{GLYPH[tone]}</span>
            <span className={`toast-text${title.length + more.join(", ").length > ONE_ROW ? " is-two" : ""}`}>
              <b>{title}</b>
              {more.length > 0 && <span>{more.map((x, i) => <Fragment key={i}>{i > 0 && ", "}<Named text={x} /></Fragment>)}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
