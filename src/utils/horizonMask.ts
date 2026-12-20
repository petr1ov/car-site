/**
 * Extracts a pixel-accurate transparent foreground layer (horizon mountains + ocean + road + car)
 * from the golden-hour hero photograph so that display typography rendered behind it
 * genuinely descends and disappears behind the exact mountain peaks and horizon line.
 */

export interface HorizonMaskResult {
  maskDataUrl: string;
  averageHorizonRatio: number;
}

export function extractHorizonForegroundMask(imageSrc: string): Promise<HorizonMaskResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        // Use a crisp working resolution matching standard desktop displays
        const targetWidth = Math.min(img.naturalWidth || 1440, 1440);
        const scale = targetWidth / (img.naturalWidth || 1440);
        const targetHeight = Math.round((img.naturalHeight || 810) * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
        const data = imageData.data;

        const lumAt = (x: number, y: number): number => {
          const idx = (y * targetWidth + x) * 4;
          return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        };

        const rawHorizonY = new Int32Array(targetWidth);
        const startScanY = Math.floor(targetHeight * 0.22);
        const maxScanY = Math.floor(targetHeight * 0.62);
        const skyRefY = Math.floor(targetHeight * 0.18);

        for (let x = 0; x < targetWidth; x++) {
          // Sample per-column sky brightness and warm/cool color above the horizon
          const refIdx = (skyRefY * targetWidth + x) * 4;
          const refR = data[refIdx];
          const refG = data[refIdx + 1];
          const refB = data[refIdx + 2];
          const refLum = 0.299 * refR + 0.587 * refG + 0.114 * refB;

          // Also sample slightly lower sky (around 30%) to track the bright warm glow right above horizon
          const lowerSkyY = Math.floor(targetHeight * 0.29);
          const lowerLum = lumAt(x, lowerSkyY);
          const baselineLum = Math.max(refLum, lowerLum);

          let foundY = Math.floor(targetHeight * 0.44);

          for (let y = startScanY; y < maxScanY; y++) {
            const idx = (y * targetWidth + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;

            // Detect sharp drop from bright golden sky into dark mountain ridge OR darker ocean horizon
            const lumDropRatio = lum / Math.max(baselineLum, 1);
            const prevLum = lumAt(x, Math.max(0, y - 3));
            const nextLum = lumAt(x, Math.min(targetHeight - 1, y + 3));
            const verticalDrop = prevLum - nextLum;

            // Confirm persistence over next few rows so single sensor specks don't trigger early
            const belowLum = lumAt(x, Math.min(targetHeight - 1, y + 6));
            const belowRatio = belowLum / Math.max(baselineLum, 1);

            const isDarkMountain = lum < 135 && belowLum < 135;
            const isOceanHorizon =
              lumDropRatio < 0.78 && belowRatio < 0.74 && (verticalDrop > 14 || lum < 172);

            if (isDarkMountain || isOceanHorizon) {
              foundY = y;
              break;
            }
          }

          rawHorizonY[x] = foundY;
        }

        // Apply a 5-tap horizontal median filter to eliminate isolated pixel spikes
        // while keeping mountain ridge peaks and straight sea horizon razor-sharp
        const smoothHorizonY = new Int32Array(targetWidth);
        const windowBuf = [0, 0, 0, 0, 0];
        for (let x = 0; x < targetWidth; x++) {
          for (let k = -2; k <= 2; k++) {
            const sx = Math.min(targetWidth - 1, Math.max(0, x + k));
            windowBuf[k + 2] = rawHorizonY[sx];
          }
          windowBuf.sort((a, b) => a - b);
          smoothHorizonY[x] = windowBuf[2];
        }

        // Write alpha channel: 0 above horizon, smooth 2.5px feather across ridge, 255 below
        let sumHorizonY = 0;
        for (let x = 0; x < targetWidth; x++) {
          const hy = smoothHorizonY[x];
          sumHorizonY += hy;

          for (let y = 0; y < targetHeight; y++) {
            const alphaIdx = (y * targetWidth + x) * 4 + 3;
            if (y < hy - 1) {
              data[alphaIdx] = 0;
            } else if (y <= hy + 1) {
              // Anti-aliased 3-pixel transition along the mountain/horizon silhouette
              const t = (y - (hy - 1)) / 2;
              data[alphaIdx] = Math.round(Math.min(1, Math.max(0, t)) * 255);
            } else {
              data[alphaIdx] = 255;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const maskDataUrl = canvas.toDataURL('image/png');
        const averageHorizonRatio = sumHorizonY / (targetWidth * targetHeight);

        resolve({ maskDataUrl, averageHorizonRatio });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load hero image for horizon extraction'));
    };

    img.src = imageSrc;
  });
}
