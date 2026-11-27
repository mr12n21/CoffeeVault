<script setup lang="ts">
import { computed, ref } from "vue";
import Icon from "../components/Icon.vue";
import TopBar from "../components/TopBar.vue";
import { beanById, state } from "../lib/store";
import { fmtDate, matches } from "../lib/util";

const q = ref("");
const notes = computed(() =>
  state.notes
    .map((n) => ({ note: n, bean: beanById(n.beanId) }))
    .filter(({ note, bean }) => matches(q.value, note.title, note.body, bean?.name, bean?.roaster))
    .sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt)),
);
</script>

<template>
  <div class="page">
    <TopBar title="Recepty a zápisky" />
    <p v-if="!state.notes.length" class="empty">
      Recepty, ochutnávky, nastavení mlýnku…<br />Prostě text, nic složitého.
    </p>
    <template v-else>
      <input v-model="q" class="search" type="search" placeholder="Hledat v zápiscích…" />
      <div class="list">
        <RouterLink v-for="{ note, bean } in notes" :key="note.id" :to="`/notes/${note.id}`" class="card">
          <div class="row">
            <div class="grow ellipsis" style="font-weight: 600">{{ note.title || "Bez názvu" }}</div>
            <span class="muted small">{{ fmtDate(note.updatedAt.slice(0, 10)) }}</span>
          </div>
          <div v-if="bean" class="small" style="color: var(--accent)">{{ bean.name }}</div>
          <div class="muted small clamp2">{{ note.body }}</div>
        </RouterLink>
      </div>
      <p v-if="!notes.length" class="empty">Nic neodpovídá.</p>
    </template>
    <RouterLink to="/notes/new" class="fab" aria-label="Nový zápisek"><Icon name="plus" :size="26" /></RouterLink>
  </div>
</template>
