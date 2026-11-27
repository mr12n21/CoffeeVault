import { ref } from "vue";

export const toastText = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

export function toast(text: string) {
  toastText.value = text;
  clearTimeout(timer);
  timer = setTimeout(() => (toastText.value = ""), 2500);
}
