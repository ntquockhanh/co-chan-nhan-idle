import { useEffect, useState } from "react";
import { game, saveLoads, startNewGame, wasReset } from "./game/gameStore";
import { cloud, startCloud, wipeGame } from "./game/cloud";
import { useStore } from "./game/store";
import type { Aptitude, Gender } from "./game/types";
import { START_REGION, type RegionId } from "./data/regions";
import TitleScreen from "./screens/TitleScreen";
import CreateCharacter from "./screens/CreateCharacter";
import Awakening from "./screens/Awakening";
import RegionSelect from "./screens/RegionSelect";
import MainScreen from "./screens/MainScreen";
import PixelFxShowcase from "./screens/PixelFxShowcase";
import BgmPlayer from "./screens/BgmPlayer";
import SaveConflict from "./screens/SaveConflict";
import AnnouncementDock from "./screens/AnnouncementDock";
import { useVeil } from "./screens/Veil";
import { DEBUG_ENABLED } from "./debug/debugState";
import { clearSave } from "./game/save";

// thứ tự: tạo nhân vật → chọn nơi xuất phát → lễ khai khiếu → vào game (bản mệnh Cổ nhận ở Kho gia tộc)
type Step = "title" | "create" | "region" | "awaken";

export interface Draft {
  name: string;
  gender: Gender;
  aptitude?: Aptitude;
  regionId?: RegionId;
  factionId?: string;
}

/** Tạm cho test: xoá save rồi tải lại để chơi từ đầu. Lệnh xoá gắn cả vào lúc rời trang, đăng ký sau cùng
 *  nên chạy sau lệnh lưu khi rời trang của MainScreen (không thì save bị ghi lại). */
function restart() {
  window.addEventListener("pagehide", clearSave);
  document.addEventListener("visibilitychange", clearSave);
  wipeGame();
  location.reload();
}

export default function App() {
  const state = useStore(game);
  const net = useStore(cloud), load = useStore(saveLoads);
  const [step, setStep] = useState<Step>("title");
  const [draft, setDraft] = useState<Draft>({ name: "", gender: "nam" });
  const [fxOpen, setFxOpen] = useState(() => new URLSearchParams(location.search).has("fx"));
  const { veiled, node: veil } = useVeil();
  // mọi lần chuyển bước đi qua màn loading để không khựng
  const go = (s: Step) => veiled(() => setStep(s));

  useEffect(startCloud, []);
  useEffect(() => {
    const onOpenFx = () => setFxOpen(true);
    window.addEventListener("ccn:open-fx", onOpenFx);
    return () => window.removeEventListener("ccn:open-fx", onOpenFx);
  }, []);

  const closeFx = () => {
    setFxOpen(false);
    const url = new URL(location.href);
    if (url.searchParams.has("fx")) {
      url.searchParams.delete("fx");
      history.replaceState(null, "", url.toString());
    }
  };

  if (fxOpen) return <PixelFxShowcase onBack={closeFx} />;

  return <>{screen()}{veil}<SaveConflict /><AnnouncementDock /><BgmPlayer />{DEBUG_ENABLED && <button className="dbg-fab dbg-reset" onClick={restart}>Xoá save</button>}</>;

  function screen() {
    // đang hỏi máy chủ có ván mới hơn không: chưa vào chơi để khỏi chơi trên ván cũ
    if (net.phase === "kiem-tra") return <div className="boot" role="status"><b aria-hidden="true">蠱</b><small>Đang tìm ván của bạn trên máy chủ…</small></div>;
    const title = <TitleScreen reset={wasReset} onCreate={() => go("create")} />;
    if (net.phase === "khach") return title; // bắt buộc đăng nhập
    if (state.character && state.progress) return <MainScreen key={load} />;
    if (net.phase === "vao" && !(net.user && net.synced)) return title; // chưa biết máy chủ có nhân vật chưa

    switch (step) {
      case "title":
        return title;
      case "create":
        return (
          <CreateCharacter
            initial={draft}
            onBack={() => go("title")}
            onNext={(name, gender) => { setDraft((d) => ({ ...d, name, gender })); go("region"); }}
          />
        );
      case "region":
        return (
          <RegionSelect
            onBack={() => go("create")}
            onConfirm={(factionId) => {
              setDraft((d) => ({ ...d, regionId: START_REGION, factionId }));
              go("awaken");
            }}
          />
        );
      case "awaken":
        return (
          <Awakening
            name={draft.name}
            gender={draft.gender}
            aptitude={draft.aptitude}
            onRolled={(aptitude) => setDraft((d) => ({ ...d, aptitude }))}
            onNext={() => veiled(() => {
              setStep("title"); // xoá nhân vật hay đổi tài khoản thì bắt đầu lại từ màn tiêu đề
              startNewGame({
                name: draft.name,
                gender: draft.gender,
                aptitude: draft.aptitude!,
                regionId: draft.regionId!,
                factionId: draft.factionId!,
                createdAt: Date.now(),
              });
            })
            }
          />
        );
    }
  }
}
