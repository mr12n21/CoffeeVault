<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import BeanSelect from "../components/BeanSelect.vue";
import Icon from "../components/Icon.vue";
import Sheet from "../components/Sheet.vue";
import TopBar from "../components/TopBar.vue";
import { goBack } from "../lib/nav";
import { activeEntry, beanById, codeTaken, deleteEntry, deleteTube, saveEntry, saveTube, tubeById, tubeHistory } from "../lib/store";
import { toast } from "../lib/toast";
import type { FreezerEntry } from "../lib/types";
import { dayLabel, daysBetween, fmtDate, today } from "../lib/util";

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;

const tube = computed(() => tubeById(id));
const current = computed(() => activeEntry(id));
const bean = computed(() => beanById(current.value?.beanId));
const history = computed(() => tubeHistory(id).filter((e) => e.removedAt));

// ---- take out ----
const outOpen = ref(false);
const outDate = ref(today());
async function takeOut() {
  if (!current.value) return;
  await saveEntry({ ...current.value, removedAt: outDate.value });
  outOpen.value = false;
  toast("Zkumavka je prázdná");
}

// ---- edit entry ----
const editOpen = ref(false);
const draft = ref<FreezerEntry | null>(null);
function openEdit(e: FreezerEntry) {
  draft.value = { ...e };
  editOpen.value = true;
}
async function saveDraft() {
  if (!draft.value?.beanId) return;
  await saveEntry({ ...draft.value, grams: draft.value.grams || null, note: draft.value.note.trim() });
  editOpen.value = false;
}
async function removeEntry(e: FreezerEntry) {
  if (!confirm("Smazat tento záznam z historie?")) return;
  await deleteEntry(e.id);
  editOpen.value = false;
}

// ---- tube settings ----
const tubeOpen = ref(false);
const code = ref("");
const tubeNote = ref("");
function openTube() {
  code.value = tube.value!.code;
  tubeNote.value = tube.value!.note;
  tubeOpen.value = true;
}
async function saveTubeSettings() {
  if (!code.value.trim()) return;
  if (codeTaken(code.value, id)) return toast("Tento kód už má jiná zkumavka");
  await saveTube({ ...tube.value!, code: code.value, note: tubeNote.value.trim() });
  tubeOpen.value = false;
}
async function removeTube() {
  if (!confirm(`Smazat zkumavku ${tube.value!.code} včetně její historie?`)) return;
  await deleteTube(id);
  goBack(router, "/freezer");
}
</script>

<template>
  <div v-if="tube" class="page">
    <TopBar :title="`Zkumavka ${tube.code}`" back="/freezer">
      <button class="icon-btn" aria-label="Upravit zkumavku" @click="openTube"><Icon name="edit" /></button>
    </TopBar>
    <p v-if="tube.note" class="muted" style="margin-bottom: 12px">{{ tube.note }}</p>

    <div v-if="current" class="card stack">
      <RouterLink :to="`/beans/${current.beanId}`">
        <div style="font-size: 19px; font-weight: 700">{{ bean?.name ?? "Neznámá káva" }}</div>
        <div class="muted">{{ [bean?.roaster, bean?.origin].filter(Boolean).join(" · ") }}</div>
      </RouterLink>
      <dl class="kv">
        <template v-if="current.grams"><dt>Množství</dt><dd>{{ current.grams }} g</dd></template>
        <dt>Zmraženo</dt><dd>{{ fmtDate(current.frozenAt) }} <span class="muted">({{ dayLabel(daysBetween(current.frozenAt)) }})</span></dd>
        <template v-if="bean?.roastDate"><dt>Praženo</dt><dd>{{ fmtDate(bean.roastDate) }}</dd></template>
        <template v-if="current.note"><dt>Poznámka</dt><dd>{{ current.note }}</dd></template>
      </dl>
      <div class="row">
        <button class="btn primary grow" @click="outDate = today(); outOpen = true">Vyndat</button>
        <button class="btn" @click="openEdit(current)"><Icon name="edit" /> Upravit</button>
      </div>
    </div>

    <div v-else class="card stack" style="text-align: center">
      <p class="muted">Zkumavka je prázdná.</p>
      <RouterLink :to="{ path: '/freezer/fill', query: { tube: id } }" class="btn primary block"><Icon name="freezer" /> Naplnit</RouterLink>
    </div>

    <template v-if="history.length">
      <h2>Historie</h2>
      <div class="list">
        <button v-for="e in history" :key="e.id" class="card row" style="text-align: left; font: inherit; color: inherit" @click="openEdit(e)">
          <div class="grow">
            <div style="font-weight: 600">{{ beanById(e.beanId)?.name ?? "Neznámá káva" }}</div>
            <div class="muted small">{{ fmtDate(e.frozenAt) }} → {{ fmtDate(e.removedAt) }}<span v-if="e.grams"> · {{ e.grams }} g</span></div>
          </div>
        </button>
      </div>
    </template>

    <Sheet v-model:open="outOpen" title="Vyndat z mrazáku">
      <div class="stack">
        <label class="field"><span>Datum vyndání</span><input v-model="outDate" type="date" /></label>
        <button class="btn primary block" @click="takeOut">Vyndat a uvolnit zkumavku</button>
      </div>
    </Sheet>

    <Sheet v-model:open="editOpen" title="Upravit záznam">
      <div v-if="draft" class="stack">
        <BeanSelect v-model="draft.beanId" />
        <div class="grid2">
          <label class="field"><span>Gramů</span><input v-model.number="draft.grams" type="number" inputmode="decimal" min="0" step="0.1" /></label>
          <label class="field"><span>Zmraženo</span><input v-model="draft.frozenAt" type="date" /></label>
        </div>
        <label v-if="draft.removedAt !== null" class="field"><span>Vyndáno</span><input v-model="draft.removedAt" type="date" /></label>
        <label class="field"><span>Poznámka</span><input v-model="draft.note" /></label>
        <button class="btn primary block" :disabled="!draft.beanId" @click="saveDraft">Uložit</button>
        <button class="btn danger block" @click="removeEntry(draft)"><Icon name="trash" /> Smazat záznam</button>
      </div>
    </Sheet>

    <Sheet v-model:open="tubeOpen" title="Zkumavka">
      <div class="stack">
        <label class="field"><span>Kód</span><input v-model="code" /></label>
        <label class="field"><span>Poznámka ke zkumavce</span><input v-model="tubeNote" placeholder="např. velká, modré víčko" /></label>
        <button class="btn primary block" @click="saveTubeSettings">Uložit</button>
        <button class="btn danger block" @click="removeTube"><Icon name="trash" /> Smazat zkumavku</button>
      </div>
    </Sheet>
  </div>
  <div v-else class="page"><TopBar title="Zkumavka" back="/freezer" /><p class="empty">Zkumavka neexistuje.</p></div>
</template>
