/**
 * Tài khoản: ở màn tiêu đề (có `onCreate`) là lối duy nhất vào game — đăng nhập, rồi tạo nhân vật nếu tài khoản chưa có;
 * ở mục Cài đặt của nhân vật thì cho biết tình trạng lưu và đăng xuất.
 */
import { useEffect, useState } from "react";
import { cloud, saveNow, signOut } from "../game/cloud";
import { DEV_SKIP, setDevSkip } from "../game/devSkip";
import { game } from "../game/gameStore";
import { useStore } from "../game/store";
import LoginPage from "./LoginPage";

function Ago({ at }: { at: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(t); }, []);
  const m = Math.max(0, Math.floor((now - at) / 60_000));
  return <>{m ? `Đã lưu ${m} phút trước` : "Vừa lưu xong"}</>;
}

export default function AccountPanel({ onCreate }: { onCreate?: () => void }) {
  const s = useStore(cloud), c = useStore(game).character;
  const [leaving, setLeaving] = useState(false), [open, setOpen] = useState(false);
  const create = <button type="button" className="btn btn-primary btn-lg" onClick={onCreate}>Tạo nhân vật</button>;
  // chỉ có trong bản chạy trên máy (npm run dev), bản build bỏ hẳn hai nút này
  const dev = import.meta.env.DEV && (DEV_SKIP
    ? <button type="button" className="btn acc-btn" onClick={() => setDevSkip(false)}>Quay lại đăng nhập (chạy thử)</button>
    : <button type="button" className="btn acc-btn" onClick={() => setDevSkip(true)}>Bỏ qua đăng nhập (chạy thử)</button>);
  if (s.phase === "tat") {
    const back = DEV_SKIP && dev;
    return onCreate ? <section className="acc acc-gate" aria-label="Vào game">{create}{back}</section> : back ? <section className="card acc" aria-label="Chạy thử">{back}</section> : null;
  }
  const err = s.err && <p className="error" role="alert">{s.err}</p>;

  if (s.phase === "khach") return (
    <section className="acc acc-gate" aria-label="Đăng nhập">
      <button type="button" className="btn btn-primary btn-lg" onClick={() => setOpen(true)}>Đăng nhập / Đăng ký</button>
      {(c || err) && <div className="acc-title">{c && <p className="small">Nhân vật <b>{c.name}</b> trên máy này vẫn còn. Đăng nhập để chơi tiếp.</p>}{err}</div>}
      {dev}
      {open && <LoginPage onClose={() => setOpen(false)} />}
    </section>
  );

  const out = <button type="button" className="btn acc-btn" onClick={() => setLeaving(true)}>Đăng xuất</button>;
  return (
    <section className={onCreate ? "acc acc-gate" : "card acc"} aria-label="Tài khoản">
      {onCreate && s.synced && create}
      <div className={onCreate ? "acc-title" : undefined}>
        <h4>{s.user?.name ?? "Tài khoản"}</h4>
        {err || <p className="small muted" role="status">{onCreate ? (s.synced ? "Tài khoản chưa có nhân vật." : "Đang tìm nhân vật trên máy chủ…") : s.busy ? "Đang lưu…" : s.okAt ? <Ago at={s.okAt} /> : "Chưa lưu lần nào"}</p>}
        {leaving ? (
          <>
            <p className="small">Ván vẫn còn trên máy này, đăng nhập lại là chơi tiếp. Nếu là máy dùng chung, người đăng nhập sau có thể lấy ván này về tài khoản của họ.</p>
            <div className="row-gap acc-row">
              <button type="button" className="btn acc-btn" onClick={() => setLeaving(false)}>Ở lại</button>
              <button type="button" className="btn btn-danger acc-btn" disabled={s.busy} onClick={() => { setLeaving(false); void signOut(); }}>Đăng xuất</button>
            </div>
          </>
        ) : (
          <div className="row-gap acc-row">
            {(!onCreate || s.err) && <button type="button" className="btn acc-btn" disabled={s.busy} onClick={() => void saveNow()}>{s.err ? "Thử lại" : "Lưu ngay"}</button>}
            {out}
          </div>
        )}
      </div>
    </section>
  );
}
