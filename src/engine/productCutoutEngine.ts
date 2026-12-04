export interface CutoutResult {
  canvas: HTMLCanvasElement;
  previewDataUrl: string;
  wasExtracted: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر قراءة الصورة للقص.'));
    img.src = src;
  });
}

function trimTransparentBounds(
  srcCanvas: HTMLCanvasElement,
  alphaThreshold = 14,
  padding = 6
): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx || w === 0 || h === 0) return srcCanvas;

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return srcCanvas;
  }

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(w - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(h - cropY, maxY - minY + 1 + padding * 2);

  if (cropW <= 0 || cropH <= 0) return srcCanvas;

  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return srcCanvas;
  outCtx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out;
}

function perceptualColorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const rMean = (r1 + r2) * 0.5;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

function runBorderCutoutPass(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  thresholdDist: number
): { alphaMask: Uint8Array; removedRatio: number; bgR: number; bgG: number; bgB: number } {
  const total = w * h;

  // Sample outer 5px ring for dominant background color(s)
  const borderSamples: Array<[number, number, number]> = [];
  const sampleStep = Math.max(1, Math.floor(Math.min(w, h) / 70));
  for (let y = 0; y < h; y += sampleStep) {
    for (let x = 0; x < w; x += sampleStep) {
      if (x < 6 || x >= w - 6 || y < 6 || y >= h - 6) {
        const idx = (y * w + x) * 4;
        if (srcData[idx + 3] > 200) {
          borderSamples.push([srcData[idx], srcData[idx + 1], srcData[idx + 2]]);
        }
      }
    }
  }

  // Fallback corner mean
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  if (borderSamples.length > 0) {
    // Quantize into 16-level buckets to find dominant background tone (robust against objects touching 1 edge)
    const buckets = new Map<string, { count: number; sr: number; sg: number; sb: number }>();
    for (const [r, g, b] of borderSamples) {
      const key = `${r >> 4}_${g >> 4}_${b >> 4}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.count++;
        existing.sr += r;
        existing.sg += g;
        existing.sb += b;
      } else {
        buckets.set(key, { count: 1, sr: r, sg: g, sb: b });
      }
    }
    let best = { count: -1, sr: 255, sg: 255, sb: 255 };
    for (const b of buckets.values()) {
      if (b.count > best.count) best = b;
    }
    bgR = Math.round(best.sr / best.count);
    bgG = Math.round(best.sg / best.count);
    bgB = Math.round(best.sb / best.count);
  }

  // Compute local gradient magnitude (edge barrier) so flood-fill stops at crisp product silhouettes
  const grad = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const iL = (y * w + (x - 1)) * 4;
      const iR = (y * w + (x + 1)) * 4;
      const iU = ((y - 1) * w + x) * 4;
      const iD = ((y + 1) * w + x) * 4;
      const gx =
        Math.abs(srcData[iR] - srcData[iL]) +
        Math.abs(srcData[iR + 1] - srcData[iL + 1]) +
        Math.abs(srcData[iR + 2] - srcData[iL + 2]);
      const gy =
        Math.abs(srcData[iD] - srcData[iU]) +
        Math.abs(srcData[iD + 1] - srcData[iU + 1]) +
        Math.abs(srcData[iD + 2] - srcData[iU + 2]);
      grad[y * w + x] = (gx + gy) / 6;
    }
  }

  // Border-connected BFS flood fill
  const visited = new Uint8Array(total);
  const bgRemoved = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (p: number) => {
    if (visited[p]) return;
    const idx = p * 4;
    const dist = perceptualColorDist(
      srcData[idx],
      srcData[idx + 1],
      srcData[idx + 2],
      bgR,
      bgG,
      bgB
    );
    if (dist <= thresholdDist * 1.15 || srcData[idx + 3] < 40) {
      visited[p] = 1;
      bgRemoved[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  let removedCount = tail;
  const edgeStopBarrier = Math.max(18, thresholdDist * 0.48);

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const cIdx = cur * 4;
    const cr = srcData[cIdx];
    const cg = srcData[cIdx + 1];
    const cb = srcData[cIdx + 2];

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const np = neighbors[k];
      if (np < 0 || visited[np]) continue;
      visited[np] = 1;

      const nIdx = np * 4;
      if (srcData[nIdx + 3] < 30) {
        bgRemoved[np] = 1;
        queue[tail++] = np;
        removedCount++;
        continue;
      }

      const nr = srcData[nIdx];
      const ng = srcData[nIdx + 1];
      const nb = srcData[nIdx + 2];

      const distToBg = perceptualColorDist(nr, ng, nb, bgR, bgG, bgB);
      const stepDiff = perceptualColorDist(nr, ng, nb, cr, cg, cb);

      // Allow gradual background gradients while blocking jump across strong product silhouette edges
      const withinGlobal = distToBg <= thresholdDist;
      const smoothGradient = distToBg <= thresholdDist * 1.45 && stepDiff <= 26 && grad[np] < edgeStopBarrier;

      if (withinGlobal || smoothGradient) {
        bgRemoved[np] = 1;
        queue[tail++] = np;
        removedCount++;
      }
    }
  }

  // Build soft feathered alpha mask
  const alphaMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    alphaMask[i] = bgRemoved[i] ? 0 : srcData[i * 4 + 3];
  }

  // 2px edge feathering & background color decontamination along product silhouette
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (bgRemoved[p]) continue;
      let bgNeighbors = 0;
      if (bgRemoved[p - 1]) bgNeighbors++;
      if (bgRemoved[p + 1]) bgNeighbors++;
      if (bgRemoved[p - w]) bgNeighbors++;
      if (bgRemoved[p + w]) bgNeighbors++;

      if (bgNeighbors > 0) {
        const idx = p * 4;
        const dist = perceptualColorDist(
          srcData[idx],
          srcData[idx + 1],
          srcData[idx + 2],
          bgR,
          bgG,
          bgB
        );
        const edgeRatio = Math.min(1, dist / Math.max(1, thresholdDist * 1.35));
        const softAlpha = Math.round(
          srcData[idx + 3] * Math.max(0.28, Math.min(1, edgeRatio * (1 - bgNeighbors * 0.1)))
        );
        alphaMask[p] = softAlpha;
      }
    }
  }

  return {
    alphaMask,
    removedRatio: removedCount / total,
    bgR,
    bgG,
    bgB,
  };
}

function applySoftStudioIsolationMask(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Soft elliptical studio isolation mask when photo has a complex natural background
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.24,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.52
  );
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.72, 'rgba(255,255,255,0.96)');
  grad.addColorStop(0.92, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function extractProductCutoutFromElement(
  source: HTMLImageElement,
  sensitivity = 0.5,
  maxDim = 760
): HTMLCanvasElement {
  const srcW = source.naturalWidth || source.width;
  const srcH = source.naturalHeight || source.height;
  if (!srcW || !srcH) {
    const empty = document.createElement('canvas');
    empty.width = 1;
    empty.height = 1;
    return empty;
  }

  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  if (!ctx) return work;
  ctx.drawImage(source, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Check if the uploaded image already has transparency (PNG/WebP cutout)
  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 240) transparentCount++;
  }
  if (transparentCount / (w * h) >= 0.025) {
    return trimTransparentBounds(work, 14, 6);
  }

  // Adaptive threshold from sensitivity (0.15 -> 42, 0.5 -> 78, 0.9 -> 130)
  const clampedSens = Math.max(0.15, Math.min(0.9, sensitivity));
  let threshold = 28 + clampedSens * 110;
  let pass = runBorderCutoutPass(data, w, h, threshold);

  // If cutout ate too much of the subject (> 90%), retry automatically with stricter tolerance
  if (pass.removedRatio > 0.9) {
    threshold *= 0.48;
    pass = runBorderCutoutPass(data, w, h, threshold);
  }

  if (pass.removedRatio >= 0.04 && pass.removedRatio <= 0.9) {
    const { alphaMask, bgR, bgG, bgB } = pass;
    for (let i = 0; i < w * h; i++) {
      const a = alphaMask[i];
      const idx = i * 4;
      data[idx + 3] = a;
      // Subtle color de-fringing on semi-transparent boundary pixels
      if (a > 0 && a < 235) {
        const blend = a / 255;
        data[idx] = Math.max(0, Math.min(255, Math.round((data[idx] - bgR * (1 - blend)) / Math.max(0.25, blend))));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round((data[idx + 1] - bgG * (1 - blend)) / Math.max(0.25, blend))));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round((data[idx + 2] - bgB * (1 - blend)) / Math.max(0.25, blend))));
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return trimTransparentBounds(work, 16, 6);
  }

  // Complex outdoor/natural background fallback: keep full product intact with soft studio edge feathering
  applySoftStudioIsolationMask(work);
  return trimTransparentBounds(work, 14, 4);
}

export async function generateProductCutoutPreview(
  dataUrl: string,
  sensitivity = 0.5
): Promise<CutoutResult> {
  const img = await loadImage(dataUrl);
  const cutoutCanvas = extractProductCutoutFromElement(img, sensitivity, 640);
  return {
    canvas: cutoutCanvas,
    previewDataUrl: cutoutCanvas.toDataURL('image/png'),
    wasExtracted: true,
  };
}
