import { defineConfig, normalizePath } from "vite";
import uni from "@dcloudio/vite-plugin-uni";

export default defineConfig({
  ssr: { external: ["@vue/server-renderer"] },
  plugins: [
    {
      name: "see-u-ui:markdown-example",
      enforce: "pre",
      transform(code, id) {
        if (process.env.UNI_PLATFORM !== "app" && process.env.UNI_PLATFORM !== "app-harmony") return;
        if (!normalizePath(id).endsWith("/locale-demo/messages/markdown.ts")) return;
        // uni:console also matches the text inside fenced code examples on App.
        // Escape only a dot after a literal "\n" in these translation strings.
        return code.replaceAll("\\nconsole.log(", "\\nconsole\\x2elog(");
      },
    },
    // Use the same package as uni-app's SSR entry. The "vue" alias is a file,
    // so Vite 6 cannot load "vue/server-renderer" as a CommonJS subpath.
    uni({
      vueOptions: { template: { compilerOptions: { ssrRuntimeModuleName: "@vue/server-renderer" } } },
    }),
    {
      name: "see-u-ui:project-i18n",
      enforce: "post",
      config(config) {
        // App and MP inject a Vue I18n 9 adapter that uses removed core APIs.
        // Replace only that adapter, leaving H5 and uni-app x aliases intact.
        const aliases = config.resolve?.alias;
        if (!Array.isArray(aliases)) return;
        for (const alias of aliases) {
          if (
            (alias.find === "vue-i18n" || alias.find === "vue-i18n/runtime") &&
            normalizePath(alias.replacement).endsWith("/lib/vue-i18n/dist/vue-i18n.runtime.esm-bundler.js")
          ) {
            alias.replacement = normalizePath(require.resolve("vue-i18n/dist/vue-i18n.runtime.mjs"));
          }
        }
      },
    },
  ],
  // uni-app starts a separate Vite HMR listener in SSR development mode.
  server: process.env.npm_lifecycle_event === "dev:h5:ssr"
    ? { hmr: { host: "127.0.0.1" } }
    : undefined,
});
