<script setup lang="ts">
import { closeOnBack } from "../lib/backButton";

defineProps<{ title?: string }>();
const open = defineModel<boolean>("open", { default: false });
closeOnBack(open);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="sheet-backdrop" @click.self="open = false">
      <div class="sheet" role="dialog">
        <h3 v-if="title">{{ title }}</h3>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
