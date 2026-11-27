<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Icon from "../components/Icon.vue";
import Sheet from "../components/Sheet.vue";
import TopBar from "../components/TopBar.vue";
import { parseCodes } from "../lib/codes";
import { activeEntry, addTubes, beanById, codeTaken, state } from "../lib/store";
import { toast } from "../lib/toast";
import { compareCodes, daysBetween, fmtDate, matches } from "../lib/util";

const mode = ref<"tubes" | "beans">(read("cv.freezerMode", "tubes") as "tubes" | "beans");
const filter = ref<"all" | "full" | "empty">("all");
const q = ref("");
watch(mode, (v) => write("cv.freezerMode", v));

function read(k: string, d: string) {
  try { return localStorage.getItem(k) ?? d; } catch { return d; }
}
function write(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* ignore */ }
}

const tiles = computed(() =>
  state.tubes
    .map((t) => {
      const e = activeEntry(t.id);
      const bean = e ? beanById(e.beanId) : undefined;
      return { tube: t, entry: e, bean };
    })
    .filter((x) => (filter.value === "full" ? x.entry : filter.value === "empty" ? !x.entry : true))
    .filter((x) => matches(q.value, x.tube.code, x.tube.note, x.bean?.name, x.bean?.roaster, x.bean?.origin)),
);

const fullCount = computed(() => state.tubes.filter((t) => activeEntry(t.id)).length);
const totalGrams = computed(() =>
  state.entries.filter((e) => !e.removedAt).reduce((s, e) => s + (e.grams ?? 0), 0),
);

const byBean = computed(() => {
  const groups = new Map<string, { beanId: string; name: string; sub: string; codes: { id: string; code: string }[]; grams: number; oldest: string }>();
  for (const e of state.entries) {
    if (e.removedAt) continue;
    const tube = state.tubes.find((t) => t.id === e.tubeId);
    if (!tube) continue;
    const bean = beanById(e.beanId);
    let g = groups.get(e.beanId);
    if (!g) {
      g = { beanId: e.beanId, name: bean?.name ?? "Neznámá káva", sub: [bean?.roaster, bean?.origin].filter(Boolean).join(" · "), codes: [], grams: 0, oldest: e.frozenAt };
      groups.set(e.beanId, g);
    }
    g.codes.push({ id: tube.id, code: tube.code });
    g.grams += e.grams ?? 0;
    if (e.frozenAt < g.oldest) g.oldest = e.frozenAt;
  }
  return [...groups.values()]
    .filter((g) => matches(q.value, g.name, g.sub, ...g.codes.map((c) => c.code)))
    .map((g) => ({ ...g, codes: g.codes.sort((a, b) => compareCodes(a.code, b.code)) }))
    .sort((a, b) => a.name.localeCompare(b.name, "cs"));
});

// ---- add tubes ----
const addOpen = ref(false);
const codesInput = ref("");
const parsed = computed(() => parseCodes(codesInput.value));
const newCodes = computed(() => parsed.value.filter((c) => !codeTaken(c)));
async function saveTubes() {
  const codes = newCodes.value;
  await addTubes(codes);
  toast(`Přidáno zkumavek: ${codes.length}`);
  codesInput.value = "";
  addOpen.value = false;
}
</script>

<template>
  <div class="page">
    <TopBar title="Mrazák" :sub="state.tubes.length ? `${fullCount}/${state.tubes.length} · ${totalGrams} g` : ''">
      <button class="icon-btn" aria-label="Přidat zkumavky" @click="addOpen = true"><Icon name="plus" /></button>
    </TopBar>

    <div v-if="!state.tubes.length" class="empty stack">
      <p>Zatím nemáš žádné zkumavky.</p>
      <p class="small">Přidej je s vlastními čísly, např. <b>01-20</b>.</p>
      <button class="btn primary" @click="addOpen = true"><Icon name="plus" /> Přidat zkumavky</button>
    </div>

    <template v-else>
      <div class="seg">
        <button :class="{ on: mode === 'tubes' }" @click="mode = 'tubes'">Zkumavky</button>
        <button :class="{ on: mode === 'beans' }" @click="mode = 'beans'">Podle kávy</button>
      </div>
      <input v-model="q" class="search" type="search" placeholder="Hledat číslo, kávu, pražírnu…" />

      <template v-if="mode === 'tubes'">
        <div class="chips" style="margin-bottom: 12px">
          <button class="chip" :class="{ on: filter === 'all' }" @click="filter = 'all'">Vše</button>
          <button class="chip" :class="{ on: filter === 'full' }" @click="filter = 'full'">Plné</button>
          <button class="chip" :class="{ on: filter === 'empty' }" @click="filter = 'empty'">Prázdné</button>
        </div>
        <div class="tubes">
          <RouterLink v-for="x in tiles" :key="x.tube.id" :to="`/freezer/${x.tube.id}`" class="tube" :class="{ empty: !x.entry }">
            <div class="code">{{ x.tube.code }}</div>
            <template v-if="x.entry">
              <div class="name clamp2">{{ x.bean?.name ?? "?" }}</div>
              <div class="meta">
                <span v-if="x.entry.grams">{{ x.entry.grams }} g · </span>{{ daysBetween(x.entry.frozenAt) }} d
              </div>
            </template>
            <div v-else class="meta">prázdná</div>
          </RouterLink>
        </div>
        <p v-if="!tiles.length" class="empty">Nic neodpovídá.</p>
      </template>

      <template v-else>
        <div class="list">
          <div v-for="g in byBean" :key="g.beanId" class="card">
            <RouterLink :to="`/beans/${g.beanId}`" class="row">
              <div class="grow">
                <div style="font-weight: 600">{{ g.name }}</div>
                <div class="muted small ellipsis">{{ g.sub }}</div>
              </div>
              <span class="badge">{{ g.codes.length }}× · {{ g.grams }} g</span>
            </RouterLink>
            <div class="chips" style="margin-top: 10px">
              <RouterLink v-for="c in g.codes" :key="c.id" :to="`/freezer/${c.id}`" class="chip">{{ c.code }}</RouterLink>
            </div>
            <div class="muted small" style="margin-top: 8px">Nejstarší zmraženo {{ fmtDate(g.oldest) }}</div>
          </div>
        </div>
        <p v-if="!byBean.length" class="empty">V mrazáku zatím nic není.</p>
      </template>
    </template>

    <RouterLink v-if="state.tubes.length" to="/freezer/fill" class="fab" aria-label="Zamrazit kávu"><Icon name="freezer" :size="26" /></RouterLink>

    <Sheet v-model:open="addOpen" title="Nové zkumavky">
      <div class="stack">
        <label class="field">
          <span>Čísla / kódy</span>
          <input v-model="codesInput" placeholder="např. 01-20 nebo A1, A2, B1" autofocus />
        </label>
        <p class="muted small">
          Rozsah zapiš jako <b>01-20</b>, víc kódů odděl čárkou.
          <template v-if="parsed.length">
            Vytvoří se {{ newCodes.length }}<template v-if="parsed.length > newCodes.length"> ({{ parsed.length - newCodes.length }} už existuje)</template>.
          </template>
        </p>
        <button class="btn primary block" :disabled="!newCodes.length" @click="saveTubes">Přidat</button>
      </div>
    </Sheet>
  </div>
</template>

<style scoped>
.tubes { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; }
.tube { background: var(--surface); border: 1px solid var(--line); border-left: 4px solid var(--ice); border-radius: 12px;
  padding: 10px 10px 9px; min-height: 96px; display: flex; flex-direction: column; gap: 3px; }
.tube.empty { border-style: dashed; border-left: 1px dashed var(--line); background: transparent; }
.code { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.name { font-size: 13px; line-height: 1.25; font-weight: 500; }
.meta { font-size: 12px; color: var(--muted); margin-top: auto; }
</style>
