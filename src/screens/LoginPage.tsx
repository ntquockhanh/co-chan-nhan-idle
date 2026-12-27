/** Trang đăng nhập: tên + mật khẩu, hoặc Google / Discord. Tên chưa có thì hỏi đăng ký luôn (gõ lại mật khẩu một lần để khỏi nhầm) */
import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { LOGIN_MAX, PASS_MIN, loginError, loginOf, passError } from "../game/account";
import { PUSH_MIN, login, loginWith, register, type Provider } from "../game/cloud";
import { HelpTip } from "./main/Help";
import StepScreen from "./StepScreen";

/** Google không cho đăng nhập trong trình duyệt nhúng của các ứng dụng này */
const IN_APP = /FBAN|FBAV|Instagram|Zalo|Line\//i.test(navigator.userAgent);

export default function LoginPage({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState(""), [pass, setPass] = useState(""), [again, setAgain] = useState("");
  const [fresh, setFresh] = useState(false); // đang ở bước đăng ký
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const bad = loginError(name) ?? passError(pass) ?? (fresh && pass !== again ? "Hai lần gõ mật khẩu chưa giống nhau." : null);
    if (bad) { setErr(bad); return; }
    setBusy(true); setErr(null);
    const r = await (fresh ? register : login)(name, pass);
    setBusy(false);
    if (r === "xong") onClose();
    else if (r === "khong-khop") { setFresh(true); setAgain(""); setErr(null); }
    else setErr(r);
  };
  const via = async (p: Provider) => { setBusy(true); setErr(null); const bad = await loginWith(p); if (bad) { setErr(bad); setBusy(false); } };
  const back = () => { setFresh(false); setAgain(""); setErr(null); };

  return createPortal(
    <div className="acc-page" role="dialog" aria-modal="true" aria-label={fresh ? "Đăng ký" : "Đăng nhập"}>
      <StepScreen>
        <header className="screen-head">
          <button type="button" className="btn-link" onClick={fresh ? back : onClose}>‹ Quay lại</button>
          <h2>{fresh ? "Đăng ký" : "Đăng nhập"}</h2>
          <span className="acc-help"><HelpTip id="luu-may-chu" vars={{ phut: PUSH_MIN }} /></span>
        </header>
        <div className="step-body">
          <form className="card acc-form" onSubmit={(e) => void submit(e)} noValidate>
            {fresh && <p className="small" role="status">Sai mật khẩu, hoặc tên <b>{loginOf(name)}</b> chưa có ai đăng ký. Tên này là mới thì gõ lại mật khẩu để tạo tài khoản.</p>}
            <label className="field-label" htmlFor="acc-name">Tên đăng nhập</label>
            <input id="acc-name" name="username" className="input" value={name} maxLength={LOGIN_MAX} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              placeholder="Chữ không dấu, số" readOnly={fresh} onChange={(e) => setName(e.target.value)} />
            <label className="field-label" htmlFor="acc-pass">Mật khẩu</label>
            <input id="acc-pass" name="password" className="input" type={show ? "text" : "password"} value={pass} autoComplete={fresh ? "new-password" : "current-password"}
              placeholder={`Ít nhất ${PASS_MIN} ký tự`} onChange={(e) => setPass(e.target.value)} />
            {fresh && <>
              <label className="field-label" htmlFor="acc-again">Gõ lại mật khẩu</label>
              <input id="acc-again" name="password-again" className="input" type={show ? "text" : "password"} value={again} autoComplete="new-password" autoFocus onChange={(e) => setAgain(e.target.value)} />
            </>}
            <label className="acc-show"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Hiện mật khẩu</label>
            {err && <p className="error" role="alert">{err}</p>}
            <button type="submit" className="btn btn-primary btn-block acc-btn" disabled={busy}>{busy ? "Đang kiểm tra…" : fresh ? "Đăng ký và vào game" : "Vào game"}</button>
            {fresh
              ? <p className="small muted">Hãy nhớ kỹ mật khẩu: game không có email của bạn nên không tự gửi lại được.</p>
              : <p className="small muted">Chưa có tài khoản? Cứ điền tên và mật khẩu muốn dùng.</p>}
            {!fresh && <>
              <p className="acc-or"><span>hoặc đăng nhập bằng</span></p>
              <div className="row-gap acc-row">
                <button type="button" className="btn acc-btn" disabled={busy} onClick={() => void via("google")}>Google</button>
                <button type="button" className="btn acc-btn" disabled={busy} onClick={() => void via("discord")}>Discord</button>
              </div>
              {IN_APP && <p className="small">Google không cho đăng nhập trong ứng dụng này. Hãy mở game bằng Chrome hoặc Safari.</p>}
            </>}
            <p className="small"><a href={`${import.meta.env.BASE_URL}rieng-tu.html`} target="_blank" rel="noreferrer">Game lưu những gì?</a></p>
          </form>
        </div>
      </StepScreen>
    </div>, document.body);
}
