import { UploadedBibliographyDoc } from '../types/ecg';

const BIB_DB_NAME = 'ecg_master_bib_db';
const BIB_DB_VERSION = 1;
const BIB_STORE_NAME = 'bibliography_docs';
const LS_BIB_FALLBACK = 'ecg_master_bib_docs_v1';

function openBibDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(BIB_DB_NAME, BIB_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BIB_STORE_NAME)) {
        db.createObjectStore(BIB_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Bib IndexedDB error'));
  });
}

export async function loadUploadedBibDocs(): Promise<UploadedBibliographyDoc[]> {
  try {
    const db = await openBibDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(BIB_STORE_NAME, 'readonly');
      const store = tx.objectStore(BIB_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as UploadedBibliographyDoc[]) : [];
        resolve(list.sort((a, b) => b.uploadedAt - a.uploadedAt));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = window.localStorage.getItem(LS_BIB_FALLBACK);
      if (raw) {
        const list = JSON.parse(raw) as UploadedBibliographyDoc[];
        return Array.isArray(list) ? list : [];
      }
    } catch {
      // ignore fallback error
    }
    return [];
  }
}

export async function saveUploadedBibDoc(doc: UploadedBibliographyDoc): Promise<void> {
  try {
    const db = await openBibDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BIB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(BIB_STORE_NAME);
      const req = store.put(doc);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const existing = await loadUploadedBibDocs();
      const updated = [doc, ...existing.filter((d) => d.id !== doc.id)];
      window.localStorage.setItem(LS_BIB_FALLBACK, JSON.stringify(updated));
    } catch {
      // ignore quota fallback
    }
  }
}

export async function deleteUploadedBibDoc(id: string): Promise<void> {
  try {
    const db = await openBibDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BIB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(BIB_STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const existing = await loadUploadedBibDocs();
      const updated = existing.filter((d) => d.id !== id);
      window.localStorage.setItem(LS_BIB_FALLBACK, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
}
