import type { PrintSlot, StudioSettings } from '../types/studio';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const WEEKDAY_LABELS_SUN = [
  'SUN',
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
] as const;

export const WEEKDAY_LABELS_MON = [
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
  'SUN',
] as const;

export function getWeekdayLabels(weekStart: 'sun' | 'mon') {
  return weekStart === 'mon' ? WEEKDAY_LABELS_MON : WEEKDAY_LABELS_SUN;
}

/**
 * Returns a 2D array of weeks (5 or 6 rows x 7 columns) for the given year & 0-based monthIndex.
 */
export function getMonthCalendarMatrix(
  year: number,
  monthIndex: number,
  weekStart: 'sun' | 'mon' = 'sun'
): (number | null)[][] {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  const rawFirstDay = new Date(year, safeMonth, 1).getDay(); // 0 = Sun .. 6 = Sat
  const leadingBlanks =
    weekStart === 'mon' ? (rawFirstDay === 0 ? 6 : rawFirstDay - 1) : rawFirstDay;
  const daysInMonth = new Date(year, safeMonth + 1, 0).getDate();

  const weeks: (number | null)[][] = [];
  let currentWeek: (number | null)[] = Array(leadingBlanks).fill(null);

  for (let day = 1; day <= daysInMonth; day++) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push(null);
    }
    weeks.push(currentWeek);
  }

  return weeks;
}

export function isCalendarTemplate(templateId: StudioSettings['templateId']): boolean {
  return (
    templateId === 'calendar-cover' ||
    templateId === 'calendar-month' ||
    templateId === 'calendar-wall' ||
    templateId === 'calendar-moments'
  );
}

export function isPhotoFreeTemplate(templateId: StudioSettings['templateId']): boolean {
  return templateId === 'calendar-moments';
}

export function buildMomentsCalendarSlots(settings: StudioSettings): PrintSlot[] {
  const notes = settings.calendarConfig.momentsNotes ?? {};
  const backNotes = settings.calendarConfig.momentsBackNotes ?? {};
  return Array.from({ length: 12 }, (_, idx) => {
    const monthIndex = ((settings.calendarConfig.startMonth + idx) % 12 + 12) % 12;
    return {
      id: `moments-slot-${idx}`,
      assetId: '',
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: 0,
      filter: 'original',
      caption: notes[monthIndex] ?? '',
      backNote: backNotes[monthIndex] ?? '',
      calendarRoleOverride: 'month',
    };
  });
}

export type CalendarVariant = 'cover' | 'month' | 'wall' | 'moments';

export function getDefaultCalendarVariant(
  templateId: StudioSettings['templateId']
): CalendarVariant {
  switch (templateId) {
    case 'calendar-cover':
      return 'cover';
    case 'calendar-wall':
      return 'wall';
    case 'calendar-moments':
      return 'moments';
    default:
      return 'month';
  }
}

export function getSixRowCalendarMatrix(
  year: number,
  monthIndex: number,
  weekStart: 'sun' | 'mon' = 'sun'
): (number | null)[][] {
  const weeks = getMonthCalendarMatrix(year, monthIndex, weekStart);
  while (weeks.length < 6) {
    weeks.push([null, null, null, null, null, null, null]);
  }
  return weeks;
}

export interface ResolvedSlotCalendarMeta {
  variant: CalendarVariant;
  year: number;
  monthIndex: number;
  monthName: string;
}

export function resolveSlotCalendarMeta(
  settings: StudioSettings,
  slots: PrintSlot[],
  slotIndex: number
): ResolvedSlotCalendarMeta {
  const defaultVariant = getDefaultCalendarVariant(settings.templateId);

  const getSlotVariant = (slot: PrintSlot | undefined): CalendarVariant => {
    if (!slot?.calendarRoleOverride || slot.calendarRoleOverride === 'auto') {
      return defaultVariant;
    }
    if (slot.calendarRoleOverride === 'cover') return 'cover';
    return defaultVariant === 'cover' ? 'month' : defaultVariant;
  };

  const currentSlot = slots[slotIndex];
  const variant = getSlotVariant(currentSlot);

  let monthStep = 0;
  if (settings.calendarConfig.autoAdvanceMonths) {
    for (let i = 0; i < slotIndex; i++) {
      if (getSlotVariant(slots[i]) !== 'cover') {
        monthStep++;
      }
    }
  }

  const totalMonths = settings.calendarConfig.startMonth + monthStep;
  const year = settings.calendarConfig.year + Math.floor(totalMonths / 12);
  const monthIndex = ((totalMonths % 12) + 12) % 12;

  return {
    variant,
    year,
    monthIndex,
    monthName: MONTH_NAMES[monthIndex],
  };
}

export function getCalendarSubRects(
  variant: CalendarVariant,
  cardW: number,
  cardH: number
) {
  if (variant === 'cover') {
    return {
      polaroidRect: null,
      innerCardRect: null,
      photoRect: {
        x: 0,
        y: 0,
        width: cardW * 0.5,
        height: cardH,
      },
      captionRect: null,
    };
  }

  if (variant === 'wall') {
    const padSide = cardW * 0.06;
    const padTop = cardH * 0.045;
    const photoW = cardW - padSide * 2;
    const photoH = cardH * 0.46;
    return {
      polaroidRect: null,
      innerCardRect: null,
      photoRect: {
        x: padSide,
        y: padTop,
        width: photoW,
        height: photoH,
      },
      captionRect: {
        x: padSide,
        y: padTop + photoH + cardH * 0.008,
        width: photoW,
        height: cardH * 0.055,
      },
    };
  }

  if (variant === 'moments') {
    const innerX = cardW * 0.042;
    const innerY = cardH * 0.303;
    const innerW = cardW * 0.916;
    const innerH = cardH * 0.669;
    return {
      polaroidRect: null,
      photoRect: {
        x: 0,
        y: 0,
        width: cardW,
        height: cardH,
      },
      innerCardRect: {
        x: innerX,
        y: innerY,
        width: innerW,
        height: innerH,
        radius: innerW * 0.145,
      },
      captionRect: {
        x: innerX + innerW * 0.06,
        y: innerY + innerH * 0.892,
        width: innerW * 0.88,
        height: innerH * 0.055,
      },
    };
  }

  // Monthly Polaroid Calendar (horizontal 16:9)
  const polW = Math.min(cardW * 0.33, cardH * 0.56);
  const polH = polW * 1.215;
  const polX = cardW * 0.058;
  const polY = (cardH - polH) / 2 + cardH * 0.02;

  const borderSide = polW * 0.058;
  const borderTop = polW * 0.058;
  const borderBottom = polH * 0.215;

  const photoW = polW - borderSide * 2;
  const photoH = polH - borderTop - borderBottom;

  return {
    polaroidRect: {
      x: polX,
      y: polY,
      width: polW,
      height: polH,
    },
    innerCardRect: null,
    photoRect: {
      x: polX + borderSide,
      y: polY + borderTop,
      width: photoW,
      height: photoH,
    },
    captionRect: {
      x: polX + borderSide,
      y: polY + borderTop + photoH,
      width: photoW,
      height: borderBottom,
    },
  };
}
