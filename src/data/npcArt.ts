/**
 * Chân dung NPC trong hộp thoại cảnh (prompt CD-xx trong docs/collab/prompt-chan-dung.md).
 * Ảnh Gemini tạo, đã tách nền trắng (giữ mép mực mềm), cắt sát, cao 520px, webp trong suốt.
 * Người nói chưa có ảnh thì hộp thoại hiện ấn chữ (`SPEAKERS[..].seal`).
 */
import type { SpeakerId } from "./mainScenes";
import hocDuongGiaLao from "../assets/art/npc/hoc-duong-gia-lao.webp";

/** CD-01: Học đường gia lão (dùng chung cho trưởng lão học đường các phe — ảnh không có dấu gia tộc) */
export const NPC_ART: Partial<Record<SpeakerId, string>> = {
  lao: hocDuongGiaLao,
};
