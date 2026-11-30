import { landscapeUri } from "../art/ui";

export default function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="screen title-screen">
      <img className="title-land" src={landscapeUri(1)} alt="" />
      <div className="title-block">
        <span className="title-hanzi" aria-hidden="true">蠱真人</span>
        <h1 className="game-title">Cổ Chân Nhân</h1>
        <p className="subtitle">Nhân giả, vạn vật chi linh. Cổ giả, thiên địa chi tinh.</p>
      </div>
      <button className="btn btn-primary btn-lg" onClick={onStart}>Bắt đầu tu hành</button>
      <p className="hint">Game idle · chơi trên web và điện thoại</p>
    </div>
  );
}
