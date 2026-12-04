import { SceneEnvironmentId, SceneLightingMood } from '../data/studioModels';

function drawEllipseShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
  grad.addColorStop(0.55, `rgba(0, 0, 0, ${alpha * 0.45})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBokehOrbs(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  orbs: Array<{ x: number; y: number; r: number; color: string; drift: number }>
) {
  for (const orb of orbs) {
    const ox = orb.x * width + Math.sin(progress * Math.PI * 2 + orb.x * 10) * orb.drift;
    const oy = orb.y * height + Math.cos(progress * Math.PI * 2 + orb.y * 8) * (orb.drift * 0.5);
    const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb.r);
    grad.addColorStop(0, orb.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMarblePedestal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  surfaceY: number,
  panX: number,
  topColor1: string,
  topColor2: string,
  edgeColor: string,
  frontColor1: string,
  frontColor2: string,
  veinColor: string
) {
  const slabTopY = surfaceY - 12;
  const slabBottomY = height * 0.78;
  const slabFrontH = 38;
  const centerX = width / 2 + panX * 0.45;
  const topW = width * 0.86;
  const botW = width * 1.18;

  // Perspective surface top plane
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(centerX - topW / 2, slabTopY);
  ctx.lineTo(centerX + topW / 2, slabTopY);
  ctx.lineTo(centerX + botW / 2, slabBottomY);
  ctx.lineTo(centerX - botW / 2, slabBottomY);
  ctx.closePath();

  const topGrad = ctx.createLinearGradient(0, slabTopY, 0, slabBottomY);
  topGrad.addColorStop(0, topColor1);
  topGrad.addColorStop(1, topColor2);
  ctx.fillStyle = topGrad;
  ctx.fill();

  // Subtle marble veining or grain
  ctx.clip();
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 6; i++) {
    const startY = slabTopY + i * 32;
    ctx.beginPath();
    ctx.moveTo(centerX - botW * 0.5, startY);
    ctx.bezierCurveTo(
      centerX - botW * 0.15,
      startY + 28,
      centerX + botW * 0.18,
      startY - 18,
      centerX + botW * 0.5,
      startY + 14
    );
    ctx.stroke();
  }
  ctx.restore();

  // Bevel specular edge
  const edgeGrad = ctx.createLinearGradient(centerX - botW / 2, 0, centerX + botW / 2, 0);
  edgeGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
  edgeGrad.addColorStop(0.5, edgeColor);
  edgeGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, slabBottomY - 3, width, 4);

  // Front face
  const frontGrad = ctx.createLinearGradient(0, slabBottomY, 0, slabBottomY + slabFrontH);
  frontGrad.addColorStop(0, frontColor1);
  frontGrad.addColorStop(1, frontColor2);
  ctx.fillStyle = frontGrad;
  ctx.fillRect(0, slabBottomY, width, height - slabBottomY);
}

export function renderRealisticSceneBackground(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  sceneType: SceneEnvironmentId;
  lightingMood: SceneLightingMood;
  progress: number;
  panX: number;
  panY: number;
  fallbackBackdrop: HTMLCanvasElement | null;
}): { surfaceY: number; glossyReflection: number } {
  const { ctx, width, height, sceneType, lightingMood, progress, panX, panY, fallbackBackdrop } = params;

  const surfaceY = height * 0.625 + panY * 0.25;
  let glossyReflection = 0.14;

  if (sceneType === 'luxury_marble') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#090D16');
    bgGrad.addColorStop(0.45, '#131C2E');
    bgGrad.addColorStop(1, '#060911');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Overhead volumetric studio cone
    const spotGrad = ctx.createRadialGradient(
      width * 0.5 + panX * 0.25,
      height * 0.16,
      20,
      width * 0.5 + panX * 0.25,
      height * 0.44,
      width * 0.72
    );
    spotGrad.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
    spotGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
    spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spotGrad;
    ctx.fillRect(0, 0, width, height);

    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.2, y: 0.24, r: 90, color: 'rgba(251, 191, 36, 0.10)', drift: 16 },
      { x: 0.82, y: 0.3, r: 110, color: 'rgba(245, 158, 11, 0.09)', drift: -18 },
    ]);

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#283244',
      '#141B29',
      'rgba(251, 191, 36, 0.55)',
      '#0E1420',
      '#060910',
      'rgba(255, 232, 180, 0.10)'
    );
    glossyReflection = 0.22;
  } else if (sceneType === 'wooden_lifestyle') {
    // Warm sunlit interior wall
    const bgGrad = ctx.createLinearGradient(0, 0, width, height * 0.68);
    bgGrad.addColorStop(0, '#2B2118');
    bgGrad.addColorStop(0.55, '#3E2E20');
    bgGrad.addColorStop(1, '#231A12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle interior sunlit window glow
    const winGrad = ctx.createRadialGradient(
      width * 0.78 + panX * 0.3,
      height * 0.22,
      10,
      width * 0.72,
      height * 0.32,
      width * 0.85
    );
    winGrad.addColorStop(0, 'rgba(255, 224, 170, 0.34)');
    winGrad.addColorStop(0.55, 'rgba(245, 185, 110, 0.12)');
    winGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = winGrad;
    ctx.fillRect(0, 0, width, height);

    // Oak/walnut perspective table
    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#6E492B',
      '#4A301B',
      'rgba(255, 214, 153, 0.38)',
      '#352112',
      '#1A1008',
      'rgba(32, 18, 8, 0.24)'
    );
    glossyReflection = 0.08;
  } else if (sceneType === 'neon_tech') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#040712');
    bgGrad.addColorStop(0.5, '#0B132B');
    bgGrad.addColorStop(1, '#04060D');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Dual neon aura rings
    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.22, y: 0.36, r: 190, color: 'rgba(56, 189, 248, 0.24)', drift: 22 },
      { x: 0.78, y: 0.32, r: 185, color: 'rgba(244, 63, 94, 0.20)', drift: -22 },
    ]);

    // Glowing architectural horizon ring
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(width / 2 + panX * 0.3, surfaceY - 120, width * 0.36, width * 0.36, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#111B33',
      '#090E1C',
      'rgba(56, 189, 248, 0.85)',
      '#070B16',
      '#03050B',
      'rgba(56, 189, 248, 0.12)'
    );
    glossyReflection = 0.28;
  } else if (sceneType === 'nature_sunlight') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#1D3326');
    bgGrad.addColorStop(0.48, '#36523B');
    bgGrad.addColorStop(1, '#1A2419');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Golden-hour sun rays
    const sunGrad = ctx.createRadialGradient(
      width * 0.22 + panX * 0.35,
      height * 0.14,
      15,
      width * 0.35,
      height * 0.35,
      width * 0.9
    );
    sunGrad.addColorStop(0, 'rgba(253, 224, 130, 0.42)');
    sunGrad.addColorStop(0.45, 'rgba(163, 230, 53, 0.14)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);

    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.18, y: 0.22, r: 95, color: 'rgba(253, 224, 130, 0.18)', drift: 18 },
      { x: 0.72, y: 0.26, r: 120, color: 'rgba(134, 239, 172, 0.14)', drift: -15 },
      { x: 0.55, y: 0.18, r: 70, color: 'rgba(255, 255, 255, 0.10)', drift: 12 },
    ]);

    // Natural travertine stone plinth
    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#9B8B75',
      '#6E6150',
      'rgba(253, 230, 138, 0.45)',
      '#514739',
      '#2B251E',
      'rgba(255, 245, 220, 0.12)'
    );

    // Animated dappled leaf shadow gobos across surface
    ctx.save();
    ctx.fillStyle = 'rgba(12, 24, 14, 0.16)';
    for (let i = 0; i < 4; i++) {
      const lx = width * (0.15 + i * 0.24) + Math.sin(progress * Math.PI * 2 + i) * 14;
      const ly = surfaceY + 45 + (i % 2) * 28;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 78, 22, -0.25 + i * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    glossyReflection = 0.06;
  } else if (sceneType === 'silk_pedestal') {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#2B1324');
    bgGrad.addColorStop(0.5, '#4A1D38');
    bgGrad.addColorStop(1, '#1A0B17');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Flowing satin ribbon folds
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const waveY = height * (0.2 + i * 0.11) + Math.sin(progress * Math.PI * 2 + i) * 10;
      const foldGrad = ctx.createLinearGradient(0, waveY - 50, width, waveY + 60);
      foldGrad.addColorStop(0, 'rgba(251, 113, 133, 0.05)');
      foldGrad.addColorStop(0.5, 'rgba(253, 186, 116, 0.16)');
      foldGrad.addColorStop(1, 'rgba(251, 113, 133, 0.04)');
      ctx.fillStyle = foldGrad;
      ctx.beginPath();
      ctx.moveTo(0, waveY);
      ctx.bezierCurveTo(width * 0.35, waveY - 70, width * 0.65, waveY + 70, width, waveY - 20);
      ctx.lineTo(width, waveY + 95);
      ctx.bezierCurveTo(width * 0.65, waveY + 150, width * 0.35, waveY + 20, 0, waveY + 90);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#47223B',
      '#2B1324',
      'rgba(251, 191, 36, 0.55)',
      '#220E1C',
      '#10060D',
      'rgba(251, 113, 133, 0.12)'
    );
    glossyReflection = 0.18;
  } else if (sceneType === 'kitchen_cafe') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#222831');
    bgGrad.addColorStop(0.45, '#313946');
    bgGrad.addColorStop(1, '#1B2028');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.24, y: 0.22, r: 95, color: 'rgba(253, 186, 116, 0.26)', drift: 12 },
      { x: 0.55, y: 0.17, r: 75, color: 'rgba(254, 240, 138, 0.22)', drift: -10 },
      { x: 0.82, y: 0.28, r: 105, color: 'rgba(45, 212, 191, 0.16)', drift: 14 },
    ]);

    // Bright Carrara marble countertop
    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#E2E8F0',
      '#CBD5E1',
      'rgba(255, 255, 255, 0.9)',
      '#94A3B8',
      '#475569',
      'rgba(100, 116, 139, 0.18)'
    );
    glossyReflection = 0.18;
  } else if (sceneType === 'outdoor_urban') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#1E3A5F');
    bgGrad.addColorStop(0.45, '#3B658E');
    bgGrad.addColorStop(1, '#1D2939');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Architectural sunlit haze
    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.3, y: 0.2, r: 150, color: 'rgba(224, 242, 254, 0.24)', drift: 20 },
      { x: 0.78, y: 0.28, r: 120, color: 'rgba(253, 224, 71, 0.16)', drift: -15 },
    ]);

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#8492A6',
      '#5C687A',
      'rgba(226, 232, 240, 0.55)',
      '#434E5E',
      '#222933',
      'rgba(255, 255, 255, 0.08)'
    );
    glossyReflection = 0.09;
  } else if (sceneType === 'executive_desk') {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#1C1612');
    bgGrad.addColorStop(0.5, '#2A201A');
    bgGrad.addColorStop(1, '#120D0A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm desk lamp aura
    const lampGrad = ctx.createRadialGradient(
      width * 0.26 + panX * 0.25,
      height * 0.22,
      12,
      width * 0.34,
      height * 0.36,
      width * 0.78
    );
    lampGrad.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
    lampGrad.addColorStop(0.5, 'rgba(217, 119, 6, 0.11)');
    lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, width, height);

    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.74, y: 0.24, r: 110, color: 'rgba(251, 191, 36, 0.12)', drift: -14 },
      { x: 0.28, y: 0.3, r: 85, color: 'rgba(245, 158, 11, 0.15)', drift: 12 },
    ]);

    // Mahogany executive surface
    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#4A2E20',
      '#301C13',
      'rgba(251, 191, 36, 0.45)',
      '#23140D',
      '#110906',
      'rgba(245, 158, 11, 0.09)'
    );
    glossyReflection = 0.15;
  } else if (sceneType === 'financial_minimal') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#041418');
    bgGrad.addColorStop(0.48, '#0A262B');
    bgGrad.addColorStop(1, '#040C10');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    drawBokehOrbs(ctx, width, height, progress, [
      { x: 0.25, y: 0.28, r: 165, color: 'rgba(16, 185, 129, 0.22)', drift: 18 },
      { x: 0.78, y: 0.34, r: 150, color: 'rgba(56, 189, 248, 0.16)', drift: -18 },
    ]);

    // Subtle geometric fintech light lines
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width * 0.5 + panX * 0.3, surfaceY - 125, width * 0.33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#0F2E35',
      '#081B21',
      'rgba(16, 185, 129, 0.72)',
      '#061318',
      '#03080B',
      'rgba(52, 211, 153, 0.10)'
    );
    glossyReflection = 0.24;
  } else {
    // 'unboxing_closeup' or fallback: dramatic high-contrast studio macro stage using blurred backdrop tint
    if (fallbackBackdrop) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(fallbackBackdrop, 0, 0, width, height);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0D1322';
      ctx.fillRect(0, 0, width, height);
    }

    const macroGlow = ctx.createRadialGradient(
      width * 0.5 + panX * 0.2,
      height * 0.44,
      30,
      width * 0.5,
      height * 0.46,
      width * 0.75
    );
    macroGlow.addColorStop(0, 'rgba(167, 139, 250, 0.28)');
    macroGlow.addColorStop(0.55, 'rgba(15, 23, 42, 0.45)');
    macroGlow.addColorStop(1, 'rgba(5, 8, 16, 0.85)');
    ctx.fillStyle = macroGlow;
    ctx.fillRect(0, 0, width, height);

    drawMarblePedestal(
      ctx,
      width,
      height,
      surfaceY,
      panX,
      '#1F293D',
      '#111827',
      'rgba(167, 139, 250, 0.6)',
      '#0B101B',
      '#05070D',
      'rgba(167, 139, 250, 0.10)'
    );
    glossyReflection = 0.2;
  }

  // Lighting mood atmospheric tint overlay
  const moodOverlayColor: Record<SceneLightingMood, string> = {
    warm_gold: 'rgba(245, 158, 11, 0.07)',
    cool_studio: 'rgba(56, 189, 248, 0.06)',
    sunset_amber: 'rgba(251, 146, 60, 0.09)',
    neon_cyber: 'rgba(168, 85, 247, 0.08)',
    soft_daylight: 'rgba(255, 255, 255, 0.04)',
  };
  ctx.fillStyle = moodOverlayColor[lightingMood] ?? 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, width, height);

  return { surfaceY, glossyReflection };
}

export function renderCutoutProductOnStage(params: {
  ctx: CanvasRenderingContext2D;
  productCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  surfaceY: number;
  glossyReflection: number;
  smoothEase: number;
  progress: number;
  panX: number;
  cameraAngle: string;
}) {
  const {
    ctx,
    productCanvas,
    width,
    height,
    surfaceY,
    glossyReflection,
    smoothEase,
    progress,
    panX,
    cameraAngle,
  } = params;

  const pw = productCanvas.width;
  const ph = productCanvas.height;
  if (!pw || !ph) return;

  // Compute product target dimensions to sit prominently in center stage
  const maxW = width * (cameraAngle === 'macro_zoom' ? 0.78 : 0.68);
  const maxH = height * (cameraAngle === 'macro_zoom' ? 0.48 : 0.43);
  const baseRatio = Math.min(maxW / pw, maxH / ph);

  let scale = 1.0;
  let offsetX = 0;
  let floatLift = 0;
  let tiltAngle = 0;

  switch (cameraAngle) {
    case 'angle_left':
      scale = 0.96 + 0.07 * smoothEase;
      offsetX = -18 + 36 * smoothEase;
      tiltAngle = -0.025 + 0.03 * smoothEase;
      break;
    case 'angle_right':
      scale = 1.04 - 0.06 * smoothEase;
      offsetX = 18 - 36 * smoothEase;
      tiltAngle = 0.025 - 0.03 * smoothEase;
      break;
    case 'macro_zoom':
      scale = 1.0 + 0.13 * smoothEase;
      break;
    case 'floating_showcase':
      scale = 0.98 + 0.04 * smoothEase;
      floatLift = 16 + Math.sin(progress * Math.PI * 2) * 10;
      break;
    case 'pedestal_rise':
      scale = 0.94 + 0.08 * smoothEase;
      floatLift = (1 - smoothEase) * 26;
      break;
    default: // hero_center
      scale = 0.97 + 0.07 * smoothEase;
      break;
  }

  const drawW = pw * baseRatio * scale;
  const drawH = ph * baseRatio * scale;
  const drawX = (width - drawW) / 2 + offsetX + panX * 0.75;
  const minTopY = height * 0.145;
  const baseBottomY = Math.max(minTopY + drawH, surfaceY + 12);
  const drawY = baseBottomY - drawH - floatLift;

  const shadowCenterX = drawX + drawW * 0.5;
  const shadowCenterY = surfaceY + 10;
  const floatScale = Math.max(0.65, 1 - floatLift / 90);

  // Soft directional cast shadow + tight contact shadow on the pedestal/tabletop
  drawEllipseShadow(ctx, shadowCenterX + 18, shadowCenterY + 6, drawW * 0.44 * floatScale, 24 * floatScale, 0.34 * floatScale);
  drawEllipseShadow(ctx, shadowCenterX, shadowCenterY, drawW * 0.34 * floatScale, 14 * floatScale, 0.56 * floatScale);

  // Optional subtle mirror reflection on glossy marble/glass surfaces
  if (glossyReflection > 0.05 && floatLift < 28) {
    ctx.save();
    ctx.globalAlpha = glossyReflection * Math.max(0.2, 1 - floatLift / 35);
    ctx.translate(drawX + drawW / 2, surfaceY + 14);
    ctx.scale(1, -0.35);
    ctx.drawImage(productCanvas, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  // Draw the cut-out product itself with gentle perspective tilt & crisp key shadow
  ctx.save();
  ctx.translate(drawX + drawW / 2, drawY + drawH / 2);
  if (tiltAngle !== 0) {
    ctx.rotate(tiltAngle);
  }
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.drawImage(productCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

export function renderBrandStageCard(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  surfaceY: number;
  smoothEase: number;
  progress: number;
  panX: number;
  storeName: string;
  subjectTitle: string;
  badgeText: string;
  accentHex: string;
}) {
  const {
    ctx,
    width,
    height,
    surfaceY,
    smoothEase,
    progress,
    panX,
    storeName,
    subjectTitle,
    badgeText,
    accentHex,
  } = params;

  const cardW = width * 0.76;
  const cardH = height * 0.30;
  const floatLift = 12 + Math.sin(progress * Math.PI * 2) * 8;
  const scale = 0.96 + 0.05 * smoothEase;
  const dw = cardW * scale;
  const dh = cardH * scale;
  const cx = width / 2 + panX * 0.6;
  const bottomY = surfaceY - floatLift;
  const cy = bottomY - dh / 2;
  const x = cx - dw / 2;
  const y = cy - dh / 2;

  drawEllipseShadow(ctx, cx, surfaceY + 10, dw * 0.44, 20, 0.46);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;

  // Card body
  const r = 28;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + dw, y, x + dw, y + dh, r);
  ctx.arcTo(x + dw, y + dh, x, y + dh, r);
  ctx.arcTo(x, y + dh, x, y, r);
  ctx.arcTo(x, y, x + dw, y, r);
  ctx.closePath();

  const cardGrad = ctx.createLinearGradient(x, y, x + dw, y + dh);
  cardGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
  cardGrad.addColorStop(1, 'rgba(30, 41, 59, 0.92)');
  ctx.fillStyle = cardGrad;
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Inner metallic accent bar
  ctx.save();
  ctx.fillStyle = accentHex;
  ctx.fillRect(cx - dw * 0.28, y + 26, dw * 0.56, 5);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  if (badgeText.trim()) {
    ctx.font = 'bold 20px Cairo, sans-serif';
    ctx.fillStyle = accentHex;
    ctx.fillText(badgeText.trim(), cx, y + 62, dw - 48);
  }

  ctx.font = 'bold 34px Cairo, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(subjectTitle.trim() || storeName.trim(), cx, cy + 8, dw - 48);

  ctx.font = 'bold 22px Cairo, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(storeName.trim(), cx, y + dh - 44, dw - 48);
  ctx.restore();
}

