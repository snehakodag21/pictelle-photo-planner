import type { PrintSlot, StudioSettings } from '../types/studio';
import {
  type CalendarVariant,
  getCalendarSubRects,
  getMonthCalendarMatrix,
  getSixRowCalendarMatrix,
  getWeekdayLabels,
  MONTH_NAMES,
} from './calendarMath';
import { drawSlotPhotoIntoCanvas, getFontFamily } from './imageProcessing';
import { getContrastingCaptionColor } from './layoutEngine';
import { drawMomentsFloralBackdrop } from './momentsArtworkCanvas';

export async function renderCalendarCardJpegBytes(params: {
  img: HTMLImageElement | null;
  slot: PrintSlot;
  variant: CalendarVariant;
  year: number;
  monthIndex: number;
  widthPx: number;
  heightPx: number;
  bgColorHex: string;
  settings: StudioSettings;
  quality?: number;
}): Promise<Uint8Array> {
  const {
    img,
    slot,
    variant,
    year,
    monthIndex,
    widthPx,
    heightPx,
    bgColorHex,
    settings,
    quality = 0.94,
  } = params;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const w = Math.max(32, Math.round(widthPx));
  const h = Math.max(32, Math.round(heightPx));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize calendar 2D canvas context');

  ctx.fillStyle = bgColorHex;
  ctx.fillRect(0, 0, w, h);

  const sub = getCalendarSubRects(variant, w, h);
  const config = settings.calendarConfig;

  if (variant === 'month') {
    ctx.save();
    ctx.fillStyle = 'rgba(229, 221, 208, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.145, 0);
    ctx.quadraticCurveTo(w * 0.132, h * 0.338, w * 0.152, h * 0.684);
    ctx.lineTo(0, h * 0.746);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(242, 216, 213, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.684);
    ctx.quadraticCurveTo(w * 0.155, h * 0.604, w * 0.27, h * 0.72);
    ctx.quadraticCurveTo(w * 0.395, h * 0.835, w * 0.475, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#B5AA99';
    ctx.lineWidth = Math.max(1.5, h * 0.0042);
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(w * 0.228, 0);
    ctx.quadraticCurveTo(w * 0.192, h * 0.138, w * 0.292, h * 0.192);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h * 0.277);
    ctx.quadraticCurveTo(w * 0.038, h * 0.27, w * 0.062, h * 0.252);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.756, h);
    ctx.quadraticCurveTo(w * 0.782, h * 0.782, w * 0.905, h * 0.881);
    ctx.quadraticCurveTo(w * 0.958, h * 0.92, w, h * 0.856);
    ctx.stroke();
    ctx.restore();

    const pol = sub.polaroidRect!;
    ctx.save();
    ctx.shadowColor = 'rgba(45, 35, 20, 0.16)';
    ctx.shadowBlur = Math.max(6, h * 0.025);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(2, h * 0.007);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pol.x, pol.y, pol.width, pol.height);
    ctx.restore();
  }

  const pr = sub.photoRect;
  if (variant === 'moments') {
    drawMomentsFloralBackdrop(ctx, monthIndex, w, h);
  } else if (img) {
    drawSlotPhotoIntoCanvas({
      ctx,
      img,
      slot,
      x: pr.x,
      y: pr.y,
      w: pr.width,
      h: pr.height,
      frameBgHex: variant === 'month' ? '#FFFFFF' : bgColorHex,
    });
  } else {
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(pr.x, pr.y, pr.width, pr.height);
  }

  if (variant === 'cover') {
    const badgeSize = h * 0.47;
    const bx = w * 0.5 - badgeSize / 2;
    const by = h * 0.5 - badgeSize / 2;

    ctx.fillStyle = config.accentColorHex;
    ctx.fillRect(bx, by, badgeSize, badgeSize);

    const yearStr = String(year).padStart(4, '0');
    ctx.fillStyle = bgColorHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const digitPx = badgeSize * 0.29;
    ctx.font = `400 ${digitPx}px 'Montserrat', 'Inter', sans-serif`;
    ctx.fillText(yearStr.slice(0, 2), w * 0.5, by + badgeSize * 0.34);
    ctx.fillText(yearStr.slice(2, 4), w * 0.5, by + badgeSize * 0.67);

    const rightCenterX = w * 0.8;
    ctx.fillStyle = '#3F3932';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const eyebrowPx = Math.max(12, h * 0.032);
    ctx.font = `500 ${eyebrowPx}px 'Montserrat', 'Inter', sans-serif`;
    drawTrackedText(
      ctx,
      (config.coverEyebrow || 'NEW CALENDAR').toUpperCase(),
      rightCenterX,
      h * 0.13,
      eyebrowPx * 0.26
    );

    const taglineLines = (config.coverTagline || "Let's start a\nnew story").split('\n');
    const tagPx = Math.max(24, h * 0.105);
    ctx.font = `400 ${tagPx}px 'Sacramento', 'Caveat', cursive`;
    const totalTagH = taglineLines.length * tagPx * 0.96;
    const tagStartY = h * 0.5 - totalTagH / 2 + tagPx * 0.45;
    taglineLines.forEach((line, idx) => {
      ctx.fillText(line.trim(), rightCenterX, tagStartY + idx * tagPx * 0.96, w * 0.32);
    });

    if (config.coverFooter.trim()) {
      const footPx = Math.max(11, h * 0.029);
      ctx.font = `400 ${footPx}px 'Montserrat', 'Inter', sans-serif`;
      drawTrackedText(ctx, config.coverFooter.trim(), rightCenterX, h * 0.87, footPx * 0.12);
    }
  } else if (variant === 'wall') {
    if (sub.captionRect && slot.caption.trim()) {
      const cr = sub.captionRect;
      const capColor = getContrastingCaptionColor(bgColorHex, settings.captionColorMode);
      const capFontPx = Math.max(14, Math.min(cr.height * 0.55, cr.width * 0.05));
      ctx.save();
      ctx.fillStyle = capColor;
      ctx.font = `500 ${capFontPx}px ${getFontFamily(settings.captionFont)}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.caption.trim(), cr.x + cr.width / 2, cr.y + cr.height * 0.5, cr.width * 0.92);
      ctx.restore();
    }

    const inkColor = '#5C4928';
    const monthName = MONTH_NAMES[monthIndex] ?? 'June';
    const gridLeft = w * 0.07;
    const gridWidth = w * 0.86;

    ctx.fillStyle = inkColor;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const monthPx = Math.max(24, h * 0.082);
    ctx.font = `400 ${monthPx}px 'Sacramento', 'Caveat', cursive`;
    ctx.fillText(monthName, gridLeft + w * 0.01, h * 0.605);

    ctx.textAlign = 'right';
    const yearPx = Math.max(11, h * 0.022);
    ctx.font = `600 ${yearPx}px 'Montserrat', 'Inter', sans-serif`;
    ctx.fillText(String(year), gridLeft + gridWidth - w * 0.01, h * 0.605);

    ctx.strokeStyle = 'rgba(168, 162, 158, 0.5)';
    ctx.lineWidth = Math.max(1, h * 0.002);
    ctx.beginPath();
    ctx.moveTo(gridLeft, h * 0.682);
    ctx.lineTo(gridLeft + gridWidth, h * 0.682);
    ctx.stroke();

    const weekdays = getWeekdayLabels(config.weekStart);
    const colW = gridWidth / 7;
    ctx.textAlign = 'center';
    const weekdayPx = Math.max(10, h * 0.019);
    ctx.font = `700 ${weekdayPx}px 'Montserrat', 'Inter', sans-serif`;
    weekdays.forEach((label, colIdx) => {
      ctx.fillText(label, gridLeft + colW * (colIdx + 0.5), h * 0.662);
    });

    const weeks = getMonthCalendarMatrix(year, monthIndex, config.weekStart);
    const dayPx = Math.max(11, h * 0.021);
    const gridTopY = h * 0.725;
    const gridBottomY = h * 0.935;
    const rowStep = (gridBottomY - gridTopY) / 5;

    weeks.forEach((week, rowIdx) => {
      const cy = gridTopY + rowIdx * rowStep;
      week.forEach((day, colIdx) => {
        if (day !== null) {
          const cx = gridLeft + colW * (colIdx + 0.5);
          const hl = config.highlights[`${monthIndex}-${day}`];
          if (hl) {
            ctx.save();
            ctx.fillStyle = hl.colorHex;
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(10, h * 0.019), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = inkColor;
          ctx.font = `600 ${dayPx}px 'Montserrat', 'Inter', sans-serif`;
          ctx.fillText(String(day), cx, cy);
        }
      });
    });

    // pictelle watermark
    const wmPx = Math.max(12, h * 0.019);
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.font = `700 ${wmPx}px 'Montserrat', 'Inter', sans-serif`;
    drawTrackedText(ctx, 'pictelle', w / 2, h * 0.988, wmPx * 0.22);
    ctx.restore();
  } else if (variant === 'moments') {
    const inner = sub.innerCardRect!;
    const cardSurfaceHex =
      bgColorHex.toUpperCase() === '#FAF6EC' || bgColorHex.toUpperCase() === '#FFFFFF'
        ? '#FCF8F8'
        : bgColorHex;
    const plumInk = '#5E3046';
    const mauveInk = '#A45D72';

    // Rounded calendar card with soft elevation shadow
    ctx.save();
    ctx.shadowColor = 'rgba(94, 48, 70, 0.09)';
    ctx.shadowBlur = Math.max(6, h * 0.02);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(2, h * 0.005);
    ctx.fillStyle = cardSurfaceHex;
    ctx.beginPath();
    ctx.roundRect(inner.x, inner.y, inner.width, inner.height, inner.radius);
    ctx.fill();
    ctx.restore();

    // Month title (uppercase)
    const monthName = (MONTH_NAMES[monthIndex] ?? 'January').toUpperCase();
    ctx.fillStyle = plumInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const monthPx = Math.max(18, inner.height * 0.066);
    ctx.font = `700 ${monthPx}px 'Montserrat', 'Inter', sans-serif`;
    drawTrackedText(
      ctx,
      monthName,
      inner.x + inner.width / 2,
      inner.y + inner.height * 0.078,
      monthPx * 0.03
    );

    // Widely tracked year
    const yearPx = Math.max(10, inner.height * 0.027);
    ctx.fillStyle = mauveInk;
    ctx.font = `500 ${yearPx}px 'Montserrat', 'Inter', sans-serif`;
    drawTrackedText(
      ctx,
      String(year),
      inner.x + inner.width / 2,
      inner.y + inner.height * 0.144,
      yearPx * 0.45
    );

    // Top horizontal divider line
    const lineLeft = inner.x + inner.width * 0.06;
    const lineRight = inner.x + inner.width * 0.94;
    const dividerY = inner.y + inner.height * 0.188;
    ctx.strokeStyle = '#D8A8B4';
    ctx.lineWidth = Math.max(1.2, h * 0.0016);
    ctx.beginPath();
    ctx.moveTo(lineLeft, dividerY);
    ctx.lineTo(lineRight, dividerY);
    ctx.stroke();

    // Weekday headers
    const gridX = inner.x + inner.width * 0.04;
    const gridW = inner.width * 0.92;
    const weekdays = getWeekdayLabels(config.weekStart);
    const colSpan = gridW / 7;
    const weekdayPx = Math.max(9, inner.height * 0.023);
    ctx.fillStyle = mauveInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${weekdayPx}px 'Montserrat', 'Inter', sans-serif`;
    weekdays.forEach((label, colIdx) => {
      ctx.fillText(label, gridX + colSpan * (colIdx + 0.5), inner.y + inner.height * 0.228);
    });

    // 6x7 rounded-rectangle boxed calendar grid
    const gridY = inner.y + inner.height * 0.264;
    const gridH = inner.height * 0.562;
    const gapX = Math.max(2, inner.width * 0.01);
    const gapY = Math.max(2, inner.height * 0.01);
    const cellW = (gridW - gapX * 6) / 7;
    const cellH = (gridH - gapY * 5) / 6;
    const boxRadius = Math.max(3, inner.width * 0.018);

    const sixWeeks = getSixRowCalendarMatrix(year, monthIndex, config.weekStart);
    const dayPx = Math.max(10, inner.height * 0.03);

    sixWeeks.forEach((week, rowIdx) => {
      week.forEach((day, colIdx) => {
        const bx = gridX + colIdx * (cellW + gapX);
        const by = gridY + rowIdx * (cellH + gapY);

        ctx.strokeStyle = '#E6C8CF';
        ctx.lineWidth = Math.max(1, h * 0.0012);
        ctx.beginPath();
        ctx.roundRect(bx, by, cellW, cellH, boxRadius);
        ctx.stroke();

        if (day !== null) {
          const cx = bx + cellW / 2;
          const cy = by + cellH / 2;
          const hl = config.highlights[`${monthIndex}-${day}`];
          if (hl) {
            ctx.save();
            ctx.fillStyle = hl.colorHex;
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(8, inner.height * 0.0275), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = plumInk;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `500 ${dayPx}px 'Montserrat', 'Inter', sans-serif`;
          ctx.fillText(String(day), cx, cy);
        }
      });
    });

    // Bottom "little moments to remember" prompt & writing line
    const promptPx = Math.max(9, inner.height * 0.025);
    const promptY = inner.y + inner.height * 0.916;
    const bottomLineY = inner.y + inner.height * 0.946;

    ctx.fillStyle = mauveInk;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.font = `500 ${promptPx}px 'Montserrat', 'Inter', sans-serif`;
    ctx.fillText('little moments to remember', lineLeft, promptY);

    ctx.strokeStyle = '#C898A4';
    ctx.lineWidth = Math.max(1.2, h * 0.0016);
    ctx.beginPath();
    ctx.moveTo(lineLeft, bottomLineY);
    ctx.lineTo(lineRight, bottomLineY);
    ctx.stroke();

    if (sub.captionRect && slot.caption.trim()) {
      const capFontPx = Math.max(12, Math.min(sub.captionRect.height * 0.65, sub.captionRect.width * 0.095));
      ctx.save();
      ctx.fillStyle = plumInk;
      ctx.font = `500 ${capFontPx}px ${getFontFamily(settings.captionFont)}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(slot.caption.trim(), lineRight, promptY, sub.captionRect.width * 0.56);
      ctx.restore();
    }

    // pictelle watermark centered below the writing line
    const wmPx = Math.max(11, inner.height * 0.025);
    ctx.save();
    ctx.fillStyle = '#8C465C';
    ctx.globalAlpha = 0.8;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.font = `700 ${wmPx}px 'Montserrat', 'Inter', sans-serif`;
    drawTrackedText(ctx, 'pictelle', inner.x + inner.width / 2, inner.y + inner.height * 0.99, wmPx * 0.22);
    ctx.restore();
  } else {
    if (sub.captionRect && slot.caption.trim()) {
      const cr = sub.captionRect;
      const capColor = getContrastingCaptionColor('#FFFFFF', 'dark');
      const capFontPx = Math.max(14, Math.min(cr.height * 0.42, cr.width * 0.095));
      ctx.save();
      ctx.fillStyle = capColor;
      ctx.font = `500 ${capFontPx}px ${getFontFamily(settings.captionFont)}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.caption.trim(), cr.x + cr.width / 2, cr.y + cr.height * 0.48, cr.width * 0.9);
      ctx.restore();
    }

    const gridLeft = w * 0.425;
    const gridWidth = w * 0.53;
    const gridCenterX = gridLeft + gridWidth / 2;
    const inkColor = '#5C4928';
    const monthName = MONTH_NAMES[monthIndex] ?? 'June';

    ctx.fillStyle = inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const monthPx = Math.max(26, h * 0.145);
    ctx.font = `400 ${monthPx}px 'Sacramento', 'Caveat', cursive`;
    ctx.fillText(monthName, gridCenterX, h * 0.135);

    const weekdays = getWeekdayLabels(config.weekStart);
    const colW = gridWidth / 7;
    const weekdayPx = Math.max(11, h * 0.027);
    ctx.font = `700 ${weekdayPx}px 'Montserrat', 'Inter', sans-serif`;
    weekdays.forEach((label, colIdx) => {
      const cx = gridLeft + colW * (colIdx + 0.5);
      ctx.fillText(label, cx, h * 0.258);
    });

    const weeks = getMonthCalendarMatrix(year, monthIndex, config.weekStart);
    const dayPx = Math.max(12, h * 0.029);
    const gridTopY = h * 0.355;
    const gridBottomY = h * 0.875;
    const rowStep = (gridBottomY - gridTopY) / 5;

    weeks.forEach((week, rowIdx) => {
      const cy = gridTopY + rowIdx * rowStep;
      week.forEach((day, colIdx) => {
        if (day !== null) {
          const cx = gridLeft + colW * (colIdx + 0.5);
          const hl = config.highlights[`${monthIndex}-${day}`];
          if (hl) {
            ctx.save();
            ctx.fillStyle = hl.colorHex;
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(12, h * 0.026), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = inkColor;
          ctx.font = `600 ${dayPx}px 'Montserrat', 'Inter', sans-serif`;
          ctx.fillText(String(day), cx, cy);
        }
      });
    });

    // pictelle watermark at bottom-right
    const wmPx = Math.max(12, h * 0.026);
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.font = `700 ${wmPx}px 'Montserrat', 'Inter', sans-serif`;
    const wmText = 'pictelle';
    const wmSpacing = wmPx * 0.22;
    const wmWidth =
      Array.from(wmText).reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
      (wmText.length - 1) * wmSpacing;
    drawTrackedText(ctx, wmText, w * 0.955 - wmWidth / 2, h * 0.976, wmSpacing);
    ctx.restore();
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Calendar card JPEG export failed'))),
      'image/jpeg',
      quality
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacingPx: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, cw) => acc + cw, 0) +
    Math.max(0, chars.length - 1) * letterSpacingPx;

  let cursorX = centerX - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + letterSpacingPx;
  });

  ctx.textAlign = prevAlign;
}
