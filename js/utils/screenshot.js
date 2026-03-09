import { shareFile } from './share.js';
import { downloadBlob } from './helpers.js';

/**
 * Capture screenshot of the app using html2canvas
 */
export async function captureScreenshot() {
  if (typeof html2canvas === 'undefined') {
    throw new Error('html2canvas not loaded');
  }

  const canvas = await html2canvas(document.body, {
    scale: 2,
    backgroundColor: '#000000',
    useCORS: true,
    allowTaint: false,
    logging: false,
    imageTimeout: 5000,
  });

  return canvas;
}

/**
 * Screenshot to Blob
 */
export async function screenshotToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (!canvas) {
      reject(new Error('No canvas provided'));
      return;
    }
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Canvas to blob failed'));
        else resolve(blob);
      },
      'image/png',
      0.95
    );
  });
}

/**
 * Download screenshot
 */
export async function downloadScreenshot() {
  const canvas = await captureScreenshot();
  const blob = await screenshotToBlob(canvas);
  const filename = `gps-navigator-${Date.now()}.png`;
  downloadBlob(blob, filename);
  return { success: true };
}

/**
 * Share screenshot
 */
export async function shareScreenshot() {
  const canvas = await captureScreenshot();
  const blob = await screenshotToBlob(canvas);
  const filename = `gps-navigator-${Date.now()}.png`;
  const file = new File([blob], filename, { type: 'image/png' });
  return shareFile(file, 'GPS Navigator Screenshot');
}
