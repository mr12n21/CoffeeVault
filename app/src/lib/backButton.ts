// Android hardware/gesture back: close the topmost sheet/overlay first, then navigate back,
// and only leave the app from the main screen.
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { onBeforeUnmount, watch, type Ref } from "vue";
import type { Router } from "vue-router";

const closers: (() => void)[] = [];

/** While `open` is true, the back button sets it to false instead of navigating. */
export function closeOnBack(open: Ref<boolean>) {
  const close = () => (open.value = false);
  const remove = () => {
    const i = closers.lastIndexOf(close);
    if (i >= 0) closers.splice(i, 1);
  };
  watch(open, (v) => (v ? closers.push(close) : remove()), { immediate: true });
  onBeforeUnmount(remove);
}

export function setupBackButton(router: Router) {
  if (!Capacitor.isNativePlatform()) return;
  App.addListener("backButton", () => {
    const close = closers.pop();
    if (close) return close();
    if (window.history.state?.back) return router.back();
    if (router.currentRoute.value.path !== "/freezer") return router.replace("/freezer");
    App.exitApp();
  });
}
