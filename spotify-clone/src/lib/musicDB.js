/**
 * musicDB — tiny promise wrapper around IndexedDB for storing audio Blobs.
 *
 * Schema:
 *   db: "sonance"
 *   store: "tracks"  (keyPath "id", autoIncrement)
 *     { id, name, title, artist, type, size, duration, addedAt, blob }
 *
 * We store the raw Blob; at playback time we mint an object URL.
 */

const DB_NAME = "sonance";
const DB_VERSION = 1;
const STORE = "tracks";

let _dbPromise = null;

export function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("addedAt", "addedAt", { unique: false });
        store.createIndex("title", "title", { unique: false });
        store.createIndex("artist", "artist", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return _dbPromise;
}

function tx(mode = "readonly") {
  return openDB().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

/** Add a track record. Returns the assigned id. */
export async function addTrack(record) {
  const store = await tx("readwrite");
  return new Promise((resolve, reject) => {
    const req = store.add(record);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Read all tracks, newest first. */
export async function getAllTracks() {
  const store = await tx("readonly");
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getTrack(id) {
  const store = await tx("readonly");
  return new Promise((resolve, reject) => {
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteTrack(id) {
  const store = await tx("readwrite");
  return new Promise((resolve, reject) => {
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAll() {
  const store = await tx("readwrite");
  return new Promise((resolve, reject) => {
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/** Approx storage estimate, in MB (best-effort, browser-supported). */
export async function getStorageEstimate() {
  if (!navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return {
    usageMB: usage / (1024 * 1024),
    quotaMB: quota / (1024 * 1024),
    pct: quota ? (usage / quota) * 100 : 0,
  };
}
