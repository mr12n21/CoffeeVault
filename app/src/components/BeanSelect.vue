<script setup lang="ts">
// Native <select> of the user's coffees — fast and familiar on Android.
import { computed } from "vue";
import { state } from "../lib/store";

const props = defineProps<{ optional?: boolean; label?: string }>();
const model = defineModel<string>({ default: "" });

const options = computed(() =>
  state.beans
    .filter((b) => !b.archived || b.id === model.value)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "cs"))
    .map((b) => ({ id: b.id, label: [b.name, b.roaster].filter(Boolean).join(" — ") })),
);
</script>

<template>
  <label class="field">
    <span>{{ props.label ?? "Káva" }}</span>
    <select v-model="model">
      <option value="">{{ optional ? "— bez kávy —" : "Vyber kávu…" }}</option>
      <option v-for="o in options" :key="o.id" :value="o.id">{{ o.label }}</option>
    </select>
    <RouterLink v-if="!options.length" to="/beans/new" class="small" style="color: var(--accent); display: block; margin-top: 6px">
      Zatím nemáš žádnou kávu — přidej ji →
    </RouterLink>
  </label>
</template>
