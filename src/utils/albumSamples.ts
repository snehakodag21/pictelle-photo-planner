import sample01Url from '../assets/album-samples/01-birthday-portrait.jpg';
import sample02Url from '../assets/album-samples/02-mediterranean-summer.jpg';
import sample03Url from '../assets/album-samples/03-pondicherry-story.jpg';
import sample04Url from '../assets/album-samples/04-cape-town-pinboard.jpg';
import sample05Url from '../assets/album-samples/05-coastal-altafulla.jpg';
import sample06Url from '../assets/album-samples/06-daily-journal-split.jpg';
import sample07Url from '../assets/album-samples/07-trip-to-spain.jpg';
import sample08Url from '../assets/album-samples/08-let-summer-begin.jpg';
import sample09Url from '../assets/album-samples/09-making-memories-arc.jpg';
import sample10Url from '../assets/album-samples/10-enjoy-today-polaroids.jpg';
import type {
  AlbumSampleLayoutMode,
  AlbumSampleSheetId,
  AlbumSamplesConfig,
  PhotoAsset,
  PrintSlot,
  StudioSettings,
} from '../types/studio';
import { fitAspectRectInCell } from './dailyHabits';

export const ALBUM_SAMPLES_WIDTH_PX = 723;
export const ALBUM_SAMPLES_HEIGHT_PX = 1024;
export const ALBUM_SAMPLES_ASPECT_RATIO =
  ALBUM_SAMPLES_WIDTH_PX / ALBUM_SAMPLES_HEIGHT_PX;

export interface AlbumSampleSheetMeta {
  id: AlbumSampleSheetId;
  assetId: string;
  name: string;
  shortName: string;
  subtitle: string;
  url: string;
  naturalWidth: number;
  naturalHeight: number;
}

export const ALBUM_SAMPLE_SHEETS: AlbumSampleSheetMeta[] = [
  {
    id: 'birthday-portrait',
    assetId: 'album-sample-01-birthday',
    name: '01 · Happy Birthday Portrait',
    shortName: 'Birthday',
    subtitle: 'Minimalist milestone portrait sheet',
    url: sample01Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'mediterranean-summer',
    assetId: 'album-sample-02-mediterranean',
    name: '02 · Mediterranean Summer',
    shortName: 'Editorial',
    subtitle: 'Layered Polaroid summer collage',
    url: sample02Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'pondicherry-story',
    assetId: 'album-sample-03-pondicherry',
    name: '03 · Pondicherry Story',
    shortName: 'Story Pins',
    subtitle: 'Tilted trip frames with 1/1–1/3 badges',
    url: sample03Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'cape-town-pinboard',
    assetId: 'album-sample-04-capetown',
    name: '04 · Sunset Hike Pinboard',
    shortName: 'Pinboard',
    subtitle: '4-photo cluster with search pill',
    url: sample04Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'coastal-altafulla',
    assetId: 'album-sample-05-altafulla',
    name: '05 · Coastal Altafulla',
    shortName: 'Coastal 7',
    subtitle: '7-tile oatmeal paper scrapbook',
    url: sample05Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'daily-journal-split',
    assetId: 'album-sample-06-journal',
    name: '06 · Friday Journal Split',
    shortName: 'Journal',
    subtitle: 'Split panel with 3 squircle snapshots',
    url: sample06Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'trip-to-spain',
    assetId: 'album-sample-07-spain',
    name: '07 · My Trip to Spain',
    shortName: 'Spain Strip',
    subtitle: 'Sunset clouds backdrop & 3 Polaroids',
    url: sample07Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'let-summer-begin',
    assetId: 'album-sample-08-stamp',
    name: '08 · Let Summer Begin!',
    shortName: 'Stamp',
    subtitle: 'Bougainvillea wall & postage stamp frame',
    url: sample08Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'making-memories-arc',
    assetId: 'album-sample-09-memories',
    name: '09 · Making Memories Arc',
    shortName: 'Torn Arc',
    subtitle: '2×2 grid with torn-paper curved banner',
    url: sample09Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
  {
    id: 'enjoy-today-polaroids',
    assetId: 'album-sample-10-enjoy',
    name: '10 · Enjoy Today Polaroids',
    shortName: '3× Polaroid',
    subtitle: 'Bookshop backdrop & 3 stacked Polaroids',
    url: sample10Url,
    naturalWidth: ALBUM_SAMPLES_WIDTH_PX,
    naturalHeight: ALBUM_SAMPLES_HEIGHT_PX,
  },
];

export const DEFAULT_ALBUM_SAMPLES_CONFIG: AlbumSamplesConfig = {
  layoutMode: 'full-sheet',
  selectedIds: ALBUM_SAMPLE_SHEETS.map((s) => s.id),
  copiesPerDesign: 1,
  backNotes: {},
};

export function isAlbumSamplesTemplate(
  templateId: StudioSettings['templateId']
): boolean {
  return templateId === 'album-samples';
}

export function getAlbumSampleByAssetId(
  assetId: string
): AlbumSampleSheetMeta | undefined {
  return ALBUM_SAMPLE_SHEETS.find((s) => s.assetId === assetId);
}

export function buildAlbumSamplesAssets(): Record<string, PhotoAsset> {
  const map: Record<string, PhotoAsset> = {};
  for (const sheet of ALBUM_SAMPLE_SHEETS) {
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

export function getActiveAlbumSampleSheets(
  settings: Pick<StudioSettings, 'albumSamplesConfig'>
): AlbumSampleSheetMeta[] {
  const selectedIds = settings.albumSamplesConfig?.selectedIds;
  if (!selectedIds || selectedIds.length === 0) {
    return ALBUM_SAMPLE_SHEETS;
  }
  const matched = ALBUM_SAMPLE_SHEETS.filter((s) => selectedIds.includes(s.id));
  return matched.length > 0 ? matched : ALBUM_SAMPLE_SHEETS;
}

export function buildAlbumSamplesSlots(
  settings: Pick<StudioSettings, 'albumSamplesConfig'>
): PrintSlot[] {
  const activeSheets = getActiveAlbumSampleSheets(settings);
  const copies = Math.max(
    1,
    Math.min(4, Math.round(settings.albumSamplesConfig?.copiesPerDesign ?? 1))
  );
  const backNotes = settings.albumSamplesConfig?.backNotes ?? {};
  const result: PrintSlot[] = [];

  for (let c = 0; c < copies; c++) {
    for (const sheet of activeSheets) {
      result.push({
        id: `album-sample-slot-${sheet.id}-${c}`,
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

export function resolveAlbumSamplesGrid(
  mode: AlbumSampleLayoutMode,
  usableWidthMm: number,
  usableHeightMm: number,
  gapMm: number
): { cols: number; rows: number } {
  const safeGap = Math.max(0, gapMm);

  if (mode === 'full-sheet') return { cols: 1, rows: 1 };
  if (mode === 'grid-2x2') return { cols: 2, rows: 2 };
  if (mode === 'mini-9') return { cols: 3, rows: 3 };
  if (mode === 'mini-8') {
    const landFit = fitAspectRectInCell(
      (usableWidthMm - safeGap * 3) / 4,
      (usableHeightMm - safeGap) / 2,
      ALBUM_SAMPLES_ASPECT_RATIO
    );
    const portFit = fitAspectRectInCell(
      (usableWidthMm - safeGap) / 2,
      (usableHeightMm - safeGap * 3) / 4,
      ALBUM_SAMPLES_ASPECT_RATIO
    );
    return landFit.widthMm >= portFit.widthMm
      ? { cols: 4, rows: 2 }
      : { cols: 2, rows: 4 };
  }

  // half-sheet (2 per page)
  const horizFit = fitAspectRectInCell(
    (usableWidthMm - safeGap) / 2,
    usableHeightMm,
    ALBUM_SAMPLES_ASPECT_RATIO
  );
  const vertFit = fitAspectRectInCell(
    usableWidthMm,
    (usableHeightMm - safeGap) / 2,
    ALBUM_SAMPLES_ASPECT_RATIO
  );
  return horizFit.widthMm >= vertFit.widthMm
    ? { cols: 2, rows: 1 }
    : { cols: 1, rows: 2 };
}

export function resolveAlbumSamplesCardSize(
  cellWidthMm: number,
  cellHeightMm: number
): { widthMm: number; heightMm: number } {
  return fitAspectRectInCell(cellWidthMm, cellHeightMm, ALBUM_SAMPLES_ASPECT_RATIO);
}
