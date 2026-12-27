import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages phục vụ game dưới /co-chan-nhan-idle/, còn dev chạy ở /
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/co-chan-nhan-idle/" : "/",
  plugins: [react()],
  // Chỉ quét thư viện từ trang game; bỏ qua trang cũ trong luu-tru/ (vẫn import three đã gỡ)
  optimizeDeps: { entries: ["index.html"] },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: ["index.html", "admin.html"] }, // game và trang quản trị
  },
}));
