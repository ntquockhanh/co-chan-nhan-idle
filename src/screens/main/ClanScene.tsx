import type { KeyboardEvent, ReactNode } from "react";

/** Tranh đầu trang của một công trình Gia tộc; có onClick thì chạm trực tiếp vào tranh kèm vòng gợi ý thay cho nút bấm */
export default function ClanScene({
  src, caption, locked, banner = true, onClick, hint, ariaLabel,
}: {
  src: string;
  caption?: ReactNode;
  locked?: boolean;
  banner?: boolean;
  onClick?: () => void;
  hint?: ReactNode;
  ariaLabel?: string;
}) {
  const interactive = !locked && !!onClick;
  const onKeyDown = (e: KeyboardEvent) => {
    if (interactive && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); }
  };
  return (
    <figure
      className={`clan-fig${locked ? " is-locked" : ""}${interactive ? " is-action" : ""}`}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? ariaLabel : undefined}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
    >
      <div className="clan-scene-wrap">
        <img className={`clan-scene${banner ? " clan-banner" : ""}`} src={src} alt="" draggable={false} />
        {interactive && (
          <svg className="clan-tap-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="30" className="shrine-pulse" />
            <circle cx="50" cy="50" r="30" className="shrine-guide" />
          </svg>
        )}
      </div>
      {hint && interactive ? (
        <figcaption className="shrine-hint">
          <span className="shrine-hint-dot" aria-hidden="true" />
          <span>{hint}</span>
        </figcaption>
      ) : caption ? (
        <figcaption className="clan-cap">{caption}</figcaption>
      ) : null}
    </figure>
  );
}
