import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router";
import { setupBackButton } from "./lib/backButton";
import { load } from "./lib/store";
import "./style.css";

// Ask the browser not to evict our data under storage pressure (no-op inside the Android app).
navigator.storage?.persist?.().catch(() => {});

load().catch((e) => {
  console.error(e);
  alert("Nepodařilo se otevřít data aplikace: " + e);
});

setupBackButton(router);
createApp(App).use(router).mount("#app");
