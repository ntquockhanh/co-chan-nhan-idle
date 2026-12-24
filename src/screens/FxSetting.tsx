/** Nút chọn mức hiệu ứng (cạnh nút nhạc), và bộ đo máy: chưa tự tay chọn mức mà máy chậm thì tự hạ một mức */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { chooseFx, FX_NAME, FX_SLOW_FPS, FX_WINDOW_MS, fxAuto, fxChoice, fxJudge, lowerFx, useFx, type FxLevel } from "../game/fxLevel";
import { pushToast } from "../game/gameStore";
import { useStore } from "../game/store";
import { HelpTip } from "./main/Help";
import { SOUND_NAME, chooseSound, soundLevel, type SoundLevel } from "../combat/soundBus";
import { playBattleSfx } from "../combat/battleSfx";

const NOTE: Record<FxLevel, string> = { "day-du": "Thời tiết, sóng nước, ngày đêm, hơi nóng, nhiều hạt.", nhe: "Còn hiệu ứng chính, ít hạt hơn, không xô hình.", tat: "Bản đồ và trận như cũ, đỡ tốn pin nhất." };

export default function FxSetting() {
  const choice = useStore(fxChoice), level = useFx(), sound = useStore(soundLevel), [open, setOpen] = useState(false);

  // giao diện (nút, thẻ) đọc mức hiệu ứng qua thuộc tính của trang
  useEffect(() => { document.documentElement.dataset.fx = level; }, [level]);

  useEffect(() => {
    if (choice || level === "tat") return;
    let raf = 0, from = 0, n = 0, slow = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!from || document.hidden) { from = t; n = 0; return; }
      n++;
      if (t - from < FX_WINDOW_MS) return;
      const gone = t - from > FX_WINDOW_MS * 2; // vừa quay lại trang: bỏ lần đo này
      const r = fxJudge(slow, gone ? Infinity : (n * 1000) / (t - from));
      slow = r.slow; from = t; n = 0;
      if (r.lower) { const to = lowerFx(level); fxAuto.set(to); pushToast(`Máy đang chậm nên hiệu ứng tự hạ xuống mức ${FX_NAME[to]}. Đổi lại ở nút ✦ cạnh nút nhạc.`); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [choice, level]);

  const row = (v: FxLevel | null, name: string, note: string) => (
    <button key={name} type="button" role="radio" aria-checked={choice === v} className={`fx-row${choice === v ? " on" : ""}`} onClick={() => chooseFx(v)}><b>{name}</b><small>{note}</small></button>
  );
  return (
    <>
      <button type="button" className="bgm-btn fx-btn" aria-label={`Hiệu ứng: ${FX_NAME[level]}`} title={`Hiệu ứng: ${FX_NAME[level]}`} onClick={() => setOpen(true)}>{level === "day-du" ? "✦" : level === "nhe" ? "✧" : "–"}</button>
      {open && createPortal(
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-label="Hiệu ứng và tiếng trận" onClick={(e) => e.stopPropagation()}>
            <div className="row-between"><h3>Hiệu ứng <HelpTip id="hieu-ung" vars={{ fps: FX_SLOW_FPS }} /></h3><button className="icon-btn" onClick={() => setOpen(false)} aria-label="Đóng">✕</button></div>
            <div role="radiogroup" aria-label="Mức hiệu ứng" className="fx-rows">
              {row(null, "Tự chỉnh", `Theo sức máy, đang là ${FX_NAME[level]}.`)}
              {(Object.keys(FX_NAME) as FxLevel[]).map((v) => row(v, FX_NAME[v], NOTE[v]))}
            </div>
            <h4>Tiếng trận</h4>
            <div role="radiogroup" aria-label="Tiếng trận" className="sound-rows">
              {SOUND_NAME.map((n, i) => <button key={n} type="button" role="radio" aria-checked={sound === i} className={`fx-row${sound === i ? " on" : ""}`} onClick={() => { chooseSound(i as SoundLevel); playBattleSfx("gu"); }}><b>{n}</b></button>)}
            </div>
            <p className="sound-by">Nhạc sân đấu: “Mountain Emperor”, Kevin MacLeod (incompetech.com), giấy phép CC BY 4.0, đã cắt thành vòng lặp.</p>
          </div>
        </div>, document.body)}
    </>
  );
}
