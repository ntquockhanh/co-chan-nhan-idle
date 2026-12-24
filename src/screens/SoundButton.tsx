/** Nút tiếng trận: chạm để đổi mức Tắt, Nhỏ, Vừa, To. Đổi xong phát thử một tiếng cho biết to nhỏ */
import { playBattleSfx } from "../combat/battleSfx";
import { SOUND_NAME, chooseSound, soundLevel, type SoundLevel } from "../combat/soundBus";
import { useStore } from "../game/store";

export default function SoundButton() {
  const v = useStore(soundLevel);
  return (
    <button type="button" className="sound-btn" aria-label={`Tiếng trận: ${SOUND_NAME[v]}. Chạm để đổi`} title={`Tiếng trận: ${SOUND_NAME[v]}`} onClick={() => { chooseSound(((v + 1) % 4) as SoundLevel); playBattleSfx("gu"); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5h3.8L12 5.6v12.8l-4.7-3.9H3.5z" fill="currentColor" />{v === 0 ? <path d="m15.5 9.5 5 5m0-5-5 5" /> : <>{<path d="M15 9.6a3.6 3.6 0 0 1 0 4.8" />}{v > 1 && <path d="M17.4 7.4a7 7 0 0 1 0 9.2" />}{v > 2 && <path d="M19.8 5.2a10.2 10.2 0 0 1 0 13.6" />}</>}</svg>
    </button>
  );
}
