import { DEFAULT_SETTINGS } from '../constants/presets';
import type { PhotoAsset, PrintSlot, StudioSettings } from '../types/studio';

const DB_NAME = 'pictelle-studio-db';
const DB_VERSION = 1;
const STORE_NAME = 'project-state';
const PROJECT_KEY = 'autosave';

interface StoredAssetRecord {
  id: string;
  name: string;
  naturalWidth: number;
  naturalHeight: number;
  blob: Blob;
}

interface StoredProjectPayload {
  version: 1;
  savedAt: string;
  settings: StudioSettings;
  slots: PrintSlot[];
  assets: StoredAssetRecord[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToIndexedDb(params: {
  settings: StudioSettings;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
}): Promise<void> {
  try {
    const db = await openDb();
    const assetRecords: StoredAssetRecord[] = [];
    for (const asset of Object.values(params.assets)) {
      try {
        const res = await fetch(asset.objectUrl);
        const blob = await res.blob();
        assetRecords.push({
          id: asset.id,
          name: asset.name,
          naturalWidth: asset.naturalWidth,
          naturalHeight: asset.naturalHeight,
          blob,
        });
      } catch {
        // skip unreadable blob
      }
    }

    const payload: StoredProjectPayload = {
      version: 1,
      savedAt: new Date().toISOString(),
      settings: params.settings,
      slots: params.slots,
      assets: assetRecords,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload, PROJECT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors gracefully in private browsing / unsupported environments
  }
}

export async function loadProjectFromIndexedDb(): Promise<{
  settings: StudioSettings;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
} | null> {
  try {
    const db = await openDb();
    const payload = await new Promise<StoredProjectPayload | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(PROJECT_KEY);
      req.onsuccess = () => resolve(req.result as StoredProjectPayload | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!payload) return null;

    const restoredAssets: Record<string, PhotoAsset> = {};
    for (const rec of payload.assets ?? []) {
      restoredAssets[rec.id] = {
        id: rec.id,
        name: rec.name,
        objectUrl: URL.createObjectURL(rec.blob),
        naturalWidth: rec.naturalWidth,
        naturalHeight: rec.naturalHeight,
      };
    }

    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...payload.settings,
        customConfig: {
          ...DEFAULT_SETTINGS.customConfig,
          ...payload.settings?.customConfig,
        },
        calendarConfig: {
          ...DEFAULT_SETTINGS.calendarConfig,
          ...payload.settings?.calendarConfig,
        },
        dailyHabitsConfig: DEFAULT_SETTINGS.dailyHabitsConfig
          ? {
              ...DEFAULT_SETTINGS.dailyHabitsConfig,
              ...payload.settings?.dailyHabitsConfig,
            }
          : payload.settings?.dailyHabitsConfig,
        albumConfig: DEFAULT_SETTINGS.albumConfig
          ? {
              ...DEFAULT_SETTINGS.albumConfig,
              ...payload.settings?.albumConfig,
              pages:
                payload.settings?.albumConfig?.pages &&
                payload.settings.albumConfig.pages.length > 0
                  ? payload.settings.albumConfig.pages
                  : DEFAULT_SETTINGS.albumConfig.pages,
            }
          : payload.settings?.albumConfig,
        albumSamplesConfig: DEFAULT_SETTINGS.albumSamplesConfig
          ? {
              ...DEFAULT_SETTINGS.albumSamplesConfig,
              ...payload.settings?.albumSamplesConfig,
            }
          : payload.settings?.albumSamplesConfig,
      },
      slots: payload.slots ?? [],
      assets: restoredAssets,
    };
  } catch {
    return null;
  }
}

export async function exportProjectBackupJson(params: {
  settings: StudioSettings;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
}): Promise<Blob> {
  const serializedAssets: {
    id: string;
    name: string;
    naturalWidth: number;
    naturalHeight: number;
    dataUrl: string;
  }[] = [];

  for (const asset of Object.values(params.assets)) {
    const res = await fetch(asset.objectUrl);
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.readAsDataURL(blob);
    });
    serializedAssets.push({
      id: asset.id,
      name: asset.name,
      naturalWidth: asset.naturalWidth,
      naturalHeight: asset.naturalHeight,
      dataUrl,
    });
  }

  const json = JSON.stringify({
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: params.settings,
    slots: params.slots,
    assets: serializedAssets,
  });

  return new Blob([json], { type: 'application/json' });
}

export async function importProjectBackupJson(file: File): Promise<{
  settings: StudioSettings;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
}> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error('Invalid Pictelle project backup file.');
  }

  const restoredAssets: Record<string, PhotoAsset> = {};
  for (const a of parsed.assets ?? []) {
    const res = await fetch(a.dataUrl);
    const blob = await res.blob();
    restoredAssets[a.id] = {
      id: a.id,
      name: a.name,
      objectUrl: URL.createObjectURL(blob),
      naturalWidth: a.naturalWidth,
      naturalHeight: a.naturalHeight,
    };
  }

  return {
    settings: {
      ...DEFAULT_SETTINGS,
      ...parsed.settings,
      customConfig: {
        ...DEFAULT_SETTINGS.customConfig,
        ...parsed.settings?.customConfig,
      },
      calendarConfig: {
        ...DEFAULT_SETTINGS.calendarConfig,
        ...parsed.settings?.calendarConfig,
      },
      dailyHabitsConfig: DEFAULT_SETTINGS.dailyHabitsConfig
        ? {
            ...DEFAULT_SETTINGS.dailyHabitsConfig,
            ...parsed.settings?.dailyHabitsConfig,
          }
        : parsed.settings?.dailyHabitsConfig,
      albumConfig: DEFAULT_SETTINGS.albumConfig
        ? {
            ...DEFAULT_SETTINGS.albumConfig,
            ...parsed.settings?.albumConfig,
            pages:
              parsed.settings?.albumConfig?.pages &&
              parsed.settings.albumConfig.pages.length > 0
                ? parsed.settings.albumConfig.pages
                : DEFAULT_SETTINGS.albumConfig.pages,
          }
        : parsed.settings?.albumConfig,
      albumSamplesConfig: DEFAULT_SETTINGS.albumSamplesConfig
        ? {
            ...DEFAULT_SETTINGS.albumSamplesConfig,
            ...parsed.settings?.albumSamplesConfig,
          }
        : parsed.settings?.albumSamplesConfig,
    },
    slots: Array.isArray(parsed.slots) ? parsed.slots : [],
    assets: restoredAssets,
  };
}
