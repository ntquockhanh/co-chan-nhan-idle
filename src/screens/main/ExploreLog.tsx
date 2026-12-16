/**
 * Nhật ký đường đi: gom các dòng kết quả (gỡ bẫy, nhặt đồ, đánh thú…) vào một chỗ.
 * Thu gọn: chỉ dòng mới nhất; chạm để bung danh sách kèm giờ (giữ EXPLORE_LOG_MAX dòng, lưu theo save).
 */
import { useState } from "react";
import type { Progress } from "../../game/types";
import { findItemNameSpan } from "../../data/itemRarity";

const pad = (n: number) => String(n).padStart(2, "0");
/** Hôm nay: giờ:phút; ngày khác: thêm ngày/tháng */
function stamp(at: number, now = Date.now()) {
  const d = new Date(at), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === new Date(now).toDateString() ? hm : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${hm}`;
}

/** Tách phần "Thu: a, b, c." thành danh sách liệt kê dọc dễ nhìn */
function splitLootText(text: string): { head: string; items: string[]; tail: string } | null {
  const m = /(?:^|(?:\.\s+|;\s+|\s+—\s+))Thu:\s*([^.;]+?)(?:\.(?:\s+|$)|$)/i.exec(text);
  if (!m) return null;
  const items = m[1].split(/,\s*/).map((s) => s.trim()).filter(Boolean);
  if (items.length === 0) return null;
  const start = m.index;
  const head = text.slice(0, start).replace(/[.;—\s]+$/, "").trim();
  const tail = text.slice(start + m[0].length).trim();
  return { head, items, tail };
}

function LogBody({ text }: { text: string }) {
  const parsed = splitLootText(text);
  if (!parsed) return <span>{text}</span>;
  return (
    <div className="xlog-body">
      {parsed.head && <span>{parsed.head}.</span>}
      <div className="xlog-loot-wrap">
        <span className="xlog-loot-lbl">Thu:</span>
        <ul className="xlog-loot">
          {parsed.items.map((it, idx) => {
            const hit = findItemNameSpan(it);
            if (!hit) return <li key={idx}>{it}</li>;
            const cls = hit.meta ? `rarity-name rarity-${hit.meta.tier}` : "rarity-stone";
            const tip = hit.meta ? `${hit.meta.essence} · ${hit.meta.label}` : "Nguyên thạch";
            return (
              <li key={idx}>
                {it.slice(0, hit.start)}
                <span className={cls} title={tip}>{it.slice(hit.start, hit.end)}</span>
                {it.slice(hit.end)}
              </li>
            );
          })}
        </ul>
      </div>
      {parsed.tail && <span className="xlog-tail">{parsed.tail}</span>}
    </div>
  );
}

export default function ExploreLog({ p, onClose }: { p: Progress; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const list = p.exploreLog ?? [];
  if (onClose) {
    return (
      <section className="xinfo xlog-panel open" aria-label="Nhật ký đường đi">
        <div className="xinfo-body xlog-panel-body">
          {list.length === 0 ? (
            <p className="xlog-empty">Chưa có ghi chép đường đi nào.</p>
          ) : (
            <ol className="xlog-list">
              {list.map((e, i) => (
                <li key={`${e.at}-${i}`} className={`tone-${e.tone}`}>
                  <time>{stamp(e.at)}</time>
                  <i className="xlog-dot" aria-hidden="true" />
                  <div className="xlog-entry">
                    <b>{e.title}</b>
                    {e.text && <LogBody text={e.text} />}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    );
  }
  if (!list.length) return null;
  const [top] = list;
  return (
    <div className={`xlog ${open ? "is-open" : ""}`}>
      <button type="button" className="xlog-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <span className="xlog-one"><b>Nhật ký đường đi</b></span> : <>
          <time>{stamp(top.at)}</time>
          <span className="xlog-one"><b>{top.title}</b> {top.text}</span>
        </>}
        <span className="xlog-n" aria-label={`Nhật ký ${list.length} dòng`}>{list.length} {open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ol className="xlog-list">
          {list.map((e, i) => (
            <li key={`${e.at}-${i}`} className={`tone-${e.tone}`}>
              <time>{stamp(e.at)}</time>
              <div className="xlog-entry">
                <b>{e.title}</b>
                {e.text && <LogBody text={e.text} />}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
