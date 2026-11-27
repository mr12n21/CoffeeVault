<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import BeanSelect from "../components/BeanSelect.vue";
import Icon from "../components/Icon.vue";
import TopBar from "../components/TopBar.vue";
import { goBack } from "../lib/nav";
import { deleteNote, saveNote, state } from "../lib/store";
import { toast } from "../lib/toast";
import type { Note } from "../lib/types";
import { nowIso, uid } from "../lib/util";

const route = useRoute();
const router = useRouter();
const isNew = route.params.id === "new";
const existing = state.notes.find((n) => n.id === route.params.id);

const note = ref<Note>(
  existing
    ? { ...existing }
    : { id: uid(), title: "", beanId: (route.query.bean as string) || null, body: "", createdAt: nowIso(), updatedAt: nowIso() },
);
const beanId = ref(note.value.beanId ?? "");
let saved = JSON.stringify([note.value.title, note.value.body, beanId.value]);
const dirty = () => JSON.stringify([note.value.title, note.value.body, beanId.value]) !== saved;

async function persist() {
  if (!note.value.title.trim() && !note.value.body.trim()) return;
  await saveNote({ ...note.value, beanId: beanId.value || null });
  saved = JSON.stringify([note.value.title, note.value.body, beanId.value]);
}

async function save() {
  await persist();
  toast("Uloženo");
  goBack(router, "/notes");
}

async function remove() {
  if (!confirm("Smazat tento zápisek?")) return;
  await deleteNote(note.value.id);
  saved = "";
  goBack(router, "/notes");
}

// Never lose text: autosave when leaving the screen.
onBeforeUnmount(() => {
  if (saved && dirty()) persist();
});
</script>

<template>
  <div v-if="isNew || existing" class="page">
    <TopBar :title="isNew ? 'Nový zápisek' : 'Zápisek'" back="/notes">
      <button v-if="!isNew" class="icon-btn" aria-label="Smazat" @click="remove"><Icon name="trash" /></button>
      <button class="btn small primary" @click="save">Uložit</button>
    </TopBar>
    <div class="stack">
      <input v-model="note.title" placeholder="Název (např. V60 — světlá Etiopie)" style="font-size: 18px; font-weight: 600" />
      <BeanSelect v-model="beanId" optional label="Ke kávě (nepovinné)" />
      <textarea v-model="note.body" rows="16" placeholder="15 g / 250 g vody, 94 °C&#10;mletí 5.2 (ZP6)&#10;0:00 bloom 45 g…&#10;&#10;Chuť: …" />
    </div>
  </div>
  <div v-else class="page"><TopBar title="Zápisek" back="/notes" /><p class="empty">Zápisek neexistuje.</p></div>
</template>
