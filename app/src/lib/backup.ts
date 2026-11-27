import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import * as db from "./db";
import { load, state } from "./store";
import type { Backup } from "./types";
import { nowIso, today } from "./util";

export function buildBackup(): Backup {
  return JSON.parse(
    JSON.stringify({
      app: "coffeevault",
      version: 1,
      exportedAt: nowIso(),
      beans: state.beans,
      tubes: state.tubes,
      entries: state.entries,
      notes: state.notes,
    }),
  );
}

/** Export everything except photos as a JSON file and hand it to the system share sheet. */
export async function exportBackup() {
  const json = JSON.stringify(buildBackup(), null, 1);
  const filename = `coffeevault-zaloha-${today()}.json`;

  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: "Záloha CoffeeVault", files: [uri] });
    return;
  }

  const file = new File([json], filename, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: "Záloha CoffeeVault" });
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Soubor není platný JSON.");
  }
  const b = data as Partial<Backup>;
  if (b?.app !== "coffeevault" || b.version !== 1) throw new Error("Tohle není záloha CoffeeVault.");
  for (const key of ["beans", "tubes", "entries", "notes"] as const) {
    if (!Array.isArray(b[key])) throw new Error(`Záloha je poškozená (chybí „${key}“).`);
    for (const item of b[key]!) {
      if (!item || typeof (item as { id?: unknown }).id !== "string") throw new Error("Záloha je poškozená.");
    }
  }
  // Fill in fields that may be missing from hand-edited files.
  b.beans = b.beans!.map((x) => ({ ...x, extra: Array.isArray(x.extra) ? x.extra : [], archived: !!x.archived }));
  return b as Backup;
}

/** Replace all data with the backup. Photos of beans that still exist are kept. */
export async function importBackup(backup: Backup) {
  await db.replaceAll(backup);
  await load();
}
