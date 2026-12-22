import s09Video from "../assets/art/s09.webm";
import s09Poster from "../assets/art/s09-poster.jpg";

export default function TitleScreen({ onStart, reset }: { onStart: () => void; reset: boolean }) {
  return (
    <div className="screen title-screen">
      {/* Cảnh đỉnh núi giữa biển mây thủy mặc động (s09, video xuất sẵn từ Leonxlnx/shanshui) */}
      <video className="scene-bg s09-bg s09-title" src={s09Video} poster={s09Poster} autoPlay muted playsInline preload="auto" aria-hidden="true" />
      <div className="title-block">
        <span className="title-hanzi" aria-hidden="true">蠱真人</span>
        <h1 className="game-title">Cổ Chân Nhân</h1>
        <p className="subtitle">Nhân giả, vạn vật chi linh. Cổ giả, thiên địa chi tinh.</p>
      </div>
      {reset && <p className="title-reset" role="status">Thế giới đã mở lại từ đầu. Mọi người chơi tạo nhân vật mới, cùng bắt đầu ở Nam Cương.</p>}
      <button className="btn btn-primary btn-lg" onClick={onStart}>Bắt đầu tu hành</button>
      <p className="hint">Game idle · chơi trên web và điện thoại</p>
    </div>
  );
}
