<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import Gallery from "../components/Gallery.vue";
import Icon from "../components/Icon.vue";
import TopBar from "../components/TopBar.vue";
import { goBack } from "../lib/nav";
import { activeEntriesForBean, beanById, deleteBean, saveBean, state, tubeById } from "../lib/store";
import { toast } from "../lib/toast";
import { compareCodes, dayLabel, daysBetween, fmtDate } from "../lib/util";

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;
const bean = computed(() => beanById(id));

const facts = computed(() => {
  const b = bean.value;
  if (!b) return [];
  return [
    ["Pražírna", b.roaster],
    ["Země", b.origin],
    ["Region", b.region],
    ["Odrůda", b.variety],
    ["Zpracování", b.process],
    ["Pražení", b.roastLevel],
    ["Výška", b.altitude],
    ["Praženo", b.roastDate ? `${fmtDate(b.roastDate)} (před ${dayLabel(daysBetween(b.roastDate))})` : ""],
    ...b.extra.map((x) => [x.label || "—", x.value]),
  ].filter(([, v]) => v);
});

const frozen = computed(() =>
  activeEntriesForBean(id)
    .map((e) => ({ entry: e, tube: tubeById(e.tubeId) }))
    .filter((x) => x.tube)
    .sort((a, b) => compareCodes(a.tube!.code, b.tube!.code)),
);
const frozenGrams = computed(() => frozen.value.reduce((s, x) => s + (x.entry.grams ?? 0), 0));
const notes = computed(() => state.notes.filter((n) => n.beanId === id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));

async function toggleArchive() {
  await saveBean({ ...bean.value!, archived: !bean.value!.archived });
  toast(bean.value!.archived ? "Přesunuto do archivu" : "Obnoveno z archivu");
}

async function remove() {
  const n = frozen.value.length;
  const msg = n
    ? `Káva je v ${n} zkumavkách. Smazáním se vyprázdní a zmizí i její historie a fotky. Opravdu smazat?`
    : "Smazat kávu včetně fotek? Tip: místo smazání ji můžeš archivovat.";
  if (!confirm(msg)) return;
  await deleteBean(id);
  toast("Smazáno");
  goBack(router, "/beans");
}
</script>

<template>
  <div v-if="bean" class="page">
    <TopBar title="" back="/beans">
      <RouterLink :to="`/beans/${id}/edit`" class="icon-btn" aria-label="Upravit"><Icon name="edit" /></RouterLink>
    </TopBar>

    <h1 style="font-size: 26px">{{ bean.name }}</h1>
    <p class="muted" style="margin: 2px 0 14px">
      {{ [bean.roaster, bean.origin].filter(Boolean).join(" · ") }}
      <span v-if="bean.archived" class="badge" style="margin-left: 6px">archiv</span>
    </p>

    <Gallery :bean-id="id" />

    <template v-if="bean.tastingNotes">
      <h2>Chuťový profil</h2>
      <p style="font-size: 17px">{{ bean.tastingNotes }}</p>
    </template>

    <template v-if="facts.length">
      <h2>Údaje</h2>
      <dl class="kv card">
        <template v-for="[k, v] in facts" :key="k + v"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
      </dl>
    </template>

    <template v-if="bean.notes">
      <h2>Poznámky</h2>
      <p class="prewrap card">{{ bean.notes }}</p>
    </template>

    <h2>V mrazáku<template v-if="frozen.length"> · {{ frozen.length }}× · {{ frozenGrams }} g</template></h2>
    <div v-if="frozen.length" class="chips">
      <RouterLink v-for="x in frozen" :key="x.entry.id" :to="`/freezer/${x.tube!.id}`" class="chip">
        {{ x.tube!.code }}<span class="muted" v-if="x.entry.grams"> · {{ x.entry.grams }} g</span>
      </RouterLink>
    </div>
    <RouterLink :to="{ path: '/freezer/fill', query: { bean: id } }" class="btn block" style="margin-top: 10px">
      <Icon name="freezer" /> Zamrazit do zkumavek
    </RouterLink>

    <h2>Zápisky</h2>
    <div class="list">
      <RouterLink v-for="n in notes" :key="n.id" :to="`/notes/${n.id}`" class="card">
        <div style="font-weight: 600">{{ n.title || "Bez názvu" }}</div>
        <div class="muted small clamp2">{{ n.body }}</div>
      </RouterLink>
    </div>
    <RouterLink :to="{ path: '/notes/new', query: { bean: id } }" class="btn block" style="margin-top: 10px">
      <Icon name="note" /> Nový recept / zápisek
    </RouterLink>

    <div class="row" style="margin-top: 28px">
      <button class="btn grow" @click="toggleArchive"><Icon name="archive" /> {{ bean.archived ? "Obnovit" : "Archivovat" }}</button>
      <button class="btn danger grow" @click="remove"><Icon name="trash" /> Smazat</button>
    </div>
  </div>
  <div v-else class="page"><TopBar title="Káva" back="/beans" /><p class="empty">Káva neexistuje.</p></div>
</template>
