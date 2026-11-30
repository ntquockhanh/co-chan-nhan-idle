import { useEffect, useState } from "react";

/**
 * Hình trong cẩm nang: ấn mực (chữ đầu tên) nằm dưới, hình phủ lên khi tải xong.
 * `src` có thể là danh sách: lỗi tải nguồn trước thì thử nguồn sau; hết nguồn → chỉ còn ấn mực.
 */
export default function CodexArt({ src, alt, glyph, color, big }: { src: string | string[]; alt: string; glyph: string; color: string; big?: boolean }) {
  const list = Array.isArray(src) ? src : [src];
  const key = list.join("|");
  const [idx, setIdx] = useState(0);
  const [ok, setOk] = useState(false);
  useEffect(() => { setIdx(0); setOk(false); }, [key]);
  const failed = idx >= list.length;
  const state = ok ? "ok" : failed ? "fail" : "loading";
  return (
    <div className={`gu-art ${big ? "big" : ""} ${state}`} style={{ ["--rank" as string]: color }}>
      {!ok && <span className="gu-art-fallback">{glyph}</span>}
      {!failed && (
        <img key={list[idx]} src={list[idx]} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onLoad={() => setOk(true)} onError={() => setIdx((i) => i + 1)} />
      )}
    </div>
  );
}
