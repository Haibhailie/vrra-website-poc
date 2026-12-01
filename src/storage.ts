import type { Rabbit } from "./types";

let database: IDBDatabase | undefined;
function db(): IDBDatabase {
  if (!database) throw new Error("Browser storage is not ready.");
  return database;
}
export function openDB(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("vrra-poc", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("content");
    request.onsuccess = () => {
      database = request.result;
      resolve();
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(new Error("Close other VRRA demo tabs, then reload."));
  });
}
// Stored/imported data remains unknown until runtime validation succeeds.
export function readLocal(): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = db()
      .transaction("content")
      .objectStore("content")
      .get("rabbits");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export function saveLocal(rabbits: Rabbit[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db().transaction("content", "readwrite");
    transaction.objectStore("content").put(rabbits, "rabbits");
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(
        transaction.error ??
          new Error(
            "Browser storage is full. Export a backup before adding more photos.",
          ),
      );
  });
}
