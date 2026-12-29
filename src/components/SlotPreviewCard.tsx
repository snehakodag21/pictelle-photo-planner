import React, { useRef, useState } from 'react';
import { AlertTriangle, Move } from 'lucide-react';
import type {
  PhotoAsset,
  PlacedSlotLayout,
  PrintSlot,
  StudioSettings,
  SubPhotoPlacement,
} from '../types/studio';
import {
  getCalendarSubRects,
  isCalendarTemplate,
  resolveSlotCalendarMeta,
} from '../utils/calendarMath';
import {
  getDailyHabitsSheetByAssetId,
  isDailyHabitsTemplate,
} from '../utils/dailyHabits';
import {
  getAlbumSampleByAssetId,
  isAlbumSamplesTemplate,
} from '../utils/albumSamples';
import {
  getFilterCss,
  getFontFamily,
  getMaskCssStyle,
} from '../utils/imageProcessing';
import {
  computeImageDrawMetrics,
  estimateEffectivePrintDpi,
} from '../utils/layoutEngine';
import {
  isBlueGinghamVariant,
  isPinkBowThemeActive,
  resolveCardGinghamVariant,
  variantUsesDecoratedChin,
} from '../utils/pinkBowTheme';
import {
  getAlbumStyleMeta,
  isPhotoAlbumTemplate,
  resolveEffectiveAlbumPages,
} from '../utils/photoAlbum';
import { AlbumPageCard } from './AlbumPageCard';
import { CalendarCardOverlay } from './CalendarCardOverlay';
import {
  GinghamCardDecorationsSvg,
  PinkGinghamPolaroidFrameSvg,
} from './PinkBowThemeArtwork';

interface SlotPreviewCardProps {
  placed: PlacedSlotLayout;
  side: 'front' | 'back';
  allSlots: PrintSlot[];
  settings: StudioSettings;
  assets: Record<string, PhotoAsset>;
  pxPerMm: number;
  captionColorHex: string;
  selectedSlotId: string | null;
  swapSourceSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
  onUpdatePan: (slotId: string, panX: number, panY: number) => void;
  onSelectAlbumPage?: (albumPageIndex: number) => void;
  onTriggerFilePicker?: () => void;
}

export const SlotPreviewCard: React.FC<SlotPreviewCardProps> = ({
  placed,
  side,
  allSlots,
  settings,
  assets,
  pxPerMm,
  captionColorHex,
  selectedSlotId,
  swapSourceSlotId,
  onSelectSlot,
  onUpdatePan,
  onSelectAlbumPage,
  onTriggerFilePicker,
}) => {
  const cardLeftPx = placed.xMm * pxPerMm;
  const cardTopPx = placed.yMm * pxPerMm;
  const cardWidthPx = placed.cardWidthMm * pxPerMm;
  const cardHeightPx = placed.cardHeightMm * pxPerMm;

  const primarySlot = allSlots[placed.slotIndex];
  const isSwapActive = Boolean(swapSourceSlotId);

  // Duplex Back Side Card
  if (side === 'back') {
    const isPostcard = settings.templateId === 'postcard';
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (primarySlot) onSelectSlot(primarySlot.id);
        }}
        style={{
          left: `${cardLeftPx}px`,
          top: `${cardTopPx}px`,
          width: `${cardWidthPx}px`,
          height: `${cardHeightPx}px`,
          backgroundColor: settings.frameColorHex,
          color: captionColorHex,
        }}
        className={`absolute overflow-hidden cursor-pointer transition-shadow ${
          primarySlot && selectedSlotId === primarySlot.id
            ? 'ring-2 ring-amber-400 z-20'
            : 'hover:ring-1 hover:ring-amber-400/60 z-10'
        }`}
      >
        {isPostcard ? (
          <div className="relative w-full h-full">
            <div
              style={{ left: '52%', top: '12%', bottom: '12%', width: '1px' }}
              className="absolute bg-zinc-400/50"
            />
            <div
              style={{
                right: '6%',
                top: '10%',
                width: `${cardWidthPx * 0.11}px`,
                height: `${cardWidthPx * 0.132}px`,
              }}
              className="absolute border border-zinc-400/60"
            />
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                style={{
                  left: '58%',
                  right: '8%',
                  top: `${48 + idx * 10}%`,
                  height: '1px',
                }}
                className="absolute bg-zinc-400/50"
              />
            ))}
            <div
              style={{
                left: '7%',
                top: '14%',
                width: '40%',
                bottom: '14%',
                fontFamily: getFontFamily(settings.captionFont),
                fontSize: `${Math.max(8, cardHeightPx * 0.045)}px`,
              }}
              className="absolute whitespace-pre-wrap break-words overflow-hidden"
            >
              {primarySlot?.backNote?.trim() || (
                <span className="opacity-30 font-sans text-[10px]">
                  Postcard message (edit in inspector)
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              fontFamily: getFontFamily(settings.captionFont),
              fontSize: `${Math.max(9, Math.min(cardHeightPx * 0.06, cardWidthPx * 0.065))}px`,
            }}
            className="w-full h-full flex items-center justify-center text-center p-[10%] whitespace-pre-wrap break-words"
          >
            {primarySlot?.backNote?.trim() || (
              <span className="opacity-30 font-sans text-[10px]">
                Back-side note (edit in inspector)
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Daily Habits or Album Samples printable sheet (exact aspect ratio, zero crop)
  const isDailyHabits = isDailyHabitsTemplate(settings.templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(settings.templateId);
  if ((isDailyHabits || isAlbumSamples) && primarySlot) {
    const asset = assets[primarySlot.assetId];
    const sheetMeta = isDailyHabits
      ? getDailyHabitsSheetByAssetId(primarySlot.assetId)
      : getAlbumSampleByAssetId(primarySlot.assetId);
    const isSelected = selectedSlotId === primarySlot.id;

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelectSlot(primarySlot.id);
        }}
        title={sheetMeta ? `${sheetMeta.name} — click to inspect print details` : undefined}
        style={{
          left: `${cardLeftPx}px`,
          top: `${cardTopPx}px`,
          width: `${cardWidthPx}px`,
          height: `${cardHeightPx}px`,
          backgroundColor: '#FFFFFF',
        }}
        className={`absolute overflow-hidden cursor-pointer transition-shadow group ${
          isSelected
            ? 'ring-2 ring-amber-400 shadow-lg z-20'
            : 'hover:ring-1 hover:ring-amber-400/70 z-10'
        }`}
      >
        {asset && (
          <img
            src={asset.objectUrl}
            alt={sheetMeta?.name ?? asset.name}
            draggable={false}
            className="w-full h-full object-contain select-none block"
          />
        )}
        <div
          className={`pointer-events-none absolute top-1 left-1 rounded px-1.5 py-0.5 text-[9px] font-bold leading-none transition-opacity z-20 ${
            isSelected
              ? 'bg-amber-400 text-zinc-950 opacity-100'
              : 'bg-zinc-950/65 text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          #{placed.slotIndex + 1}
          {sheetMeta ? ` · ${sheetMeta.shortName}` : ''}
        </div>
      </div>
    );
  }

  const isCalendar = isCalendarTemplate(settings.templateId);
  const calendarMeta = isCalendar
    ? resolveSlotCalendarMeta(settings, allSlots, placed.slotIndex)
    : null;
  const calendarSub = calendarMeta
    ? getCalendarSubRects(calendarMeta.variant, cardWidthPx, cardHeightPx)
    : null;

  const calendarBgHex =
    settings.frameColorHex.toLowerCase() === '#ffffff' &&
    settings.calendarConfig.useTemplateCreamBg
      ? '#FAF6EC'
      : settings.frameColorHex;

  const isAnySubSelected = placed.subPhotos.some(
    (sp) => allSlots[sp.slotIndex]?.id === selectedSlotId
  );

  // Calendar card rendering
  if (calendarMeta && calendarSub && primarySlot) {
    let photoRelLeftPx = 0;
    let photoRelTopPx = 0;
    const photoWidthPx = calendarSub.photoRect.width;
    const photoHeightPx = calendarSub.photoRect.height;

    if (calendarMeta.variant === 'wall' || calendarMeta.variant === 'moments') {
      photoRelLeftPx = calendarSub.photoRect.x;
      photoRelTopPx = calendarSub.photoRect.y;
    } else if (calendarMeta.variant === 'month' && calendarSub.polaroidRect) {
      photoRelLeftPx = calendarSub.photoRect.x - calendarSub.polaroidRect.x;
      photoRelTopPx = calendarSub.photoRect.y - calendarSub.polaroidRect.y;
    }

    const isPhotoFreeCard = calendarMeta.variant === 'moments';

    const calendarCaptionNode =
      calendarSub.captionRect &&
      (calendarMeta.variant === 'wall' ||
        calendarMeta.variant === 'moments' ||
        calendarSub.polaroidRect) ? (
        <div
          style={{
            left: `${
              calendarSub.polaroidRect
                ? calendarSub.captionRect.x - calendarSub.polaroidRect.x
                : calendarSub.captionRect.x
            }px`,
            top: `${
              calendarSub.polaroidRect
                ? calendarSub.captionRect.y - calendarSub.polaroidRect.y
                : calendarSub.captionRect.y
            }px`,
            width: `${calendarSub.captionRect.width}px`,
            height: `${calendarSub.captionRect.height}px`,
            fontFamily: getFontFamily(settings.captionFont),
            fontSize: `${Math.max(
              7,
              Math.min(
                calendarSub.captionRect.height *
                  (calendarMeta.variant === 'moments' ? 0.65 : 0.48),
                calendarSub.captionRect.width * 0.095
              )
            )}px`,
            color:
              calendarMeta.variant === 'moments'
                ? '#5E3046'
                : calendarMeta.variant === 'wall'
                  ? captionColorHex
                  : '#27272A',
          }}
          className={`pointer-events-none absolute flex items-center px-1 truncate z-20 ${
            calendarMeta.variant === 'moments'
              ? 'justify-end text-right'
              : 'justify-center text-center'
          }`}
        >
          {primarySlot.caption.trim()}
        </div>
      ) : null;

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelectSlot(primarySlot.id);
        }}
        style={{
          left: `${cardLeftPx}px`,
          top: `${cardTopPx}px`,
          width: `${cardWidthPx}px`,
          height: `${cardHeightPx}px`,
          backgroundColor: calendarBgHex,
        }}
        className={`absolute transition-shadow group ${
          swapSourceSlotId === primarySlot.id
            ? 'ring-2 ring-cyan-400 shadow-lg z-20'
            : selectedSlotId === primarySlot.id
              ? 'ring-2 ring-amber-400 shadow-lg z-20'
              : isSwapActive
                ? 'hover:ring-2 hover:ring-cyan-300 cursor-pointer z-10'
                : 'hover:ring-1 hover:ring-amber-400/60 z-10'
        }`}
      >
        <CalendarCardOverlay
          variant={calendarMeta.variant}
          year={calendarMeta.year}
          monthIndex={calendarMeta.monthIndex}
          cardWidthPx={cardWidthPx}
          cardHeightPx={cardHeightPx}
          bgColorHex={calendarBgHex}
          config={settings.calendarConfig}
          photoSlotNode={
            isPhotoFreeCard ? undefined : (
              <InteractivePhotoWindow
                slot={primarySlot}
                asset={assets[primarySlot.assetId]}
                leftPx={photoRelLeftPx}
                topPx={photoRelTopPx}
                widthPx={photoWidthPx}
                heightPx={photoHeightPx}
                photoWidthMm={calendarSub.photoRect.width / pxPerMm}
                photoHeightMm={calendarSub.photoRect.height / pxPerMm}
                rotatedOnSheet={false}
                isSelected={selectedSlotId === primarySlot.id}
                isSwapSource={swapSourceSlotId === primarySlot.id}
                isSwapActive={isSwapActive}
                showIdFaceGuide={false}
                innerKeyline={false}
                onSelect={() => onSelectSlot(primarySlot.id)}
                onUpdatePan={(px, py) => onUpdatePan(primarySlot.id, px, py)}
              />
            )
          }
          captionSlotNode={calendarCaptionNode}
        />
        <div
          className={`pointer-events-none absolute top-1 left-1 rounded px-1 py-0.5 text-[9px] font-bold leading-none transition-opacity z-30 ${
            selectedSlotId === primarySlot.id
              ? 'bg-amber-400 text-zinc-950 opacity-100'
              : 'bg-zinc-950/60 text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          #{placed.slotIndex + 1}
        </div>
      </div>
    );
  }

  // Photo Album (10 customizable scrapbook & editorial layouts)
  if (isPhotoAlbumTemplate(settings.templateId)) {
    const albumPageIdx = placed.albumPageIndex ?? placed.cardIndex;
    const effectivePages = resolveEffectiveAlbumPages(settings, allSlots.length);
    const albumPage = effectivePages[albumPageIdx] ?? effectivePages[0];
    const styleMeta = getAlbumStyleMeta(albumPage.styleId);
    const isActiveAlbumPage = (settings.albumConfig?.activePageIndex ?? 0) === albumPageIdx;

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelectAlbumPage?.(albumPageIdx);
        }}
        style={{
          left: `${cardLeftPx}px`,
          top: `${cardTopPx}px`,
          width: `${cardWidthPx}px`,
          height: `${cardHeightPx}px`,
        }}
        className={`absolute transition-shadow group ${
          isAnySubSelected || isActiveAlbumPage
            ? 'ring-2 ring-amber-400 shadow-lg z-20'
            : isSwapActive
              ? 'hover:ring-2 hover:ring-cyan-300 cursor-pointer z-10'
              : 'hover:ring-1 hover:ring-amber-400/60 z-10'
        }`}
      >
        <AlbumPageCard
          page={albumPage}
          cardWidthPx={cardWidthPx}
          cardHeightPx={cardHeightPx}
          baseSlotIndex={placed.slotIndex}
          allSlots={allSlots}
          pxPerMm={pxPerMm}
          onSelectPage={() => onSelectAlbumPage?.(albumPageIdx)}
          renderPhotoWindow={({
            slotIndex,
            slot,
            leftPx,
            topPx,
            widthPx,
            heightPx,
            photoWidthMm,
            photoHeightMm,
          }) => {
            if (!slot) {
              return (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectAlbumPage?.(albumPageIdx);
                    onTriggerFilePicker?.();
                  }}
                  title={`Click to add photo for slot #${slotIndex + 1}`}
                  style={{
                    left: `${leftPx}px`,
                    top: `${topPx}px`,
                    width: `${widthPx}px`,
                    height: `${heightPx}px`,
                  }}
                  className="absolute bg-zinc-200/80 border border-dashed border-zinc-400/80 hover:border-amber-500 hover:bg-amber-50/80 flex items-center justify-center text-[10px] font-medium text-zinc-500 hover:text-amber-700 cursor-pointer transition-colors"
                >
                  + #{slotIndex + 1}
                </button>
              );
            }

            return (
              <InteractivePhotoWindow
                slot={slot}
                asset={assets[slot.assetId]}
                leftPx={leftPx}
                topPx={topPx}
                widthPx={widthPx}
                heightPx={heightPx}
                photoWidthMm={photoWidthMm}
                photoHeightMm={photoHeightMm}
                rotatedOnSheet={false}
                isSelected={selectedSlotId === slot.id}
                isSwapSource={swapSourceSlotId === slot.id}
                isSwapActive={isSwapActive}
                showIdFaceGuide={false}
                innerKeyline={settings.innerKeyline}
                onSelect={() => {
                  onSelectAlbumPage?.(albumPageIdx);
                  onSelectSlot(slot.id);
                }}
                onUpdatePan={(px, py) => onUpdatePan(slot.id, px, py)}
              />
            );
          }}
        />
        <div
          className={`pointer-events-none absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-[9px] font-bold leading-none transition-opacity z-30 ${
            isAnySubSelected || isActiveAlbumPage
              ? 'bg-amber-400 text-zinc-950 opacity-100'
              : 'bg-zinc-950/65 text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          Page {albumPageIdx + 1} · {styleMeta.shortName}
        </div>
      </div>
    );
  }

  // Standard, Polaroid, Photo Booth, Collage, ID Passport
  const isBooth =
    settings.templateId === 'photobooth-3' || settings.templateId === 'photobooth-4';
  const isIdTemplate = settings.templateId.startsWith('id-passport');
  const isPinkBow = isPinkBowThemeActive(settings) && !isBooth && !isIdTemplate;
  const ginghamVariant = isPinkBow
    ? resolveCardGinghamVariant(settings, placed.cardIndex)
    : null;
  const hasDecoratedChin = ginghamVariant
    ? variantUsesDecoratedChin(ginghamVariant)
    : false;
  const cap = placed.captionAreaMm;
  const logicalCapW = cap
    ? (placed.rotatedOnSheet ? cap.heightMm : cap.widthMm) * pxPerMm
    : 0;
  const logicalCapH = cap
    ? (placed.rotatedOnSheet ? cap.widthMm : cap.heightMm) * pxPerMm
    : 0;
  const captionFontSizePx = Math.max(8, Math.min(logicalCapH * 0.42, logicalCapW * 0.085));
  const chinBorderBottomPx = cap
    ? (placed.rotatedOnSheet ? cap.widthMm : cap.heightMm) * pxPerMm
    : cardHeightPx * 0.2;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (primarySlot) onSelectSlot(primarySlot.id);
      }}
      style={{
        left: `${cardLeftPx}px`,
        top: `${cardTopPx}px`,
        width: `${cardWidthPx}px`,
        height: `${cardHeightPx}px`,
        backgroundColor: isPinkBow ? 'transparent' : settings.frameColorHex,
      }}
      className={`absolute transition-shadow group ${
        isAnySubSelected
          ? 'ring-2 ring-amber-400 shadow-lg z-20'
          : isSwapActive
            ? 'hover:ring-2 hover:ring-cyan-300 cursor-pointer z-10'
            : 'hover:ring-1 hover:ring-amber-400/60 z-10'
      }`}
    >
      {/* Gingham Polaroid Frame Artwork (under photo window) */}
      {isPinkBow && ginghamVariant && (
        <PinkGinghamPolaroidFrameSvg
          cardWidthPx={cardWidthPx}
          cardHeightPx={cardHeightPx}
          photoLeftPx={(placed.photoXMm - placed.xMm) * pxPerMm}
          photoTopPx={(placed.photoYMm - placed.yMm) * pxPerMm}
          photoWidthPx={placed.photoWidthMm * pxPerMm}
          photoHeightPx={placed.photoHeightMm * pxPerMm}
          variant={ginghamVariant}
        />
      )}
      {/* Render 1 or multiple sub-photos */}
      {placed.subPhotos.map((sub: SubPhotoPlacement) => {
        const subSlot = allSlots[sub.slotIndex];
        const relLeft = (sub.photoXMm - placed.xMm) * pxPerMm;
        const relTop = (sub.photoYMm - placed.yMm) * pxPerMm;
        const wPx = sub.photoWidthMm * pxPerMm;
        const hPx = sub.photoHeightMm * pxPerMm;

        if (!subSlot) {
          return (
            <div
              key={sub.subIndex}
              style={{
                left: `${relLeft}px`,
                top: `${relTop}px`,
                width: `${wPx}px`,
                height: `${hPx}px`,
              }}
              className="absolute bg-zinc-100 border border-dashed border-zinc-300 flex items-center justify-center text-[9px] text-zinc-400"
            >
              Empty #{sub.slotIndex + 1}
            </div>
          );
        }

        return (
          <InteractivePhotoWindow
            key={subSlot.id}
            slot={subSlot}
            asset={assets[subSlot.assetId]}
            leftPx={relLeft}
            topPx={relTop}
            widthPx={wPx}
            heightPx={hPx}
            photoWidthMm={sub.photoWidthMm}
            photoHeightMm={sub.photoHeightMm}
            rotatedOnSheet={placed.rotatedOnSheet}
            isSelected={selectedSlotId === subSlot.id}
            isSwapSource={swapSourceSlotId === subSlot.id}
            isSwapActive={isSwapActive}
            showIdFaceGuide={isIdTemplate && settings.showIdFaceGuide}
            innerKeyline={settings.innerKeyline}
            isPinkBow={isPinkBow}
            onSelect={() => onSelectSlot(subSlot.id)}
            onUpdatePan={(px, py) => onUpdatePan(subSlot.id, px, py)}
          />
        );
      })}

      {/* Washi Tape Overlay (Preview) */}
      {settings.washiTape === 'top-center' && (
        <div
          style={{
            left: '50%',
            top: `${cardHeightPx * 0.005}px`,
            width: `${cardWidthPx * 0.28}px`,
            height: `${cardHeightPx * 0.055}px`,
            transform: 'translateX(-50%) rotate(-2deg)',
            backgroundColor: 'rgba(229, 193, 152, 0.78)',
          }}
          className="pointer-events-none absolute border border-white/40 z-30"
        />
      )}
      {settings.washiTape === 'corners' && (
        <>
          <div
            style={{
              left: `-${cardWidthPx * 0.03}px`,
              top: `${cardHeightPx * 0.018}px`,
              width: `${cardWidthPx * 0.22}px`,
              height: `${cardHeightPx * 0.05}px`,
              transform: 'rotate(-34deg)',
              backgroundColor: 'rgba(229, 193, 152, 0.78)',
            }}
            className="pointer-events-none absolute border border-white/40 z-30"
          />
          <div
            style={{
              right: `-${cardWidthPx * 0.03}px`,
              top: `${cardHeightPx * 0.018}px`,
              width: `${cardWidthPx * 0.22}px`,
              height: `${cardHeightPx * 0.05}px`,
              transform: 'rotate(34deg)',
              backgroundColor: 'rgba(216, 178, 178, 0.76)',
            }}
            className="pointer-events-none absolute border border-white/40 z-30"
          />
        </>
      )}

      {/* Photo Booth Footer */}
      {isBooth && settings.boothFooterText.trim() && (
        <div
          style={{
            left: `${(placed.photoXMm - placed.xMm) * pxPerMm}px`,
            bottom: 0,
            width: `${placed.photoWidthMm * pxPerMm}px`,
            height: `${(settings.templateId === 'photobooth-3' ? 16 : 14) * pxPerMm}px`,
            fontFamily: "'Inter', sans-serif",
            fontSize: `${Math.max(6, cardWidthPx * 0.075)}px`,
            letterSpacing: '0.14em',
            color: captionColorHex,
          }}
          className="pointer-events-none absolute flex items-center justify-center text-center font-semibold uppercase"
        >
          {settings.boothFooterText}
        </div>
      )}

      {/* Polaroid / Collage Caption (also used on plain pink/blue gingham frames) */}
      {cap && !isBooth && primarySlot && (!isPinkBow || !hasDecoratedChin) && (
        <div
          style={{
            left: `${(cap.xMm - placed.xMm) * pxPerMm}px`,
            top: `${(cap.yMm - placed.yMm) * pxPerMm}px`,
            width: `${cap.widthMm * pxPerMm}px`,
            height: `${cap.heightMm * pxPerMm}px`,
          }}
          className="absolute flex items-center justify-center overflow-hidden pointer-events-none"
        >
          <div
            style={{
              width: `${logicalCapW}px`,
              height: `${logicalCapH}px`,
              transform: placed.rotatedOnSheet ? 'rotate(90deg)' : undefined,
              fontFamily: getFontFamily(settings.captionFont),
              fontSize: `${captionFontSizePx}px`,
              color:
                ginghamVariant && isBlueGinghamVariant(ginghamVariant)
                  ? '#3F5878'
                  : ginghamVariant
                    ? '#6E3745'
                    : captionColorHex,
              lineHeight: 1.15,
            }}
            className="flex items-center justify-center text-center px-1 truncate shrink-0"
          >
            {primarySlot.caption.trim() ||
              (selectedSlotId === primarySlot.id ? (
                <span className="opacity-30 text-[10px] font-sans">
                  Add caption →
                </span>
              ) : null)}
          </div>
        </div>
      )}

      {/* Decorated Gingham Caption (tucked neatly above chin art so they never overlap) */}
      {isPinkBow && hasDecoratedChin && primarySlot?.caption.trim() && (
        <div
          style={{
            left: `${(placed.photoXMm - placed.xMm) * pxPerMm}px`,
            top: `${(placed.photoYMm + placed.photoHeightMm - placed.yMm) * pxPerMm - Math.max(10, cardHeightPx * 0.068)}px`,
            width: `${placed.photoWidthMm * pxPerMm}px`,
            height: `${Math.max(10, cardHeightPx * 0.062)}px`,
            fontFamily: getFontFamily(settings.captionFont),
            fontSize: `${Math.max(7, Math.min(cardHeightPx * 0.044, cardWidthPx * 0.062))}px`,
            color:
              ginghamVariant && isBlueGinghamVariant(ginghamVariant)
                ? '#3F5878'
                : '#6E3745',
          }}
          className="pointer-events-none absolute flex items-center justify-center px-1 z-25"
        >
          <span className="max-w-full truncate rounded-full bg-white/85 px-2 py-0.5 shadow-sm">
            {primarySlot.caption.trim()}
          </span>
        </div>
      )}

      {/* Gingham Frame Decorations (Bow / Tulips & Butterflies / Buttons & Stars / Denim Stars) */}
      {isPinkBow && ginghamVariant && (
        <GinghamCardDecorationsSvg
          variant={ginghamVariant}
          cardWidthPx={cardWidthPx}
          cardHeightPx={cardHeightPx}
          borderBottomPx={chinBorderBottomPx}
          rotatedOnSheet={placed.rotatedOnSheet}
        />
      )}

      {/* Slot index pill */}
      <div
        className={`pointer-events-none absolute top-1 left-1 rounded px-1 py-0.5 text-[9px] font-bold leading-none transition-opacity z-30 ${
          isAnySubSelected
            ? 'bg-amber-400 text-zinc-950 opacity-100'
            : 'bg-zinc-950/60 text-white opacity-0 group-hover:opacity-100'
        }`}
      >
        #{placed.slotIndex + 1}
      </div>
    </div>
  );
};

interface InteractivePhotoWindowProps {
  slot: PrintSlot;
  asset: PhotoAsset | undefined;
  leftPx: number;
  topPx: number;
  widthPx: number;
  heightPx: number;
  photoWidthMm: number;
  photoHeightMm: number;
  rotatedOnSheet: boolean;
  isSelected: boolean;
  isSwapSource: boolean;
  isSwapActive: boolean;
  showIdFaceGuide: boolean;
  innerKeyline: boolean;
  isPinkBow?: boolean;
  onSelect: () => void;
  onUpdatePan: (panX: number, panY: number) => void;
}

const InteractivePhotoWindow: React.FC<InteractivePhotoWindowProps> = ({
  slot,
  asset,
  leftPx,
  topPx,
  widthPx,
  heightPx,
  photoWidthMm,
  photoHeightMm,
  rotatedOnSheet,
  isSelected,
  isSwapSource,
  isSwapActive,
  showIdFaceGuide,
  innerKeyline,
  isPinkBow = false,
  onSelect,
  onUpdatePan,
}) => {
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startEffPanX: number;
    startEffPanY: number;
    maxOffsetX: number;
    maxOffsetY: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const effectiveRotation = ((slot.rotation + (rotatedOnSheet ? 90 : 0)) % 360) as
    | 0
    | 90
    | 180
    | 270;
  const effectivePanX = rotatedOnSheet ? -slot.panY : slot.panX;
  const effectivePanY = rotatedOnSheet ? slot.panX : slot.panY;

  const metrics = asset
    ? computeImageDrawMetrics({
        naturalWidth: asset.naturalWidth,
        naturalHeight: asset.naturalHeight,
        rotation: effectiveRotation,
        zoom: slot.zoom,
        panX: effectivePanX,
        panY: effectivePanY,
        targetWidth: widthPx,
        targetHeight: heightPx,
      })
    : null;

  const canPan = metrics ? metrics.maxOffsetX > 0.5 || metrics.maxOffsetY > 0.5 : false;
  const effectiveDpi = asset
    ? estimateEffectivePrintDpi({
        naturalWidth: asset.naturalWidth,
        naturalHeight: asset.naturalHeight,
        rotation: effectiveRotation,
        zoom: slot.zoom,
        photoWidthMm,
        photoHeightMm,
      })
    : 300;
  const isLowDpi = effectiveDpi < 180;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSwapActive) {
      e.stopPropagation();
      onSelect();
      return;
    }

    e.stopPropagation();
    onSelect();

    if (!metrics || !canPan) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startEffPanX: effectivePanX,
      startEffPanY: effectivePanY,
      maxOffsetX: metrics.maxOffsetX,
      maxOffsetY: metrics.maxOffsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const nextEffPanX =
      drag.maxOffsetX > 0.5
        ? Math.max(-1, Math.min(1, drag.startEffPanX + dx / drag.maxOffsetX))
        : 0;
    const nextEffPanY =
      drag.maxOffsetY > 0.5
        ? Math.max(-1, Math.min(1, drag.startEffPanY + dy / drag.maxOffsetY))
        : 0;

    if (rotatedOnSheet) {
      onUpdatePan(nextEffPanY, -nextEffPanX);
    } else {
      onUpdatePan(nextEffPanX, nextEffPanY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        left: `${leftPx}px`,
        top: `${topPx}px`,
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        cursor: isSwapActive
          ? 'pointer'
          : canPan
            ? isDragging
              ? 'grabbing'
              : 'grab'
            : 'pointer',
        ...getMaskCssStyle(slot.mask),
      }}
      className={`absolute overflow-hidden ${isPinkBow ? 'bg-white' : 'bg-zinc-200'} select-none touch-none ${
        isSwapSource
          ? 'ring-2 ring-cyan-400'
          : isSelected
            ? 'ring-2 ring-amber-400'
            : ''
      } ${innerKeyline ? 'outline outline-1 outline-zinc-400/60' : ''}`}
    >
      {asset && metrics && (
        <img
          src={asset.objectUrl}
          alt={asset.name}
          draggable={false}
          style={{
            position: 'absolute',
            left: `${metrics.centerX}px`,
            top: `${metrics.centerY}px`,
            width: `${metrics.unrotatedDrawW}px`,
            height: `${metrics.unrotatedDrawH}px`,
            maxWidth: 'none',
            maxHeight: 'none',
            transform: `translate(-50%, -50%) rotate(${effectiveRotation}deg)`,
            filter: getFilterCss(slot.filter, slot.adjustments),
          }}
        />
      )}

      {/* Retro Film Date Stamp */}
      {slot.showDateStamp && (
        <div
          style={{
            fontFamily: "'Courier Prime', monospace",
            fontSize: `${Math.max(7, Math.min(widthPx, heightPx) * 0.055)}px`,
            color: '#FF8A2B',
            textShadow: '0 0 4px rgba(255, 115, 0, 0.75)',
          }}
          className="pointer-events-none absolute bottom-[4%] right-[5.5%] font-bold leading-none"
        >
          {slot.dateStampText || "'26 11 30"}
        </div>
      )}

      {/* ID / Passport Face Oval Alignment Guide (Preview-Only) */}
      {showIdFaceGuide && (
        <svg
          viewBox="0 0 100 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
        >
          <ellipse
            cx="50"
            cy="52"
            rx="27"
            ry="36"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <line
            x1="15"
            y1="48"
            x2="85"
            y2="48"
            stroke="#38bdf8"
            strokeWidth="0.8"
            strokeDasharray="2 2"
          />
        </svg>
      )}

      {/* Low DPI Badge */}
      {isLowDpi && (
        <div
          title={`Effective print resolution: ${effectiveDpi} DPI (below 180 DPI)`}
          className="pointer-events-none absolute top-1 right-1 rounded bg-rose-600/90 text-white px-1 py-0.5 text-[8px] font-bold flex items-center gap-0.5 shadow"
        >
          <AlertTriangle className="h-2.5 w-2.5" />
          <span>{effectiveDpi}dpi</span>
        </div>
      )}

      {isSelected && canPan && !isSwapActive && (
        <div className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-zinc-950/75 px-1.5 py-0.5 text-[9px] font-medium text-zinc-200 flex items-center gap-1 opacity-85">
          <Move className="h-2.5 w-2.5 text-amber-400" />
          <span>Drag</span>
        </div>
      )}

      {isSwapActive && !isSwapSource && (
        <div className="pointer-events-none absolute inset-0 bg-cyan-500/15 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="rounded-md bg-cyan-500 text-zinc-950 text-[10px] font-bold px-2 py-0.5 shadow">
            Swap Here
          </span>
        </div>
      )}
    </div>
  );
};
