// Thin promise wrapper around IndexedDB. All data lives only on this device.
import type { Bean, FreezerEntry, Note, Photo, Tube } from "./types";

const DB_NAME = "coffeevault";
const DB_VERSION = 1;

export type StoreName = "beans" | "tubes" | "entries" | "notes" | "photos";
type StoreTypes = { beans: Bean; tubes: Tube; entries: FreezerEntry; notes: Note; photos: Photo };

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of ["beans", "tubes", "entries", "notes"]) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("photos")) {
        db.createObjectStore("photos", { keyPath: "id" }).createIndex("beanId", "beanId");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function result<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAll<S extends StoreName>(store: S): Promise<StoreTypes[S][]> {
  const db = await open();
  return result(db.transaction(store).objectStore(store).getAll());
}

export async function put<S extends StoreName>(store: S, value: StoreTypes[S]): Promise<void> {
  const db = await open();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  return done(tx);
}

export async function remove(store: StoreName, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await open();
  const tx = db.transaction(store, "readwrite");
  for (const id of ids) tx.objectStore(store).delete(id);
  return done(tx);
}

export async function photosForBean(beanId: string): Promise<Photo[]> {
  const db = await open();
  const photos = await result(db.transaction("photos").objectStore("photos").index("beanId").getAll(beanId));
  return photos.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** First photo per bean, for list thumbnails. Uses a key cursor so blobs aren't all loaded. */
export async function firstPhotoIds(): Promise<Map<string, string>> {
  const db = await open();
  const map = new Map<string, string>();
  const index = db.transaction("photos").objectStore("photos").index("beanId");
  await new Promise<void>((resolve, reject) => {
    const req = index.openKeyCursor(null, "nextunique");
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return resolve();
      map.set(cursor.key as string, cursor.primaryKey as string);
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
  });
  return map;
}

export async function getPhoto(id: string): Promise<Photo | undefined> {
  const db = await open();
  return result(db.transaction("photos").objectStore("photos").get(id));
}

/** Atomically replace all records (except photos) — used by backup import. */
export async function replaceAll(data: { beans: Bean[]; tubes: Tube[]; entries: FreezerEntry[]; notes: Note[] }) {
  const db = await open();
  const stores = ["beans", "tubes", "entries", "notes"] as const;
  const tx = db.transaction([...stores, "photos"], "readwrite");
  for (const s of stores) {
    tx.objectStore(s).clear();
    for (const item of data[s]) tx.objectStore(s).put(item);
  }
  // Drop photos whose bean no longer exists.
  const keep = new Set(data.beans.map((b) => b.id));
  const cursorReq = tx.objectStore("photos").openCursor();
  cursorReq.onsuccess = () => {
    const c = cursorReq.result;
    if (!c) return;
    if (!keep.has((c.value as Photo).beanId)) c.delete();
    c.continue();
  };
  return done(tx);
}
