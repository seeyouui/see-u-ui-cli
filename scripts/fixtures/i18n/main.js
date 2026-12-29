import { createSSRApp } from "vue";
import { createI18n } from "vue-i18n";
import App from "./App.vue";

export function createApp() {
  const app = createSSRApp(App);
  app.use(createI18n({
    legacy: false,
    locale: "zh-CN",
    messages: { "zh-CN": { greeting: "你好" }, en: { greeting: "Hello" } },
  }));
  return { app };
}
