// Broadcast-grade 1080x1350 (4:5 Vertical Portrait) Canvas 2D poster renderer
// Designed for mobile sharing, WhatsApp Status, Instagram & auction displays
export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

export const HEX_FRAME = {
  cx: 540,
  cy: 610,
  rx: 282,
  ry: 256,
  flatSide: 0.56,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGoldGradient(ctx, x0, y0, x1, y1, bright = false) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (bright) {
    g.addColorStop(0, '#fff3a8');
    g.addColorStop(0.2, '#f9d04b');
    g.addColorStop(0.48, '#e6a518');
    g.addColorStop(0.74, '#ffe378');
    g.addColorStop(1, '#c38108');
  } else {
    g.addColorStop(0, '#ffe885');
    g.addColorStop(0.28, '#f2ba2c');
    g.addColorStop(0.56, '#d18e0d');
    g.addColorStop(0.82, '#f6c849');
    g.addColorStop(1, '#b57606');
  }
  return g;
}

function drawPolygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
}

function getHexPoints(cx, cy, rx, ry, flatSideFactor = 0.54) {
  const topHalf = rx * flatSideFactor;
  return [
    [cx - topHalf, cy - ry],
    [cx + topHalf, cy - ry],
    [cx + rx, cy],
    [cx + topHalf, cy + ry],
    [cx - topHalf, cy + ry],
    [cx - rx, cy],
  ];
}

// ---------- Background & Stadium ----------
function drawStadiumBackground(ctx, W, H, stadiumBgImg) {
  const rand = mulberry32(202609);

  if (stadiumBgImg && stadiumBgImg.complete && stadiumBgImg.naturalWidth > 0) {
    const iw = stadiumBgImg.naturalWidth;
    const ih = stadiumBgImg.naturalHeight;
    const scale = Math.max(W / iw, H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(stadiumBgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    // Rich royal-blue depth vignette for sharp contrast behind text & frame
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.44, 120, W * 0.5, H * 0.5, H * 0.62);
    vig.addColorStop(0, 'rgba(12, 64, 190, 0.08)');
    vig.addColorStop(0.6, 'rgba(3, 18, 58, 0.3)');
    vig.addColorStop(1, 'rgba(1, 8, 28, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Subtle twin upper floodlight flare bursts framing the portrait stadium
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    [
      [92, 430, 1],
      [W - 92, 430, -1],
    ].forEach(([fx, fy, dir]) => {
      const fl = ctx.createRadialGradient(fx, fy, 4, fx + dir * 80, fy + 40, 320);
      fl.addColorStop(0, 'rgba(220, 242, 255, 0.42)');
      fl.addColorStop(0.28, 'rgba(90, 175, 255, 0.16)');
      fl.addColorStop(1, 'rgba(10, 50, 160, 0)');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.arc(fx + dir * 60, fy + 30, 340, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Subtle golden dust bokeh accents in air
    for (let i = 0; i < 42; i++) {
      const x = rand() * W;
      const y = rand() * (H * 0.85);
      const r = 1.2 + rand() * 2.5;
      ctx.fillStyle = `rgba(255, 224, 130, ${0.16 + rand() * 0.38})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Clean procedural fallback while background image loads
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.38, 60, W * 0.5, H * 0.5, H * 0.65);
    bg.addColorStop(0, '#0f47b8');
    bg.addColorStop(0.4, '#072a7a');
    bg.addColorStop(0.75, '#031542');
    bg.addColorStop(1, '#01081c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft dual upper floodlight glows
    [
      [96, 260, 1],
      [W - 96, 260, -1],
    ].forEach(([cx, cy, dir]) => {
      const beam = ctx.createRadialGradient(cx, cy, 10, cx + dir * 160, cy + 90, 420);
      beam.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
      beam.addColorStop(0.2, 'rgba(120, 195, 255, 0.35)');
      beam.addColorStop(1, 'rgba(10, 50, 160, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(cx + dir * 120, cy + 70, 440, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle bokeh sparkles
    for (let i = 0; i < 60; i++) {
      const x = rand() * W;
      const y = rand() * (H * 0.9);
      const r = 1.2 + rand() * 2.8;
      ctx.fillStyle = rand() > 0.45
        ? `rgba(255, 224, 130, ${0.2 + rand() * 0.48})`
        : `rgba(170, 220, 255, ${0.18 + rand() * 0.4})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Metallic gold corner ribbons matching the broadcast reference style
  drawCornerGoldAccents(ctx, W, H, rand);
}

function drawCornerGoldAccents(ctx, W, H, rand) {
  ctx.save();
  const drawGlitterSlash = (points, g0, g1) => {
    drawPolygon(ctx, points);
    ctx.fillStyle = makeGoldGradient(ctx, g0[0], g0[1], g1[0], g1[1], true);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 42; i++) {
      const px = Math.min(g0[0], g1[0]) + rand() * Math.abs(g1[0] - g0[0]);
      const py = Math.min(g0[1], g1[1]) + rand() * Math.abs(g1[1] - g0[1]);
      ctx.fillStyle = rand() > 0.4 ? 'rgba(255,255,220,0.52)' : 'rgba(160,100,0,0.34)';
      ctx.beginPath();
      ctx.arc(px, py, 1 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Top-left gold ribbon
  drawGlitterSlash([[0, 0], [176, 0], [0, 176]], [0, 0], [180, 180]);
  drawPolygon(ctx, [[0, 0], [108, 0], [0, 108]]);
  ctx.fillStyle = '#03133b';
  ctx.fill();
  drawPolygon(ctx, [[0, 0], [60, 0], [0, 60]]);
  ctx.fillStyle = makeGoldGradient(ctx, 0, 0, 64, 64, true);
  ctx.fill();

  // Top-right gold ribbon
  drawGlitterSlash([[W - 176, 0], [W, 0], [W, 176]], [W - 180, 0], [W, 180]);
  drawPolygon(ctx, [[W - 108, 0], [W, 0], [W, 108]]);
  ctx.fillStyle = '#03133b';
  ctx.fill();
  drawPolygon(ctx, [[W - 60, 0], [W, 0], [W, 60]]);
  ctx.fillStyle = makeGoldGradient(ctx, W - 64, 0, W, 64, true);
  ctx.fill();

  // Bottom-left & bottom-right above footer
  const fy = H - 112;
  drawGlitterSlash([[0, fy - 165], [165, fy], [116, fy], [0, fy - 116]], [0, fy - 165], [170, fy]);
  drawGlitterSlash([[0, fy - 92], [92, fy], [0, fy]], [0, fy - 92], [96, fy]);
  drawPolygon(ctx, [[0, fy - 54], [54, fy], [0, fy]]);
  ctx.fillStyle = '#020b26';
  ctx.fill();

  drawGlitterSlash([[W, fy - 165], [W - 165, fy], [W - 116, fy], [W, fy - 116]], [W - 170, fy - 165], [W, fy]);
  drawGlitterSlash([[W, fy - 92], [W - 92, fy], [W, fy]], [W - 96, fy - 92], [W, fy]);
  drawPolygon(ctx, [[W, fy - 54], [W - 54, fy], [W, fy]]);
  ctx.fillStyle = '#020b26';
  ctx.fill();

  ctx.restore();
}

// ---------- Dual Header Logos: MPL Logo (Left) | UASC Club Logo (Right) ----------
function drawDualHeaderLogos(ctx, mplLogoImg, clubLogoImg, W) {
  const cy = 96;
  const r = 68;
  const leftCx = W / 2 - 116;  // 424
  const rightCx = W / 2 + 116; // 656

  // Left: Official MPL logo on crisp white medallion with gold border
  drawBadgeLogo(ctx, mplLogoImg, leftCx, cy, r, '#ffffff', 0.84, 'MPL');

  // Center subtle vertical gold divider
  ctx.save();
  const divGrad = makeGoldGradient(ctx, W / 2, cy - 46, W / 2, cy + 46, true);
  ctx.fillStyle = divGrad;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(W / 2 - 2, cy - 46, 4, 92);
  ctx.restore();

  // Right: UASC Club logo on black medallion with gold border
  drawBadgeLogo(ctx, clubLogoImg, rightCx, cy, r, '#000000', 1.0, 'UASC');
}

function drawBadgeLogo(ctx, img, cx, cy, radius, bgColor, innerScale = 1, fallbackText = '') {
  ctx.save();

  // Golden radial halo behind badge
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.48);
  halo.addColorStop(0, 'rgba(248, 200, 62, 0.45)');
  halo.addColorStop(0.55, 'rgba(248, 190, 40, 0.14)');
  halo.addColorStop(1, 'rgba(248, 190, 40, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Outer metallic gold rim with shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
  ctx.fillStyle = makeGoldGradient(ctx, cx - radius, cy - radius, cx + radius, cy + radius, true);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Inner circle backing
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    const drawR = radius * innerScale;
    ctx.drawImage(img, cx - drawR, cy - drawR, drawR * 2, drawR * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = bgColor === '#ffffff' ? '#041236' : '#f2be2e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px "Montserrat", sans-serif';
    ctx.fillText(fallbackText, cx, cy);
  }

  ctx.restore();
}

// ---------- Header Gold Banner ----------
function drawHeaderBanner(ctx, W) {
  ctx.save();
  const cx = W / 2;

  // Main slanted metallic gold trapezoid (compact to give max space to player photo!)
  const mainPoly = [
    [136, 182],
    [972, 182],
    [944, 290],
    [108, 290],
  ];

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  drawPolygon(ctx, mainPoly);
  ctx.fillStyle = makeGoldGradient(ctx, 110, 182, 970, 290, true);
  ctx.fill();
  ctx.restore();

  // Sheen overlay
  ctx.save();
  drawPolygon(ctx, mainPoly);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 182, 0, 250);
  sheen.addColorStop(0, 'rgba(255, 255, 232, 0.5)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 200, 0.08)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(100, 182, 880, 68);
  ctx.restore();

  drawPolygon(ctx, mainPoly);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(116, 68, 0, 0.62)';
  ctx.stroke();

  // Gold title lines
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#041236';

  ctx.font = 'italic 900 54px "Barlow Condensed", Impact, sans-serif';
  ctx.fillText('MANHAPPETTY', cx + 4, 214);

  ctx.font = 'italic 900 58px "Barlow Condensed", Impact, sans-serif';
  ctx.fillText('PREMIER LEAGUE', cx - 2, 262);

  // Sub-banner: PLAYER AUCTION flanked by triple slanted gold bars
  const subPoly = [
    [328, 298],
    [768, 298],
    [752, 342],
    [312, 342],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  drawPolygon(ctx, subPoly);
  ctx.fillStyle = makeGoldGradient(ctx, 312, 298, 768, 342, true);
  ctx.fill();
  ctx.restore();

  drawPolygon(ctx, subPoly);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#6e4300';
  ctx.stroke();

  ctx.font = 'italic 900 32px "Barlow Condensed", Impact, sans-serif';
  ctx.fillStyle = '#041236';
  ctx.fillText('PLAYER AUCTION', cx, 321);

  const drawSlashes = (startX, gap) => {
    for (let i = 0; i < 3; i++) {
      const sx = startX + i * gap;
      drawPolygon(ctx, [
        [sx + 13, 298],
        [sx + 23, 298],
        [sx + 7, 342],
        [sx - 3, 342],
      ]);
      ctx.fillStyle = makeGoldGradient(ctx, sx, 298, sx + 18, 342, true);
      ctx.fill();
    }
  };
  drawSlashes(246, 19);
  drawSlashes(772, 19);

  ctx.restore();
}

// ---------- Center Hero Hexagonal Player Photo Frame ----------
function drawPlayerHexFrame(ctx, data, assets) {
  const { cx, cy, rx, ry, flatSide } = HEX_FRAME;
  const outer = getHexPoints(cx, cy, rx, ry, flatSide);
  const mid = getHexPoints(cx, cy, rx - 12, ry - 12, flatSide);
  const inner = getHexPoints(cx, cy, rx - 20, ry - 20, flatSide);

  ctx.save();

  // Ambient glow behind hex frame
  const glow = ctx.createRadialGradient(cx, cy, rx * 0.5, cx, cy, rx * 1.42);
  glow.addColorStop(0, 'rgba(32, 128, 255, 0.36)');
  glow.addColorStop(0.65, 'rgba(244, 190, 45, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, rx * 1.42, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow + outer metallic gold border
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  drawPolygon(ctx, outer);
  ctx.fillStyle = makeGoldGradient(ctx, cx - rx, cy - ry, cx + rx, cy + ry, true);
  ctx.fill();
  ctx.restore();

  drawPolygon(ctx, outer);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(255, 242, 175, 0.85)';
  ctx.stroke();

  // Mid dark bronze bevel edge
  drawPolygon(ctx, mid);
  ctx.fillStyle = '#6f4803';
  ctx.fill();

  // Inner crisp white hairline
  drawPolygon(ctx, getHexPoints(cx, cy, rx - 16, ry - 16, flatSide));
  ctx.fillStyle = '#fff6d4';
  ctx.fill();

  // Clip player photo inside hexagon
  ctx.save();
  drawPolygon(ctx, inner);
  ctx.clip();

  const studioBg = ctx.createRadialGradient(cx, cy - 30, 30, cx, cy, rx * 1.15);
  studioBg.addColorStop(0, '#f8fbff');
  studioBg.addColorStop(0.62, '#e2e9f5');
  studioBg.addColorStop(1, '#b8c5dc');
  ctx.fillStyle = studioBg;
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

  const photoImg = assets?.photoImg;
  if (photoImg && photoImg.complete && photoImg.naturalWidth > 0) {
    const boxW = (rx - 20) * 2;
    const boxH = (ry - 20) * 2;
    const iw = photoImg.naturalWidth;
    const ih = photoImg.naturalHeight;
    const coverScale = Math.max(boxW / iw, boxH / ih);
    const zoom = data.photoZoom || 1;
    const drawW = iw * coverScale * zoom;
    const drawH = ih * coverScale * zoom;
    const ox = (data.photoX || 0) * (boxW * 0.5);
    const oy = (data.photoY || 0) * (boxH * 0.5);
    const dx = cx - drawW / 2 + ox;
    const dy = cy - drawH * 0.42 + oy;
    ctx.drawImage(photoImg, dx, dy, drawW, drawH);
  } else {
    drawEmptyPlayerSilhouette(ctx, cx, cy, ry - 20);
  }

  // Subtle bottom frame vignette
  const shade = ctx.createLinearGradient(0, cy + ry * 0.45, 0, cy + ry);
  shade.addColorStop(0, 'rgba(3, 18, 56, 0)');
  shade.addColorStop(1, 'rgba(3, 18, 56, 0.24)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - rx, cy + ry * 0.45, rx * 2, ry * 0.6);

  ctx.restore();

  // Top edge metallic glint
  ctx.beginPath();
  ctx.moveTo(outer[0][0] + 5, outer[0][1] + 2);
  ctx.lineTo(outer[1][0] - 5, outer[1][1] + 2);
  ctx.strokeStyle = 'rgba(255,255,235,0.92)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.restore();
}

function drawEmptyPlayerSilhouette(ctx, cx, cy, ry) {
  ctx.save();
  ctx.translate(cx, cy + 8);

  ctx.strokeStyle = 'rgba(10, 42, 114, 0.08)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -14, 125, 0, Math.PI * 2);
  ctx.stroke();

  const silGrad = ctx.createLinearGradient(0, -140, 0, ry);
  silGrad.addColorStop(0, '#4d6ea8');
  silGrad.addColorStop(1, '#1c3568');
  ctx.fillStyle = silGrad;

  ctx.beginPath();
  ctx.moveTo(-148, ry);
  ctx.quadraticCurveTo(-136, 70, -66, 40);
  ctx.lineTo(-32, 26);
  ctx.quadraticCurveTo(0, 42, 32, 26);
  ctx.lineTo(66, 40);
  ctx.quadraticCurveTo(136, 70, 148, ry);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(-22, -6, 44, 44);

  ctx.beginPath();
  ctx.ellipse(0, -56, 48, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(242, 190, 46, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-36, 28);
  ctx.lineTo(0, 72);
  ctx.lineTo(36, 28);
  ctx.stroke();

  ctx.restore();
}

// ---------- Mini Football Icon ----------
function drawMiniFootball(ctx, cx, cy, r, lightColor = '#ffffff', darkColor = '#041236') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = lightColor;
  ctx.fill();
  ctx.lineWidth = r * 0.1;
  ctx.strokeStyle = darkColor;
  ctx.stroke();
  ctx.clip();

  ctx.fillStyle = darkColor;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.36;
    const py = Math.sin(a) * r * 0.36;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = darkColor;
  ctx.lineWidth = r * 0.085;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
    ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = darkColor;
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Subtle Background Football Silhouette ----------
function drawFootballSilhouette(ctx, position, cx, cy, scale = 0.72) {
  ctx.save();
  const pos = (position || '').toLowerCase();

  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const halo = ctx.createRadialGradient(0, 0, 14, 0, 0, 195);
  halo.addColorStop(0, 'rgba(84, 178, 255, 0.28)');
  halo.addColorStop(1, 'rgba(10, 40, 140, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 195, 0, Math.PI * 2);
  ctx.fill();

  const bodyFill = ctx.createLinearGradient(-90, -160, 90, 170);
  bodyFill.addColorStop(0, 'rgba(14, 58, 152, 0.52)');
  bodyFill.addColorStop(1, 'rgba(3, 14, 52, 0.65)');
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = 'rgba(145, 214, 255, 0.62)';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (pos.includes('goal') || pos.includes('keeper')) {
    ctx.beginPath();
    ctx.moveTo(-132, -104);
    ctx.quadraticCurveTo(-118, -118, -98, -108);
    ctx.quadraticCurveTo(-68, -76, -38, -58);
    ctx.quadraticCurveTo(-48, -82, -30, -96);
    ctx.quadraticCurveTo(-6, -102, 4, -80);
    ctx.quadraticCurveTo(12, -62, 0, -48);
    ctx.quadraticCurveTo(38, -18, 66, 22);
    ctx.quadraticCurveTo(96, 46, 134, 62);
    ctx.quadraticCurveTo(148, 72, 136, 90);
    ctx.quadraticCurveTo(100, 82, 62, 56);
    ctx.quadraticCurveTo(88, 96, 114, 134);
    ctx.quadraticCurveTo(118, 152, 98, 156);
    ctx.quadraticCurveTo(72, 128, 38, 86);
    ctx.quadraticCurveTo(14, 62, -10, 44);
    ctx.quadraticCurveTo(-36, 24, -64, -4);
    ctx.quadraticCurveTo(-84, -36, -112, -74);
    ctx.quadraticCurveTo(-138, -84, -132, -104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawMiniFootball(ctx, -142, -126, 22, 'rgba(210, 240, 255, 0.86)', 'rgba(8, 30, 92, 0.9)');
  } else {
    ctx.beginPath();
    ctx.moveTo(4, -172);
    ctx.quadraticCurveTo(30, -170, 32, -144);
    ctx.quadraticCurveTo(32, -120, 18, -112);
    ctx.quadraticCurveTo(38, -106, 56, -86);
    ctx.lineTo(94, -112);
    ctx.quadraticCurveTo(106, -118, 108, -104);
    ctx.lineTo(66, -64);
    ctx.quadraticCurveTo(50, -52, 34, -64);
    ctx.quadraticCurveTo(28, -28, 34, 8);
    ctx.quadraticCurveTo(68, 36, 98, 66);
    ctx.quadraticCurveTo(108, 78, 96, 96);
    ctx.lineTo(66, 134);
    ctx.quadraticCurveTo(58, 148, 38, 142);
    ctx.quadraticCurveTo(36, 128, 48, 118);
    ctx.lineTo(68, 86);
    ctx.quadraticCurveTo(38, 60, 16, 46);
    ctx.quadraticCurveTo(0, 42, -10, 50);
    ctx.quadraticCurveTo(-24, 96, -34, 142);
    ctx.lineTo(-42, 178);
    ctx.quadraticCurveTo(-44, 194, -72, 194);
    ctx.quadraticCurveTo(-80, 182, -64, 172);
    ctx.lineTo(-56, 118);
    ctx.quadraticCurveTo(-50, 74, -44, 34);
    ctx.quadraticCurveTo(-46, 0, -34, -46);
    ctx.quadraticCurveTo(-60, -48, -86, -24);
    ctx.quadraticCurveTo(-98, -14, -104, -26);
    ctx.quadraticCurveTo(-84, -62, -46, -86);
    ctx.quadraticCurveTo(-28, -106, -12, -112);
    ctx.quadraticCurveTo(-26, -124, -24, -148);
    ctx.quadraticCurveTo(-20, -172, 4, -172);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawMiniFootball(ctx, 12, 166, 22, 'rgba(210, 240, 255, 0.86)', 'rgba(8, 30, 92, 0.9)');
  }

  ctx.restore();
}

// ---------- Player Name Banner (Centered Full-Width) ----------
function drawNameBanner(ctx, nameText, W) {
  const display = (nameText || 'PLAYER NAME').trim().toUpperCase();
  const yTop = 882;
  const yBot = 968;
  const xLeft = 128;
  const xRight = W - 102;

  ctx.save();

  // Outer gold beveled frame
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  drawPolygon(ctx, [
    [xLeft, yTop],
    [xRight, yTop],
    [xRight - 34, yBot],
    [xLeft - 34, yBot],
  ]);
  ctx.fillStyle = makeGoldGradient(ctx, xLeft - 34, yTop, xRight, yBot, true);
  ctx.fill();
  ctx.restore();

  // Dark navy inner plate
  drawPolygon(ctx, [
    [xLeft + 8, yTop + 8],
    [xRight - 10, yTop + 8],
    [xRight - 40, yBot - 8],
    [xLeft - 24, yBot - 8],
  ]);
  const plateGrad = ctx.createLinearGradient(xLeft, yTop, xRight, yBot);
  plateGrad.addColorStop(0, '#020e30');
  plateGrad.addColorStop(0.5, '#08276e');
  plateGrad.addColorStop(1, '#020e30');
  ctx.fillStyle = plateGrad;
  ctx.fill();

  // Flanking double gold accent bars (left & right)
  for (let i = 0; i < 2; i++) {
    const lx = xLeft - 38 - i * 24;
    drawPolygon(ctx, [
      [lx + 18, yTop],
      [lx + 30, yTop],
      [lx - 4, yBot],
      [lx - 16, yBot],
    ]);
    ctx.fillStyle = makeGoldGradient(ctx, lx, yTop, lx + 20, yBot, true);
    ctx.fill();

    const rx = xRight + 6 + i * 24;
    drawPolygon(ctx, [
      [rx + 18, yTop],
      [rx + 30, yTop],
      [rx - 4, yBot],
      [rx - 16, yBot],
    ]);
    ctx.fillStyle = makeGoldGradient(ctx, rx, yTop, rx + 20, yBot, true);
    ctx.fill();
  }

  // Auto-sizing player name text
  const maxWidth = xRight - xLeft - 72;
  let fontSize = 78;
  ctx.font = `italic 900 ${fontSize}px "Barlow Condensed", Impact, sans-serif`;
  while (ctx.measureText(display).width > maxWidth && fontSize > 38) {
    fontSize -= 2;
    ctx.font = `italic 900 ${fontSize}px "Barlow Condensed", Impact, sans-serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textCx = (xLeft + xRight - 34) / 2;
  const textCy = (yTop + yBot) / 2 + 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillText(display, textCx + 3, textCy + 5);

  const nameGrad = ctx.createLinearGradient(0, yTop + 14, 0, yBot - 14);
  nameGrad.addColorStop(0, '#ffffff');
  nameGrad.addColorStop(0.75, '#f0f5ff');
  nameGrad.addColorStop(1, '#cfdcf5');
  ctx.fillStyle = nameGrad;
  ctx.fillText(display, textCx, textCy);

  ctx.restore();
}

// ---------- Centered Stat Row (AGE & POSITION — NO CATEGORY) ----------
function drawStatRow(ctx, cy, iconType, label, value, W) {
  const rowWidth = 656;
  const badgeRx = 52;
  const badgeRy = 38;
  const badgeCx = W / 2 - rowWidth / 2 + 20;
  const pillLeft = badgeCx + 8;
  const pillRight = badgeCx + rowWidth - 18;
  const pillHalfH = 31;

  ctx.save();

  const pillPoly = [
    [pillLeft, cy - pillHalfH],
    [pillRight, cy - pillHalfH],
    [pillRight - 26, cy + pillHalfH],
    [pillLeft, cy + pillHalfH],
  ];

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  drawPolygon(ctx, pillPoly);
  const silverGrad = ctx.createLinearGradient(0, cy - pillHalfH, 0, cy + pillHalfH);
  silverGrad.addColorStop(0, '#ffffff');
  silverGrad.addColorStop(0.45, '#f2f5fa');
  silverGrad.addColorStop(1, '#ccd4e3');
  ctx.fillStyle = silverGrad;
  ctx.fill();
  ctx.restore();

  drawPolygon(ctx, pillPoly);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(200, 150, 20, 0.35)';
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const labelX = badgeCx + 72;
  ctx.font = 'italic 800 35px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#071b4a';
  ctx.fillText(label, labelX, cy + 2);

  const colonX = labelX + 148;
  ctx.fillText(':', colonX, cy + 1);

  const valX = colonX + 26;
  const valStr = String(value || '—').toUpperCase();
  const maxValW = pillRight - 34 - valX;
  let valFont = 42;
  ctx.font = `italic 900 ${valFont}px "Barlow Condensed", Impact, sans-serif`;
  while (ctx.measureText(valStr).width > maxValW && valFont > 24) {
    valFont -= 2;
    ctx.font = `italic 900 ${valFont}px "Barlow Condensed", Impact, sans-serif`;
  }
  ctx.fillStyle = '#020e30';
  ctx.fillText(valStr, valX, cy + 2);

  // Gold Hexagon Badge
  const hexOuter = getHexPoints(badgeCx, cy, badgeRx, badgeRy, 0.56);
  const hexInner = getHexPoints(badgeCx, cy, badgeRx - 7, badgeRy - 6, 0.56);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  drawPolygon(ctx, hexOuter);
  ctx.fillStyle = makeGoldGradient(ctx, badgeCx - badgeRx, cy - badgeRy, badgeCx + badgeRx, cy + badgeRy, true);
  ctx.fill();
  ctx.restore();

  drawPolygon(ctx, hexInner);
  const hexBg = ctx.createLinearGradient(0, cy - badgeRy, 0, cy + badgeRy);
  hexBg.addColorStop(0, '#072466');
  hexBg.addColorStop(1, '#020c2b');
  ctx.fillStyle = hexBg;
  ctx.fill();

  if (iconType === 'calendar') {
    drawCalendarIcon(ctx, badgeCx, cy);
  } else {
    drawMiniFootball(ctx, badgeCx, cy, 19, '#ffd55a', '#041236');
  }

  ctx.restore();
}

function drawCalendarIcon(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy + 2);
  ctx.fillStyle = makeGoldGradient(ctx, -16, -16, 16, 16, true);
  ctx.strokeStyle = makeGoldGradient(ctx, -16, -16, 16, 16, true);
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(-16, -13, 32, 28, 5);
  ctx.stroke();
  ctx.fillRect(-16, -13, 32, 9);
  ctx.fillRect(-10, -18, 4, 8);
  ctx.fillRect(6, -18, 4, 8);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillRect(-10 + c * 8, 0 + r * 6.5, 4.5, 3.8);
    }
  }
  ctx.restore();
}

// ---------- Gold Base Price Banner ----------
function drawBasePriceBanner(ctx, basePriceText, cy, W) {
  const cx = W / 2;
  const halfWTop = 318;
  const halfWBot = 338;
  const halfH = 40;
  const poly = [
    [cx - halfWTop, cy - halfH],
    [cx + halfWTop, cy - halfH],
    [cx + halfWBot, cy + halfH - 14],
    [cx + halfWTop, cy + halfH],
    [cx - halfWTop, cy + halfH],
    [cx - halfWBot, cy + halfH - 14],
  ];

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  drawPolygon(ctx, poly);
  ctx.fillStyle = makeGoldGradient(ctx, cx - halfWTop, cy - halfH, cx + halfWTop, cy + halfH, true);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawPolygon(ctx, poly);
  ctx.clip();
  const s = ctx.createLinearGradient(0, cy - halfH, 0, cy + halfH);
  s.addColorStop(0, 'rgba(255,255,230,0.48)');
  s.addColorStop(0.5, 'rgba(255,255,220,0.06)');
  s.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = s;
  ctx.fillRect(cx - halfWBot, cy - halfH, halfWBot * 2, halfH * 2);
  ctx.restore();

  drawPolygon(ctx, poly);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(110, 68, 0, 0.65)';
  ctx.stroke();

  const text = `BASE PRICE: ${basePriceText}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let fontSize = 52;
  ctx.font = `italic 900 ${fontSize}px "Barlow Condensed", Impact, sans-serif`;
  while (ctx.measureText(text).width > 590 && fontSize > 30) {
    fontSize -= 2;
    ctx.font = `italic 900 ${fontSize}px "Barlow Condensed", Impact, sans-serif`;
  }
  ctx.fillStyle = '#041236';
  ctx.fillText(text, cx, cy + 3);
}

// ---------- Footer ----------
function drawFooter(ctx, W, H) {
  const fy = H - 112;

  ctx.save();
  const footerBg = ctx.createLinearGradient(0, fy, 0, H);
  footerBg.addColorStop(0, '#020b26');
  footerBg.addColorStop(1, '#010513');
  ctx.fillStyle = footerBg;
  ctx.fillRect(0, fy, W, H - fy);

  ctx.fillStyle = makeGoldGradient(ctx, 0, fy, W, fy, true);
  ctx.fillRect(0, fy, W, 5);

  drawPolygon(ctx, [
    [180, H - 11],
    [W - 180, H - 11],
    [W - 160, H],
    [160, H],
  ]);
  ctx.fillStyle = makeGoldGradient(ctx, 180, H - 11, W - 180, H, true);
  ctx.fill();

  ctx.textBaseline = 'middle';
  const prefix = 'Organised by : ';
  const club = 'UDHAYA ARTS AND SPORTS CLUB';

  ctx.font = 'italic 800 30px "Montserrat", sans-serif';
  const pw = ctx.measureText(prefix).width;
  const cw = ctx.measureText(club).width;
  const startX = W / 2 - (pw + cw) / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(prefix, startX, fy + 40);

  ctx.fillStyle = makeGoldGradient(ctx, startX + pw, fy + 20, startX + pw + cw, fy + 60, true);
  ctx.fillText(club, startX + pw, fy + 40);

  ctx.textAlign = 'center';
  ctx.font = 'italic 700 18px "Montserrat", sans-serif';
  ctx.fillStyle = '#dce8ff';
  ctx.fillText('MPL - MANHAPPETTY PREMIER LEAGUE  •  PLAYER AUCTION', W / 2, fy + 76);

  ctx.restore();
}

// ---------- Main Render Entry Point ----------
export function renderPoster(canvas, data, assets) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;

  // 1. Vertical Night Stadium Background + Gold Corner Ribbons
  drawStadiumBackground(ctx, POSTER_WIDTH, POSTER_HEIGHT, assets?.stadiumBgImg);

  // 2. Subtle Glowing Football Silhouette tucked to the right of the enlarged hero frame
  drawFootballSilhouette(ctx, data.position, 962, 628, 0.56);

  // 3. Top Header: Official MPL Logo & UASC Club Logo + Gold Title Banner
  drawDualHeaderLogos(ctx, assets?.mplLogoImg, assets?.logoImg, POSTER_WIDTH);
  drawHeaderBanner(ctx, POSTER_WIDTH);

  // 4. Center Hero Hexagonal Player Photo Frame (enlarged for clear face visibility)
  drawPlayerHexFrame(ctx, data, assets);

  // 5. Player Name Plate
  drawNameBanner(ctx, data.name, POSTER_WIDTH);

  // 6. Stat Rows (AGE & POSITION) + Fixed Base Price ₹10
  drawStatRow(ctx, 1018, 'calendar', 'AGE', data.age || '--', POSTER_WIDTH);
  drawStatRow(ctx, 1096, 'football', 'POSITION', data.position || 'Forward', POSTER_WIDTH);
  drawBasePriceBanner(ctx, '₹10', 1178, POSTER_WIDTH);

  // 7. Footer
  drawFooter(ctx, POSTER_WIDTH, POSTER_HEIGHT);
}

// Exports a crisp, compact high-quality JPEG data URL (~180–350 KB even with a photo!)
// Why JPEG instead of PNG data URL?
// 1. Mobile Chrome blocks `<a download href="data:image/png;base64,...">` when it exceeds ~2 MB
//    (which easily happens on a 1080x1350 PNG containing a real camera photo).
// 2. Data URLs avoid Chrome's "insecure blob:http://..." warning when opened via LAN IP.
export async function exportPosterDataUrl(data, assets, maxChars = 1_600_000) {
  await document.fonts.ready;
  const offscreen = document.createElement('canvas');
  renderPoster(offscreen, data, assets);

  let quality = 0.92;
  let dataUrl = offscreen.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxChars && quality > 0.65) {
    quality -= 0.06;
    dataUrl = offscreen.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

export async function exportPosterBlob(data, assets) {
  await document.fonts.ready;
  const offscreen = document.createElement('canvas');
  renderPoster(offscreen, data, assets);
  return new Promise((resolve) => {
    offscreen.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
  });
}
