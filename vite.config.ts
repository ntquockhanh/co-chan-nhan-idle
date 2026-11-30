import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // Phaser được tách thành chunk riêng, chỉ tải khi vào màn combat
    chunkSizeWarningLimit: 1500,
  },
});
