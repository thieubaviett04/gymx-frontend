const DEFAULT_MAX_FACE_CAPTURE_WIDTH = 640;
const DEFAULT_JPEG_QUALITY = 0.85;

/**
 * Draws the current video frame onto a compact normalized canvas (max width 640px)
 * so Face++ receives crisp face images while keeping uploads & DB FaceTemplate storage lightweight.
 */
export function drawNormalizedFaceFrame(
  video: HTMLVideoElement,
  options?: { mirror?: boolean; maxWidth?: number },
): HTMLCanvasElement | null {
  const rawWidth = video.videoWidth || 640;
  const rawHeight = video.videoHeight || 480;
  if (rawWidth === 0 || rawHeight === 0) return null;

  const maxWidth = options?.maxWidth ?? DEFAULT_MAX_FACE_CAPTURE_WIDTH;
  const scale = rawWidth > maxWidth ? maxWidth / rawWidth : 1;
  const targetWidth = Math.round(rawWidth * scale);
  const targetHeight = Math.round(rawHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (options?.mirror) {
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
  return canvas;
}

export function captureNormalizedFaceBlobSync(
  video: HTMLVideoElement,
  options?: { mirror?: boolean; maxWidth?: number; quality?: number },
): Blob | null {
  const canvas = drawNormalizedFaceFrame(video, options);
  if (!canvas) return null;

  const dataUrl = canvas.toDataURL('image/jpeg', options?.quality ?? DEFAULT_JPEG_QUALITY);
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export function captureNormalizedFaceBlob(
  video: HTMLVideoElement,
  onCaptured: (blob: Blob) => void,
  options?: { mirror?: boolean; maxWidth?: number; quality?: number },
): void {
  const canvas = drawNormalizedFaceFrame(video, options);
  if (!canvas) return;

  canvas.toBlob(
    (blob) => {
      if (blob) onCaptured(blob);
    },
    'image/jpeg',
    options?.quality ?? DEFAULT_JPEG_QUALITY,
  );
}
