import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { applyPaperBackground } from "./art/ui";

applyPaperBackground();

// Chặn kéo thả mọi hình ảnh trong toàn bộ game
document.addEventListener("dragstart", (e) => {
  if (e.target instanceof Element && e.target.closest("img, svg, picture")) {
    e.preventDefault();
  }
}, { capture: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// màn loading (index.html) tan đi khi phông đã tải, để chữ Hán bút lông không nhảy phông
document.fonts.ready.then(() => {
  const boot = document.getElementById("boot");
  boot?.classList.add("done");
  setTimeout(() => boot?.remove(), 800);
});

// PWA: chỉ đăng ký service worker ở bản build production
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
