/** Hàng chỗ ngồi của tổ: mỗi người một ấn (chữ đầu của tên gọi), vương miện = tổ trưởng / chủ phòng, ô nét đứt = còn trống. Dùng ở thẻ Tổ đội và sảnh chờ trận */
export interface Seat { key: string; name: string; rank: number; crown?: boolean; me?: boolean; note?: string; dim?: boolean }

export default function PartySeats({ seats, size, picked, onPick, onEmpty, emptyText = "Trống" }: {
  seats: Seat[]; size: number; picked?: string | null; onPick?: (key: string) => void; onEmpty?: () => void; emptyText?: string;
}) {
  const short = (n: string) => n.trim().split(/\s+/).slice(-2).join(" "); // ô hẹp: bỏ họ dài, giữ tên gọi
  const body = (s: Seat) => <>
    <span className="pseat-seal">{s.name.trim().split(/\s+/).pop()![0]}{s.crown && <i className="pseat-crown">♛</i>}</span>
    <b>{s.me ? "Ta" : short(s.name)}</b>
    <small>{s.note ?? `${s.rank}\u00a0chuyển`}</small>
  </>;
  const cls = (s: Seat) => `pseat${s.me ? " is-me" : ""}${s.dim ? " is-dim" : ""}${picked === s.key ? " on" : ""}`;
  return (
    <ul className="pseats" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
      {seats.map((s) => (
        <li key={s.key}>{onPick
          ? <button type="button" className={cls(s)} aria-pressed={picked === s.key} aria-label={`${s.name}, ${s.rank} chuyển${s.crown ? ", tổ trưởng" : ""}`} onClick={() => onPick(s.key)}>{body(s)}</button>
          : <div className={cls(s)} title={s.name}>{body(s)}</div>}
        </li>
      ))}
      {Array.from({ length: Math.max(0, size - seats.length) }, (_, i) => (
        <li key={`trong-${i}`}>{onEmpty
          ? <button type="button" className="pseat is-empty" onClick={onEmpty} aria-label={`Chỗ trống: ${emptyText}`}><span className="pseat-seal">+</span><small>{emptyText}</small></button>
          : <div className="pseat is-empty"><span className="pseat-seal" /><small>{emptyText}</small></div>}
        </li>
      ))}
    </ul>
  );
}
