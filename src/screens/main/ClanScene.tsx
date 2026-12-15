import type { ReactNode } from "react";

/** Tranh đầu trang của một công trình Gia tộc (ảnh GT-NOI-1), dưới là một dòng chú thích ngắn nếu có */
export default function ClanScene({ src, caption, locked, banner = true }: { src: string; caption?: ReactNode; locked?: boolean; banner?: boolean }) {
  return (
    <figure className={`clan-fig${locked ? " is-locked" : ""}`}>
      <img className={`clan-scene${banner ? " clan-banner" : ""}`} src={src} alt="" draggable={false} />
      {caption && <figcaption className="clan-cap">{caption}</figcaption>}
    </figure>
  );
}
