<script setup lang="ts">
// Freeze a coffee into one or more empty tubes at once (e.g. a whole bag portioned into doses).
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import BeanSelect from "../components/BeanSelect.vue";
import TopBar from "../components/TopBar.vue";
import { activeEntry, addTubes, codeTaken, saveEntry, state, tubeById } from "../lib/store";
import { goBack } from "../lib/nav";
import { toast } from "../lib/toast";
import { nowIso, today, uid } from "../lib/util";

const route = useRoute();
const router = useRouter();

const beanId = ref<string>((route.query.bean as string) ?? "");
const grams = ref<number | null>(lastGrams());
const date = ref(today());
const note = ref("");
const selected = ref<Set<string>>(new Set(route.query.tube ? [route.query.tube as string] : []));
const newCode = ref("");
const saving = ref(false);

function lastGrams(): number | null {
  try { return Number(localStorage.getItem("cv.grams")) || null; } catch { return null; }
}

const empties = computed(() => state.tubes.filter((t) => !activeEntry(t.id)));

function toggle(id: string) {
  const s = new Set(selected.value);
  if (s.has(id)) s.delete(id); else s.add(id);
  selected.value = s;
}

async function addTube() {
  const code = newCode.value.trim();
  if (!code) return;
  if (codeTaken(code)) return toast(`Zkumavka ${code} už existuje`);
  await addTubes([code]);
  const t = state.tubes.find((x) => x.code === code);
  if (t) toggle(t.id);
  newCode.value = "";
}

const canSave = computed(() => beanId.value && selected.value.size && date.value && !saving.value);

async function save() {
  if (!canSave.value) return;
  saving.value = true;
  try { localStorage.setItem("cv.grams", String(grams.value ?? "")); } catch { /* ignore */ }
  const ids = [...selected.value].filter((id) => tubeById(id) && !activeEntry(id));
  for (const tubeId of ids) {
    await saveEntry({ id: uid(), tubeId, beanId: beanId.value, grams: grams.value || null, frozenAt: date.value, removedAt: null, note: note.value.trim(), createdAt: nowIso() });
  }
  toast(ids.length === 1 ? "Zamraženo" : `Zamraženo do ${ids.length} zkumavek`);
  goBack(router, "/freezer");
}
</script>

<template>
  <div class="page">
    <TopBar title="Zamrazit kávu" back="/freezer" />
    <div class="stack">
      <BeanSelect v-model="beanId" />
      <div class="grid2">
        <label class="field"><span>Gramů v každé</span><input v-model.number="grams" type="number" inputmode="decimal" min="0" step="0.1" placeholder="např. 18" /></label>
        <label class="field"><span>Zmraženo</span><input v-model="date" type="date" /></label>
      </div>
      <label class="field"><span>Poznámka (nepovinné)</span><input v-model="note" placeholder="např. pro espresso" /></label>
    </div>

    <h2>Zkumavky · vybráno {{ selected.size }}</h2>
    <div class="chips">
      <button v-for="t in empties" :key="t.id" class="chip" :class="{ on: selected.has(t.id) }" @click="toggle(t.id)">{{ t.code }}</button>
    </div>
    <p v-if="!empties.length" class="muted small">Žádná prázdná zkumavka — přidej novou:</p>
    <div class="row" style="margin-top: 10px">
      <input v-model="newCode" class="grow" placeholder="Nová zkumavka (kód)" @keyup.enter="addTube" />
      <button class="btn" :disabled="!newCode.trim()" @click="addTube">Přidat</button>
    </div>

    <button class="btn primary block" style="margin-top: 22px" :disabled="!canSave" @click="save">
      Zamrazit{{ selected.size > 1 ? ` (${selected.size}×)` : "" }}
    </button>
  </div>
</template>
