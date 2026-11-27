<script setup lang="ts">
import { ref, watchEffect } from "vue";
import { photoUrl } from "../lib/store";
import Icon from "./Icon.vue";

const props = defineProps<{ photoId?: string }>();
const src = ref<string | null>(null);
watchEffect(async () => {
  src.value = props.photoId ? await photoUrl(props.photoId) : null;
});
</script>

<template>
  <div class="thumb">
    <img v-if="src" :src="src" alt="" loading="lazy" />
    <Icon v-else name="bean" />
  </div>
</template>
