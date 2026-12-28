import { useState } from "react";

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
  // nhớ kèm `key`, đổi hình thì tự về đầu. Không đặt lại bằng effect: hình đã có trong bộ nhớ đệm báo tải xong trước khi effect chạy, đặt lại là hình bị ẩn luôn
  const [got, setGot] = useState({ key, idx: 0, ok: false });
  const { idx, ok } = got.key === key ? got : { idx: 0, ok: false };
  const failed = idx >= list.length;
  const state = ok ? "ok" : failed ? "fail" : "loading";
  return (
    <div className={`gu-art ${big ? "big" : ""} ${animated ? "is-gu-anim" : ""} ${state}`} style={{ ["--rank" as string]: color }}>
      {!ok && !noGlyph && glyph && <span className="gu-art-fallback">{glyph}</span>}
      {!failed && (
        <img key={list[idx]} src={list[idx]} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false}
          onLoad={() => setGot({ key, idx, ok: true })} onError={() => setGot({ key, idx: idx + 1, ok: false })} />
      )}
    </div>
  );
}
