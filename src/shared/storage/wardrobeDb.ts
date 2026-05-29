import type { Garment } from '../types/domain';

const DB = 'closet-compass';
const STORE = 'garments';

function openDB(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export async function allGarments(): Promise<Garment[]> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const q = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    q.onsuccess = () => res(((q.result as Garment[]) || []).sort((a, b) => b.created - a.created));
    q.onerror = () => rej(q.error);
  });
}
export async function putGarment(g: Garment): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(g);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
export async function deleteGarment(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
