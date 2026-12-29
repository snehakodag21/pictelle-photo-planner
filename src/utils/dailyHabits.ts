import bearsBlushUrl from '../assets/daily-habits/bears-blush.jpg';
import bearsCreamUrl from '../assets/daily-habits/bears-cream.jpg';
import totoroBlueUrl from '../assets/daily-habits/totoro-blue.jpg';
import tulipSageUrl from '../assets/daily-habits/tulip-sage.jpg';
import type {
  DailyHabitsConfig,
  DailyHabitsLayoutMode,
  DailyHabitsSheetId,
  PhotoAsset,
  PrintSlot,
  StudioSettings,
} from '../types/studio';

export const DAILY_HABITS_WIDTH_PX = 682;
export const DAILY_HABITS_HEIGHT_PX = 1024;
export const DAILY_HABITS_ASPECT_RATIO =
  DAILY_HABITS_WIDTH_PX / DAILY_HABITS_HEIGHT_PX;

export interface DailyHabitsSheetMeta {
  id: DailyHabitsSheetId;
  assetId: string;
  name: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  url: string;
  naturalWidth: number;
  naturalHeight: number;
}

export const DAILY_HABITS_SHEETS: DailyHabitsSheetMeta[] = [
  {
    id: 'bears-cream',
    assetId: 'daily-habits-bears-cream',
    name: 'We Bare Bears (Cream)',
    shortName: 'Bears Cream',
    subtitle: 'Warm cream & peach habit tracker',
    accentHex: '#D8A286',
    url: bearsCreamUrl,
    naturalWidth: DAILY_HABITS_WIDTH_PX,
    naturalHeight: DAILY_HABITS_HEIGHT_PX,
  },
  {
    id: 'bears-blush',
    assetId: 'daily-habits-bears-blush',
    name: 'We Bare Bears (Blush)',
    shortName: 'Bears Blush',
    subtitle: 'Blush blossom & fairy lights theme',
    accentHex: '#E6B2BA',
    url: bearsBlushUrl,
    naturalWidth: DAILY_HABITS_WIDTH_PX,
    naturalHeight: DAILY_HABITS_HEIGHT_PX,
  },
  {
    id: 'totoro-blue',
    assetId: 'daily-habits-totoro-blue',
    name: 'Totoro (Blue Gingham)',
    shortName: 'Totoro Blue',
    subtitle: 'Soft blue gingham forest theme',
    accentHex: '#8FB0C9',
    url: totoroBlueUrl,
    naturalWidth: DAILY_HABITS_WIDTH_PX,
    naturalHeight: DAILY_HABITS_HEIGHT_PX,
  },
  {
    id: 'tulip-sage',
    assetId: 'daily-habits-tulip-sage',
    name: 'Tulip & Sage (Minimal)',
    shortName: 'Tulip Sage',
    subtitle: 'Pastel sage, blush & tulip polaroid',
    accentHex: '#B6C5B2',
    url: tulipSageUrl,
    naturalWidth: DAILY_HABITS_WIDTH_PX,
    naturalHeight: DAILY_HABITS_HEIGHT_PX,
  },
];

export const DEFAULT_DAILY_HABITS_CONFIG: DailyHabitsConfig = {
  layoutMode: 'mini-8',
  selectedIds: DAILY_HABITS_SHEETS.map((s) => s.id),
  copiesPerDesign: 2,
  backNotes: {},
};

export function isDailyHabitsTemplate(
  templateId: StudioSettings['templateId']
): boolean {
  return templateId === 'daily-habits';
}

export function getDailyHabitsSheetByAssetId(
  assetId: string
): DailyHabitsSheetMeta | undefined {
  return DAILY_HABITS_SHEETS.find((s) => s.assetId === assetId);
}

export function getDailyHabitsSheetById(
  id: DailyHabitsSheetId
): DailyHabitsSheetMeta | undefined {
  return DAILY_HABITS_SHEETS.find((s) => s.id === id);
}

export function buildDailyHabitsAssets(): Record<string, PhotoAsset> {
  const map: Record<string, PhotoAsset> = {};
  for (const sheet of DAILY_HABITS_SHEETS) {
    map[sheet.assetId] = {
      id: sheet.assetId,
      name: `${sheet.name}.jpg`,
      objectUrl: sheet.url,
      naturalWidth: sheet.naturalWidth,
      naturalHeight: sheet.naturalHeight,
    };
  }
  return map;
}

export function getActiveDailyHabitsSheets(
  settings: Pick<StudioSettings, 'dailyHabitsConfig'>
): DailyHabitsSheetMeta[] {
  const selectedIds = settings.dailyHabitsConfig?.selectedIds;
  if (!selectedIds || selectedIds.length === 0) {
    return DAILY_HABITS_SHEETS;
  }
  const matched = DAILY_HABITS_SHEETS.filter((s) => selectedIds.includes(s.id));
  return matched.length > 0 ? matched : DAILY_HABITS_SHEETS;
}

export function buildDailyHabitsSlots(
  settings: Pick<StudioSettings, 'dailyHabitsConfig'>
): PrintSlot[] {
  const activeSheets = getActiveDailyHabitsSheets(settings);
  const copies = Math.max(
    1,
    Math.min(8, Math.round(settings.dailyHabitsConfig?.copiesPerDesign ?? 1))
  );
  const backNotes = settings.dailyHabitsConfig?.backNotes ?? {};
  const result: PrintSlot[] = [];

  // Order by copy round so multi-copy printouts produce complete sets per sheet
  for (let c = 0; c < copies; c++) {
    for (const sheet of activeSheets) {
      result.push({
        id: `habit-slot-${sheet.id}-${c}`,
        assetId: sheet.assetId,
        zoom: 1,
        panX: 0,
        panY: 0,
        rotation: 0,
        filter: 'original',
        caption: '',
        backNote: backNotes[sheet.id] ?? '',
      });
    }
  }
  return result;
}

/**
 * Fits a card of the exact given width/height aspect ratio inside a cell with zero cropping.
 */
export function fitAspectRectInCell(
  cellWidthMm: number,
  cellHeightMm: number,
  aspectRatio: number = DAILY_HABITS_ASPECT_RATIO
): { widthMm: number; heightMm: number } {
  const safeW = Math.max(5, cellWidthMm);
  const safeH = Math.max(5, cellHeightMm);
  let widthMm = safeW;
  let heightMm = widthMm / aspectRatio;
  if (heightMm > safeH) {
    heightMm = safeH;
    widthMm = heightMm * aspectRatio;
  }
  return { widthMm, heightMm };
}

/**
 * Chooses grid dimensions (cols x rows) that fit Daily Habits sheets crisply at exact 2:3 ratio.
 */
export function resolveDailyHabitsGrid(
  mode: DailyHabitsLayoutMode,
  usableWidthMm: number,
  usableHeightMm: number,
  gapMm: number
): { cols: number; rows: number } {
  const safeGap = Math.max(0, gapMm);

  if (mode === 'full-sheet') {
    return { cols: 1, rows: 1 };
  }
  if (mode === 'grid-2x2') {
    return { cols: 2, rows: 2 };
  }
  if (mode === 'mini-9' || mode === 'instax-mini') {
    return { cols: 3, rows: 3 };
  }
  if (mode === 'mini-16') {
    return { cols: 4, rows: 4 };
  }
  if (mode === 'mini-8') {
    // 4x2 on landscape vs 2x4 on portrait — pick whichever produces the larger exact 2:3 mini card
    const landFit = fitAspectRectInCell(
      (usableWidthMm - safeGap * 3) / 4,
      (usableHeightMm - safeGap) / 2,
      DAILY_HABITS_ASPECT_RATIO
    );
    const portFit = fitAspectRectInCell(
      (usableWidthMm - safeGap) / 2,
      (usableHeightMm - safeGap * 3) / 4,
      DAILY_HABITS_ASPECT_RATIO
    );
    return landFit.widthMm >= portFit.widthMm
      ? { cols: 4, rows: 2 }
      : { cols: 2, rows: 4 };
  }

  // 'half-sheet' (2 per page): choose 2x1 vs 1x2 whichever yields the larger 2:3 card
  const horizFit = fitAspectRectInCell(
    (usableWidthMm - safeGap) / 2,
    usableHeightMm,
    DAILY_HABITS_ASPECT_RATIO
  );
  const vertFit = fitAspectRectInCell(
    usableWidthMm,
    (usableHeightMm - safeGap) / 2,
    DAILY_HABITS_ASPECT_RATIO
  );

  return horizFit.widthMm >= vertFit.widthMm
    ? { cols: 2, rows: 1 }
    : { cols: 1, rows: 2 };
}

/**
 * Computes exact card dimensions (mm) for a Daily Habits layout mode with zero cropping.
 */
export function resolveDailyHabitsCardSize(
  mode: DailyHabitsLayoutMode,
  cellWidthMm: number,
  cellHeightMm: number
): { widthMm: number; heightMm: number } {
  if (mode === 'instax-mini') {
    // Fit exact 2:3 ratio inside authentic Instax Mini card width/height (54 x 86 mm)
    return fitAspectRectInCell(
      Math.min(cellWidthMm, 54),
      Math.min(cellHeightMm, 86),
      DAILY_HABITS_ASPECT_RATIO
    );
  }
  return fitAspectRectInCell(cellWidthMm, cellHeightMm, DAILY_HABITS_ASPECT_RATIO);
}
