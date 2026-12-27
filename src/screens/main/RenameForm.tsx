/** Tên nhân vật dạng Tên#ID và ô đổi tên, ở đầu ngăn Nhân vật. ID do máy chủ cấp, không đổi được (người chơi chốt 2026-12-27) */
import { useState, type FormEvent } from "react";
import { cloud, saveNow } from "../../game/cloud";
import { pushToast, renameCharacter } from "../../game/gameStore";
import type { Character } from "../../game/types";
import { NAME_MAX, tidyName, validateName } from "../CreateCharacter";
import { HelpTip } from "./Help";

export default function RenameForm({ c }: { c: Character }) {
  const [open, setOpen] = useState(false), [name, setName] = useState(c.name), [err, setErr] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = validateName(name);
    if (bad) { setErr(bad); return; }
    if (tidyName(name) !== c.name) {
      renameCharacter(tidyName(name));
      if (cloud.get().user) void saveNow();
      pushToast(`Đã đổi tên thành ${tidyName(name)}`);
    }
    setOpen(false);
  };
  return (
    <div className="card rename">
      <div className="acc-head"><h4>{c.name}{c.pid && <span className="rename-id">#{c.pid}</span>}</h4><HelpTip id="ten-id" /></div>
      {!open ? <button type="button" className="btn acc-btn" onClick={() => { setName(c.name); setErr(null); setOpen(true); }}>Đổi tên</button> : (
        <form onSubmit={submit} noValidate>
          <input className={`input${err ? " invalid" : ""}`} aria-label="Tên mới" value={name} maxLength={NAME_MAX + 4} autoComplete="off" autoFocus onChange={(e) => { setName(e.target.value); setErr(null); }} />
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row-gap acc-row">
            <button type="button" className="btn acc-btn" onClick={() => setOpen(false)}>Huỷ</button>
            <button type="submit" className="btn btn-primary acc-btn">Đổi tên</button>
          </div>
        </form>
      )}
    </div>
  );
}
