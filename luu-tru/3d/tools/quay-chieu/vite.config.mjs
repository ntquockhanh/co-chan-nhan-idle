import { tmpdir } from "node:os";
export default { root: process.cwd(), configFile: false, cacheDir: `${tmpdir()}/ccn-quay-vite`, server: { port: 5199, strictPort: true, hmr: false, host: "127.0.0.1" }, optimizeDeps: { entries: ["luu-tru/3d/tools/quay-chieu/index.html"] } };
