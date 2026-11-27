<script setup lang="ts">
// Two buttons: take a photo with the camera, or pick (several) from the gallery.
import { ref } from "vue";
import Icon from "./Icon.vue";

defineProps<{ busy?: boolean; cameraLabel?: string }>();
const emit = defineEmits<{ files: [File[]] }>();
const cam = ref<HTMLInputElement>();
const gal = ref<HTMLInputElement>();

function onChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = "";
  if (files.length) emit("files", files);
}
</script>

<template>
  <div class="row">
    <button class="btn grow" :disabled="busy" @click="cam?.click()">
      <Icon name="camera" /> {{ cameraLabel ?? "Vyfotit" }}
    </button>
    <button class="btn grow" :disabled="busy" @click="gal?.click()"><Icon name="image" /> Z galerie</button>
    <input ref="cam" type="file" accept="image/*" capture="environment" hidden @change="onChange" />
    <input ref="gal" type="file" accept="image/*" multiple hidden @change="onChange" />
  </div>
</template>
