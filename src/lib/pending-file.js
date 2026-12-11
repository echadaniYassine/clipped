// Hands the chosen image from the Home page to the Editor page. Nothing is
// uploaded or put in the URL.
//
// Normally the file just stays in this module's memory: going from Home to the
// Editor is a client-side navigation, so the page's JavaScript keeps running.
// Offline, Next.js can't fetch the editor's data for that navigation and falls
// back to a full page load, which clears memory. So the file is ALSO written to
// the browser's own IndexedDB (on this device) and deleted as soon as the
// Editor has read it.
const DB = "clipped-handoff";
const STORE = "files";
const KEY = "pending";

let pending = null;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, action) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

// Resolves once the file is saved for the hand-over (navigate after that).
export async function setPendingFile(file) {
  pending = file;
  try {
    await withStore("readwrite", (store) => store.put(file, KEY));
  } catch {
    // Private modes may block IndexedDB: memory alone still works online.
  }
}

// Not cleared on read: React may run a state initializer twice in development.
export function getPendingFile() {
  return pending;
}

// The file saved for the hand-over, if any, and deletes it from storage.
export async function takeStoredFile() {
  try {
    const file = await withStore("readonly", (store) => store.get(KEY));
    await withStore("readwrite", (store) => store.delete(KEY));
    return file ?? null;
  } catch {
    return null;
  }
}
