import React from 'react';
import type { CalendarConfig } from '../types/studio';
import {
  type CalendarVariant,
  getCalendarSubRects,
  getMonthCalendarMatrix,
  getSixRowCalendarMatrix,
  getWeekdayLabels,
  MONTH_NAMES,
} from '../utils/calendarMath';
import { MomentsArtworkSvg } from './MomentsArtworkSvg';

interface CalendarCardOverlayProps {
  variant: CalendarVariant;
  year: number;
  monthIndex: number;
  cardWidthPx: number;
  cardHeightPx: number;
  bgColorHex: string;
  config: CalendarConfig;
  photoSlotNode?: React.ReactNode;
  captionSlotNode?: React.ReactNode;
}

export const CalendarCardOverlay: React.FC<CalendarCardOverlayProps> = ({
  variant,
  year,
  monthIndex,
  cardWidthPx,
  cardHeightPx,
  bgColorHex,
  config,
  photoSlotNode,
  captionSlotNode,
}) => {
  if (variant === 'cover') {
    const yearStr = String(year).padStart(4, '0');
    const topDigits = yearStr.slice(0, 2);
    const botDigits = yearStr.slice(2, 4);
    const badgeSize = cardHeightPx * 0.47;

    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        style={{ backgroundColor: bgColorHex }}
      >
        <div
          style={{
            left: 0,
            top: 0,
            width: `${cardWidthPx * 0.5}px`,
            height: `${cardHeightPx}px`,
          }}
          className="absolute overflow-hidden"
        >
          {photoSlotNode}
        </div>

        <div
          style={{
            left: `${cardWidthPx * 0.5 - badgeSize / 2}px`,
            top: `${cardHeightPx * 0.5 - badgeSize / 2}px`,
            width: `${badgeSize}px`,
            height: `${badgeSize}px`,
            backgroundColor: config.accentColorHex,
            color: bgColorHex,
            fontFamily: "'Montserrat', 'Inter', sans-serif",
            fontSize: `${badgeSize * 0.29}px`,
            lineHeight: 1.08,
            letterSpacing: '0.12em',
          }}
          className="pointer-events-none absolute z-20 flex flex-col items-center justify-center font-normal shadow-sm"
        >
          <span>{topDigits}</span>
          <span>{botDigits}</span>
        </div>

        <div
          style={{
            left: `${cardWidthPx * 0.64}px`,
            right: `${cardWidthPx * 0.04}px`,
            top: `${cardHeightPx * 0.1}px`,
            bottom: `${cardHeightPx * 0.1}px`,
            color: '#3F3932',
          }}
          className="pointer-events-none absolute flex flex-col items-center justify-between text-center"
        >
          <div
            style={{
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(6, cardHeightPx * 0.032)}px`,
              letterSpacing: '0.26em',
            }}
            className="uppercase font-medium opacity-85"
          >
            {config.coverEyebrow || 'NEW CALENDAR'}
          </div>

          <div
            style={{
              fontFamily: "'Sacramento', 'Caveat', cursive",
              fontSize: `${Math.max(11, cardHeightPx * 0.105)}px`,
              lineHeight: 0.95,
            }}
            className="whitespace-pre-line px-1"
          >
            {config.coverTagline || "Let's start a\nnew story"}
          </div>

          <div
            style={{
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5.5, cardHeightPx * 0.029)}px`,
              letterSpacing: '0.12em',
            }}
            className="opacity-80"
          >
            {config.coverFooter}
          </div>
        </div>
      </div>
    );
  }

  const weeks = getMonthCalendarMatrix(year, monthIndex, config.weekStart);
  const weekdays = getWeekdayLabels(config.weekStart);
  const monthName = MONTH_NAMES[monthIndex] ?? 'June';
  const inkColor = '#5C4928';

  if (variant === 'wall') {
    const sub = getCalendarSubRects('wall', cardWidthPx, cardHeightPx);
    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        style={{ backgroundColor: bgColorHex }}
      >
        {/* Top Photo Window */}
        <div
          style={{
            left: `${sub.photoRect.x}px`,
            top: `${sub.photoRect.y}px`,
            width: `${sub.photoRect.width}px`,
            height: `${sub.photoRect.height}px`,
          }}
          className="absolute overflow-hidden"
        >
          {photoSlotNode}
        </div>
        {captionSlotNode}

        {/* Bottom Monthly Grid */}
        <div
          style={{
            left: `${cardWidthPx * 0.07}px`,
            right: `${cardWidthPx * 0.07}px`,
            top: `${cardHeightPx * 0.565}px`,
            bottom: `${cardHeightPx * 0.045}px`,
            color: inkColor,
          }}
          className="pointer-events-none absolute flex flex-col"
        >
          <div className="flex items-baseline justify-between px-1 mb-1">
            <span
              style={{
                fontFamily: "'Sacramento', 'Caveat', cursive",
                fontSize: `${Math.max(12, cardHeightPx * 0.082)}px`,
                lineHeight: 1,
              }}
            >
              {monthName}
            </span>
            <span
              style={{
                fontFamily: "'Montserrat', 'Inter', sans-serif",
                fontSize: `${Math.max(6, cardHeightPx * 0.022)}px`,
                letterSpacing: '0.2em',
              }}
              className="opacity-65 font-semibold"
            >
              {year}
            </span>
          </div>

          <div
            style={{
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5, cardHeightPx * 0.019)}px`,
              letterSpacing: '0.05em',
            }}
            className="grid grid-cols-7 text-center font-bold py-0.5 border-b border-stone-300/60"
          >
            {weekdays.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div
            style={{
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5.5, cardHeightPx * 0.021)}px`,
            }}
            className="flex-1 grid grid-rows-6 items-center text-center font-semibold mt-0.5"
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 items-center">
                {week.map((day, dIdx) => {
                  const hl = day ? config.highlights[`${monthIndex}-${day}`] : undefined;
                  return (
                    <span key={dIdx} className="relative inline-flex items-center justify-center">
                      {hl && (
                        <span
                          style={{
                            backgroundColor: hl.colorHex,
                            width: `${Math.max(10, cardHeightPx * 0.038)}px`,
                            height: `${Math.max(10, cardHeightPx * 0.038)}px`,
                          }}
                          className="absolute rounded-full opacity-45"
                        />
                      )}
                      <span className="relative z-10">{day ?? ''}</span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Subtle pictelle watermark */}
        <div
          style={{
            bottom: `${cardHeightPx * 0.012}px`,
            color: inkColor,
            fontFamily: "'Montserrat', 'Inter', sans-serif",
            fontSize: `${Math.max(6.5, cardHeightPx * 0.019)}px`,
            letterSpacing: '0.22em',
            paddingLeft: '0.22em',
          }}
          className="pointer-events-none absolute inset-x-0 text-center font-bold lowercase opacity-75 leading-none"
        >
          pictelle
        </div>
      </div>
    );
  }

  if (variant === 'moments') {
    const sub = getCalendarSubRects('moments', cardWidthPx, cardHeightPx);
    const inner = sub.innerCardRect!;
    const sixWeeks = getSixRowCalendarMatrix(year, monthIndex, config.weekStart);
    const cardSurfaceHex =
      bgColorHex.toUpperCase() === '#FAF6EC' || bgColorHex.toUpperCase() === '#FFFFFF'
        ? '#FCF8F8'
        : bgColorHex;
    const plumInk = '#5E3046';
    const mauveInk = '#A45D72';
    const boxRadiusPx = Math.max(2, inner.width * 0.018);

    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        style={{ backgroundColor: '#FCE9EE' }}
      >
        {/* Monthly floral artwork backdrop (as-is template) */}
        <div className="absolute inset-0 overflow-hidden">
          <MomentsArtworkSvg monthIndex={monthIndex} />
        </div>

        {/* Rounded calendar card overlay */}
        <div
          style={{
            left: `${inner.x}px`,
            top: `${inner.y}px`,
            width: `${inner.width}px`,
            height: `${inner.height}px`,
            borderRadius: `${inner.radius}px`,
            backgroundColor: cardSurfaceHex,
            boxShadow: '0 4px 18px rgba(94, 48, 70, 0.08)',
          }}
          className="pointer-events-none absolute z-10 flex flex-col"
        >
          {/* Month Title */}
          <div
            style={{
              height: `${inner.height * 0.118}px`,
              paddingTop: `${inner.height * 0.036}px`,
              color: plumInk,
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(8, inner.height * 0.066)}px`,
              letterSpacing: '0.03em',
            }}
            className="flex items-center justify-center font-bold uppercase leading-none"
          >
            {monthName}
          </div>

          {/* Tracked Year */}
          <div
            style={{
              height: `${inner.height * 0.052}px`,
              color: mauveInk,
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5.5, inner.height * 0.027)}px`,
              letterSpacing: '0.45em',
              paddingLeft: '0.45em',
            }}
            className="flex items-center justify-center font-medium leading-none"
          >
            {year}
          </div>

          {/* Divider Line */}
          <div
            style={{
              marginLeft: `${inner.width * 0.06}px`,
              marginRight: `${inner.width * 0.06}px`,
              marginTop: `${inner.height * 0.018}px`,
              height: `${Math.max(1, cardHeightPx * 0.0016)}px`,
              backgroundColor: '#D8A8B4',
            }}
          />

          {/* Weekday Headers */}
          <div
            style={{
              marginLeft: `${inner.width * 0.04}px`,
              marginRight: `${inner.width * 0.04}px`,
              height: `${inner.height * 0.072}px`,
              color: mauveInk,
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5, inner.height * 0.023)}px`,
              letterSpacing: '0.04em',
            }}
            className="grid grid-cols-7 items-center text-center font-bold"
          >
            {weekdays.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          {/* 6x7 Boxed Calendar Grid */}
          <div
            style={{
              marginLeft: `${inner.width * 0.04}px`,
              marginRight: `${inner.width * 0.04}px`,
              height: `${inner.height * 0.562}px`,
              gap: `${Math.max(1.2, inner.height * 0.01)}px ${Math.max(1.2, inner.width * 0.01)}px`,
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(5.5, inner.height * 0.03)}px`,
              color: plumInk,
            }}
            className="grid grid-rows-6"
          >
            {sixWeeks.map((week, wIdx) => (
              <div
                key={wIdx}
                style={{ gap: `${Math.max(1.2, inner.width * 0.01)}px` }}
                className="grid grid-cols-7 h-full"
              >
                {week.map((day, dIdx) => {
                  const hl = day ? config.highlights[`${monthIndex}-${day}`] : undefined;
                  return (
                    <div
                      key={dIdx}
                      style={{
                        borderRadius: `${boxRadiusPx}px`,
                        border: `${Math.max(0.75, cardHeightPx * 0.0012)}px solid #E6C8CF`,
                      }}
                      className="relative flex items-center justify-center font-medium h-full"
                    >
                      {hl && (
                        <span
                          style={{
                            backgroundColor: hl.colorHex,
                            width: `${Math.max(8, inner.height * 0.055)}px`,
                            height: `${Math.max(8, inner.height * 0.055)}px`,
                          }}
                          className="absolute rounded-full opacity-45"
                        />
                      )}
                      <span className="relative z-10 leading-none">{day ?? ''}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Bottom "little moments to remember" prompt & writing line */}
          <div
            style={{
              marginLeft: `${inner.width * 0.06}px`,
              marginRight: `${inner.width * 0.06}px`,
              marginTop: 'auto',
              marginBottom: `${inner.height * 0.052}px`,
            }}
            className="flex flex-col"
          >
            <div
              style={{
                color: mauveInk,
                fontFamily: "'Montserrat', 'Inter', sans-serif",
                fontSize: `${Math.max(5, inner.height * 0.025)}px`,
                letterSpacing: '0.01em',
              }}
              className="font-medium leading-tight mb-1"
            >
              little moments to remember
            </div>
            <div
              style={{
                height: `${Math.max(1, cardHeightPx * 0.0016)}px`,
                backgroundColor: '#C898A4',
              }}
            />
          </div>

          {/* pictelle watermark */}
          <div
            style={{
              bottom: `${inner.height * 0.01}px`,
              color: '#8C465C',
              fontFamily: "'Montserrat', 'Inter', sans-serif",
              fontSize: `${Math.max(6.5, inner.height * 0.025)}px`,
              letterSpacing: '0.22em',
              paddingLeft: '0.22em',
            }}
            className="pointer-events-none absolute inset-x-0 text-center font-bold lowercase opacity-80 leading-none"
          >
            pictelle
          </div>
        </div>

        {/* Optional user caption written on the moments line */}
        {captionSlotNode}
      </div>
    );
  }

  // Monthly Polaroid Calendar (horizontal 16:9)
  const sub = getCalendarSubRects('month', cardWidthPx, cardHeightPx);
  const pol = sub.polaroidRect!;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: bgColorHex }}
    >
      <svg
        viewBox="0 0 1000 562.5"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <path
          d="M 0 0 L 145 0 Q 132 190 152 385 L 0 420 Z"
          fill="#E5DDD0"
          opacity="0.65"
        />
        <path
          d="M 0 385 Q 155 340 270 405 Q 395 470 475 562.5 L 0 562.5 Z"
          fill="#F2D8D5"
          opacity="0.72"
        />
        <path
          d="M 228 0 Q 192 78 292 108"
          fill="none"
          stroke="#B5AA99"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 0 156 Q 38 152 62 142"
          fill="none"
          stroke="#B5AA99"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 756 562.5 Q 782 440 905 496 Q 958 518 1000 482"
          fill="none"
          stroke="#B5AA99"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      <div
        style={{
          left: `${pol.x}px`,
          top: `${pol.y}px`,
          width: `${pol.width}px`,
          height: `${pol.height}px`,
          boxShadow: '0 4px 16px rgba(45, 35, 20, 0.14)',
        }}
        className="absolute bg-white z-10"
      >
        {photoSlotNode}
        {captionSlotNode}
      </div>

      <div
        style={{
          left: `${cardWidthPx * 0.425}px`,
          right: `${cardWidthPx * 0.045}px`,
          top: `${cardHeightPx * 0.06}px`,
          bottom: `${cardHeightPx * 0.09}px`,
          color: inkColor,
        }}
        className="pointer-events-none absolute flex flex-col z-10"
      >
        <div
          style={{
            fontFamily: "'Sacramento', 'Caveat', cursive",
            fontSize: `${Math.max(12, cardHeightPx * 0.145)}px`,
            lineHeight: 0.95,
            height: `${cardHeightPx * 0.16}px`,
          }}
          className="flex items-center justify-center text-center"
        >
          {monthName}
        </div>

        <div
          style={{
            fontFamily: "'Montserrat', 'Inter', sans-serif",
            fontSize: `${Math.max(5, cardHeightPx * 0.027)}px`,
            letterSpacing: '0.05em',
            height: `${cardHeightPx * 0.075}px`,
          }}
          className="grid grid-cols-7 items-center text-center font-bold"
        >
          {weekdays.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div
          style={{
            fontFamily: "'Montserrat', 'Inter', sans-serif",
            fontSize: `${Math.max(5.5, cardHeightPx * 0.029)}px`,
          }}
          className="flex-1 grid grid-rows-6 items-center text-center font-semibold mt-1"
        >
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-cols-7 items-center">
              {week.map((day, dIdx) => {
                const hl = day ? config.highlights[`${monthIndex}-${day}`] : undefined;
                return (
                  <span key={dIdx} className="relative inline-flex items-center justify-center">
                    {hl && (
                      <span
                        style={{
                          backgroundColor: hl.colorHex,
                          width: `${Math.max(10, cardHeightPx * 0.052)}px`,
                          height: `${Math.max(10, cardHeightPx * 0.052)}px`,
                        }}
                        className="absolute rounded-full opacity-45"
                      />
                    )}
                    <span className="relative z-10">{day ?? ''}</span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* pictelle watermark */}
      <div
        style={{
          right: `${cardWidthPx * 0.045}px`,
          bottom: `${cardHeightPx * 0.024}px`,
          color: inkColor,
          fontFamily: "'Montserrat', 'Inter', sans-serif",
          fontSize: `${Math.max(6.5, cardHeightPx * 0.026)}px`,
          letterSpacing: '0.22em',
        }}
        className="pointer-events-none absolute z-10 text-right font-bold lowercase opacity-75 leading-none"
      >
        pictelle
      </div>
    </div>
  );
};
