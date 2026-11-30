/**
 * ============================================================================
 * ARCHIVO: src/core/idb-storage.ts
 * PROPOSITO: Motor IndexedDB sin límite de 5MB (soporta PDFs de 6MB-50MB+,
 *            múltiples imágenes y snapshots completos del Post Editor) +
 *            compresor automático de imágenes en Canvas para localStorage.
 * ============================================================================
 */

const DB_NAME = 'AguaSeguraPostEditorDB';
const DB_VERSION = 1;
const STORE_PDFS = 'pdfs';
const STORE_SNAPSHOTS = 'snapshots';

function abrirIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PDFS)) {
        db.createObjectStore(STORE_PDFS);
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function guardarPdfEnIdb(
  slugOrKeys: string | string[],
  dataUrl: string,
  nombreArchivo: string
): Promise<string> {
  const keys = Array.isArray(slugOrKeys) ? slugOrKeys : [slugOrKeys];
  const primaryKey = keys[0] || 'documento';
  try {
    const db = await abrirIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readwrite');
      const store = tx.objectStore(STORE_PDFS);
      const record = { dataUrl, nombreArchivo, fecha: Date.now() };
      for (const k of keys) {
        if (k && typeof k === 'string' && k.trim()) {
          store.put(record, k.trim().toLowerCase());
        }
      }
      // Guardar también como último PDF cargado para fallback inmediato
      store.put(record, 'ultimo_pdf_cargado');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return `idb://pdf/${primaryKey}`;
  } catch {
    return dataUrl;
  }
}

export async function obtenerPdfBlobUrlDeIdb(
  slugOrRef: string
): Promise<{ blobUrl: string; dataUrl: string; nombreArchivo: string } | null> {
  try {
    const key = slugOrRef.replace(/^idb:\/\/pdf\//, '').trim().toLowerCase();
    const db = await abrirIdb();
    const record = await new Promise<{ dataUrl: string; nombreArchivo: string } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PDFS, 'readonly');
        const req = tx.objectStore(STORE_PDFS).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    if (!record || !record.dataUrl) return null;

    // Convertir DataURL a Blob URL real para que el visor PDF del navegador lo abra directo al hacer scroll
    const res = await fetch(record.dataUrl);
    const blob = await res.blob();
    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(pdfBlob);
    return { blobUrl, dataUrl: record.dataUrl, nombreArchivo: record.nombreArchivo || `${key}.pdf` };
  } catch {
    return null;
  }
}

export async function obtenerCualquierPdfDeIdb(
  candidatos: string[]
): Promise<{ blobUrl: string; dataUrl: string; nombreArchivo: string } | null> {
  for (const c of candidatos) {
    if (!c) continue;
    const found = await obtenerPdfBlobUrlDeIdb(c);
    if (found) return found;
  }
  // Si no coincidió por clave exacta, devolver el PDF más reciente subido en IndexedDB
  try {
    const db = await abrirIdb();
    const todos = await new Promise<{ dataUrl: string; nombreArchivo: string; fecha?: number }[]>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PDFS, 'readonly');
        const req = tx.objectStore(STORE_PDFS).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      }
    );
    if (!todos || todos.length === 0) return null;
    todos.sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
    const ultimo = todos[0];
    if (!ultimo?.dataUrl) return null;
    const res = await fetch(ultimo.dataUrl);
    const blob = await res.blob();
    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(pdfBlob);
    return {
      blobUrl,
      dataUrl: ultimo.dataUrl,
      nombreArchivo: ultimo.nombreArchivo || 'documento.pdf'
    };
  } catch {
    return null;
  }
}

export async function guardarSnapshotEditorIdb<T>(keys: string[], payload: T): Promise<void> {
  try {
    const db = await abrirIdb();
    const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
    const store = tx.objectStore(STORE_SNAPSHOTS);
    for (const k of keys) {
      if (k && k.trim()) {
        store.put(payload, k.trim().toLowerCase());
      }
    }
  } catch {
    // Fallback silencioso
  }
}

export async function obtenerSnapshotEditorIdb<T>(key: string): Promise<T | null> {
  try {
    if (!key) return null;
    const db = await abrirIdb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const req = tx.objectStore(STORE_SNAPSHOTS).get(key.trim().toLowerCase());
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

/**
 * Comprime imágenes grandes (ej. capturas de 3MB pegadas con Ctrl+V) a JPEG
 * ligero (~80-120KB) para que nunca desborden la cuota de 5MB de localStorage.
 */
export function comprimirImagenDataUrl(dataUrl: string, maxWidth = 1280, quality = 0.82): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return Promise.resolve(dataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxWidth) {
        h = Math.round((h * maxWidth) / w);
        w = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
