import {
  SceneCameraAngle,
  SceneEnvironmentId,
  SceneLightingMood,
} from '../data/studioModels';
import { extractProductCutoutFromElement } from './productCutoutEngine';
import {
  renderBrandStageCard,
  renderCutoutProductOnStage,
  renderRealisticSceneBackground,
} from './sceneBackgroundRenderer';

export interface PreparedSceneVisuals {
  background: HTMLCanvasElement;
  foreground: HTMLCanvasElement | null;
  productCutout: HTMLCanvasElement | null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapAndDrawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  centerX: number,
  centerY: number,
  lineHeight: number,
  maxLines = 3
) {
  const clean = text.trim();
  if (!clean) return;

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth || !currentLine) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      if (lines.length === maxLines - 1) {
        // Put remaining words onto final line so maxWidth scaling preserves full info
        currentLine = words.slice(i).join(' ');
        break;
      }
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  const clampedLines = lines.slice(0, maxLines);
  const totalHeight = clampedLines.length * lineHeight;
  let startY = centerY - totalHeight / 2 + lineHeight / 2;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  for (const line of clampedLines) {
    ctx.fillText(line, centerX, startY, maxWidth);
    startY += lineHeight;
  }
  ctx.restore();
}

export function prepareSceneVisuals(
  source: HTMLImageElement | null,
  width: number,
  height: number,
  cutoutEnabled = true,
  cutoutSensitivity = 0.5
): PreparedSceneVisuals {
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = width;
  bgCanvas.height = height;
  const bgCtx = bgCanvas.getContext('2d')!;

  if (!source) {
    const grad = bgCtx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0E1422');
    grad.addColorStop(0.5, '#17253B');
    grad.addColorStop(1, '#0A0F1C');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, width, height);
    return { background: bgCanvas, foreground: null, productCutout: null };
  }

  const srcW = source.naturalWidth || source.width;
  const srcH = source.naturalHeight || source.height;
  if (!srcW || !srcH) {
    const grad = bgCtx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0E1422');
    grad.addColorStop(0.5, '#17253B');
    grad.addColorStop(1, '#0A0F1C');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, width, height);
    return { background: bgCanvas, foreground: null, productCutout: null };
  }
  const bgRatio = Math.max(width / srcW, height / srcH);
  const scaledW = Math.max(width, Math.round(srcW * bgRatio));
  const scaledH = Math.max(height, Math.round(srcH * bgRatio));
  const offsetX = Math.round((width - scaledW) / 2);
  const offsetY = Math.round((height - scaledH) / 2);

  bgCtx.save();
  bgCtx.filter = 'blur(26px)';
  bgCtx.drawImage(source, offsetX - 24, offsetY - 24, scaledW + 48, scaledH + 48);
  bgCtx.restore();

  bgCtx.fillStyle = 'rgba(8, 12, 22, 0.43)';
  bgCtx.fillRect(0, 0, width, height);

  const fgMaxW = width * 0.88;
  const fgMaxH = height * 0.54;
  const fgRatio = Math.min(fgMaxW / srcW, fgMaxH / srcH);
  const fgW = Math.max(1, Math.round(srcW * fgRatio));
  const fgH = Math.max(1, Math.round(srcH * fgRatio));

  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = fgW;
  fgCanvas.height = fgH;
  const fgCtx = fgCanvas.getContext('2d')!;
  fgCtx.drawImage(source, 0, 0, fgW, fgH);

  const productCutout = cutoutEnabled
    ? extractProductCutoutFromElement(source, cutoutSensitivity, 760)
    : null;

  return { background: bgCanvas, foreground: fgCanvas, productCutout };
}

export function buildStaticOverlay(params: {
  width: number;
  height: number;
  caption: string;
  badgeText: string;
  storeName: string;
  phone: string;
  address: string;
  layoutMode: number;
}): HTMLCanvasElement {
  const { width, height, caption, badgeText, storeName, phone, address, layoutMode } = params;
  const overlay = document.createElement('canvas');
  overlay.width = width;
  overlay.height = height;
  const ctx = overlay.getContext('2d')!;
  const mode = ((layoutMode % 10) + 10) % 10;

  // Top atmospheric vignette
  const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.22);
  topGrad.addColorStop(0, 'rgba(7, 11, 20, 0.84)');
  topGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, height * 0.22);

  // Bottom atmospheric vignette
  const botGrad = ctx.createLinearGradient(0, height * 0.66, 0, height);
  botGrad.addColorStop(0, 'rgba(7, 11, 20, 0)');
  botGrad.addColorStop(1, 'rgba(7, 11, 20, 0.92)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, height * 0.66, width, height * 0.34);

  const accentColors = [
    '#F59E0B',
    '#FB7185',
    '#FBBF24',
    '#38BDF8',
    '#34D399',
    '#F43F5E',
    '#2DD4BF',
    '#EAB308',
    '#A78BFA',
    '#FBBF24',
  ];
  const accentColor = accentColors[mode];

  // Design 9: VIP Royal Double Outer Frame
  if (mode === 9) {
    ctx.save();
    drawRoundedRectPath(ctx, 18, 18, width - 36, height - 36, 32);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  const hasStoreName = Boolean(storeName.trim());
  const topBoxX = mode === 8 ? 28 : 44;
  const topBoxY = height * 0.042;
  const topBoxW = mode === 8 ? width - 56 : width - 88;
  const topBoxH = height * 0.07;

  if (hasStoreName) {
    const headerRadius = mode === 2 || mode === 7 ? 16 : mode === 6 ? 24 : 36;

    ctx.fillStyle =
      mode === 6
        ? 'rgba(255, 255, 255, 0.12)'
        : mode === 7 || mode === 9
          ? 'rgba(10, 14, 24, 0.92)'
          : mode === 0 || mode === 3
            ? 'rgba(15, 23, 42, 0.78)'
            : mode === 5
              ? 'rgba(10, 14, 24, 0.90)'
              : 'rgba(17, 24, 39, 0.73)';
    drawRoundedRectPath(ctx, topBoxX, topBoxY, topBoxW, topBoxH, headerRadius);
    ctx.fill();

    ctx.strokeStyle = mode === 6 ? 'rgba(255, 255, 255, 0.38)' : accentColor;
    ctx.lineWidth = mode === 0 || mode === 3 || mode === 9 ? 3.2 : 2;
    ctx.stroke();

    if (mode === 8) {
      ctx.fillStyle = accentColor;
      ctx.fillRect(topBoxX + topBoxW - 14, topBoxY + 14, 6, topBoxH - 28);
    }

    ctx.font = 'bold 30px Cairo, sans-serif';
    ctx.fillStyle = mode === 5 || mode === 6 ? '#FFFFFF' : '#FFD859';
    wrapAndDrawCenteredText(ctx, storeName, width - 120, width / 2, topBoxY + topBoxH / 2, 34, 2);
  }

  // Badge Pill
  if (badgeText.trim()) {
    ctx.font = 'bold 20px Cairo, sans-serif';
    const measuredW = ctx.measureText(badgeText.trim()).width + 46;
    const badgeW = Math.min(width * 0.65, Math.max(140, measuredW));
    const badgeH = 42;
    const badgeX = (width - badgeW) / 2;
    const badgeY = hasStoreName ? topBoxY + topBoxH + 12 : topBoxY + 8;

    drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, mode === 7 ? 10 : 21);
    if (mode === 1 || mode === 3 || mode === 5 || mode === 7) {
      ctx.fillStyle = accentColor;
      ctx.fill();
      ctx.fillStyle = '#070B14';
    } else {
      ctx.fillStyle = mode === 6 ? 'rgba(255,255,255,0.14)' : 'rgba(17, 24, 39, 0.85)';
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = mode === 6 ? '#FFFFFF' : accentColor;
    }
    wrapAndDrawCenteredText(
      ctx,
      badgeText.trim(),
      badgeW - 20,
      width / 2,
      badgeY + badgeH / 2,
      24,
      1
    );
  }

  const cleanPhone = phone.trim();
  const cleanAddress = address.trim();
  const hasFooter = Boolean(cleanPhone || cleanAddress);

  // Scene Caption
  ctx.save();
  ctx.font = 'bold 34px Cairo, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  wrapAndDrawCenteredText(
    ctx,
    caption,
    width - 84,
    width / 2,
    hasFooter ? height * 0.748 : height * 0.835,
    42,
    3
  );
  ctx.restore();

  if (!hasFooter) {
    return overlay;
  }

  // Contact Footer (adapts gracefully if only phone or only address is provided)
  const footerBg =
    mode === 6
      ? 'rgba(255, 255, 255, 0.13)'
      : mode === 7 || mode === 9
        ? 'rgba(7, 11, 20, 0.92)'
        : 'rgba(15, 23, 42, 0.83)';

  if ((mode === 2 || mode === 4 || mode === 8) && cleanPhone && cleanAddress) {
    const radius = mode === 2 || mode === 8 ? 16 : 28;
    const cardW = width - 96;

    const phoneY = height * 0.818;
    const phoneH = height * 0.057;
    drawRoundedRectPath(ctx, 48, phoneY, cardW, phoneH, radius);
    ctx.fillStyle = footerBg;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = 'bold 22px Cairo, sans-serif';
    ctx.fillStyle = mode === 8 ? accentColor : '#E2E8F0';
    wrapAndDrawCenteredText(ctx, `📞 ${cleanPhone}`, width - 120, width / 2, phoneY + phoneH / 2, 26, 1);

    const addrY = height * 0.887;
    const addrH = height * 0.059;
    drawRoundedRectPath(ctx, 48, addrY, cardW, addrH, radius);
    ctx.fillStyle = footerBg;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    wrapAndDrawCenteredText(ctx, `📍 ${cleanAddress}`, width - 120, width / 2, addrY + addrH / 2, 26, 2);
  } else {
    const radius = mode === 5 || mode === 7 ? 18 : 28;
    const cardX = 42;
    const cardW = width - 84;
    const singleLineOnly = Boolean(cleanPhone) !== Boolean(cleanAddress);
    const cardY = singleLineOnly ? height * 0.848 : height * 0.822;
    const cardH = singleLineOnly ? height * 0.078 : height * 0.12;

    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.fillStyle = footerBg;
    ctx.fill();
    ctx.strokeStyle = mode === 6 ? 'rgba(255, 255, 255, 0.35)' : accentColor;
    ctx.lineWidth = mode === 9 ? 3 : 2.2;
    ctx.stroke();

    if (cleanPhone && cleanAddress) {
      ctx.font = 'bold 25px Cairo, sans-serif';
      ctx.fillStyle = mode === 6 ? '#FFFFFF' : accentColor;
      wrapAndDrawCenteredText(ctx, `📞 ${cleanPhone}`, width - 110, width / 2, cardY + cardH * 0.34, 28, 1);

      ctx.font = 'bold 22px Cairo, sans-serif';
      ctx.fillStyle = '#E2E8F0';
      wrapAndDrawCenteredText(ctx, `📍 ${cleanAddress}`, width - 110, width / 2, cardY + cardH * 0.72, 26, 2);
    } else if (cleanPhone) {
      ctx.font = 'bold 25px Cairo, sans-serif';
      ctx.fillStyle = mode === 6 ? '#FFFFFF' : accentColor;
      wrapAndDrawCenteredText(ctx, `📞 ${cleanPhone}`, width - 110, width / 2, cardY + cardH / 2, 28, 1);
    } else if (cleanAddress) {
      ctx.font = 'bold 23px Cairo, sans-serif';
      ctx.fillStyle = '#E2E8F0';
      wrapAndDrawCenteredText(ctx, `📍 ${cleanAddress}`, width - 110, width / 2, cardY + cardH / 2, 26, 2);
    }
  }

  return overlay;
}

export function renderFrame(params: {
  ctx: CanvasRenderingContext2D;
  visuals: PreparedSceneVisuals;
  overlay: HTMLCanvasElement;
  width: number;
  height: number;
  tLocal: number;
  sceneDuration: number;
  layoutMode: number;
  sceneType?: SceneEnvironmentId;
  cameraAngle?: SceneCameraAngle;
  lightingMood?: SceneLightingMood;
  brandCardFallback?: {
    storeName: string;
    subjectTitle: string;
    badgeText: string;
    accentHex: string;
  };
}) {
  const {
    ctx,
    visuals,
    overlay,
    width,
    height,
    tLocal,
    sceneDuration,
    layoutMode,
    sceneType = 'luxury_marble',
    cameraAngle = 'hero_center',
    lightingMood = 'warm_gold',
    brandCardFallback,
  } = params;
  const progress = Math.max(0, Math.min(1, tLocal / Math.max(0.1, sceneDuration)));
  const smoothEase = progress * progress * (3 - 2 * progress);
  const motionType = ((layoutMode % 4) + 4) % 4;
  const fadeAlpha = tLocal < 0.22 ? Math.min(1, 0.35 + (tLocal / 0.22) * 0.65) : 1;

  let zoomBg: number;
  let panX: number;
  let panY: number;

  if (motionType === 0) {
    zoomBg = 1.03 + 0.05 * smoothEase;
    panX = 18 * (smoothEase - 0.5);
    panY = 10 * (smoothEase - 0.5);
  } else if (motionType === 1) {
    zoomBg = 1.08 - 0.04 * smoothEase;
    panX = -18 * (smoothEase - 0.5);
    panY = -10 * (smoothEase - 0.5);
  } else if (motionType === 2) {
    zoomBg = 1.04 + 0.03 * smoothEase;
    panX = 24 * (smoothEase - 0.5);
    panY = 0;
  } else {
    zoomBg = 1.05 + 0.03 * smoothEase;
    panX = -24 * (smoothEase - 0.5);
    panY = 8 * (smoothEase - 0.5);
  }

  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  if (visuals.productCutout || (!visuals.foreground && brandCardFallback)) {
    const { surfaceY, glossyReflection } = renderRealisticSceneBackground({
      ctx,
      width,
      height,
      sceneType,
      lightingMood,
      progress,
      panX,
      panY,
      fallbackBackdrop: visuals.background,
    });

    if (visuals.productCutout) {
      renderCutoutProductOnStage({
        ctx,
        productCanvas: visuals.productCutout,
        width,
        height,
        surfaceY,
        glossyReflection,
        smoothEase,
        progress,
        panX,
        cameraAngle,
      });
    } else if (brandCardFallback) {
      renderBrandStageCard({
        ctx,
        width,
        height,
        surfaceY,
        smoothEase,
        progress,
        panX,
        storeName: brandCardFallback.storeName,
        subjectTitle: brandCardFallback.subjectTitle,
        badgeText: brandCardFallback.badgeText,
        accentHex: brandCardFallback.accentHex,
      });
    }
  } else {
    const bw = width * zoomBg;
    const bh = height * zoomBg;
    const bx = -Math.max(0, Math.min(bw - width, (bw - width) / 2 + panX));
    const by = -Math.max(0, Math.min(bh - height, (bh - height) / 2 + panY));

    ctx.drawImage(visuals.background, bx, by, bw, bh);

    const fg = visuals.foreground;
    if (fg) {
      const fgScale = 0.97 + 0.045 * smoothEase;
      const fw = fg.width * fgScale;
      const fh = fg.height * fgScale;
      const fx = Math.max(24, Math.min(width - fw - 24, (width - fw) / 2 + panX * 0.35));
      const minFy = height * 0.155;
      const maxFy = Math.max(minFy, height * 0.675 - fh);
      const fy = Math.max(minFy, Math.min(maxFy, height / 2 - height * 0.035 - fh / 2 + panY * 0.35));

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 12;
      drawRoundedRectPath(ctx, fx, fy, fw, fh, 28);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, fx, fy, fw, fh, 28);
      ctx.clip();
      ctx.drawImage(fg, fx, fy, fw, fh);
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, fx, fy, fw, fh, 28);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.37)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  ctx.drawImage(overlay, 0, 0);
}
