export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;   // 12 MB hard limit
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export interface ImageValidation { ok: boolean; reason?: string; }

/** Validate an uploaded file before doing any work with it. */
export function validateImageFile(file: File): ImageValidation {
  if (!file.type.startsWith('image/')) return { ok: false, reason: 'That file is not an image.' };
  if (ALLOWED.length && !ALLOWED.includes(file.type) && file.type !== '')
    return { ok: false, reason: `Unsupported format (${file.type}). Use JPEG, PNG, WEBP or HEIC.` };
  if (file.size > MAX_UPLOAD_BYTES)
    return { ok: false, reason: `Image is too large (${(file.size / 1048576).toFixed(1)} MB). Max 12 MB.` };
  return { ok: true };
}

/** Downscale + re-encode to JPEG. Re-drawing to a canvas also strips EXIF (incl. GPS). */
export function compressImage(file: File, max = 640, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let { width: w, height: h } = img;
        if (w > h) { if (w > max) { h = (h * max) / w; w = max; } }
        else { if (h > max) { w = (w * max) / h; h = max; } }
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d')!;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = e.target!.result as string;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}
