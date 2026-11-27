<script setup lang="ts">
// Photos of one coffee: horizontal strip, add from camera/gallery, tap for full screen.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { closeOnBack } from "../lib/backButton";
import { photosForBean } from "../lib/db";
import { resizeImage } from "../lib/images";
import { addPhoto, deletePhoto } from "../lib/store";
import { toast } from "../lib/toast";
import type { Photo } from "../lib/types";
import Icon from "./Icon.vue";
import PhotoPicker from "./PhotoPicker.vue";

const props = defineProps<{ beanId: string }>();
const photos = ref<{ photo: Photo; url: string }[]>([]);
const viewing = ref<number | null>(null);
const viewerOpen = computed({ get: () => viewing.value !== null, set: (v) => { if (!v) viewing.value = null; } });
closeOnBack(viewerOpen);
const busy = ref(false);

async function refresh() {
  photos.value.forEach((p) => URL.revokeObjectURL(p.url));
  photos.value = (await photosForBean(props.beanId)).map((photo) => ({ photo, url: URL.createObjectURL(photo.blob) }));
}

async function onFiles(files: File[]) {
  busy.value = true;
  try {
    for (const f of files) await addPhoto(props.beanId, await resizeImage(f));
    await refresh();
  } catch (e) {
    toast("Fotku se nepodařilo uložit: " + (e as Error).message);
  } finally {
    busy.value = false;
  }
}

async function remove(i: number) {
  if (!confirm("Smazat tuto fotku?")) return;
  await deletePhoto(photos.value[i].photo);
  viewing.value = null;
  await refresh();
}

onMounted(refresh);
onBeforeUnmount(() => photos.value.forEach((p) => URL.revokeObjectURL(p.url)));
</script>

<template>
  <div>
    <div v-if="photos.length" class="strip">
      <img v-for="(p, i) in photos" :key="p.photo.id" :src="p.url" alt="" @click="viewing = i" />
    </div>
    <PhotoPicker :busy="busy" camera-label="Přidat fotku" style="margin-top: 8px" @files="onFiles" />

    <Teleport to="body">
      <div v-if="viewing !== null && photos[viewing]" class="viewer" @click.self="viewing = null">
        <img :src="photos[viewing].url" alt="" @click="viewing = null" />
        <div class="bar">
          <button class="icon-btn" aria-label="Smazat" @click="remove(viewing)"><Icon name="trash" /></button>
          <span>{{ viewing + 1 }} / {{ photos.length }}</span>
          <button class="icon-btn" aria-label="Zavřít" @click="viewing = null"><Icon name="close" /></button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.strip { display: flex; gap: 8px; overflow-x: auto; scroll-snap-type: x mandatory; margin: 0 -16px; padding: 0 16px; }
.strip img { height: 180px; max-width: 80vw; border-radius: 12px; object-fit: cover; scroll-snap-align: start; flex: none; background: var(--surface-2); }
.viewer { position: fixed; inset: 0; z-index: 70; background: #000; display: flex; flex-direction: column; justify-content: center; }
.viewer img { max-width: 100%; max-height: calc(100% - 80px); object-fit: contain; margin: auto; }
.viewer .bar { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: center;
  padding: 8px 12px calc(8px + var(--safe-bottom)); color: #fff; }
.viewer .icon-btn { color: #fff; }
</style>
