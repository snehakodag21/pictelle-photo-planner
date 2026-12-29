import type {
  AlbumLayoutStyleId,
  AlbumPageConfig,
  AlbumPageTexts,
  AlbumPaperTexture,
  CaptionFontId,
  PhotoAlbumConfig,
  PlacedSlotLayout,
  StudioSettings,
  SubPhotoPlacement,
} from '../types/studio';

export interface AlbumPhotoFrameSpec {
  subIndex: number;
  xFrac: number;
  yFrac: number;
  wFrac: number;
  hFrac: number;
  /** Inner photo inset within frame box (fraction of frame width/height) */
  padXFrac?: number;
  padTopFrac?: number;
  padBottomFrac?: number;
  rotationDeg?: number;
  borderStyle: 'none' | 'thin-white' | 'polaroid' | 'postage-stamp' | 'squircle';
  shadow?: boolean;
  zIndex: number;
  isBackdrop?: boolean;
  backdropFade?: number;
}

export interface AlbumStylePresetMeta {
  id: AlbumLayoutStyleId;
  name: string;
  shortName: string;
  slotCount: number;
  badge: string;
  description: string;
  defaultPaperBgHex: string;
  defaultInkHex: string;
  defaultAccentHex: string;
  defaultTexture: AlbumPaperTexture;
  defaultFontId: CaptionFontId;
  defaultTexts: AlbumPageTexts;
  /** Controls which text fields are shown in the page customizer */
  editableFields: (keyof AlbumPageTexts)[];
}

export const ALBUM_STYLE_ORDER: AlbumLayoutStyleId[] = [
  'editorial-summer',
  'postage-stamp',
  'travel-strip',
  'pinboard-search',
  'birthday-portrait',
  'coastal-collage',
  'journal-split',
  'triple-polaroid',
  'torn-paper-arc',
  'story-badges',
];

export const ALBUM_PAPER_PALETTES: {
  id: string;
  name: string;
  bgHex: string;
  inkHex: string;
  accentHex: string;
}[] = [
  { id: 'kraft-cream', name: 'Warm Cream', bgHex: '#EFECE4', inkHex: '#24211E', accentHex: '#6F6356' },
  { id: 'oatmeal', name: 'Oatmeal Paper', bgHex: '#ECE9DF', inkHex: '#2B4C7E', accentHex: '#C97B42' },
  { id: 'studio-white', name: 'Studio White', bgHex: '#FFFFFF', inkHex: '#18181B', accentHex: '#52525B' },
  { id: 'soft-greige', name: 'Soft Greige', bgHex: '#E9E7DC', inkHex: '#27272A', accentHex: '#C7A9A1' },
  { id: 'pastel-blush', name: 'Pastel Blush', bgHex: '#F9ECEF', inkHex: '#4A2E35', accentHex: '#C97B8C' },
  { id: 'sage-mist', name: 'Sage Mist', bgHex: '#EBF0EA', inkHex: '#243528', accentHex: '#6C8A72' },
  { id: 'charcoal', name: 'Matte Charcoal', bgHex: '#1E1E22', inkHex: '#F4F4F5', accentHex: '#D4A373' },
];

export const ALBUM_STYLE_PRESETS: Record<AlbumLayoutStyleId, AlbumStylePresetMeta> = {
  'editorial-summer': {
    id: 'editorial-summer',
    name: '1 · Mediterranean Editorial',
    shortName: 'Editorial',
    slotCount: 3,
    badge: '3 Photos',
    description: 'Layered editorial collage with mini Polaroid, handwritten notes & tracked header/footer',
    defaultPaperBgHex: '#EFECE4',
    defaultInkHex: '#24211E',
    defaultAccentHex: '#4A433B',
    defaultTexture: 'warm-grain',
    defaultFontId: 'caveat',
    defaultTexts: {
      headerLeft: 'MEDITERRANEAN SUMMER',
      headerRight: 'HIGH-RESOLUTION MEMORIES',
      footerLeft: 'BY PICTELLE STUDIO',
      footerRight: '2026',
      note1: 'Golden afternoon\nlight by the coast',
      note2: 'Little moments worth\nprinting & keeping',
    },
    editableFields: ['headerLeft', 'headerRight', 'note1', 'note2', 'footerLeft', 'footerRight'],
  },
  'postage-stamp': {
    id: 'postage-stamp',
    name: '2 · Postage Stamp Scenic',
    shortName: 'Stamp',
    slotCount: 2,
    badge: '2 Photos',
    description: 'Full-bleed scenic backdrop with centered scalloped postage-stamp cutout & script caption',
    defaultPaperBgHex: '#F4EFE2',
    defaultInkHex: '#FFFFFF',
    defaultAccentHex: '#F4EFE2',
    defaultTexture: 'clean',
    defaultFontId: 'patrick-hand',
    defaultTexts: {
      title: 'Let summer\nbegin!',
    },
    editableFields: ['title'],
  },
  'travel-strip': {
    id: 'travel-strip',
    name: '3 · Travel Story Strip',
    shortName: 'Travel Strip',
    slotCount: 4,
    badge: '4 Photos',
    description: 'Full-bleed backdrop with 3 stacked white Polaroid frames on left & bold script title',
    defaultPaperBgHex: '#FFFFFF',
    defaultInkHex: '#FFFFFF',
    defaultAccentHex: '#FFFFFF',
    defaultTexture: 'clean',
    defaultFontId: 'patrick-hand',
    defaultTexts: {
      title: 'My trip\nto Spain',
    },
    editableFields: ['title'],
  },
  'pinboard-search': {
    id: 'pinboard-search',
    name: '4 · Scrapbook Pinboard',
    shortName: 'Pinboard',
    slotCount: 4,
    badge: '4 Photos',
    description: 'Tilted 4-photo cluster with floating search-bar pill & 4 handwritten corner notes',
    defaultPaperBgHex: '#F3F3F2',
    defaultInkHex: '#27272A',
    defaultAccentHex: '#FFFFFF',
    defaultTexture: 'clean',
    defaultFontId: 'caveat',
    defaultTexts: {
      searchText: 'Sunset Girls Hike in Cape Town',
      note1: 'kloof corner',
      note2: 'we meet at 6pm',
      note3: 'this is\ngirls only',
      note4: 'DM to join',
    },
    editableFields: ['searchText', 'note1', 'note2', 'note3', 'note4'],
  },
  'birthday-portrait': {
    id: 'birthday-portrait',
    name: '5 · Milestone Portrait',
    shortName: 'Milestone',
    slotCount: 1,
    badge: '1 Photo',
    description: 'Crisp studio white card with tracked eyebrow, flowing script headline & heart doodle',
    defaultPaperBgHex: '#FFFFFF',
    defaultInkHex: '#18181B',
    defaultAccentHex: '#18181B',
    defaultTexture: 'clean',
    defaultFontId: 'caveat',
    defaultTexts: {
      eyebrow: 'HAPPY',
      title: 'birthday',
    },
    editableFields: ['eyebrow', 'title'],
  },
  'coastal-collage': {
    id: 'coastal-collage',
    name: '6 · Coastal Journal Collage',
    shortName: 'Coastal 7',
    slotCount: 7,
    badge: '7 Photos',
    description: 'Speckled oatmeal scrapbook with 7 overlapping tiles, Polaroid label, poem & shell art',
    defaultPaperBgHex: '#ECE9DF',
    defaultInkHex: '#2B4C7E',
    defaultAccentHex: '#C97B42',
    defaultTexture: 'speckled',
    defaultFontId: 'caveat',
    defaultTexts: {
      polaroidLabel: 'ALTAFULLA',
      journalBody:
        'Take me to the shore\nwhere the sea plays\nits salty rhythm\nof tide and light,\nto watch the boats\ndrift into dreams.',
      dateLabel: 'AGOSTO 2026',
    },
    editableFields: ['polaroidLabel', 'journalBody', 'dateLabel'],
  },
  'journal-split': {
    id: 'journal-split',
    name: '7 · Daily Journal Split',
    shortName: 'Journal Split',
    slotCount: 4,
    badge: '4 Photos',
    description: 'White hero panel with day/date & ribbon footer paired with 3 squircle side snapshots',
    defaultPaperBgHex: '#E9E7DC',
    defaultInkHex: '#27272A',
    defaultAccentHex: '#C7A9A1',
    defaultTexture: 'clean',
    defaultFontId: 'inter',
    defaultTexts: {
      eyebrow: '★  🍓  !!',
      dayLabel: 'Friday',
      dateLabel: '8 May 2026',
      creditText: 'Edited by : pictelle ♡',
    },
    editableFields: ['eyebrow', 'dayLabel', 'dateLabel', 'creditText'],
  },
  'triple-polaroid': {
    id: 'triple-polaroid',
    name: '8 · Triple Polaroid Backdrop',
    shortName: '3× Polaroid',
    slotCount: 4,
    badge: '4 Photos',
    description: 'Soft-faded full-bleed photo behind 3 stacked white Polaroids with art/caption chins',
    defaultPaperBgHex: '#FFFFFF',
    defaultInkHex: '#27272A',
    defaultAccentHex: '#18181B',
    defaultTexture: 'clean',
    defaultFontId: 'caveat',
    defaultTexts: {
      chin1Top: 'ENJOY',
      chin1Bottom: 'today',
      note2: '',
      chin3Text: 'coffee',
    },
    editableFields: ['chin1Top', 'chin1Bottom', 'note2', 'chin3Text'],
  },
  'torn-paper-arc': {
    id: 'torn-paper-arc',
    name: '9 · Torn-Paper Arc Grid',
    shortName: 'Torn Arc',
    slotCount: 4,
    badge: '4 Photos',
    description: 'Clean 2×2 photo grid bisected by a deckled torn-paper arch with curved typography',
    defaultPaperBgHex: '#F1EFEA',
    defaultInkHex: '#27272A',
    defaultAccentHex: '#71717A',
    defaultTexture: 'speckled',
    defaultFontId: 'inter',
    defaultTexts: {
      bannerText: 'MAKING MEMORIES THAT LAST A LIFETIME',
    },
    editableFields: ['bannerText'],
  },
  'story-badges': {
    id: 'story-badges',
    name: '10 · Story Badges & Pins',
    shortName: 'Story Pins',
    slotCount: 3,
    badge: '3 Photos',
    description: 'Tilted photo cards with paperclip, pushpin, 1/1–1/3 badges, sunbursts & story notes',
    defaultPaperBgHex: '#F1EFE7',
    defaultInkHex: '#27272A',
    defaultAccentHex: '#C93B3B',
    defaultTexture: 'speckled',
    defaultFontId: 'caveat',
    defaultTexts: {
      title: 'pondicherry',
      badge1: '1/1',
      note1: 'The best afternoon\ndrink by the coast!',
      badge2: '1/2',
      note2: 'Local dinner spot was\nan absolute hit!',
      badge3: '1/3',
      note3: 'to all the good\ntimes ahead!',
    },
    editableFields: ['title', 'badge1', 'note1', 'badge2', 'note2', 'badge3', 'note3'],
  },
};

export function isPhotoAlbumTemplate(templateId: StudioSettings['templateId']): boolean {
  return templateId === 'photo-album';
}

export function getAlbumStyleMeta(styleId: AlbumLayoutStyleId): AlbumStylePresetMeta {
  return ALBUM_STYLE_PRESETS[styleId] ?? ALBUM_STYLE_PRESETS['editorial-summer'];
}

export function getAlbumStyleSlotCount(styleId: AlbumLayoutStyleId): number {
  return getAlbumStyleMeta(styleId).slotCount;
}

export function createDefaultAlbumPage(
  styleId: AlbumLayoutStyleId = 'editorial-summer',
  idSuffix?: string
): AlbumPageConfig {
  const meta = getAlbumStyleMeta(styleId);
  return {
    id: `album-page-${idSuffix ?? crypto.randomUUID()}`,
    styleId: meta.id,
    paperBgHex: meta.defaultPaperBgHex,
    inkHex: meta.defaultInkHex,
    accentHex: meta.defaultAccentHex,
    paperTexture: meta.defaultTexture,
    showDecorations: true,
    fontId: meta.defaultFontId,
    texts: { ...meta.defaultTexts },
  };
}

export const DEFAULT_ALBUM_CONFIG: PhotoAlbumConfig = {
  sizeMode: 'editorial-4x5',
  printFormat: 'lossless-png',
  autoAddPages: true,
  activePageIndex: 0,
  pages: [createDefaultAlbumPage('editorial-summer', 'default-1')],
};

/**
 * Resolves the effective list of AlbumPageConfigs needed to display all `totalSlots`.
 * Existing user-configured pages are preserved verbatim; if `autoAddPages` is enabled and
 * more slots exist, extra pages are appended cycling cleanly through the 10 styles.
 */
export function resolveEffectiveAlbumPages(
  settings: Pick<StudioSettings, 'albumConfig'>,
  totalSlots: number
): AlbumPageConfig[] {
  const cfg = settings.albumConfig ?? DEFAULT_ALBUM_CONFIG;
  const basePages =
    cfg.pages && cfg.pages.length > 0
      ? cfg.pages
      : [createDefaultAlbumPage('editorial-summer', 'fallback-0')];

  const resolved: AlbumPageConfig[] = [...basePages];
  if (totalSlots <= 0 || !cfg.autoAddPages) {
    return resolved;
  }

  let coveredSlots = resolved.reduce(
    (sum, p) => sum + getAlbumStyleSlotCount(p.styleId),
    0
  );
  let autoIdx = resolved.length;

  while (coveredSlots < totalSlots) {
    const nextStyle = ALBUM_STYLE_ORDER[autoIdx % ALBUM_STYLE_ORDER.length];
    const page = createDefaultAlbumPage(nextStyle, `auto-${autoIdx}`);
    resolved.push(page);
    coveredSlots += getAlbumStyleSlotCount(nextStyle);
    autoIdx++;
  }

  return resolved;
}

/**
 * Single source of truth for photo frame geometry inside each of the 10 album styles.
 * Coordinates are normalized fractions [0..1] of the album card width and height.
 */
export function getAlbumPhotoFrames(styleId: AlbumLayoutStyleId): AlbumPhotoFrameSpec[] {
  switch (styleId) {
    case 'editorial-summer':
      return [
        {
          subIndex: 0,
          xFrac: 0.225,
          yFrac: 0.22,
          wFrac: 0.345,
          hFrac: 0.395,
          borderStyle: 'none',
          shadow: false,
          zIndex: 1,
        },
        {
          subIndex: 1,
          xFrac: 0.495,
          yFrac: 0.382,
          wFrac: 0.28,
          hFrac: 0.312,
          padXFrac: 0.028,
          padTopFrac: 0.025,
          padBottomFrac: 0.025,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 2,
        },
        {
          subIndex: 2,
          xFrac: 0.268,
          yFrac: 0.576,
          wFrac: 0.178,
          hFrac: 0.205,
          padXFrac: 0.055,
          padTopFrac: 0.045,
          padBottomFrac: 0.22,
          borderStyle: 'polaroid',
          shadow: true,
          zIndex: 3,
        },
      ];

    case 'postage-stamp':
      return [
        {
          subIndex: 0,
          xFrac: 0,
          yFrac: 0,
          wFrac: 1,
          hFrac: 1,
          borderStyle: 'none',
          zIndex: 1,
          isBackdrop: true,
        },
        {
          subIndex: 1,
          xFrac: 0.18,
          yFrac: 0.165,
          wFrac: 0.64,
          hFrac: 0.67,
          padXFrac: 0.075,
          padTopFrac: 0.058,
          padBottomFrac: 0.058,
          borderStyle: 'postage-stamp',
          shadow: true,
          zIndex: 3,
        },
      ];

    case 'travel-strip':
      return [
        {
          subIndex: 0,
          xFrac: 0,
          yFrac: 0,
          wFrac: 1,
          hFrac: 1,
          borderStyle: 'none',
          zIndex: 1,
          isBackdrop: true,
        },
        {
          subIndex: 1,
          xFrac: 0.085,
          yFrac: 0.192,
          wFrac: 0.335,
          hFrac: 0.2,
          padXFrac: 0.045,
          padTopFrac: 0.045,
          padBottomFrac: 0.065,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 2,
          xFrac: 0.085,
          yFrac: 0.412,
          wFrac: 0.335,
          hFrac: 0.2,
          padXFrac: 0.045,
          padTopFrac: 0.045,
          padBottomFrac: 0.065,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 3,
          xFrac: 0.085,
          yFrac: 0.632,
          wFrac: 0.335,
          hFrac: 0.2,
          padXFrac: 0.045,
          padTopFrac: 0.045,
          padBottomFrac: 0.065,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 3,
        },
      ];

    case 'pinboard-search':
      return [
        {
          subIndex: 0,
          xFrac: 0.132,
          yFrac: 0.226,
          wFrac: 0.398,
          hFrac: 0.262,
          rotationDeg: -5,
          borderStyle: 'none',
          shadow: true,
          zIndex: 2,
        },
        {
          subIndex: 1,
          xFrac: 0.468,
          yFrac: 0.165,
          wFrac: 0.392,
          hFrac: 0.34,
          rotationDeg: 3,
          borderStyle: 'none',
          shadow: true,
          zIndex: 1,
        },
        {
          subIndex: 2,
          xFrac: 0.172,
          yFrac: 0.468,
          wFrac: 0.335,
          hFrac: 0.342,
          rotationDeg: 0,
          borderStyle: 'none',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 3,
          xFrac: 0.492,
          yFrac: 0.488,
          wFrac: 0.365,
          hFrac: 0.338,
          rotationDeg: -2,
          borderStyle: 'none',
          shadow: true,
          zIndex: 4,
        },
      ];

    case 'birthday-portrait':
      return [
        {
          subIndex: 0,
          xFrac: 0.238,
          yFrac: 0.305,
          wFrac: 0.524,
          hFrac: 0.65,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
      ];

    case 'coastal-collage':
      return [
        {
          subIndex: 0,
          xFrac: 0.275,
          yFrac: 0.225,
          wFrac: 0.315,
          hFrac: 0.332,
          padXFrac: 0.055,
          padTopFrac: 0.042,
          padBottomFrac: 0.115,
          borderStyle: 'polaroid',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 1,
          xFrac: 0.525,
          yFrac: 0.155,
          wFrac: 0.18,
          hFrac: 0.185,
          borderStyle: 'none',
          shadow: true,
          zIndex: 4,
        },
        {
          subIndex: 2,
          xFrac: 0.72,
          yFrac: 0.194,
          wFrac: 0.165,
          hFrac: 0.165,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
        {
          subIndex: 3,
          xFrac: 0.11,
          yFrac: 0.422,
          wFrac: 0.146,
          hFrac: 0.15,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
        {
          subIndex: 4,
          xFrac: 0.614,
          yFrac: 0.35,
          wFrac: 0.245,
          hFrac: 0.255,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
        {
          subIndex: 5,
          xFrac: 0.395,
          yFrac: 0.576,
          wFrac: 0.266,
          hFrac: 0.275,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
        {
          subIndex: 6,
          xFrac: 0.638,
          yFrac: 0.62,
          wFrac: 0.18,
          hFrac: 0.182,
          borderStyle: 'none',
          shadow: false,
          zIndex: 3,
        },
      ];

    case 'journal-split':
      return [
        {
          subIndex: 0,
          xFrac: 0.065,
          yFrac: 0.28,
          wFrac: 0.505,
          hFrac: 0.445,
          borderStyle: 'none',
          shadow: false,
          zIndex: 2,
        },
        {
          subIndex: 1,
          xFrac: 0.636,
          yFrac: 0.28,
          wFrac: 0.246,
          hFrac: 0.152,
          borderStyle: 'squircle',
          shadow: true,
          zIndex: 2,
        },
        {
          subIndex: 2,
          xFrac: 0.63,
          yFrac: 0.474,
          wFrac: 0.275,
          hFrac: 0.155,
          borderStyle: 'squircle',
          shadow: true,
          zIndex: 2,
        },
        {
          subIndex: 3,
          xFrac: 0.64,
          yFrac: 0.65,
          wFrac: 0.292,
          hFrac: 0.165,
          borderStyle: 'squircle',
          shadow: true,
          zIndex: 2,
        },
      ];

    case 'triple-polaroid':
      return [
        {
          subIndex: 0,
          xFrac: 0,
          yFrac: 0,
          wFrac: 1,
          hFrac: 1,
          borderStyle: 'none',
          zIndex: 1,
          isBackdrop: true,
          backdropFade: 0.22,
        },
        {
          subIndex: 1,
          xFrac: 0.238,
          yFrac: 0.048,
          wFrac: 0.524,
          hFrac: 0.29,
          padXFrac: 0.08,
          padTopFrac: 0.082,
          padBottomFrac: 0.29,
          borderStyle: 'polaroid',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 2,
          xFrac: 0.238,
          yFrac: 0.354,
          wFrac: 0.524,
          hFrac: 0.29,
          padXFrac: 0.08,
          padTopFrac: 0.082,
          padBottomFrac: 0.29,
          borderStyle: 'polaroid',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 3,
          xFrac: 0.238,
          yFrac: 0.66,
          wFrac: 0.524,
          hFrac: 0.29,
          padXFrac: 0.08,
          padTopFrac: 0.082,
          padBottomFrac: 0.29,
          borderStyle: 'polaroid',
          shadow: true,
          zIndex: 3,
        },
      ];

    case 'torn-paper-arc':
      return [
        {
          subIndex: 0,
          xFrac: 0.098,
          yFrac: 0.048,
          wFrac: 0.386,
          hFrac: 0.38,
          borderStyle: 'none',
          shadow: false,
          zIndex: 1,
        },
        {
          subIndex: 1,
          xFrac: 0.514,
          yFrac: 0.048,
          wFrac: 0.408,
          hFrac: 0.38,
          borderStyle: 'none',
          shadow: false,
          zIndex: 1,
        },
        {
          subIndex: 2,
          xFrac: 0.116,
          yFrac: 0.478,
          wFrac: 0.382,
          hFrac: 0.395,
          borderStyle: 'none',
          shadow: false,
          zIndex: 1,
        },
        {
          subIndex: 3,
          xFrac: 0.516,
          yFrac: 0.46,
          wFrac: 0.406,
          hFrac: 0.413,
          borderStyle: 'none',
          shadow: false,
          zIndex: 1,
        },
      ];

    case 'story-badges':
      return [
        {
          subIndex: 0,
          xFrac: 0.145,
          yFrac: 0.17,
          wFrac: 0.462,
          hFrac: 0.254,
          padXFrac: 0.032,
          padTopFrac: 0.042,
          padBottomFrac: 0.042,
          rotationDeg: -2,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 2,
        },
        {
          subIndex: 1,
          xFrac: 0.405,
          yFrac: 0.395,
          wFrac: 0.465,
          hFrac: 0.255,
          padXFrac: 0.032,
          padTopFrac: 0.042,
          padBottomFrac: 0.042,
          rotationDeg: 2,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 3,
        },
        {
          subIndex: 2,
          xFrac: 0.12,
          yFrac: 0.616,
          wFrac: 0.492,
          hFrac: 0.28,
          padXFrac: 0.032,
          padTopFrac: 0.042,
          padBottomFrac: 0.042,
          rotationDeg: -1.5,
          borderStyle: 'thin-white',
          shadow: true,
          zIndex: 4,
        },
      ];
  }
}

/**
 * Computes exact inner photo bounds (in the same coordinate space as `cardW`, `cardH`)
 * accounting for frame borders/chins so preview and 300 DPI export match 1-to-1.
 */
export function resolveAlbumFrameInnerRect(
  frame: AlbumPhotoFrameSpec,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number
) {
  const outerX = cardX + frame.xFrac * cardW;
  const outerY = cardY + frame.yFrac * cardH;
  const outerW = frame.wFrac * cardW;
  const outerH = frame.hFrac * cardH;

  const padX = (frame.padXFrac ?? 0) * outerW;
  const padTop = (frame.padTopFrac ?? 0) * outerH;
  const padBottom = (frame.padBottomFrac ?? 0) * outerH;

  return {
    outerX,
    outerY,
    outerW,
    outerH,
    photoX: outerX + padX,
    photoY: outerY + padTop,
    photoW: Math.max(1, outerW - padX * 2),
    photoH: Math.max(1, outerH - padTop - padBottom),
  };
}

/**
 * Converts an Album layout style into `SubPhotoPlacement[]` in millimeters for layoutEngine & DPI checks.
 */
export function resolveAlbumSubPhotoPlacements(
  styleId: AlbumLayoutStyleId,
  cell: Omit<PlacedSlotLayout, 'slotIndex' | 'cardIndex' | 'subPhotos'>,
  baseSlotIndex: number
): SubPhotoPlacement[] {
  const frames = getAlbumPhotoFrames(styleId);
  return frames.map((frame) => {
    const rect = resolveAlbumFrameInnerRect(
      frame,
      cell.xMm,
      cell.yMm,
      cell.cardWidthMm,
      cell.cardHeightMm
    );
    return {
      subIndex: frame.subIndex,
      slotIndex: baseSlotIndex + frame.subIndex,
      photoXMm: rect.photoX,
      photoYMm: rect.photoY,
      photoWidthMm: rect.photoW,
      photoHeightMm: rect.photoH,
    };
  });
}

/**
 * Finds the `[start, end)` slot index slice for a given album page index.
 */
export function getAlbumPageSlotRange(
  pages: AlbumPageConfig[],
  targetPageIndex: number
): { start: number; end: number } {
  let cursor = 0;
  for (let i = 0; i < pages.length; i++) {
    const count = getAlbumStyleSlotCount(pages[i].styleId);
    if (i === targetPageIndex) {
      return { start: cursor, end: cursor + count };
    }
    cursor += count;
  }
  return { start: cursor, end: cursor };
}
