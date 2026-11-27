<script setup lang="ts">
import { computed, ref } from "vue";
import Icon from "../components/Icon.vue";
import Sheet from "../components/Sheet.vue";
import Thumb from "../components/Thumb.vue";
import TopBar from "../components/TopBar.vue";
import { activeEntriesForBean, state } from "../lib/store";
import { matches } from "../lib/util";

const q = ref("");
const showArchived = ref(false);
const addOpen = ref(false);

const beans = computed(() =>
  state.beans
    .filter((b) => b.archived === showArchived.value)
    .filter((b) => matches(q.value, b.name, b.roaster, b.origin, b.region, b.variety, b.process, b.tastingNotes))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => ({ bean: b, frozen: activeEntriesForBean(b.id).length })),
);
const archivedCount = computed(() => state.beans.filter((b) => b.archived).length);
</script>

<template>
  <div class="page">
    <TopBar title="Kávy" :sub="String(state.beans.length - archivedCount)">
      <button class="icon-btn" aria-label="Přidat kávu" @click="addOpen = true"><Icon name="plus" /></button>
    </TopBar>

    <div v-if="!state.beans.length" class="empty stack">
      <p>Zatím žádné kávy.</p>
      <RouterLink to="/beans/scan" class="btn primary"><Icon name="scan" /> Naskenovat obal</RouterLink>
      <RouterLink to="/beans/new" class="btn">Zadat ručně</RouterLink>
    </div>

    <template v-else>
      <input v-model="q" class="search" type="search" placeholder="Hledat název, pražírnu, původ…" />
      <div class="list">
        <RouterLink v-for="{ bean, frozen } in beans" :key="bean.id" :to="`/beans/${bean.id}`" class="card row" style="padding: 10px">
          <Thumb :photo-id="state.thumbs.get(bean.id)" />
          <div class="grow">
            <div style="font-weight: 600" class="ellipsis">{{ bean.name || "Bez názvu" }}</div>
            <div class="muted small ellipsis">{{ [bean.roaster, bean.origin, bean.process].filter(Boolean).join(" · ") }}</div>
          </div>
          <span v-if="frozen" class="badge"><Icon name="freezer" :size="13" />{{ frozen }}</span>
        </RouterLink>
      </div>
      <p v-if="!beans.length" class="empty">{{ showArchived ? "Žádné archivované kávy." : "Nic neodpovídá." }}</p>
      <div v-if="archivedCount || showArchived" style="text-align: center; margin-top: 16px">
        <button class="btn small" @click="showArchived = !showArchived">
          {{ showArchived ? "Zpět na aktivní" : `Archiv (${archivedCount})` }}
        </button>
      </div>
    </template>

    <button v-if="state.beans.length" class="fab" aria-label="Naskenovat kávu" @click="$router.push('/beans/scan')"><Icon name="scan" :size="26" /></button>

    <Sheet v-model:open="addOpen" title="Přidat kávu">
      <div class="stack">
        <RouterLink to="/beans/scan" class="btn primary block"><Icon name="scan" /> Naskenovat obal</RouterLink>
        <RouterLink to="/beans/new" class="btn block"><Icon name="edit" /> Zadat ručně</RouterLink>
      </div>
    </Sheet>
  </div>
</template>
