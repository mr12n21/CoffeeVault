<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import Icon from "../components/Icon.vue";
import TopBar from "../components/TopBar.vue";
import { goBack } from "../lib/nav";
import { addPhoto, beanById, emptyBean, saveBean, state } from "../lib/store";
import { toast } from "../lib/toast";
import type { Bean } from "../lib/types";

const route = useRoute();
const router = useRouter();
const editingId = route.params.id as string | undefined;
const existing = editingId ? beanById(editingId) : undefined;

// Scan results (if we came from the scan screen) are consumed once.
const draft = editingId ? null : state.draft;
state.draft = null;

const bean = ref<Bean>(existing ? JSON.parse(JSON.stringify(existing)) : { ...emptyBean(), ...(draft?.bean ?? {}) });
const lines = ref<string[]>(draft?.lines ?? []);
const photos = draft?.photos ?? [];
const keepPhotos = ref(true);
const saving = ref(false);

type FieldKey = "name" | "roaster" | "origin" | "region" | "variety" | "process" | "roastLevel" | "altitude" | "tastingNotes" | "notes";
const fields: { key: FieldKey; label: string; placeholder?: string; half?: boolean }[] = [
  { key: "name", label: "Název" , placeholder: "např. Gichathaini AA" },
  { key: "roaster", label: "Pražírna", half: true },
  { key: "origin", label: "Země", half: true },
  { key: "region", label: "Region", half: true },
  { key: "variety", label: "Odrůda", half: true },
  { key: "process", label: "Zpracování", half: true },
  { key: "roastLevel", label: "Pražení", placeholder: "filtr / espresso / omni", half: true },
  { key: "altitude", label: "Nadmořská výška", half: true },
];

// Tap-to-fill: the last focused field receives a tapped OCR line.
const focused = ref<FieldKey | `extra:${number}`>("name");
const usedLines = ref(new Set<string>());
function insertLine(text: string) {
  const f = focused.value;
  if (f.startsWith("extra:")) {
    const x = bean.value.extra[Number(f.slice(6))];
    if (x) x.value = x.value ? `${x.value} ${text}` : text;
  } else {
    const k = f as FieldKey;
    const sep = k === "notes" || k === "tastingNotes" ? (k === "notes" ? "\n" : ", ") : " ";
    bean.value[k] = bean.value[k] ? `${bean.value[k]}${sep}${text}` : text;
  }
  usedLines.value = new Set(usedLines.value).add(text);
}
const fieldLabel = computed(() => {
  const f = focused.value;
  if (f.startsWith("extra:")) return bean.value.extra[Number(f.slice(6))]?.label || "vlastní pole";
  return { tastingNotes: "Chuťový profil", notes: "Poznámky" }[f as string] ?? fields.find((x) => x.key === f)?.label ?? "";
});

function addExtra() {
  bean.value.extra.push({ label: "", value: "" });
  focused.value = `extra:${bean.value.extra.length - 1}`;
}

async function save() {
  if (!bean.value.name.trim()) {
    toast("Vyplň aspoň název");
    return;
  }
  saving.value = true;
  try {
    const saved = await saveBean({ ...bean.value, name: bean.value.name.trim() });
    if (keepPhotos.value) for (const p of photos) await addPhoto(saved.id, p);
    toast("Uloženo");
    if (existing) goBack(router, `/beans/${saved.id}`);
    else router.replace(`/beans/${saved.id}`);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="page">
    <TopBar :title="existing ? 'Upravit kávu' : 'Nová káva'" back="/beans">
      <button class="btn small primary" :disabled="saving" @click="save">Uložit</button>
    </TopBar>

    <div v-if="lines.length" class="card ocr">
      <div class="small muted" style="margin-bottom: 8px">
        Klepni na text → vloží se do pole <b style="color: var(--accent)">{{ fieldLabel }}</b>
      </div>
      <div class="chips">
        <button v-for="l in lines" :key="l" class="chip" :class="{ used: usedLines.has(l) }" @mousedown.prevent @click="insertLine(l)">{{ l }}</button>
      </div>
    </div>

    <div class="form">
      <label v-for="f in fields" :key="f.key" class="field" :class="{ half: f.half }">
        <span>{{ f.label }}</span>
        <input v-model="bean[f.key]" :placeholder="f.placeholder" @focus="focused = f.key" />
      </label>
      <label class="field half">
        <span>Datum pražení</span>
        <input v-model="bean.roastDate" type="date" />
      </label>
      <label class="field full">
        <span>Chuťový profil</span>
        <input v-model="bean.tastingNotes" placeholder="třešeň, kakao, jasmín" @focus="focused = 'tastingNotes'" />
      </label>

      <div v-for="(x, i) in bean.extra" :key="i" class="full row extra">
        <input v-model="x.label" class="lbl" placeholder="Název pole" />
        <input v-model="x.value" class="grow" placeholder="Hodnota" @focus="focused = `extra:${i}`" />
        <button class="icon-btn" aria-label="Odebrat pole" @click="bean.extra.splice(i, 1)"><Icon name="close" :size="18" /></button>
      </div>
      <button class="btn small full" style="justify-self: start" @click="addExtra"><Icon name="plus" :size="18" /> Vlastní pole</button>

      <label class="field full">
        <span>Poznámky</span>
        <textarea v-model="bean.notes" rows="4" placeholder="Cokoliv dalšího…" @focus="focused = 'notes'" />
      </label>
    </div>

    <label v-if="photos.length" class="row" style="margin-top: 14px">
      <input v-model="keepPhotos" type="checkbox" style="width: 22px; min-height: 22px" />
      <span>Uložit {{ photos.length }} {{ photos.length === 1 ? "fotku" : "fotky" }} obalu ke kávě</span>
    </label>

    <button class="btn primary block" style="margin-top: 18px" :disabled="saving" @click="save">Uložit kávu</button>
  </div>
</template>

<style scoped>
.form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.form > .field, .form > .full { grid-column: 1 / -1; }
.form > .field.half { grid-column: auto; }
.extra .lbl { width: 38%; flex: none; }
.ocr { margin-bottom: 14px; max-height: 28vh; overflow: auto; position: sticky; top: calc(56px + var(--safe-top)); z-index: 4; }
.chip.used { opacity: .45; }
</style>
