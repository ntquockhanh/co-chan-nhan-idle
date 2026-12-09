import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages phục vụ game dưới /co-chan-nhan-idle/, còn dev chạy ở /
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/co-chan-nhan-idle/" : "/",
  plugins: [react()],
  build: {
    // Phaser được tách thành chunk riêng, chỉ tải khi vào màn combat
    chunkSizeWarningLimit: 1500,
  },
}));
