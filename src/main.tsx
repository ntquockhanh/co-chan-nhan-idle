import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { applyPaperBackground } from "./art/ui";

applyPaperBackground();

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
if ((import.meta as { env?: { PROD?: boolean } }).env?.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
