import { useEffect, useState } from "react";

/**
 * Hình trong cẩm nang / Cổ trùng / vật phẩm.
 * - Với Cổ trùng (`animated` / `noGlyph`): không hiển thị chữ đè lên hình, ảnh nổi và chuyển động sống động.
 * - Với vật phẩm/vật liệu khác: giữ fallback dự phòng nếu ảnh chưa tải xong.
 */
export default function CodexArt({
  src,
  alt,
  glyph,
  color,
  big,
  animated,
  noGlyph,
}: {
  src: string | string[];
  alt: string;
  glyph?: string;
  color: string;
  big?: boolean;
  animated?: boolean;
  noGlyph?: boolean;
}) {
  const list = Array.isArray(src) ? src : [src];
  const key = list.join("|");
  const [idx, setIdx] = useState(0);
  const [ok, setOk] = useState(false);
  useEffect(() => { setIdx(0); setOk(false); }, [key]);
  const failed = idx >= list.length;
  const state = ok ? "ok" : failed ? "fail" : "loading";
  return (
    <div className={`gu-art ${big ? "big" : ""} ${animated ? "is-gu-anim" : ""} ${state}`} style={{ ["--rank" as string]: color }}>
      {!ok && !noGlyph && glyph && <span className="gu-art-fallback">{glyph}</span>}
      {!failed && (
        <img key={list[idx]} src={list[idx]} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false}
          onLoad={() => setOk(true)} onError={() => setIdx((i) => i + 1)} />
      )}
    </div>
  );
}
