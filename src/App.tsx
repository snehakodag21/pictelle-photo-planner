import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Settings2, Sliders } from 'lucide-react';
import { CenterCanvas } from './components/CenterCanvas';
import { LeftSidebar } from './components/LeftSidebar';
import { SlotInspector } from './components/SlotInspector';
import { TopBar } from './components/TopBar';
import { DEFAULT_SETTINGS } from './constants/presets';
import type { PageLayout, PhotoAsset, PrintSlot, StudioSettings } from './types/studio';
import {
  buildMomentsCalendarSlots,
  isPhotoFreeTemplate,
  resolveSlotCalendarMeta,
} from './utils/calendarMath';
import {
  buildDailyHabitsAssets,
  buildDailyHabitsSlots,
  isDailyHabitsTemplate,
} from './utils/dailyHabits';
import {
  buildAlbumSamplesAssets,
  buildAlbumSamplesSlots,
  DEFAULT_ALBUM_SAMPLES_CONFIG,
  isAlbumSamplesTemplate,
} from './utils/albumSamples';
import {
  ALBUM_STYLE_ORDER,
  createDefaultAlbumPage,
  DEFAULT_ALBUM_CONFIG,
  isPhotoAlbumTemplate,
} from './utils/photoAlbum';
import { filesToPhotoAssets, generateSampleAssets } from './utils/imageProcessing';
import {
  calculateSheetLayout,
  paginateSlots,
  removePageSlots,
} from './utils/layoutEngine';
import {
  exportSheetsAsImages,
  generateCalibrationPdf,
  generatePrintReadyPdf,
  type PdfExportProgress,
  triggerBlobDownload,
  triggerPdfDownload,
} from './utils/pdfExporter';
import {
  exportProjectBackupJson,
  importProjectBackupJson,
  loadProjectFromIndexedDb,
  saveProjectToIndexedDb,
} from './utils/projectStorage';

export function App() {
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [assets, setAssets] = useState<Record<string, PhotoAsset>>({});
  const [slots, setSlots] = useState<PrintSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [swapSourceSlotId, setSwapSourceSlotId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<PdfExportProgress | null>(null);
  const [toast, setToast] = useState<{ type: 'info' | 'error'; message: string } | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);
  const [mobileTab, setMobileTab] = useState<'setup' | 'preview' | 'edit'>('preview');

  const filePickerRef = useRef<HTMLInputElement>(null);
  const assetsRef = useRef(assets);
  assetsRef.current = assets;
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  const showToast = useCallback((type: 'info' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  // Hydrate from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    loadProjectFromIndexedDb().then((saved) => {
      if (!active) return;
      if (saved) {
        setSettings(saved.settings);
        setAssets(saved.assets);
        setSlots(saved.slots);
        if (saved.slots.length > 0) {
          setSelectedSlotId(saved.slots[0].id);
        }
      }
      setHydrated(true);
    });
    return () => {
      active = false;
      Object.values(assetsRef.current).forEach((a) => URL.revokeObjectURL(a.objectUrl));
    };
  }, []);

  // Debounced IndexedDB autosave after hydration
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      saveProjectToIndexedDb({ settings, slots, assets });
    }, 750);
    return () => window.clearTimeout(timer);
  }, [hydrated, settings, slots, assets]);

  const isPhotoFree = isPhotoFreeTemplate(settings.templateId);
  const isDailyHabits = isDailyHabitsTemplate(settings.templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(settings.templateId);
  const isBuiltInTemplate = isPhotoFree || isDailyHabits || isAlbumSamples;
  const dailyHabitsAssets = useMemo(() => buildDailyHabitsAssets(), []);
  const albumSamplesAssets = useMemo(() => buildAlbumSamplesAssets(), []);
  const activeAssets = useMemo(
    () =>
      isDailyHabits
        ? dailyHabitsAssets
        : isAlbumSamples
          ? albumSamplesAssets
          : assets,
    [albumSamplesAssets, assets, dailyHabitsAssets, isAlbumSamples, isDailyHabits]
  );
  const activeSlots = useMemo(
    () =>
      isPhotoFree
        ? buildMomentsCalendarSlots(settings)
        : isDailyHabits
          ? buildDailyHabitsSlots(settings)
          : isAlbumSamples
            ? buildAlbumSamplesSlots(settings)
            : slots,
    [isAlbumSamples, isDailyHabits, isPhotoFree, settings, slots]
  );

  const layout = useMemo(() => calculateSheetLayout(settings), [settings]);
  const pages = useMemo(
    () => paginateSlots(activeSlots, layout, settings),
    [activeSlots, layout, settings]
  );

  const selectedSlotIndex = useMemo(
    () => activeSlots.findIndex((s) => s.id === selectedSlotId),
    [activeSlots, selectedSlotId]
  );
  const selectedSlot = selectedSlotIndex >= 0 ? activeSlots[selectedSlotIndex] : null;
  const selectedPhotoDims = useMemo(() => {
    if (selectedSlotIndex >= 0) {
      for (const page of pages) {
        if (page.side !== 'front') continue;
        for (const card of page.slots) {
          const match = card.subPhotos.find((sp) => sp.slotIndex === selectedSlotIndex);
          if (match) {
            return {
              widthMm: match.photoWidthMm,
              heightMm: match.photoHeightMm,
            };
          }
        }
      }
    }
    return {
      widthMm: layout.cardGeometry.photoWidthMm,
      heightMm: layout.cardGeometry.photoHeightMm,
    };
  }, [layout.cardGeometry.photoHeightMm, layout.cardGeometry.photoWidthMm, pages, selectedSlotIndex]);
  const selectedMonthLabel = useMemo(() => {
    if (!isPhotoFree || selectedSlotIndex < 0) return undefined;
    const meta = resolveSlotCalendarMeta(settings, activeSlots, selectedSlotIndex);
    return `${meta.monthName} ${meta.year}`;
  }, [activeSlots, isPhotoFree, selectedSlotIndex, settings]);

  // Clear swap mode when switching to a built-in template
  useEffect(() => {
    if (isBuiltInTemplate) {
      setSwapSourceSlotId(null);
    }
  }, [isBuiltInTemplate]);

  const handleUploadFiles = useCallback(
    async (files: FileList | File[]) => {
      if (isPhotoFree) {
        showToast(
          'info',
          'Floral Moments Calendar uses its built-in artwork — no photos needed.'
        );
        return;
      }
      if (isDailyHabits) {
        showToast(
          'info',
          'Daily Habits uses the 4 built-in tracker sheets. Switch to another template to upload your own photos.'
        );
        return;
      }
      if (isAlbumSamples) {
        showToast(
          'info',
          'Album Samples displays the 10 built-in sample pages as-is. Switch to "Photo Album (10 Styles)" to upload your own photos.'
        );
        return;
      }
      const loaded = await filesToPhotoAssets(files);
      if (loaded.length === 0) {
        showToast('error', 'No supported JPG, PNG, or WEBP images found.');
        return;
      }

      setAssets((prev) => {
        const next = { ...prev };
        for (const asset of loaded) next[asset.id] = asset;
        return next;
      });

      const newSlots: PrintSlot[] = loaded.map((asset) => ({
        id: `slot-${crypto.randomUUID()}`,
        assetId: asset.id,
        zoom: 1,
        panX: 0,
        panY: 0,
        rotation: 0,
        filter: 'original',
        caption: '',
      }));

      setSlots((prev) => [...prev, ...newSlots]);
      setSelectedSlotId(newSlots[0].id);
      setMobileTab('preview');
      showToast(
        'info',
        `Added ${loaded.length} ${loaded.length === 1 ? 'photo' : 'photos'} to print layout.`
      );
    },
    [isDailyHabits, isPhotoFree, showToast]
  );

  const handleLoadSamples = useCallback(async () => {
    const { assets: sampleAssets, captions } = await generateSampleAssets();
    if (sampleAssets.length === 0) return;

    setAssets((prev) => {
      const next = { ...prev };
      for (const asset of sampleAssets) next[asset.id] = asset;
      return next;
    });

    const newSlots: PrintSlot[] = sampleAssets.map((asset, idx) => ({
      id: `slot-${crypto.randomUUID()}`,
      assetId: asset.id,
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: 0,
      filter: 'original',
      caption: captions[idx] ?? '',
    }));

    setSlots((prev) => [...prev, ...newSlots]);
    setSelectedSlotId(newSlots[0].id);
    setMobileTab('preview');
    showToast('info', 'Loaded 4 sample prints.');
  }, [showToast]);

  const handleBuildFullYearCalendar = useCallback(async () => {
    const isMoments = settings.templateId === 'calendar-moments';
    let sourceSlots = slots;
    if (sourceSlots.length === 0) {
      const { assets: sampleAssets, captions } = await generateSampleAssets();
      setAssets((prev) => {
        const next = { ...prev };
        for (const a of sampleAssets) next[a.id] = a;
        return next;
      });
      sourceSlots = sampleAssets.map((a, idx) => ({
        id: `slot-${crypto.randomUUID()}`,
        assetId: a.id,
        zoom: 1,
        panX: 0,
        panY: 0,
        rotation: 0,
        filter: 'original',
        caption: isMoments ? '' : (captions[idx] ?? ''),
      }));
    }

    const totalCards = isMoments ? 12 : 13;
    const built: PrintSlot[] = Array.from({ length: totalCards }, (_, idx) => {
      const base = sourceSlots[idx % sourceSlots.length];
      return {
        ...base,
        id: idx < sourceSlots.length ? base.id : `slot-${crypto.randomUUID()}`,
        calendarRoleOverride: !isMoments && idx === 0 ? 'cover' : 'month',
      };
    });

    setSettings((prev) => ({
      ...prev,
      templateId:
        prev.templateId === 'calendar-wall' || prev.templateId === 'calendar-moments'
          ? prev.templateId
          : 'calendar-month',
      calendarConfig: {
        ...prev.calendarConfig,
        startMonth: 0,
        autoAdvanceMonths: true,
      },
    }));
    setSlots(built);
    setSelectedSlotId(built[0].id);
    setMobileTab('preview');
    showToast(
      'info',
      isMoments
        ? 'Built 12-month Floral Moments Calendar (Jan–Dec).'
        : 'Built 13-card Full Year Calendar (Cover + Jan–Dec).'
    );
  }, [settings.templateId, slots, showToast]);

  const handleBuildFullAlbum = useCallback(async () => {
    let nextSlots = slots;
    if (nextSlots.length === 0) {
      const { assets: sampleAssets, captions } = await generateSampleAssets();
      if (sampleAssets.length > 0) {
        setAssets((prev) => {
          const next = { ...prev };
          for (const a of sampleAssets) next[a.id] = a;
          return next;
        });
        nextSlots = sampleAssets.map((a, idx) => ({
          id: `slot-${crypto.randomUUID()}`,
          assetId: a.id,
          zoom: 1,
          panX: 0,
          panY: 0,
          rotation: 0,
          filter: 'original',
          caption: captions[idx] ?? '',
        }));
        setSlots(nextSlots);
        setSelectedSlotId(nextSlots[0].id);
      }
    }

    setSettings((prev) => ({
      ...prev,
      templateId: 'photo-album',
      projectTitle: prev.projectTitle === DEFAULT_SETTINGS.projectTitle ? 'My Photo Album' : prev.projectTitle,
      albumConfig: {
        ...(prev.albumConfig ?? DEFAULT_ALBUM_CONFIG),
        activePageIndex: 0,
        pages: ALBUM_STYLE_ORDER.map((styleId, idx) =>
          createDefaultAlbumPage(styleId, `all-${idx}`)
        ),
      },
    }));
    setMobileTab('preview');
    showToast('info', 'Built 10-style Photo Album! Click any page or photo slot to customize.');
  }, [showToast, slots]);

  const handleSelectAlbumPage = useCallback((albumPageIndex: number) => {
    setSettings((prev) => {
      const cur = prev.albumConfig ?? DEFAULT_ALBUM_CONFIG;
      if (cur.activePageIndex === albumPageIndex) return prev;
      return {
        ...prev,
        albumConfig: {
          ...cur,
          activePageIndex: albumPageIndex,
        },
      };
    });
  }, []);

  const handleClearAllPhotos = useCallback(() => {
    Object.values(assetsRef.current).forEach((a) => URL.revokeObjectURL(a.objectUrl));
    setAssets({});
    setSlots([]);
    setSelectedSlotId(null);
    setSwapSourceSlotId(null);
  }, []);

  const handleSelectSlot = useCallback(
    (slotId: string | null) => {
      if (!slotId) {
        setSelectedSlotId(null);
        setSwapSourceSlotId(null);
        return;
      }

      if (swapSourceSlotId) {
        if (swapSourceSlotId === slotId) {
          setSwapSourceSlotId(null);
          return;
        }
        setSlots((prev) => {
          const iA = prev.findIndex((s) => s.id === swapSourceSlotId);
          const iB = prev.findIndex((s) => s.id === slotId);
          if (iA < 0 || iB < 0) return prev;
          const copy = [...prev];
          const temp = copy[iA];
          copy[iA] = copy[iB];
          copy[iB] = temp;
          return copy;
        });
        setSwapSourceSlotId(null);
        setSelectedSlotId(slotId);
        showToast('info', 'Swapped photo positions.');
        return;
      }

      setSelectedSlotId(slotId);
    },
    [swapSourceSlotId, showToast]
  );

  const handleUpdateSlot = useCallback(
    (slotId: string, patch: Partial<PrintSlot>) => {
      if (isPhotoFree && slotId.startsWith('moments-slot-')) {
        const idx = Number(slotId.replace('moments-slot-', ''));
        if (!Number.isNaN(idx)) {
          const monthIndex = ((settings.calendarConfig.startMonth + idx) % 12 + 12) % 12;
          setSettings((prev) => ({
            ...prev,
            calendarConfig: {
              ...prev.calendarConfig,
              ...(patch.caption !== undefined
                ? {
                    momentsNotes: {
                      ...(prev.calendarConfig.momentsNotes ?? {}),
                      [monthIndex]: patch.caption,
                    },
                  }
                : {}),
              ...(patch.backNote !== undefined
                ? {
                    momentsBackNotes: {
                      ...(prev.calendarConfig.momentsBackNotes ?? {}),
                      [monthIndex]: patch.backNote,
                    },
                  }
                : {}),
            },
          }));
        }
        return;
      }
      if (isDailyHabits && slotId.startsWith('habit-slot-')) {
        if (patch.backNote !== undefined) {
          const match = slotId.match(/^habit-slot-(.+)-\d+$/);
          const sheetId = match?.[1] as
            | 'bears-cream'
            | 'bears-blush'
            | 'totoro-blue'
            | 'tulip-sage'
            | undefined;
          if (sheetId) {
            setSettings((prev) => ({
              ...prev,
              dailyHabitsConfig: {
                layoutMode: prev.dailyHabitsConfig?.layoutMode ?? 'mini-8',
                selectedIds: prev.dailyHabitsConfig?.selectedIds ?? [
                  'bears-cream',
                  'bears-blush',
                  'totoro-blue',
                  'tulip-sage',
                ],
                copiesPerDesign: prev.dailyHabitsConfig?.copiesPerDesign ?? 2,
                backNotes: {
                  ...(prev.dailyHabitsConfig?.backNotes ?? {}),
                  [sheetId]: patch.backNote,
                },
              },
            }));
          }
        }
        return;
      }
      if (isAlbumSamples && slotId.startsWith('album-sample-slot-')) {
        if (patch.backNote !== undefined) {
          const match = slotId.match(/^album-sample-slot-(.+)-\d+$/);
          const sheetId = match?.[1] as
            | keyof NonNullable<StudioSettings['albumSamplesConfig']>['backNotes']
            | undefined;
          if (sheetId) {
            setSettings((prev) => ({
              ...prev,
              albumSamplesConfig: {
                ...(prev.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG),
                backNotes: {
                  ...(prev.albumSamplesConfig?.backNotes ?? {}),
                  [sheetId]: patch.backNote,
                },
              },
            }));
          }
        }
        return;
      }
      setSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, ...patch } : s)));
    },
    [isAlbumSamples, isDailyHabits, isPhotoFree, settings.calendarConfig.startMonth]
  );

  const handleUpdateSlotPan = useCallback((slotId: string, panX: number, panY: number) => {
    setSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, panX, panY } : s)));
  }, []);

  const handleReplacePhoto = useCallback(
    async (slotId: string, file: File) => {
      const loaded = await filesToPhotoAssets([file]);
      if (loaded.length === 0) {
        showToast('error', 'Please choose a valid JPG, PNG, or WEBP image.');
        return;
      }
      const nextAsset = loaded[0];
      const currentSlots = slotsRef.current;
      const targetIdx = currentSlots.findIndex((s) => s.id === slotId);
      if (targetIdx < 0) {
        URL.revokeObjectURL(nextAsset.objectUrl);
        return;
      }
      const oldAssetId = currentSlots[targetIdx].assetId;
      const updatedSlots = currentSlots.map((s) =>
        s.id === slotId
          ? {
              ...s,
              assetId: nextAsset.id,
              zoom: 1,
              panX: 0,
              panY: 0,
              rotation: 0 as const,
            }
          : s
      );
      const stillUsed = updatedSlots.some((s) => s.assetId === oldAssetId);
      const oldAssetToRevoke = !stillUsed && oldAssetId ? assetsRef.current[oldAssetId] : undefined;

      setAssets((currAssets) => {
        const nextMap = { ...currAssets, [nextAsset.id]: nextAsset };
        if (oldAssetToRevoke) {
          delete nextMap[oldAssetId];
        }
        return nextMap;
      });
      setSlots(updatedSlots);
      if (oldAssetToRevoke) {
        URL.revokeObjectURL(oldAssetToRevoke.objectUrl);
      }
      showToast('info', `Replaced photo in slot #${targetIdx + 1}.`);
    },
    [showToast]
  );

  const handleRotate90 = useCallback((slotId: string, delta: 90 | -90) => {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.id !== slotId) return s;
        const nextRot = ((s.rotation + delta + 360) % 360) as 0 | 90 | 180 | 270;
        return { ...s, rotation: nextRot };
      })
    );
  }, []);

  const handleDuplicateSlot = useCallback(
    (slotId: string) => {
      setSlots((prev) => {
        const idx = prev.findIndex((s) => s.id === slotId);
        if (idx < 0) return prev;
        const clone: PrintSlot = { ...prev[idx], id: `slot-${crypto.randomUUID()}` };
        const next = [...prev];
        next.splice(idx + 1, 0, clone);
        setSelectedSlotId(clone.id);
        return next;
      });
      showToast('info', 'Duplicated photo slot.');
    },
    [isPhotoFree, showToast]
  );

  const handleFillSheetWithSlot = useCallback(
    (slotId: string) => {
      const countToAdd = Math.max(1, layout.perPage - 1);
      setSlots((prev) => {
        const idx = prev.findIndex((s) => s.id === slotId);
        if (idx < 0) return prev;
        const source = prev[idx];
        const clones: PrintSlot[] = Array.from({ length: countToAdd }, () => ({
          ...source,
          id: `slot-${crypto.randomUUID()}`,
        }));
        const next = [...prev];
        next.splice(idx + 1, 0, ...clones);
        return next;
      });
      showToast('info', `Added ${countToAdd} copies to fill a full sheet.`);
    },
    [layout.perPage, showToast]
  );

  const handleApplyStyleToAll = useCallback(
    (slotId: string) => {
      setSlots((prev) => {
        const src = prev.find((s) => s.id === slotId);
        if (!src) return prev;
        return prev.map((s) => ({
          ...s,
          filter: src.filter,
          adjustments: src.adjustments ? { ...src.adjustments } : undefined,
          mask: src.mask,
          showDateStamp: src.showDateStamp,
          dateStampText: src.dateStampText,
        }));
      });
      showToast('info', 'Applied filter, tone, mask & date stamp to all photos.');
    },
    [isPhotoFree, showToast]
  );

  const handleMoveSlot = useCallback((slotId: string, dir: -1 | 1) => {
    setSlots((prev) => {
      const idx = prev.findIndex((s) => s.id === slotId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  }, []);

  const handleDeleteSlot = useCallback((slotId: string) => {
    setSlots((prev) => {
      const idx = prev.findIndex((s) => s.id === slotId);
      const next = prev.filter((s) => s.id !== slotId);
      if (next.length === 0) {
        setSelectedSlotId(null);
      } else {
        setSelectedSlotId(next[Math.min(idx, next.length - 1)].id);
      }
      return next;
    });
    setSwapSourceSlotId((curr) => (curr === slotId ? null : curr));
  }, []);

  const handleDeletePage = useCallback(
    (page: PageLayout) => {
      if (isBuiltInTemplate || slots.length === 0) return;
      const { nextSlots, removedSlots, firstRemovedIndex } = removePageSlots(slots, page);
      if (removedSlots.length === 0) return;

      const removedIds = new Set(removedSlots.map((s) => s.id));
      const referencedAssetIds = new Set(nextSlots.map((s) => s.assetId));

      const nextAssets: Record<string, PhotoAsset> = {};
      let assetsChanged = false;
      for (const [id, asset] of Object.entries(assets)) {
        if (referencedAssetIds.has(id)) {
          nextAssets[id] = asset;
        } else {
          URL.revokeObjectURL(asset.objectUrl);
          assetsChanged = true;
        }
      }
      if (assetsChanged) {
        setAssets(nextAssets);
      }

      setSlots(nextSlots);

      if (nextSlots.length === 0) {
        setSelectedSlotId(null);
      } else if (selectedSlotId && removedIds.has(selectedSlotId)) {
        setSelectedSlotId(nextSlots[Math.min(firstRemovedIndex, nextSlots.length - 1)].id);
      }

      if (swapSourceSlotId && removedIds.has(swapSourceSlotId)) {
        setSwapSourceSlotId(null);
      }

      showToast(
        'info',
        `Deleted page ${page.frontPageNumber} (${removedSlots.length} ${
          removedSlots.length === 1 ? 'photo' : 'photos'
        }).`
      );
    },
    [assets, isBuiltInTemplate, selectedSlotId, showToast, slots, swapSourceSlotId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isEditingInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === 'Escape') {
        if (swapSourceSlotId) setSwapSourceSlotId(null);
        else setSelectedSlotId(null);
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        !isEditingInput &&
        selectedSlotId &&
        !isBuiltInTemplate
      ) {
        e.preventDefault();
        handleDeleteSlot(selectedSlotId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swapSourceSlotId, selectedSlotId, handleDeleteSlot, isBuiltInTemplate]);

  const handleExportPdf = useCallback(async () => {
    if (isExporting || activeSlots.length === 0 || !layout.fitsOnPage) return;
    setIsExporting(true);
    setExportProgress({
      completedSlots: 0,
      totalSlots: activeSlots.length,
      currentPage: 1,
      totalPages: pages.length,
    });

    try {
      const pdfBytes = await generatePrintReadyPdf({
        settings,
        layout,
        slots: activeSlots,
        assets: activeAssets,
        onProgress: setExportProgress,
      });
      const safeTitle = (settings.projectTitle || 'pictelle-prints')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '');
      triggerPdfDownload(
        pdfBytes,
        `${safeTitle || 'pictelle-prints'}-${settings.paperSize}.pdf`
      );
      showToast(
        'info',
        `Downloaded ${pages.length}-page 300 DPI PDF ready to print at 100% scale.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }, [activeAssets, activeSlots, isExporting, layout, pages.length, settings, showToast]);

  const handleExportJpgs = useCallback(async () => {
    if (isExporting || activeSlots.length === 0 || !layout.fitsOnPage) return;
    setIsExporting(true);
    setExportProgress({
      completedSlots: 0,
      totalSlots: activeSlots.length,
      currentPage: 1,
      totalPages: pages.length,
    });
    try {
      const imgFormat =
        isPhotoAlbumTemplate(settings.templateId) &&
        (settings.albumConfig?.printFormat ?? DEFAULT_ALBUM_CONFIG.printFormat) ===
          'lossless-png'
          ? 'png'
          : 'jpeg';
      const files = await exportSheetsAsImages({
        settings,
        layout,
        slots: activeSlots,
        assets: activeAssets,
        format: imgFormat,
        onProgress: setExportProgress,
      });
      for (const f of files) {
        triggerBlobDownload(f.blob, f.filename);
      }
      showToast(
        'info',
        `Exported ${files.length} high-res 300 DPI ${imgFormat.toUpperCase()} ${files.length === 1 ? 'sheet' : 'sheets'}.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'JPG export failed.');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }, [activeAssets, activeSlots, isExporting, layout, pages.length, settings, showToast]);

  const handleDownloadCalibration = useCallback(async () => {
    try {
      const bytes = await generateCalibrationPdf(layout);
      triggerPdfDownload(bytes, `pictelle-calibration-${settings.paperSize}.pdf`);
      showToast('info', 'Downloaded 1-page Printer Calibration Sheet.');
    } catch {
      showToast('error', 'Failed to generate calibration PDF.');
    }
  }, [layout, settings.paperSize, showToast]);

  const handleExportBackup = useCallback(async () => {
    try {
      const blob = await exportProjectBackupJson({ settings, slots, assets });
      const safe = (settings.projectTitle || 'pictelle-backup')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-');
      triggerBlobDownload(blob, `${safe}.pictelle.json`);
      showToast('info', 'Exported project backup file.');
    } catch {
      showToast('error', 'Failed to export backup file.');
    }
  }, [assets, settings, showToast, slots]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const restored = await importProjectBackupJson(file);
        Object.values(assetsRef.current).forEach((a) => URL.revokeObjectURL(a.objectUrl));
        setSettings(restored.settings);
        setAssets(restored.assets);
        setSlots(restored.slots);
        setSelectedSlotId(restored.slots[0]?.id ?? null);
        showToast('info', 'Restored project from backup file.');
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Invalid project backup file.'
        );
      }
    },
    [isPhotoFree, showToast]
  );

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-zinc-950 text-zinc-100">
      <input
        ref={filePickerRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <TopBar
        settings={settings}
        onUpdateTitle={(projectTitle) =>
          setSettings((prev) => ({ ...prev, projectTitle }))
        }
        layout={layout}
        totalSlots={activeSlots.length}
        totalPages={pages.length}
        isExporting={isExporting}
        exportProgress={exportProgress}
        onExportPdf={handleExportPdf}
        onExportJpgs={handleExportJpgs}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <LeftSidebar
          className={mobileTab === 'setup' ? 'flex' : 'hidden lg:flex'}
          settings={settings}
          onChangeSettings={setSettings}
          layout={layout}
          photoCount={slots.length}
          onUploadFiles={handleUploadFiles}
          onLoadSamples={handleLoadSamples}
          onClearAllPhotos={handleClearAllPhotos}
          onDownloadCalibration={handleDownloadCalibration}
          onBuildFullYearCalendar={handleBuildFullYearCalendar}
          onBuildFullAlbum={handleBuildFullAlbum}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
        />

        <CenterCanvas
          className={mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'}
          settings={settings}
          layout={layout}
          pages={pages}
          slots={activeSlots}
          assets={activeAssets}
          selectedSlotId={selectedSlotId}
          selectedSlotIndex={selectedSlotIndex}
          swapSourceSlotId={swapSourceSlotId}
          onSelectSlot={handleSelectSlot}
          onCancelSwap={() => setSwapSourceSlotId(null)}
          onUpdateSlotPan={handleUpdateSlotPan}
          onDropFiles={handleUploadFiles}
          onTriggerFilePicker={() => filePickerRef.current?.click()}
          onLoadSamples={handleLoadSamples}
          onDeletePage={handleDeletePage}
          onOpenMobileEditor={() => setMobileTab('edit')}
          onSelectAlbumPage={handleSelectAlbumPage}
        />

        <SlotInspector
          className={mobileTab === 'edit' ? 'flex' : 'hidden lg:flex'}
          slot={selectedSlot}
          slotIndex={selectedSlotIndex}
          totalSlots={activeSlots.length}
          perPage={layout.perPage}
          templateId={settings.templateId}
          photoWidthMm={selectedPhotoDims.widthMm}
          photoHeightMm={selectedPhotoDims.heightMm}
          doubleSidedBackPages={settings.doubleSidedBackPages}
          asset={selectedSlot ? activeAssets[selectedSlot.assetId] : undefined}
          supportsCaption={layout.cardGeometry.supportsCaption}
          isSwapActive={Boolean(swapSourceSlotId)}
          selectedMonthLabel={selectedMonthLabel}
          onUpdateSlot={handleUpdateSlot}
          onReplacePhoto={handleReplacePhoto}
          onRotate90={handleRotate90}
          onDuplicateSlot={handleDuplicateSlot}
          onFillSheetWithSlot={handleFillSheetWithSlot}
          onApplyStyleToAll={handleApplyStyleToAll}
          onStartSwap={(id) => {
            setSwapSourceSlotId((curr) => (curr === id ? null : id));
            setMobileTab('preview');
          }}
          onMoveSlot={handleMoveSlot}
          onDeleteSlot={handleDeleteSlot}
        />
      </div>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile workspace panels"
        className="lg:hidden shrink-0 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-1.5 z-30"
      >
        <button
          type="button"
          onClick={() => setMobileTab('setup')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'setup'
              ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <Settings2 className="h-4 w-4" />
          <span>Setup</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'preview'
              ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>Preview ({pages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
            mobileTab === 'edit'
              ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>
            {selectedSlotIndex >= 0 ? `Edit #${selectedSlotIndex + 1}` : 'Edit Photo'}
          </span>
          {selectedSlotId && mobileTab !== 'edit' && (
            <span className="absolute top-1.5 right-4 h-2 w-2 rounded-full bg-amber-400" />
          )}
        </button>
      </nav>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-18 lg:bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] text-center rounded-xl border px-4 py-2 text-xs font-medium shadow-2xl backdrop-blur-md transition-all ${
            toast.type === 'error'
              ? 'border-rose-500/50 bg-rose-950/90 text-rose-100'
              : 'border-zinc-700 bg-zinc-900/95 text-zinc-100'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
