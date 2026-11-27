import type { Router } from "vue-router";

/** Go back if there is in-app history, otherwise replace with a fallback route. */
export function goBack(router: Router, fallback: string) {
  if (window.history.state?.back) router.back();
  else router.replace(fallback);
}
