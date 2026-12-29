/**
 * Renders the 12 monthly pink botanical & pastel pattern backdrops onto a 2D canvas
 * at 300 DPI for print-ready PDF / JPG export.
 */
export function drawMomentsFloralBackdrop(
  ctx: CanvasRenderingContext2D,
  monthIndex: number,
  w: number,
  h: number
) {
  const m = ((monthIndex % 12) + 12) % 12;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  // Cover-scale 1000x1500 coordinate space across (w, h)
  const scale = Math.max(w / 1000, h / 1500);
  const offsetX = (w - 1000 * scale) / 2;
  const offsetY = (h - 1500 * scale) / 2;
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  switch (m) {
    case 0:
      drawJan(ctx);
      break;
    case 1:
      drawFeb(ctx);
      break;
    case 2:
      drawMar(ctx);
      break;
    case 3:
      drawApr(ctx);
      break;
    case 4:
      drawMay(ctx);
      break;
    case 5:
      drawJun(ctx);
      break;
    case 6:
      drawJul(ctx);
      break;
    case 7:
      drawAug(ctx);
      break;
    case 8:
      drawSep(ctx);
      break;
    case 9:
      drawOct(ctx);
      break;
    case 10:
      drawNov(ctx);
      break;
    case 11:
      drawDec(ctx);
      break;
  }

  ctx.restore();
}

function drawRotatedEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  deg: number,
  fill: string,
  alpha = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  rotDeg: number,
  fill: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55);
  ctx.bezierCurveTo(-s * 1.05, -s * 0.05, -s * 0.65, -s * 0.95, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.65, -s * 0.95, s * 1.05, -s * 0.05, 0, s * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawJan(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createRadialGradient(350, 375, 40, 500, 550, 1100);
  grad.addColorStop(0, '#FDF2F4');
  grad.addColorStop(0.55, '#F7DADF');
  grad.addColorStop(1, '#F1C6CE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1500);

  drawRotatedEllipse(ctx, 140, 110, 220, 150, 0, '#F3CBD3', 0.45);
  drawRotatedEllipse(ctx, 320, 240, 260, 180, 0, '#FBECEF', 0.55);
  drawRotatedEllipse(ctx, 80, 700, 140, 300, 0, '#F2C8D1', 0.45);
  drawRotatedEllipse(ctx, 920, 1360, 180, 220, 0, '#F0C2CC', 0.5);

  ctx.save();
  ctx.translate(720, 175);
  drawRotatedEllipse(ctx, -190, 40, 175, 125, -24, '#E394A7', 0.62);
  drawRotatedEllipse(ctx, -85, -165, 145, 175, -18, '#E79EB0', 0.58);
  drawRotatedEllipse(ctx, 155, -115, 165, 140, 24, '#DF8CA0', 0.6);
  drawRotatedEllipse(ctx, 185, 95, 170, 125, 14, '#E697AA', 0.58);
  drawRotatedEllipse(ctx, 10, 205, 145, 160, 6, '#DF899D', 0.62);

  drawRotatedEllipse(ctx, -140, 30, 110, 70, -22, '#D97C93', 0.32);
  drawRotatedEllipse(ctx, 120, 70, 115, 70, 16, '#D97C93', 0.32);
  drawRotatedEllipse(ctx, 5, 145, 90, 110, 0, '#D5738B', 0.35);

  const stGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 105);
  stGrad.addColorStop(0, '#FFF5AD');
  stGrad.addColorStop(0.65, 'rgba(248, 220, 120, 0.9)');
  stGrad.addColorStop(1, 'rgba(243, 184, 196, 0)');
  ctx.fillStyle = stGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.fill();

  const dots = [
    [-28, -22, 16],
    [24, -26, 14],
    [34, 18, 17],
    [-18, 28, 15],
    [4, -4, 22],
    [-42, 8, 12],
    [10, 38, 13],
  ];
  dots.forEach(([x, y, r]) => {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#F9E58B';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawFeb(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(0, 0, 0, 1500);
  grad.addColorStop(0, '#FADDD8');
  grad.addColorStop(0.4, '#FDEAE6');
  grad.addColorStop(1, '#FADCD7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1500);

  ctx.save();
  ctx.strokeStyle = '#8C997B';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const vines: [number, number, number, number, number, number][] = [
    [110, 0, 130, 160, 75, 260],
    [240, 0, 220, 210, 155, 340],
    [380, 0, 345, 140, 315, 245],
    [520, 0, 545, 190, 500, 375],
    [650, 0, 670, 165, 620, 270],
    [790, 0, 825, 140, 795, 255],
    [910, 0, 930, 175, 845, 395],
    [230, 120, 290, 195, 360, 225],
    [655, 95, 720, 150, 755, 210],
  ];
  vines.forEach(([x1, y1, cx, cy, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  [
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
  ].forEach(([x, y, rot]) => drawRotatedEllipse(ctx, x, y, 22, 8, rot, '#A4B08F', 0.72));

  [
    [155, 310, 1.05],
    [330, 270, 0.85],
    [505, 360, 1.15],
    [625, 265, 0.95],
    [840, 395, 1.0],
    [930, 210, 0.8],
  ].forEach(([cx, cy, s]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    drawRotatedEllipse(ctx, -18, 12, 22, 34, 20, '#F39BB3', 0.78);
    drawRotatedEllipse(ctx, 18, 14, 22, 34, -20, '#F7B3C6', 0.78);
    drawRotatedEllipse(ctx, 0, 20, 20, 38, 0, '#E65D82', 0.75);
    ctx.restore();
  });

  const hearts: [number, number, number, string][] = [
    [90, 165, 24, '#C81D4E'],
    [410, 125, 22, '#DF3563'],
    [570, 88, 28, '#B81442'],
    [795, 175, 30, '#D12453'],
    [185, 95, 16, '#E87393'],
    [460, 210, 18, '#F097AE'],
    [705, 225, 16, '#C81D4E'],
  ];
  hearts.forEach(([x, y, sz, col]) => drawHeart(ctx, x, y, sz, 0, col, 0.88));
}

function drawMar(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#F8BACB';
  ctx.fillRect(0, 0, 1000, 1500);

  ctx.fillStyle = '#FBE4EB';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(290, 0);
  ctx.bezierCurveTo(315, 240, 495, 365, 535, 585);
  ctx.bezierCurveTo(575, 820, 390, 1120, 470, 1500);
  ctx.lineTo(0, 1500);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = '#F9CEDB';
  ctx.beginPath();
  ctx.moveTo(160, 0);
  ctx.lineTo(535, 0);
  ctx.bezierCurveTo(570, 250, 745, 430, 720, 715);
  ctx.bezierCurveTo(695, 1020, 560, 1240, 665, 1500);
  ctx.lineTo(340, 1500);
  ctx.bezierCurveTo(260, 1160, 455, 830, 395, 530);
  ctx.bezierCurveTo(340, 270, 175, 180, 160, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#F6AEC2';
  ctx.beginPath();
  ctx.moveTo(620, 0);
  ctx.lineTo(1000, 0);
  ctx.lineTo(1000, 1500);
  ctx.lineTo(790, 1500);
  ctx.bezierCurveTo(740, 1220, 880, 940, 835, 620);
  ctx.bezierCurveTo(795, 340, 620, 220, 620, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawApr(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FCE5EC';
  ctx.fillRect(0, 0, 1000, 1500);
  const hearts: [number, number, number, number, string, number][] = [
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
  ];
  hearts.forEach(([cx, cy, sz, rot, col, op]) => drawHeart(ctx, cx, cy, sz, rot, col, op));
}

function drawMay(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(0, 0, 1000, 1500);
  grad.addColorStop(0, '#FBE0E6');
  grad.addColorStop(0.5, '#F5BAC8');
  grad.addColorStop(1, '#FBE5E9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1500);

  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = '#FBECEF';
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.bezierCurveTo(210, 260, 540, 245, 760, 40);
  ctx.bezierCurveTo(890, -40, 960, 40, 1000, 120);
  ctx.lineTo(1000, 480);
  ctx.bezierCurveTo(800, 320, 480, 410, 260, 270);
  ctx.bezierCurveTo(120, 185, 40, 210, 0, 260);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#E8C27A';
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(60, 155);
  ctx.bezierCurveTo(280, 295, 560, 260, 810, 45);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(630, 330);
  ctx.bezierCurveTo(740, 180, 900, 175, 1000, 280);
  ctx.stroke();
  ctx.restore();

  [
    [895, 275, 5],
    [855, 315, 3.5],
    [940, 355, 4],
    [150, 175, 3.5],
    [420, 235, 3],
    [580, 195, 4],
  ].forEach(([cx, cy, r]) => {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#FFF2C6';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawJun(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FDF3F5';
  ctx.fillRect(0, 0, 1000, 1500);
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#F9E5EA';
  [0, 166, 333, 500, 666, 833].forEach((x) => ctx.fillRect(x, 0, 83, 1500));
  ctx.restore();

  [
    [172, 42],
    [788, 42],
    [485, 145],
    [182, 410],
    [788, 410],
    [485, 1340],
    [182, 1440],
    [788, 1440],
  ].forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    drawRotatedEllipse(ctx, -16, 34, 22, 9, 35, '#7EA368', 1);
    drawRotatedEllipse(ctx, 16, 34, 22, 9, -35, '#7EA368', 1);
    ctx.fillStyle = '#6E9458';
    ctx.fillRect(-3, 18, 6, 28);
    ctx.fillStyle = '#EBA1B4';
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.bezierCurveTo(-30, 22, 30, 22, 28, -8);
    ctx.bezierCurveTo(22, -28, 10, -16, 0, -28);
    ctx.bezierCurveTo(-10, -16, -22, -28, -28, -8);
    ctx.fill();
    ctx.restore();
  });
}

function drawJul(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FBDFDB';
  ctx.fillRect(0, 0, 1000, 1500);

  [
    [345, 75, 22, 1.15],
    [940, 50, -14, 1.1],
    [720, 215, 28, 1.05],
    [95, 380, -10, 1.0],
    [430, 365, 8, 0.95],
    [950, 960, -18, 1.05],
    [45, 1280, -12, 1.05],
    [645, 1435, 18, 1.0],
  ].forEach(([cx, cy, rot, sc]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(sc, sc);
    ctx.strokeStyle = '#99A882';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 35);
    ctx.quadraticCurveTo(-8, 125, -24, 220);
    ctx.stroke();

    ctx.globalAlpha = 0.82;
    ctx.fillStyle = '#A9B892';
    ctx.beginPath();
    ctx.moveTo(-8, 145);
    ctx.quadraticCurveTo(-55, 95, -62, 55);
    ctx.quadraticCurveTo(-25, 90, -6, 135);
    ctx.fill();

    ctx.fillStyle = '#95A57E';
    ctx.beginPath();
    ctx.moveTo(-4, 165);
    ctx.quadraticCurveTo(48, 125, 68, 85);
    ctx.quadraticCurveTo(32, 135, -4, 175);
    ctx.fill();

    drawRotatedEllipse(ctx, -16, -5, 30, 52, -12, '#F3A6BC', 0.85);
    drawRotatedEllipse(ctx, 18, -5, 30, 52, 12, '#F6B8C9', 0.85);
    drawRotatedEllipse(ctx, 0, -12, 28, 54, 0, '#EC8CA8', 0.82);
    ctx.restore();
  });
}

function drawAug(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1000, 1500);
  ctx.save();
  ctx.fillStyle = '#F8C2CE';
  ctx.globalAlpha = 0.52;
  for (let x = 0; x < 1000; x += 160) {
    ctx.fillRect(x, 0, 80, 1500);
  }
  for (let y = 0; y < 1500; y += 160) {
    ctx.fillRect(0, y, 1000, 80);
  }
  ctx.restore();
}

function drawSep(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#D8A7A8';
  ctx.fillRect(0, 0, 1000, 1500);
  [
    [170, 75, 1.0],
    [725, 22, 0.85],
    [308, 280, 0.92],
    [565, 200, 1.0],
    [870, 250, 0.92],
    [675, 425, 0.95],
    [18, 825, 0.85],
    [555, 1465, 0.9],
  ].forEach(([cx, cy, sc]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    [0, 60, 120, 180, 240, 300].forEach((deg) => {
      ctx.save();
      ctx.rotate((deg * Math.PI) / 180);
      drawRotatedEllipse(ctx, 0, -19, 10, 16, 0, '#FFFFFF', 0.96);
      ctx.restore();
    });
    ctx.fillStyle = '#E8CFB1';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawOct(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FAF4F5';
  ctx.fillRect(0, 0, 1000, 1500);
  [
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
  ].forEach(([cx, cy, sc, rot]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(sc, sc);
    drawRotatedEllipse(ctx, 0, 0, 34, 26, 0, '#F9CDD6', 0.6);
    ctx.strokeStyle = '#F0AAB9';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-38, -8);
    ctx.bezierCurveTo(-42, -32, -10, -42, 18, -34);
    ctx.bezierCurveTo(38, -28, 46, -5, 36, 16);
    ctx.bezierCurveTo(28, 32, -8, 38, -28, 24);
    ctx.stroke();
    ctx.restore();
  });
}

function drawNov(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FCE0E8';
  ctx.fillRect(0, 0, 1000, 1500);
  const bands = [
    { y0: -40, y1: 340, h: 130, col: '#F7BACB' },
    { y0: 190, y1: 560, h: 150, col: '#FAD0DC' },
    { y0: 880, y1: 1240, h: 150, col: '#FAD0DC' },
    { y0: 1210, y1: 1520, h: 130, col: '#F7BACB' },
  ];
  bands.forEach((b) => {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.moveTo(-120, b.y0);
    ctx.quadraticCurveTo(280, b.y0 + 210, 1120, b.y1);
    ctx.lineTo(1120, b.y1 + b.h);
    ctx.quadraticCurveTo(280, b.y0 + 210 + b.h, -120, b.y0 + b.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

function drawDec(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FCEBEE';
  ctx.fillRect(0, 0, 1000, 1500);
  const blossoms: [number, number, number, string][] = [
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
  ];
  blossoms.forEach(([cx, cy, sc, col]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    [0, 72, 144, 216, 288].forEach((deg) => {
      ctx.save();
      ctx.rotate((deg * Math.PI) / 180);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-22, -28, -28, -68, -6, -82);
      ctx.lineTo(0, -70);
      ctx.lineTo(6, -82);
      ctx.bezierCurveTo(28, -68, 22, -28, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#FFF7F9';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF7F9';
    ctx.lineWidth = 2;
    [0, 45, 90, 135, 180, 225, 270, 315].forEach((deg) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos((deg * Math.PI) / 180) * 24, Math.sin((deg * Math.PI) / 180) * 24);
      ctx.stroke();
    });
    ctx.restore();
  });
}
