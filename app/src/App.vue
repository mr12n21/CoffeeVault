<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import Icon from "./components/Icon.vue";
import { state } from "./lib/store";
import { toastText } from "./lib/toast";

const route = useRoute();
const tab = computed(() => route.meta.tab);
const tabs = [
  { id: "freezer", to: "/freezer", label: "Mrazák", icon: "freezer" },
  { id: "beans", to: "/beans", label: "Kávy", icon: "bean" },
  { id: "notes", to: "/notes", label: "Zápisky", icon: "note" },
  { id: "settings", to: "/settings", label: "Záloha", icon: "gear" },
];
</script>

<template>
  <RouterView v-if="state.ready" v-slot="{ Component }">
    <component :is="Component" :key="$route.fullPath" />
  </RouterView>
  <nav v-if="!route.meta.form" class="tabbar">
    <RouterLink v-for="t in tabs" :key="t.id" :to="t.to" :class="{ on: tab === t.id }" replace>
      <Icon :name="t.icon" />
      {{ t.label }}
    </RouterLink>
  </nav>
  <div v-if="toastText" class="toast">{{ toastText }}</div>
</template>
