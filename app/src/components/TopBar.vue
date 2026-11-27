<script setup lang="ts">
import { useRouter } from "vue-router";
import { goBack } from "../lib/nav";
import Icon from "./Icon.vue";

const props = defineProps<{ title: string; sub?: string; back?: string | boolean }>();
const router = useRouter();

const onBack = () => goBack(router, typeof props.back === "string" ? props.back : "/");
</script>

<template>
  <header class="topbar">
    <button v-if="back" class="icon-btn" aria-label="Zpět" @click="onBack"><Icon name="back" /></button>
    <h1>{{ title }} <span v-if="sub" class="sub">{{ sub }}</span></h1>
    <slot />
  </header>
</template>
