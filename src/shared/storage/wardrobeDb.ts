import type { Garment } from '../types/domain';
import type { SavedTrip } from './tripsDb';

const DB = 'closet-compass';
const GARMENT_STORE = 'garments';
const TRIP_STORE = 'trips';

function openDB(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(GARMENT_STORE)) db.createObjectStore(GARMENT_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(TRIP_STORE)) db.createObjectStore(TRIP_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export async function allGarments(): Promise<Garment[]> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const q = db.transaction(GARMENT_STORE, 'readonly').objectStore(GARMENT_STORE).getAll();
    q.onsuccess = () => res(((q.result as Garment[]) || []).sort((a, b) => b.created - a.created));
    q.onerror = () => rej(q.error);
  });
}
export async function putGarment(g: Garment): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(GARMENT_STORE, 'readwrite');
    tx.objectStore(GARMENT_STORE).put(g);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
export async function deleteGarment(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(GARMENT_STORE, 'readwrite');
    tx.objectStore(GARMENT_STORE).delete(id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

// ── Trips ──
export async function allTrips(): Promise<SavedTrip[]> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const q = db.transaction(TRIP_STORE, 'readonly').objectStore(TRIP_STORE).getAll();
    q.onsuccess = () => res(((q.result as SavedTrip[]) || []).sort((a, b) => b.created - a.created));
    q.onerror = () => rej(q.error);
  });
}
export async function putTrip(t: SavedTrip): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(TRIP_STORE, 'readwrite');
    tx.objectStore(TRIP_STORE).put(t);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
export async function deleteTrip(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(TRIP_STORE, 'readwrite');
    tx.objectStore(TRIP_STORE).delete(id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
