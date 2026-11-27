import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "cz.coffeevault.app",
  appName: "CoffeeVault",
  webDir: "dist",
  android: {
    // Nothing is ever loaded from the network; keep the WebView locked down.
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
    // Android 15+ draws edge-to-edge; keep the UI clear of the status/navigation bars.
    adjustMarginsForEdgeToEdge: "auto",
  },
};

export default config;
