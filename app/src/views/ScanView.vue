<script setup lang="ts">
// Photograph the bag (front, back, label…) → on-device OCR → prefilled bean form.
import { onBeforeUnmount, ref } from "vue";
import { useRouter } from "vue-router";
import Icon from "../components/Icon.vue";
import PhotoPicker from "../components/PhotoPicker.vue";
import TopBar from "../components/TopBar.vue";
import { guessFields, type OcrLine } from "../lib/guess";
import { resizeImage } from "../lib/images";
import { ocrAvailable, recognize } from "../lib/ocr";
import { state } from "../lib/store";
import { toast } from "../lib/toast";

const router = useRouter();
const shots = ref<{ blob: Blob; url: string; lines: OcrLine[]; error?: string }[]>([]);
const busy = ref(false);
const native = ocrAvailable();

async function onFiles(files: File[]) {
  busy.value = true;
  try {
    for (const f of files.slice(0, 6 - shots.value.length)) {
      const blob = await resizeImage(f, 2000, 0.85);
      shots.value.push({ blob, url: URL.createObjectURL(blob), lines: [] });
      const shot = shots.value[shots.value.length - 1]; // reactive proxy, so updates show up
      if (native) {
        try {
          shot.lines = await recognize(blob);
          if (!shot.lines.length) shot.error = "Nenalezen žádný text";
        } catch (e) {
          shot.error = String((e as Error).message ?? e);
        }
      }
    }
  } catch (e) {
    toast("Fotku se nepodařilo načíst: " + (e as Error).message);
  } finally {
    busy.value = false;
  }
}

function removeShot(i: number) {
  URL.revokeObjectURL(shots.value[i].url);
  shots.value.splice(i, 1);
}

async function next() {
  const lines = shots.value.flatMap((s) => s.lines);
  const roasters = [...new Set(state.beans.map((b) => b.roaster).filter(Boolean))];
  const { extra, ...fields } = guessFields(lines, roasters);
  state.draft = {
    bean: { ...fields, extra },
    lines: [...new Set(lines.map((l) => l.text.trim()).filter(Boolean))],
    photos: await Promise.all(shots.value.map((s) => resizeImage(s.blob, 1600, 0.82))),
  };
  router.replace("/beans/new");
}

onBeforeUnmount(() => shots.value.forEach((s) => URL.revokeObjectURL(s.url)));
</script>

<template>
  <div class="page">
    <TopBar title="Naskenovat obal" back="/beans" />
    <p class="muted" style="margin-bottom: 14px">
      Vyfoť přední i zadní stranu sáčku. Text se rozpozná přímo v telefonu, bez internetu.
      Pak jen zkontroluješ a doplníš údaje.
    </p>
    <p v-if="!native" class="card small" style="margin-bottom: 14px">
      Rozpoznávání textu funguje jen v nainstalované aplikaci. Tady se fotky jen uloží ke kávě.
    </p>

    <PhotoPicker :busy="busy" @files="onFiles" />

    <div class="shots">
      <div v-for="(s, i) in shots" :key="s.url" class="shot">
        <img :src="s.url" alt="" />
        <button class="icon-btn x" aria-label="Odebrat" @click="removeShot(i)"><Icon name="close" :size="18" /></button>
        <div class="cap small">
          <template v-if="s.error">{{ s.error }}</template>
          <template v-else-if="native">{{ s.lines.length }} řádků textu</template>
        </div>
      </div>
      <div v-if="busy" class="shot busy"><span class="spinner" /> Čtu text…</div>
    </div>

    <button class="btn primary block" style="margin-top: 18px" :disabled="busy || !shots.length" @click="next">
      Pokračovat k údajům <Icon name="check" />
    </button>
    <RouterLink to="/beans/new" replace class="btn block" style="margin-top: 8px">Přeskočit a zadat ručně</RouterLink>
  </div>
</template>

<style scoped>
.shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; margin-top: 14px; }
.shot { position: relative; border-radius: 12px; overflow: hidden; background: var(--surface-2); aspect-ratio: 3 / 4; }
.shot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.shot .x { position: absolute; top: 4px; right: 4px; width: 34px; height: 34px; background: rgb(0 0 0 / .55); color: #fff; }
.shot .cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 6px 8px; background: rgb(0 0 0 / .55); color: #fff; }
.shot .cap:empty { display: none; }
.shot.busy { display: grid; place-items: center; align-content: center; gap: 8px; color: var(--muted); font-size: 14px; }
</style>
