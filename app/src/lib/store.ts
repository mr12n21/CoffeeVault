import { reactive } from "vue";
import * as db from "./db";
import type { Bean, FreezerEntry, Note, Photo, Tube } from "./types";
import { compareCodes, nowIso, uid } from "./util";

export const state = reactive({
  ready: false,
  beans: [] as Bean[],
  tubes: [] as Tube[],
  entries: [] as FreezerEntry[],
  notes: [] as Note[],
  /** beanId → id of its first photo (for thumbnails) */
  thumbs: new Map<string, string>(),
  /** Prefilled bean data handed from the scan screen to the bean form. */
  draft: null as null | { bean: Partial<Bean>; lines: string[]; photos: Blob[] },
});

const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export async function load() {
  const [beans, tubes, entries, notes, thumbs] = await Promise.all([
    db.getAll("beans"),
    db.getAll("tubes"),
    db.getAll("entries"),
    db.getAll("notes"),
    db.firstPhotoIds(),
  ]);
  state.beans = beans;
  state.tubes = tubes.sort((a, b) => compareCodes(a.code, b.code));
  state.entries = entries;
  state.notes = notes;
  state.thumbs = thumbs;
  state.ready = true;
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item;
  else list.push(item);
}

// ---------- Beans ----------

export function emptyBean(): Bean {
  const t = nowIso();
  return {
    id: uid(),
    name: "",
    roaster: "",
    origin: "",
    region: "",
    variety: "",
    process: "",
    roastLevel: "",
    roastDate: "",
    altitude: "",
    tastingNotes: "",
    notes: "",
    extra: [],
    archived: false,
    createdAt: t,
    updatedAt: t,
  };
}

export const beanById = (id: string | null | undefined) => state.beans.find((b) => b.id === id);

export async function saveBean(bean: Bean) {
  const value = plain({ ...bean, updatedAt: nowIso() });
  value.extra = value.extra.filter((f) => f.label.trim() || f.value.trim());
  await db.put("beans", value);
  upsert(state.beans, value);
  return value;
}

export async function deleteBean(id: string) {
  const photos = await db.photosForBean(id);
  const entryIds = state.entries.filter((e) => e.beanId === id).map((e) => e.id);
  await db.remove("photos", photos.map((p) => p.id));
  await db.remove("entries", entryIds);
  await db.remove("beans", [id]);
  for (const n of state.notes.filter((n) => n.beanId === id)) await saveNote({ ...n, beanId: null });
  state.entries = state.entries.filter((e) => e.beanId !== id);
  state.beans = state.beans.filter((b) => b.id !== id);
  state.thumbs.delete(id);
}

// ---------- Photos ----------

export async function addPhoto(beanId: string, blob: Blob) {
  const photo: Photo = { id: uid(), beanId, blob, createdAt: nowIso() };
  await db.put("photos", photo);
  if (!state.thumbs.has(beanId)) state.thumbs.set(beanId, photo.id);
  return photo;
}

export async function deletePhoto(photo: Photo) {
  await db.remove("photos", [photo.id]);
  if (state.thumbs.get(photo.beanId) === photo.id) {
    const rest = await db.photosForBean(photo.beanId);
    if (rest[0]) state.thumbs.set(photo.beanId, rest[0].id);
    else state.thumbs.delete(photo.beanId);
  }
}

const urlCache = new Map<string, string>();
export async function photoUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const p = await db.getPhoto(id);
  if (!p) return null;
  const url = URL.createObjectURL(p.blob);
  urlCache.set(id, url);
  return url;
}

// ---------- Tubes & freezer ----------

export const tubeById = (id: string) => state.tubes.find((t) => t.id === id);
export const activeEntry = (tubeId: string) => state.entries.find((e) => e.tubeId === tubeId && !e.removedAt);
export const tubeHistory = (tubeId: string) =>
  state.entries
    .filter((e) => e.tubeId === tubeId)
    .sort((a, b) => b.frozenAt.localeCompare(a.frozenAt) || b.createdAt.localeCompare(a.createdAt));
export const activeEntriesForBean = (beanId: string) =>
  state.entries.filter((e) => e.beanId === beanId && !e.removedAt);

export function codeTaken(code: string, exceptId?: string) {
  const c = code.trim().toLowerCase();
  return state.tubes.some((t) => t.id !== exceptId && t.code.trim().toLowerCase() === c);
}

export async function saveTube(tube: Tube) {
  const value = plain({ ...tube, code: tube.code.trim() });
  await db.put("tubes", value);
  upsert(state.tubes, value);
  state.tubes.sort((a, b) => compareCodes(a.code, b.code));
  return value;
}

export async function addTubes(codes: string[]) {
  for (const code of codes) {
    if (!code.trim() || codeTaken(code)) continue;
    await saveTube({ id: uid(), code, note: "", createdAt: nowIso() });
  }
}

export async function deleteTube(id: string) {
  const entryIds = state.entries.filter((e) => e.tubeId === id).map((e) => e.id);
  await db.remove("entries", entryIds);
  await db.remove("tubes", [id]);
  state.entries = state.entries.filter((e) => e.tubeId !== id);
  state.tubes = state.tubes.filter((t) => t.id !== id);
}

export async function saveEntry(entry: FreezerEntry) {
  const value = plain(entry);
  await db.put("entries", value);
  upsert(state.entries, value);
  return value;
}

export async function deleteEntry(id: string) {
  await db.remove("entries", [id]);
  state.entries = state.entries.filter((e) => e.id !== id);
}

// ---------- Notes ----------

export async function saveNote(note: Note) {
  const value = plain({ ...note, updatedAt: nowIso() });
  await db.put("notes", value);
  upsert(state.notes, value);
  return value;
}

export async function deleteNote(id: string) {
  await db.remove("notes", [id]);
  state.notes = state.notes.filter((n) => n.id !== id);
}
