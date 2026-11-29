/**
 * Boomerang videos, kept in this browser's IndexedDB: at about 2 MB each
 * they are too big for localStorage, where their photo entry and poster
 * frame live. Keyed by the photo's id.
 */

const DB = "kotek-photobooth";
const STORE = "clips";

let opening: Promise<IDBDatabase> | null = null;

function db() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>) {
  const store = (await db()).transaction(STORE, mode).objectStore(STORE);
  return new Promise<T>((resolve, reject) => {
    const request = act(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function putClip(id: string, blob: Blob) {
  return run("readwrite", (s) => s.put(blob, id));
}

export async function getClip(id: string): Promise<Blob | null> {
  try {
    return ((await run("readonly", (s) => s.get(id))) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Deletes every clip whose photo is gone: removed, reset, or made room for. */
export async function pruneClips(keep: string[]) {
  try {
    const keys = (await run("readonly", (s) => s.getAllKeys())) as string[];
    const wanted = new Set(keep);
    await Promise.all(keys.filter((k) => !wanted.has(k)).map((k) => run("readwrite", (s) => s.delete(k))));
  } catch {
    // No IndexedDB here, so there is nothing to prune.
  }
}
