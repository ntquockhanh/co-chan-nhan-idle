/** Trang quản trị (admin.html), tách hẳn khỏi game: người chơi, thông báo, nhật ký */
import { StrictMode, useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { STAGES, MAX_MORTAL_RANK, rankLabel } from "../data/realms";
import { GU_GAME, ITEMS } from "../data/guGame";
import { emailOf, loginError, passError } from "../game/account";
import { APT_MAX, APT_MIN, MAT_NAMES, giftLines, gradeOf, type AdminGift } from "../game/adminGift";
import { call, db, type LogRow, type News, type Player, type SentGift } from "./api";
import "./admin.css";

const when = (t: string | null) => (t ? new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "chưa có");
const say = (e: unknown) => (e instanceof Error ? e.message : "Chưa làm được, hãy thử lại.");
const realm = (p: Player) => (p.rank && p.stage != null && STAGES[p.stage] ? rankLabel(p.rank, p.stage) : "—");
const full = (p: Player) => (p.name ?? "Chưa có nhân vật") + (p.pid ? `#${p.pid}` : "");
const PROVIDER: Record<string, string> = { email: "Mật khẩu", google: "Google", discord: "Discord" };

/** Chạy một việc với máy chủ: khoá nút trong lúc chờ, giữ câu báo kết quả */
function useJob() {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = useCallback(async (job: () => Promise<string | void>) => {
    setBusy(true); setMsg(null);
    try { const text = await job(); if (text) setMsg({ ok: true, text }); } catch (e) { setMsg({ ok: false, text: say(e) }); }
    setBusy(false);
  }, []);
  return { busy, run, note: msg && <p className={msg.ok ? "ok" : "bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</p> };
}

function Login({ onIn }: { onIn: () => void }) {
  const [name, setName] = useState(""), [pass, setPass] = useState(""), job = useJob();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void job.run(async () => {
      const bad = loginError(name) ?? passError(pass);
      if (bad) throw new Error(bad);
      const { error } = await db!.auth.signInWithPassword({ email: emailOf(name), password: pass });
      if (error) throw new Error(error.code === "invalid_credentials" ? "Sai tên hoặc mật khẩu." : "Chưa đăng nhập được, hãy thử lại sau.");
      if (!(await call<boolean>("admin_me"))) { await db!.auth.signOut({ scope: "local" }); throw new Error("Tài khoản này không có quyền quản trị."); }
      onIn();
    });
  };
  return (
    <form className="box login" onSubmit={submit} noValidate>
      <h1>Quản trị</h1>
      <label>Tên đăng nhập<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
      {job.note}
      <button className="main" disabled={job.busy}>{job.busy ? "Đang kiểm tra…" : "Vào"}</button>
    </form>
  );
}

type Bag = "items" | "materials" | "gu";
/** Tên trùng nhau giữa các loại nên kèm nhãn loại; ô chọn tìm theo chữ gõ vào */
const GOODS: { label: string; bag: Bag; id: string }[] = [
  ...Object.values(ITEMS).map((x) => ({ label: `${x.name} · vật phẩm`, bag: "items" as const, id: x.id })),
  ...Object.entries(MAT_NAMES).map(([id, name]) => ({ label: `${name} · vật liệu`, bag: "materials" as const, id })),
  ...Object.values(GU_GAME).map((x) => ({ label: `${x.name} · Cổ ${x.rank} chuyển`, bag: "gu" as const, id: x.id })),
].sort((a, b) => a.label.localeCompare(b.label, "vi"));
const GU_MAX = 10; // số Cổ tối đa trong một thư (tự đặt)

function GiftForm({ p, onSent }: { p: Player; onSent: () => void }) {
  const [stones, setStones] = useState(""), [pick, setPick] = useState(""), [qty, setQty] = useState("1");
  const [rows, setRows] = useState<{ label: string; bag: Bag; id: string; n: number }[]>([]);
  const [rank, setRank] = useState(0), [stage, setStage] = useState(0), [apt, setApt] = useState(""), [note, setNote] = useState(""), [ask, setAsk] = useState(false);
  const job = useJob(), good = GOODS.find((g) => g.label === pick), n = Math.trunc(Number(qty));
  const a = Math.trunc(Number(apt)), aptOk = !apt || (a >= APT_MIN && a <= APT_MAX);
  const bagOf = (b: Bag) => { const r = rows.filter((x) => x.bag === b); return r.length ? Object.fromEntries(r.map((x) => [x.id, x.n])) : undefined; };
  const gift: AdminGift = {
    stones: Math.trunc(Number(stones)) || undefined, items: bagOf("items"), materials: bagOf("materials"),
    gu: rows.some((r) => r.bag === "gu") ? rows.filter((r) => r.bag === "gu").flatMap((r) => Array<string>(r.n).fill(r.id)) : undefined,
    ...(rank ? { rank, stage } : {}), ...(apt && aptOk ? { aptitude: a } : {}),
  };
  const lines = giftLines(gift), edit = () => setAsk(false);
  const add = () => {
    if (!good || !n) return;
    const m = good.bag === "gu" ? Math.min(GU_MAX, Math.max(1, n)) : n;
    setRows((r) => [...r.filter((x) => x.label !== good.label), { ...good, n: m }]); setPick(""); setQty("1"); edit();
  };
  const send = () => void job.run(async () => {
    await call("admin_send_gift", { target: p.id, gift, note: note.trim() });
    setStones(""); setRows([]); setRank(0); setStage(0); setApt(""); setNote(""); setAsk(false); onSent();
    return "Đã gửi. Người chơi nhận trong vài phút nếu đang chơi, không thì lần mở game tới.";
  });
  return (
    <section>
      <h3>Tặng đồ, sửa nhân vật</h3>
      <p className="dim">Số âm là trừ bớt, không xuống dưới 0. Cổ tặng là Cổ chưa luyện hóa.</p>
      <label>Nguyên thạch<input type="number" inputMode="numeric" value={stones} placeholder="0" onChange={(e) => { setStones(e.target.value); edit(); }} /></label>
      <div className="line">
        <label className="grow">Vật phẩm, vật liệu, Cổ<input list="goods" value={pick} placeholder="Gõ tên để tìm" onChange={(e) => setPick(e.target.value)} /></label>
        <label className="qty">Số lượng<input type="number" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <button type="button" disabled={!good || !n} onClick={add}>Thêm</button>
      </div>
      <datalist id="goods">{GOODS.map((g) => <option key={g.bag + g.id} value={g.label} />)}</datalist>
      {rows.length > 0 && <ul className="chips">{rows.map((r) => <li key={r.label}>{r.label} × {r.n}<button type="button" aria-label={`Bỏ ${r.label}`} onClick={() => { setRows((x) => x.filter((y) => y !== r)); edit(); }}>✕</button></li>)}</ul>}
      <div className="line">
        <label className="grow">Đặt cảnh giới<select value={rank} onChange={(e) => { setRank(Number(e.target.value)); edit(); }}><option value={0}>Giữ nguyên</option>{Array.from({ length: MAX_MORTAL_RANK }, (_, i) => <option key={i} value={i + 1}>Chuyển {i + 1}</option>)}</select></label>
        <label className="grow">Tiểu cảnh<select value={stage} disabled={!rank} onChange={(e) => { setStage(Number(e.target.value)); edit(); }}>{STAGES.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label>
      </div>
      <label>Đổi tư chất (%), từ {APT_MIN} đến {APT_MAX}<input type="number" inputMode="numeric" min={APT_MIN} max={APT_MAX} value={apt} placeholder="Giữ nguyên" onChange={(e) => { setApt(e.target.value); edit(); }} /></label>
      {apt && <p className={aptOk ? "dim" : "bad"}>{aptOk ? `${gradeOf(a).name} đẳng` : `Tư chất phải từ ${APT_MIN} đến ${APT_MAX}.`}</p>}
      <label>Lời nhắn cho người chơi<input value={note} maxLength={200} placeholder="Ví dụ: Đền bù lỗi ngày 27/12" onChange={(e) => { setNote(e.target.value); edit(); }} /></label>
      {job.note}
      {!ask ? <button type="button" className="main" disabled={!lines.length || !aptOk || job.busy} onClick={() => setAsk(true)}>Xem lại trước khi gửi</button> : (
        <div className="confirm">
          <p>Gửi cho <b>{full(p)}</b> ({p.login}):</p>
          <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
          <p className="dim">Gửi rồi không thu lại được.</p>
          <div className="line"><button type="button" onClick={edit}>Sửa lại</button><button type="button" className="main" disabled={job.busy} onClick={send}>Gửi</button></div>
        </div>
      )}
    </section>
  );
}

const newPass = () => Array.from(crypto.getRandomValues(new Uint32Array(12)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");

function Account({ p, onGone }: { p: Player; onGone: () => void }) {
  const [pass, setPass] = useState(""), [typed, setTyped] = useState(""), [wipe, setWipe] = useState(false), job = useJob();
  if (p.is_admin) return <section><h3>Tài khoản</h3><p className="dim">Đây là tài khoản quản trị nên không đổi hay xoá ở đây.</p></section>;
  return (
    <section>
      <h3>Tài khoản</h3>
      {p.provider === "email" ? (pass ? (
        <div className="confirm">
          <p>Mật khẩu mới: <code>{pass}</code></p>
          <p className="dim">Chép lại trước khi đặt. Đặt xong, mọi máy của người này phải đăng nhập lại.</p>
          <div className="line"><button type="button" onClick={() => setPass("")}>Huỷ</button><button type="button" className="main" disabled={job.busy} onClick={() => void job.run(async () => { await call("admin_set_password", { target: p.id, pass }); return `Đã đặt mật khẩu ${pass} cho ${p.login}.`; })}>Đặt mật khẩu này</button></div>
        </div>
      ) : <button type="button" onClick={() => setPass(newPass())}>Đặt lại mật khẩu</button>) : <p className="dim">Đăng nhập bằng {PROVIDER[p.provider] ?? p.provider}, không có mật khẩu trong game.</p>}
      {!wipe ? <button type="button" className="danger" onClick={() => setWipe(true)}>Xoá tài khoản</button> : (
        <div className="confirm">
          <p>Xoá hẳn tài khoản, nhân vật và thư quà của <b>{p.login}</b>. Không khôi phục được.</p>
          <label>Gõ <b>{p.login}</b> để xác nhận<input value={typed} autoCapitalize="none" spellCheck={false} onChange={(e) => setTyped(e.target.value)} /></label>
          <div className="line"><button type="button" onClick={() => { setWipe(false); setTyped(""); }}>Huỷ</button><button type="button" className="danger" disabled={typed !== p.login || job.busy} onClick={() => void job.run(async () => { await call("admin_delete_user", { target: p.id }); onGone(); })}>Xoá vĩnh viễn</button></div>
        </div>
      )}
      {job.note}
    </section>
  );
}

function PlayerPage({ p, onBack }: { p: Player; onBack: (gone?: boolean) => void }) {
  const [sent, setSent] = useState<SentGift[] | null>(null), [err, setErr] = useState("");
  const load = useCallback(() => { call<SentGift[]>("admin_gifts", { target: p.id }).then(setSent, (e) => setErr(say(e))); }, [p.id]);
  useEffect(load, [load]);
  return (
    <div className="box">
      <button type="button" className="link" onClick={() => onBack()}>‹ Danh sách</button>
      <h2>{full(p)}</h2>
      <dl>
        <dt>Tài khoản</dt><dd>{p.login} · {PROVIDER[p.provider] ?? p.provider}</dd>
        <dt>Cảnh giới</dt><dd>{realm(p)}</dd>
        <dt>Nguyên thạch</dt><dd>{p.stones == null ? "—" : Math.floor(p.stones).toLocaleString("vi-VN")}</dd>
        <dt>Lưu lần cuối</dt><dd>{when(p.saved)}</dd>
        <dt>Đăng nhập gần nhất</dt><dd>{when(p.seen)}</dd>
        <dt>Ngày tham gia</dt><dd>{when(p.joined)}</dd>
      </dl>
      {p.name && <GiftForm p={p} onSent={load} />}
      <section>
        <h3>Thư đã gửi</h3>
        {err ? <p className="bad" role="alert">{err}</p> : !sent ? <p className="dim">Đang tải…</p> : !sent.length ? <p className="dim">Chưa gửi thư nào.</p>
          : <ul className="rows">{sent.map((g) => <li key={g.id}><b>{giftLines(g.gift).join(", ")}</b>{g.note && <span>“{g.note}”</span>}<small>{when(g.created_at)} · {g.got ? "đã nhận" : "chưa nhận"}</small></li>)}</ul>}
      </section>
      <Account p={p} onGone={() => onBack(true)} />
    </div>
  );
}

function Players() {
  const [q, setQ] = useState(""), [skip, setSkip] = useState(0), [list, setList] = useState<Player[] | null>(null), [err, setErr] = useState(""), [cur, setCur] = useState<Player | null>(null), [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => call<Player[]>("admin_players", { q, skip }).then((r) => { if (live) { setList(r); setErr(""); } }, (e) => { if (live) setErr(say(e)); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [q, skip, turn]);
  if (cur) return <PlayerPage p={cur} onBack={() => { setCur(null); setTurn((n) => n + 1); }} />;
  const total = list?.[0]?.total ?? 0;
  return (
    <div className="box">
      <label>Tìm theo ID, tên nhân vật hoặc tên đăng nhập<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setSkip(0); }} /></label>
      {err && <p className="bad" role="alert">{err}</p>}
      {!list ? !err && <p className="dim">Đang tải…</p> : !list.length ? <p className="dim">Không có ai khớp.</p> : <>
        <p className="dim">{total.toLocaleString("vi-VN")} tài khoản, mới chơi gần đây xếp trước</p>
        <ul className="rows">{list.map((p) => <li key={p.id}><button type="button" className="row" onClick={() => setCur(p)}><b>{full(p)}</b><span>{p.login}{p.is_admin && " · quản trị"}</span><small>{realm(p)} · lưu {when(p.saved)}</small></button></li>)}</ul>
        {total > 50 && <div className="line"><button type="button" disabled={!skip} onClick={() => setSkip(skip - 50)}>Trang trước</button><button type="button" disabled={skip + 50 >= total} onClick={() => setSkip(skip + 50)}>Trang sau</button></div>}
      </>}
    </div>
  );
}

const TONE: Record<News["tone"], string> = { info: "Tin thường", buy: "Tin vui", warn: "Cảnh báo" };
function NewsPage() {
  const [list, setList] = useState<News[] | null>(null), [title, setTitle] = useState(""), [message, setMessage] = useState(""), [tone, setTone] = useState<News["tone"]>("info"), [ask, setAsk] = useState(false);
  const job = useJob(), { run } = job;
  const load = useCallback(async () => setList(await call<News[]>("admin_news")), []);
  useEffect(() => { void run(load); }, [run, load]);
  return (
    <div className="box">
      <h2>Thông báo chung</h2>
      <p className="dim">Hiện cho mọi người đang chơi trong khoảng 15 giây, mỗi người một lần. Người vào sau vẫn thấy nếu thông báo còn bật.</p>
      <label>Tiêu đề<input value={title} maxLength={80} onChange={(e) => { setTitle(e.target.value); setAsk(false); }} /></label>
      <label>Nội dung<textarea rows={4} value={message} maxLength={500} onChange={(e) => { setMessage(e.target.value); setAsk(false); }} /></label>
      <label>Loại<select value={tone} onChange={(e) => setTone(e.target.value as News["tone"])}>{Object.entries(TONE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      {job.note}
      {!ask ? <button type="button" className="main" disabled={!title.trim() || !message.trim()} onClick={() => setAsk(true)}>Xem lại trước khi đăng</button> : (
        <div className="confirm"><p><b>{title}</b></p><p>{message}</p>
          <div className="line"><button type="button" onClick={() => setAsk(false)}>Sửa lại</button><button type="button" className="main" disabled={job.busy} onClick={() => void job.run(async () => { await call("admin_post_news", { title, message, tone }); setTitle(""); setMessage(""); setAsk(false); await load(); return "Đã đăng cho mọi người chơi."; })}>Đăng</button></div></div>
      )}
      <ul className="rows">{list?.map((n) => <li key={n.id}><b>{n.title}</b><span>{n.message}</span><small>{when(n.created_at)} · {TONE[n.tone]} · {n.active ? "đang bật" : "đã tắt"}</small>
        <button type="button" disabled={job.busy} onClick={() => void job.run(async () => { await call("admin_toggle_news", { news: n.id, is_on: !n.active }); await load(); })}>{n.active ? "Tắt" : "Bật lại"}</button></li>)}</ul>
    </div>
  );
}

const ACT: Record<string, string> = { "thu-qua": "Gửi thư quà cho", "dat-lai-mat-khau": "Đặt lại mật khẩu của", "xoa-tai-khoan": "Xoá tài khoản", "dang-thong-bao": "Đăng thông báo", "tat-thong-bao": "Tắt thông báo", "bat-thong-bao": "Bật lại thông báo" };
function Logs() {
  const [list, setList] = useState<LogRow[] | null>(null), [err, setErr] = useState("");
  useEffect(() => { call<LogRow[]>("admin_logs").then(setList, (e) => setErr(say(e))); }, []);
  return (
    <div className="box">
      <h2>Nhật ký quản trị</h2>
      <p className="dim">100 việc gần nhất. Trang này không sửa hay xoá được nhật ký.</p>
      {err ? <p className="bad" role="alert">{err}</p> : !list ? <p className="dim">Đang tải…</p> : !list.length ? <p className="dim">Chưa có gì.</p>
        : <ul className="rows">{list.map((l) => <li key={l.id}><span>{ACT[l.action] ?? l.action} <b>{l.target}</b></span>{l.detail?.qua && <span>{giftLines(l.detail.qua).join(", ")}</span>}<small>{when(l.at)} · {l.who}</small></li>)}</ul>}
    </div>
  );
}

const TABS: [string, () => ReactNode][] = [["Người chơi", Players], ["Thông báo", NewsPage], ["Nhật ký", Logs]];
function Admin() {
  const [inside, setInside] = useState<boolean | null>(null), [tab, setTab] = useState(0);
  useEffect(() => {
    if (!db) return;
    void db.auth.getSession().then(async ({ data }) => setInside(!!data.session && (await call<boolean>("admin_me").catch(() => false))));
    return db.auth.onAuthStateChange((e) => { if (e === "SIGNED_OUT") setInside(false); }).data.subscription.unsubscribe;
  }, []);
  if (!db) return <div className="box login"><p>Bản này chưa nối với máy chủ.</p></div>;
  if (inside == null) return <p className="dim wait">Đang kiểm tra…</p>;
  if (!inside) return <Login onIn={() => setInside(true)} />;
  const Page = TABS[tab][1];
  return (
    <>
      <header><b>Quản trị</b><nav>{TABS.map(([name], i) => <button key={name} type="button" aria-current={tab === i ? "page" : undefined} onClick={() => setTab(i)}>{name}</button>)}</nav><button type="button" onClick={() => void db!.auth.signOut({ scope: "local" })}>Đăng xuất</button></header>
      <main><Page key={tab} /></main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Admin /></StrictMode>);
