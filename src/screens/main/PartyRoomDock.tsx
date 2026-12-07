import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { playerTag, worldStore, type WorldStore } from "../../game/worldStore";
import { applyBundle, bundleEmpty, bundleText, claimMail, type Party } from "../../game/party";
import { updateProgress } from "../../game/gameStore";
import PartyRoom from "./PartyRoom";

/**
 * Phòng trận tổ đội luôn hiện ở mọi tab (tổ mở trận thì tổ viên thấy ngay để vào),
 * và nhận đồ tổ trưởng chia ngay khi có.
 */
export default function PartyRoomDock({ c, p }: { c: Character; p: Progress }) {
  const [store, setStore] = useState<WorldStore | null>(null);
  const [party, setParty] = useState<Party | null>(null);
  const [got, setGot] = useState("");
  const tag = playerTag(c.name);
  const pid = p.party.id;
  useEffect(() => { void worldStore().then(setStore); }, []);
  useEffect(() => {
    if (!store || !pid) { setParty(null); return; }
    return store.watch("party", pid, (d) => {
      const pt = d && Array.isArray(d.memberTags) && (d.memberTags as string[]).includes(tag) ? (d as unknown as Party) : null;
      setParty(pt);
    });
  }, [store, pid, tag]);
  // đồ tổ trưởng chia: bớt khỏi tổ trước rồi mới cho vào save
  const mail = party?.mail?.[tag];
  const hasMail = !bundleEmpty(mail);
  useEffect(() => {
    if (!store || !party || !hasMail) return;
    void claimMail(store, party.id, tag).then((b) => {
      if (!b || bundleEmpty(b)) return;
      const t = `Tổ trưởng chia cho ta: ${bundleText(b)}.`;
      updateProgress((_cc, pp) => { const q = applyBundle(pp, b); return { ...q, log: [t, ...q.log].slice(0, 40) }; });
      setGot(t);
    });
  }, [store, party?.id, hasMail, tag]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!store) return null;
  return <>
    {party && <PartyRoom store={store} party={party} c={c} p={p} tag={tag} onFinish={() => {}} />}
    {got && <div className="room-box room-dock room-toast small" role="status"><span>{got}</span> <button className="btn btn-sm" onClick={() => setGot("")}>Đóng</button></div>}
  </>;
}
