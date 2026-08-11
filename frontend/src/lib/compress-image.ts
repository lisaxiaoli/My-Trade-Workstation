/** 笔记本插图压缩：最长边与质量 */
export const NOTEBOOK_IMAGE_MAX_EDGE = 2048;
export const NOTEBOOK_IMAGE_QUALITY = 0.82;

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;

export function getUploadMaxBytes(): number {
  const raw = import.meta.env.VITE_UPLOAD_MAX_SIZE;
  if (typeof raw !== 'string' || raw.trim() === '') {
    return DEFAULT_MAX_BYTES;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_MAX_BYTES;
  }
  return Math.floor(parsed);
}

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  return `${base || 'image'}.${ext}`;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = (): void => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = (): void => {
      URL.revokeObjectURL(url);
      reject(new Error('图片读取失败'));
    };
    image.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<{ blob: Blob; mimeType: string; ext: string }> {
  const webp = await canvasToBlob(canvas, 'image/webp', quality);
  if (webp && webp.size > 0) {
    return { blob: webp, mimeType: 'image/webp', ext: 'webp' };
  }
  const jpeg = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (jpeg && jpeg.size > 0) {
    return { blob: jpeg, mimeType: 'image/jpeg', ext: 'jpg' };
  }
  throw new Error('图片压缩失败');
}

/**
 * 压缩后上传用图片：
 * - GIF 不重编码（保留动图），仅校验大小
 * - 其他格式：最长边 ≤ 2048，优先 WebP，否则 JPEG，质量 0.82
 * - 压缩后仍超过上限则抛错
 */
export async function compressImageForUpload(
  file: File,
  options?: {
    maxEdge?: number;
    quality?: number;
    maxBytes?: number;
  },
): Promise<File> {
  const maxEdge = options?.maxEdge ?? NOTEBOOK_IMAGE_MAX_EDGE;
  const quality = options?.quality ?? NOTEBOOK_IMAGE_QUALITY;
  const maxBytes = options?.maxBytes ?? getUploadMaxBytes();

  if (!file.type.startsWith('image/')) {
    throw new Error('仅支持上传图片');
  }

  if (file.type === 'image/gif') {
    if (file.size > maxBytes) {
      throw new Error(`GIF 超过 ${formatMb(maxBytes)}MB，请压缩后再上传`);
    }
    return file;
  }

  const image = await loadImage(file);
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('图片尺寸无效');
  }

  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('当前浏览器不支持图片压缩');
  }
  context.drawImage(image, 0, 0, targetWidth, targetHeight);

  const encoded = await encodeCanvas(canvas, quality);
  const output =
    encoded.blob.size < file.size
      ? encoded
      : {
          blob: file,
          mimeType: file.type,
          ext: file.name.split('.').pop()?.toLowerCase() || 'jpg',
        };

  if (output.blob.size > maxBytes) {
    throw new Error(
      `压缩后仍超过 ${formatMb(maxBytes)}MB（当前 ${(output.blob.size / (1024 * 1024)).toFixed(2)}MB），请换更小的图片`,
    );
  }

  if (output.blob === file) {
    return file;
  }

  return new File([output.blob], replaceExtension(file.name, output.ext), {
    type: output.mimeType,
    lastModified: Date.now(),
  });
}
