<script setup lang="ts">
import { ref } from "vue";
import Icon from "../components/Icon.vue";
import TopBar from "../components/TopBar.vue";
import { exportBackup, importBackup, parseBackup } from "../lib/backup";
import { state } from "../lib/store";
import { toast } from "../lib/toast";

const fileInput = ref<HTMLInputElement>();
const busy = ref(false);
const lastExport = ref(read());
const version = __APP_VERSION__;

function read() {
  try { return localStorage.getItem("cv.lastExport") ?? ""; } catch { return ""; }
}

async function doExport() {
  busy.value = true;
  try {
    await exportBackup();
    const d = new Date().toLocaleDateString("cs-CZ");
    try { localStorage.setItem("cv.lastExport", d); } catch { /* ignore */ }
    lastExport.value = d;
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    if (!/cancel|abort/i.test(msg)) toast("Export se nezdařil: " + msg);
  } finally {
    busy.value = false;
  }
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  try {
    const backup = parseBackup(await file.text());
    const ok = confirm(
      `Obnovit zálohu z ${new Date(backup.exportedAt).toLocaleString("cs-CZ")}?\n\n` +
        `${backup.beans.length} káv, ${backup.tubes.length} zkumavek, ${backup.notes.length} zápisků.\n\n` +
        "Současná data v aplikaci budou NAHRAZENA.",
    );
    if (!ok) return;
    busy.value = true;
    await importBackup(backup);
    toast("Záloha obnovena");
  } catch (err) {
    alert((err as Error).message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="page">
    <TopBar title="Záloha" />

    <div class="card stack">
      <p>
        Všechna data jsou uložená <b>jen v tomhle telefonu</b>. Aplikace nic neposílá na internet a nepotřebuje účet.
      </p>
      <p class="muted small">
        Záloha obsahuje kávy, zkumavky, historii mrazáku a zápisky (bez fotek). Ulož si ji třeba na Disk nebo pošli
        e-mailem. Před odinstalováním aplikace vždy udělej zálohu.
      </p>
      <button class="btn primary block" :disabled="busy" @click="doExport"><Icon name="share" /> Exportovat zálohu</button>
      <p v-if="lastExport" class="muted small" style="text-align: center">Poslední export: {{ lastExport }}</p>
      <button class="btn block" :disabled="busy" @click="fileInput?.click()"><Icon name="upload" /> Obnovit ze zálohy…</button>
      <input ref="fileInput" type="file" accept=".json,application/json,text/plain" hidden @change="onFile" />
    </div>

    <h2>Přehled</h2>
    <dl class="kv card">
      <dt>Kávy</dt><dd>{{ state.beans.length }}</dd>
      <dt>Zkumavky</dt><dd>{{ state.tubes.length }}</dd>
      <dt>Záznamy mrazáku</dt><dd>{{ state.entries.length }}</dd>
      <dt>Zápisky</dt><dd>{{ state.notes.length }}</dd>
    </dl>

    <p class="muted small" style="text-align: center; margin-top: 24px">CoffeeVault {{ version }}</p>
  </div>
</template>
