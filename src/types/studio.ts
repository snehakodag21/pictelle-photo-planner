export type PaperSizeId = 'a4' | 'a5' | '4x6' | '5x7' | 'letter';
export type Orientation = 'portrait' | 'landscape';
export type CutGuideStyle = 'none' | 'crop-marks' | 'dashed-lines';

export type TemplateStyleId =
  | 'classic-polaroid'
  | 'pink-bow-polaroid'
  | 'instax-mini'
  | 'instax-square'
  | 'instax-wide'
  | 'wallet'
  | 'album-2x2'
  | 'album-3x3'
  | 'photo-album'
  | 'album-samples'
  | 'photobooth-3'
  | 'photobooth-4'
  | 'collage-hero'
  | 'postcard'
  | 'id-passport-35x45'
  | 'id-passport-2x2'
  | 'calendar-cover'
  | 'calendar-month'
  | 'calendar-wall'
  | 'calendar-moments'
  | 'daily-habits'
  | 'custom';

export type AlbumLayoutStyleId =
  | 'editorial-summer'
  | 'postage-stamp'
  | 'travel-strip'
  | 'pinboard-search'
  | 'birthday-portrait'
  | 'coastal-collage'
  | 'journal-split'
  | 'triple-polaroid'
  | 'torn-paper-arc'
  | 'story-badges';

export type AlbumSizeMode = 'editorial-4x5' | 'full-sheet' | 'compact-2up';
export type AlbumPaperTexture = 'clean' | 'speckled' | 'warm-grain';
export type AlbumPrintFormat = 'lossless-png' | 'crisp-jpeg';

export interface AlbumPageTexts {
  headerLeft?: string;
  headerRight?: string;
  footerLeft?: string;
  footerRight?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  searchText?: string;
  note1?: string;
  note2?: string;
  note3?: string;
  note4?: string;
  journalBody?: string;
  polaroidLabel?: string;
  dayLabel?: string;
  dateLabel?: string;
  creditText?: string;
  bannerText?: string;
  badge1?: string;
  badge2?: string;
  badge3?: string;
  chin1Top?: string;
  chin1Bottom?: string;
  chin3Text?: string;
}

export interface AlbumPageConfig {
  id: string;
  styleId: AlbumLayoutStyleId;
  paperBgHex: string;
  inkHex: string;
  accentHex: string;
  paperTexture: AlbumPaperTexture;
  showDecorations: boolean;
  fontId: CaptionFontId;
  texts: AlbumPageTexts;
}

export interface PhotoAlbumConfig {
  sizeMode: AlbumSizeMode;
  printFormat: AlbumPrintFormat;
  autoAddPages: boolean;
  activePageIndex: number;
  pages: AlbumPageConfig[];
}

export type DailyHabitsSheetId =
  | 'bears-cream'
  | 'bears-blush'
  | 'totoro-blue'
  | 'tulip-sage';

export type DailyHabitsLayoutMode =
  | 'mini-8'
  | 'mini-9'
  | 'instax-mini'
  | 'mini-16'
  | 'full-sheet'
  | 'half-sheet'
  | 'grid-2x2';

export interface DailyHabitsConfig {
  layoutMode: DailyHabitsLayoutMode;
  selectedIds: DailyHabitsSheetId[];
  copiesPerDesign: number;
  backNotes?: Partial<Record<DailyHabitsSheetId, string>>;
}

export type AlbumSampleSheetId =
  | 'birthday-portrait'
  | 'mediterranean-summer'
  | 'pondicherry-story'
  | 'cape-town-pinboard'
  | 'coastal-altafulla'
  | 'daily-journal-split'
  | 'trip-to-spain'
  | 'let-summer-begin'
  | 'making-memories-arc'
  | 'enjoy-today-polaroids';

export type AlbumSampleLayoutMode =
  | 'full-sheet'
  | 'half-sheet'
  | 'grid-2x2'
  | 'mini-8'
  | 'mini-9';

export interface AlbumSamplesConfig {
  layoutMode: AlbumSampleLayoutMode;
  selectedIds: AlbumSampleSheetId[];
  copiesPerDesign: number;
  backNotes?: Partial<Record<AlbumSampleSheetId, string>>;
}

export type CustomFrameMode = 'borderless' | 'thin-border' | 'polaroid-chin';
export type UnitType = 'mm' | 'in';

export type PhotoFilterId = 'original' | 'vintage' | 'bw' | 'soft-fade';
export type PhotoMaskId = 'rectangle' | 'rounded' | 'circle' | 'arch' | 'heart';
export type WashiTapeStyle = 'none' | 'top-center' | 'corners';
export type FrameThemeId =
  | 'solid'
  | 'pink-bow-gingham'
  | 'pink-tulip-butterfly'
  | 'pink-buttons-stars'
  | 'pink-gingham-plain'
  | 'blue-denim-stars'
  | 'blue-gingham-plain'
  | 'gingham-mix';

export type CaptionFontId =
  | 'caveat'
  | 'patrick-hand'
  | 'inter'
  | 'courier-prime'
  | 'playfair';

export interface PaperPreset {
  id: PaperSizeId;
  name: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
}

export interface FrameColorPreset {
  id: string;
  name: string;
  hex: string;
  textHex: string;
  isDark: boolean;
}

export interface TemplatePreset {
  id: TemplateStyleId;
  name: string;
  badge: string;
  description: string;
  category: 'polaroid' | 'album' | 'booth' | 'calendar' | 'planner' | 'utility';
  mode: 'fixed' | 'grid' | 'custom' | 'calendar' | 'planner' | 'photo-album' | 'album-samples';
  /** Number of photo slots inside each physical card (1 for normal, 3 or 4 for booth/collage) */
  groupSize: number;
  widthMm?: number;
  heightMm?: number;
  gridCols?: number;
  gridRows?: number;
  borderTopMm: number;
  borderSideMm: number;
  borderBottomMm: number;
  supportsCaption: boolean;
}

export interface CalendarHighlight {
  label: string;
  colorHex: string;
}

export interface CalendarConfig {
  year: number;
  startMonth: number; // 0 (Jan) to 11 (Dec)
  weekStart: 'sun' | 'mon';
  autoAdvanceMonths: boolean;
  sizeMode: 'desk-card' | 'full-sheet';
  coverEyebrow: string;
  coverTagline: string;
  coverFooter: string;
  accentColorHex: string;
  useTemplateCreamBg: boolean;
  /** Keyed by `${monthIndex}-${day}`, e.g. "5-14" for June 14 */
  highlights: Record<string, CalendarHighlight>;
  /** Optional note per month index (0-11) on the moments line */
  momentsNotes?: Record<number, string>;
  /** Optional duplex back-side note per month index (0-11) */
  momentsBackNotes?: Record<number, string>;
}

export interface PhotoAdjustments {
  brightness: number; // 0.6 to 1.4 (default 1)
  contrast: number; // 0.6 to 1.4 (default 1)
  saturation: number; // 0 to 1.6 (default 1)
  warmth: number; // -30 to 30 (default 0)
}

export interface PhotoAsset {
  id: string;
  name: string;
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface PrintSlot {
  id: string;
  assetId: string;
  zoom: number; // 1.0 to 4.0
  panX: number; // -1 to 1
  panY: number; // -1 to 1
  rotation: 0 | 90 | 180 | 270;
  filter: PhotoFilterId;
  adjustments?: PhotoAdjustments;
  mask?: PhotoMaskId;
  showDateStamp?: boolean;
  dateStampText?: string;
  caption: string;
  backNote?: string;
  calendarRoleOverride?: 'auto' | 'cover' | 'month';
}

export interface CustomTemplateConfig {
  width: number;
  height: number;
  unit: UnitType;
  frameMode: CustomFrameMode;
}

export interface StudioSettings {
  projectTitle: string;
  paperSize: PaperSizeId;
  orientation: Orientation;
  marginMm: number;
  gapMm: number;
  bleedMm: number;
  cutGuides: CutGuideStyle;
  templateId: TemplateStyleId;
  albumBorderMm: number;
  autoRotateToFit: boolean;
  doubleSidedBackPages: boolean;
  showIdFaceGuide: boolean;
  innerKeyline: boolean;
  washiTape: WashiTapeStyle;
  boothFooterText: string;
  customConfig: CustomTemplateConfig;
  calendarConfig: CalendarConfig;
  dailyHabitsConfig?: DailyHabitsConfig;
  albumConfig?: PhotoAlbumConfig;
  albumSamplesConfig?: AlbumSamplesConfig;
  frameColorHex: string;
  frameTheme?: FrameThemeId;
  captionFont: CaptionFontId;
  captionColorMode: 'auto' | 'dark' | 'light';
}

export interface SubPhotoPlacement {
  subIndex: number;
  slotIndex: number;
  photoXMm: number;
  photoYMm: number;
  photoWidthMm: number;
  photoHeightMm: number;
}

export interface ResolvedCardGeometry {
  cardWidthMm: number;
  cardHeightMm: number;
  borderTopMm: number;
  borderSideMm: number;
  borderBottomMm: number;
  photoWidthMm: number;
  photoHeightMm: number;
  supportsCaption: boolean;
  rotatedOnSheet: boolean;
  groupSize: number;
}

export interface PlacedSlotLayout {
  cardIndex: number;
  slotIndex: number;
  col: number;
  row: number;
  xMm: number;
  yMm: number;
  cardWidthMm: number;
  cardHeightMm: number;
  photoXMm: number;
  photoYMm: number;
  photoWidthMm: number;
  photoHeightMm: number;
  subPhotos: SubPhotoPlacement[];
  captionAreaMm: {
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
  } | null;
  rotatedOnSheet: boolean;
  albumPageIndex?: number;
}

export interface PageLayout {
  pageIndex: number;
  side: 'front' | 'back';
  frontPageNumber: number;
  slots: PlacedSlotLayout[];
}

export interface SheetLayoutSummary {
  pageWidthMm: number;
  pageHeightMm: number;
  usableWidthMm: number;
  usableHeightMm: number;
  cols: number;
  rows: number;
  perPage: number;
  fitsOnPage: boolean;
  errorReason?: string;
  cardGeometry: ResolvedCardGeometry;
  gridOffsetXMm: number;
  gridOffsetYMm: number;
  cellPositions: Omit<PlacedSlotLayout, 'slotIndex' | 'cardIndex' | 'subPhotos'>[];
}
