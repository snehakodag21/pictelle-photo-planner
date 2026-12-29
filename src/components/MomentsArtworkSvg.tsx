import React, { useId } from 'react';

interface MomentsArtworkSvgProps {
  monthIndex: number;
}

/**
 * Renders the 12 monthly pink botanical & pastel pattern backdrops
 * matching the 2027 Floral Moments calendar template.
 */
export const MomentsArtworkSvg: React.FC<MomentsArtworkSvgProps> = ({ monthIndex }) => {
  const uid = useId().replace(/:/g, '');
  const m = ((monthIndex % 12) + 12) % 12;

  return (
    <svg
      viewBox="0 0 1000 1500"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full"
    >
      {m === 0 && <JanWatercolorFlower uid={uid} />}
      {m === 1 && <FebHangingVines uid={uid} />}
      {m === 2 && <MarBlushWaves />}
      {m === 3 && <AprWatercolorHearts />}
      {m === 4 && <MayRoseMarble uid={uid} />}
      {m === 5 && <JunStripeTulips />}
      {m === 6 && <JulWatercolorTulips />}
      {m === 7 && <AugPinkGingham uid={uid} />}
      {m === 8 && <SepDustyDaisies />}
      {m === 9 && <OctPinkLeopard />}
      {m === 10 && <NovDiagonalWaves />}
      {m === 11 && <DecCherryBlossoms />}
    </svg>
  );
};

const JanWatercolorFlower: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <radialGradient id={`jan-bg-${uid}`} cx="35%" cy="25%" r="85%">
        <stop offset="0%" stopColor="#FDF2F4" />
        <stop offset="55%" stopColor="#F7DADF" />
        <stop offset="100%" stopColor="#F1C6CE" />
      </radialGradient>
      <radialGradient id={`jan-stamen-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFF5AD" />
        <stop offset="65%" stopColor="#F8DC78" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#F3B8C4" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="1000" height="1500" fill={`url(#jan-bg-${uid})`} />
    {/* Soft left-side watercolor clouds */}
    <ellipse cx="140" cy="110" rx="220" ry="150" fill="#F3CBD3" opacity="0.45" />
    <ellipse cx="320" cy="240" rx="260" ry="180" fill="#FBECEF" opacity="0.55" />
    <ellipse cx="80" cy="700" rx="140" ry="300" fill="#F2C8D1" opacity="0.45" />
    <ellipse cx="920" cy="1360" rx="180" ry="220" fill="#F0C2CC" opacity="0.5" />
    {/* Large 5-petal pink watercolor flower at top-right */}
    <g transform="translate(720, 175)">
      <ellipse cx="-190" cy="40" rx="175" ry="125" transform="rotate(-24 -190 40)" fill="#E394A7" opacity="0.62" />
      <ellipse cx="-85" cy="-165" rx="145" ry="175" transform="rotate(-18 -85 -165)" fill="#E79EB0" opacity="0.58" />
      <ellipse cx="155" cy="-115" rx="165" ry="140" transform="rotate(24 155 -115)" fill="#DF8CA0" opacity="0.6" />
      <ellipse cx="185" cy="95" rx="170" ry="125" transform="rotate(14 185 95)" fill="#E697AA" opacity="0.58" />
      <ellipse cx="10" cy="205" rx="145" ry="160" transform="rotate(6 10 205)" fill="#DF899D" opacity="0.62" />
      {/* Deeper petal vein washes */}
      <ellipse cx="-140" cy="30" rx="110" ry="70" transform="rotate(-22 -140 30)" fill="#D97C93" opacity="0.32" />
      <ellipse cx="120" cy="70" rx="115" ry="70" transform="rotate(16 120 70)" fill="#D97C93" opacity="0.32" />
      <ellipse cx="5" cy="145" rx="90" ry="110" fill="#D5738B" opacity="0.35" />
      {/* Golden yellow pollen center */}
      <circle cx="0" cy="0" r="105" fill={`url(#jan-stamen-${uid})`} />
      {[
        [-28, -22, 16],
        [24, -26, 14],
        [34, 18, 17],
        [-18, 28, 15],
        [4, -4, 22],
        [-42, 8, 12],
        [10, 38, 13],
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#F9E58B" opacity="0.72" />
      ))}
    </g>
  </>
);

const FebHangingVines: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`feb-bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FADDD8" />
        <stop offset="40%" stopColor="#FDEAE6" />
        <stop offset="100%" stopColor="#FADCD7" />
      </linearGradient>
    </defs>
    <rect width="1000" height="1500" fill={`url(#feb-bg-${uid})`} />
    {/* Delicate hanging vine stems */}
    <g fill="none" stroke="#8C997B" strokeWidth="3.2" strokeLinecap="round">
      <path d="M 110 0 Q 130 160 75 260" />
      <path d="M 240 0 Q 220 210 155 340" />
      <path d="M 380 0 Q 345 140 315 245" />
      <path d="M 520 0 Q 545 190 500 375" />
      <path d="M 650 0 Q 670 165 620 270" />
      <path d="M 790 0 Q 825 140 795 255" />
      <path d="M 910 0 Q 930 175 845 395" />
      <path d="M 230 120 Q 290 195 360 225" />
      <path d="M 655 95 Q 720 150 755 210" />
    </g>
    {/* Leaves along stems */}
    {[
      [112, 130, -35],
      [228, 145, 32],
      [355, 110, -28],
      [532, 145, 25],
      [660, 120, -30],
      [812, 115, 34],
      [918, 155, -26],
      [195, 255, 42],
      [512, 275, -35],
      [875, 295, 30],
    ].map(([x, y, rot], i) => (
      <ellipse
        key={i}
        cx={x}
        cy={y}
        rx="22"
        ry="8"
        transform={`rotate(${rot} ${x} ${y})`}
        fill="#A4B08F"
        opacity="0.72"
      />
    ))}
    {/* Hanging pink bell blossoms */}
    {[
      [155, 310, 1.05],
      [330, 270, 0.85],
      [505, 360, 1.15],
      [625, 265, 0.95],
      [840, 395, 1.0],
      [930, 210, 0.8],
    ].map(([cx, cy, s], i) => (
      <g key={i} transform={`translate(${cx}, ${cy}) scale(${s})`}>
        <ellipse cx="-18" cy="12" rx="22" ry="34" transform="rotate(20 -18 12)" fill="#F39BB3" opacity="0.78" />
        <ellipse cx="18" cy="14" rx="22" ry="34" transform="rotate(-20 18 14)" fill="#F7B3C6" opacity="0.78" />
        <ellipse cx="0" cy="20" rx="20" ry="38" fill="#E65D82" opacity="0.75" />
      </g>
    ))}
    {/* Floating crimson/blush hearts */}
    {[
      [90, 165, 24, '#C81D4E'],
      [410, 125, 22, '#DF3563'],
      [570, 88, 28, '#B81442'],
      [795, 175, 30, '#D12453'],
      [185, 95, 16, '#E87393'],
      [460, 210, 18, '#F097AE'],
      [705, 225, 16, '#C81D4E'],
    ].map(([cx, cy, sz, col], i) => (
      <path
        key={i}
        d={`M ${cx} ${Number(cy) + Number(sz) * 0.45} C ${Number(cx) - Number(sz)} ${Number(cy) - Number(sz) * 0.1}, ${Number(cx) - Number(sz) * 0.55} ${Number(cy) - Number(sz) * 0.95}, ${cx} ${Number(cy) - Number(sz) * 0.35} C ${Number(cx) + Number(sz) * 0.55} ${Number(cy) - Number(sz) * 0.95}, ${Number(cx) + Number(sz)} ${Number(cy) - Number(sz) * 0.1}, ${cx} ${Number(cy) + Number(sz) * 0.45} Z`}
        fill={String(col)}
        opacity="0.88"
      />
    ))}
  </>
);

const MarBlushWaves: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#F8BACB" />
    <path
      d="M 0 0 L 290 0 C 315 240, 495 365, 535 585 C 575 820, 390 1120, 470 1500 L 0 1500 Z"
      fill="#FBE4EB"
    />
    <path
      d="M 160 0 L 535 0 C 570 250, 745 430, 720 715 C 695 1020, 560 1240, 665 1500 L 340 1500 C 260 1160, 455 830, 395 530 C 340 270, 175 180, 160 0 Z"
      fill="#F9CEDB"
      opacity="0.82"
    />
    <path
      d="M 620 0 L 1000 0 L 1000 1500 L 790 1500 C 740 1220, 880 940, 835 620 C 795 340, 620 220, 620 0 Z"
      fill="#F6AEC2"
      opacity="0.65"
    />
  </>
);

const AprWatercolorHearts: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FCE5EC" />
    {[
      [105, 85, 115, -12, '#C83B5E', 0.55],
      [315, 70, 160, 18, '#B81C44', 0.72],
      [525, 110, 65, -8, '#C93E60', 0.6],
      [605, 145, 72, 16, '#B82348', 0.65],
      [880, 290, 195, -6, '#D17B90', 0.62],
      [85, 360, 130, 8, '#D78498', 0.58],
      [495, 365, 140, 4, '#D9869A', 0.56],
      [60, 780, 155, -14, '#C94466', 0.75],
      [965, 860, 110, 12, '#BA2048', 0.78],
      [820, 1400, 150, -10, '#C84768', 0.75],
      [140, 1420, 125, 14, '#D9889B', 0.62],
    ].map(([cx, cy, sz, rot, col, op], i) => {
      const s = Number(sz);
      return (
        <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
          <path
            d={`M 0 ${s * 0.55} C ${-s * 1.05} ${-s * 0.05}, ${-s * 0.65} ${-s * 0.95}, 0 ${-s * 0.35} C ${s * 0.65} ${-s * 0.95}, ${s * 1.05} ${-s * 0.05}, 0 ${s * 0.55} Z`}
            fill={String(col)}
            opacity={Number(op)}
          />
        </g>
      );
    })}
  </>
);

const MayRoseMarble: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`may-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FBE0E6" />
        <stop offset="50%" stopColor="#F5BAC8" />
        <stop offset="100%" stopColor="#FBE5E9" />
      </linearGradient>
    </defs>
    <rect width="1000" height="1500" fill={`url(#may-bg-${uid})`} />
    <path
      d="M 0 110 C 210 260, 540 245, 760 40 C 890 -40, 960 40, 1000 120 L 1000 480 C 800 320, 480 410, 260 270 C 120 185, 40 210, 0 260 Z"
      fill="#FBECEF"
      opacity="0.72"
    />
    <path
      d="M 0 0 C 180 120, 410 185, 620 40 C 460 10, 220 20, 0 0 Z"
      fill="#ED9DB2"
      opacity="0.45"
    />
    <path
      d="M 60 155 C 280 295, 560 260, 810 45"
      fill="none"
      stroke="#E8C27A"
      strokeWidth="6"
      opacity="0.65"
    />
    <path
      d="M 630 330 C 740 180, 900 175, 1000 280"
      fill="none"
      stroke="#E8C27A"
      strokeWidth="5"
      opacity="0.6"
    />
    {[
      [895, 275, 5],
      [855, 315, 3.5],
      [940, 355, 4],
      [150, 175, 3.5],
      [420, 235, 3],
      [580, 195, 4],
    ].map(([cx, cy, r], i) => (
      <circle key={i} cx={cx} cy={cy} r={r} fill="#FFF2C6" opacity="0.85" />
    ))}
  </>
);

const JunStripeTulips: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FDF3F5" />
    {[0, 166, 333, 500, 666, 833].map((x, i) => (
      <rect
        key={i}
        x={x}
        y="0"
        width="83"
        height="1500"
        fill="#F9E5EA"
        opacity="0.7"
      />
    ))}
    {[
      [172, 42],
      [788, 42],
      [485, 145],
      [182, 410],
      [788, 410],
      [485, 1340],
      [182, 1440],
      [788, 1440],
    ].map(([cx, cy], i) => (
      <g key={i} transform={`translate(${cx}, ${cy})`}>
        <ellipse cx="-16" cy="34" rx="22" ry="9" transform="rotate(35 -16 34)" fill="#7EA368" />
        <ellipse cx="16" cy="34" rx="22" ry="9" transform="rotate(-35 16 34)" fill="#7EA368" />
        <rect x="-3" y="18" width="6" height="28" rx="3" fill="#6E9458" />
        <path
          d="M -28 -8 C -30 22, 30 22, 28 -8 C 22 -28, 10 -16, 0 -28 C -10 -16, -22 -28, -28 -8 Z"
          fill="#EBA1B4"
        />
      </g>
    ))}
  </>
);

const JulWatercolorTulips: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FBDFDB" />
    {[
      [345, 75, 22, 1.15],
      [940, 50, -14, 1.1],
      [720, 215, 28, 1.05],
      [95, 380, -10, 1.0],
      [430, 365, 8, 0.95],
      [950, 960, -18, 1.05],
      [45, 1280, -12, 1.05],
      [645, 1435, 18, 1.0],
    ].map(([cx, cy, rot, sc], i) => (
      <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot}) scale(${sc})`}>
        <path d="M 0 35 Q -8 125 -24 220" fill="none" stroke="#99A882" strokeWidth="7" strokeLinecap="round" />
        <path d="M -8 145 Q -55 95 -62 55 Q -25 90 -6 135 Z" fill="#A9B892" opacity="0.82" />
        <path d="M -4 165 Q 48 125 68 85 Q 32 135 -4 175 Z" fill="#95A57E" opacity="0.82" />
        <ellipse cx="-16" cy="-5" rx="30" ry="52" transform="rotate(-12 -16 -5)" fill="#F3A6BC" opacity="0.85" />
        <ellipse cx="18" cy="-5" rx="30" ry="52" transform="rotate(12 18 -5)" fill="#F6B8C9" opacity="0.85" />
        <ellipse cx="0" cy="-12" rx="28" ry="54" fill="#EC8CA8" opacity="0.82" />
      </g>
    ))}
  </>
);

const AugPinkGingham: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <pattern id={`gingham-${uid}`} width="160" height="160" patternUnits="userSpaceOnUse">
        <rect width="160" height="160" fill="#FFFFFF" />
        <rect x="0" y="0" width="80" height="160" fill="#F8C2CE" opacity="0.52" />
        <rect x="0" y="0" width="160" height="80" fill="#F8C2CE" opacity="0.52" />
      </pattern>
    </defs>
    <rect width="1000" height="1500" fill={`url(#gingham-${uid})`} />
  </>
);

const SepDustyDaisies: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#D8A7A8" />
    {[
      [170, 75, 1.0],
      [725, 22, 0.85],
      [308, 280, 0.92],
      [565, 200, 1.0],
      [870, 250, 0.92],
      [675, 425, 0.95],
      [18, 825, 0.85],
      [555, 1465, 0.9],
    ].map(([cx, cy, sc], i) => (
      <g key={i} transform={`translate(${cx}, ${cy}) scale(${sc})`}>
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-19"
            rx="10"
            ry="16"
            transform={`rotate(${deg})`}
            fill="#FFFFFF"
            opacity="0.96"
          />
        ))}
        <circle cx="0" cy="0" r="10" fill="#E8CFB1" />
      </g>
    ))}
  </>
);

const OctPinkLeopard: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FAF4F5" />
    {[
      [75, 70, 1.0, 15],
      [285, 50, 1.15, -20],
      [485, 65, 0.9, 30],
      [660, 55, 1.1, -10],
      [865, 90, 1.2, 40],
      [145, 210, 1.15, -35],
      [365, 185, 1.05, 12],
      [565, 220, 1.2, 22],
      [775, 205, 1.1, -18],
      [940, 250, 1.0, 50],
      [55, 360, 1.1, 25],
      [270, 355, 1.2, -15],
      [475, 365, 1.0, 10],
      [690, 370, 1.15, -25],
      [890, 395, 1.05, 35],
      [55, 1380, 1.1, 15],
      [320, 1440, 1.2, -20],
      [680, 1450, 1.1, 25],
      [920, 1400, 1.15, -12],
    ].map(([cx, cy, sc, rot], i) => (
      <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot}) scale(${sc})`}>
        <ellipse cx="0" cy="0" rx="34" ry="26" fill="#F9CDD6" opacity="0.6" />
        <path
          d="M -38 -8 C -42 -32, -10 -42, 18 -34 C 38 -28, 46 -5, 36 16 C 28 32, -8 38, -28 24"
          fill="none"
          stroke="#F0AAB9"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </g>
    ))}
  </>
);

const NovDiagonalWaves: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FCE0E8" />
    {[
      'M -120 -40 Q 250 180 1120 340 L 1120 470 Q 250 310 -120 90 Z',
      'M -120 190 Q 320 400 1120 560 L 1120 710 Q 320 550 -120 340 Z',
      'M 220 -80 Q 600 90 1120 190 L 1120 290 Q 600 190 220 20 Z',
      'M -120 880 Q 350 1090 1120 1240 L 1120 1390 Q 350 1240 -120 1030 Z',
      'M -120 1210 Q 350 1390 1120 1520 L 1120 1650 Q 350 1520 -120 1340 Z',
    ].map((d, i) => (
      <path key={i} d={d} fill={i % 2 === 0 ? '#F7BACB' : '#FAD0DC'} opacity="0.72" />
    ))}
  </>
);

const DecCherryBlossoms: React.FC = () => (
  <>
    <rect width="1000" height="1500" fill="#FCEBEE" />
    {[
      [80, 145, 1.3, '#F29BB2'],
      [270, 55, 1.15, '#F6B4C6'],
      [425, 225, 1.25, '#EE86A3'],
      [625, 95, 1.1, '#F8C4D2'],
      [845, 70, 1.35, '#F08CA8'],
      [960, 290, 1.2, '#F4A6BA'],
      [180, 345, 1.25, '#F5B0C2'],
      [720, 340, 1.15, '#F7BED0'],
      [25, 595, 1.1, '#F6B4C6'],
      [970, 560, 1.15, '#F39CB3'],
    ].map(([cx, cy, sc, col], i) => (
      <g key={i} transform={`translate(${cx}, ${cy}) scale(${sc})`}>
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            d="M 0 0 C -22 -28, -28 -68, -6 -82 L 0 -70 L 6 -82 C 28 -68, 22 -28, 0 0 Z"
            transform={`rotate(${deg})`}
            fill={String(col)}
            opacity="0.78"
          />
        ))}
        <circle cx="0" cy="0" r="10" fill="#FFF7F9" opacity="0.9" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="0"
            y1="0"
            x2={Math.cos((deg * Math.PI) / 180) * 24}
            y2={Math.sin((deg * Math.PI) / 180) * 24}
            stroke="#FFF7F9"
            strokeWidth="2"
            opacity="0.85"
          />
        ))}
      </g>
    ))}
  </>
);
