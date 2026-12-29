import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  // uni-app starts a separate Vite HMR listener in SSR development mode.
  server: process.env.npm_lifecycle_event === "dev:h5:ssr"
    ? { hmr: { host: "127.0.0.1" } }
    : undefined,
});
