import {
  AVATAR_SIZES,
  AVATAR_SOURCE_PX,
  type AvatarSize,
  validateAvatarFileMeta,
} from "@/lib/avatar";

export type CompressedAvatarSet = Record<AvatarSize, Blob>;

function loadImageBitmap(file: Blob): Promise<ImageBitmap> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not read image."));
        return;
      }
      ctx.drawImage(img, 0, 0);
      createImageBitmap(canvas).then(resolve, reject);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image."));
    };
    img.src = url;
  });
}

function drawCover(
  source: ImageBitmap | HTMLImageElement,
  size: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not compress photo.");

  const sw = "naturalWidth" in source ? source.naturalWidth || source.width : source.width;
  const sh =
    "naturalHeight" in source ? source.naturalHeight || source.height : source.height;
  const scale = Math.max(size / sw, size / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (size - dw) / 2;
  const dy = (size - dh) / 2;
  ctx.drawImage(source, dx, dy, dw, dh);
  return canvas;
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not compress photo."));
      },
      "image/webp",
      quality,
    );
  });
}

/** Browser-side cover crop + WebP variants sized for Avatar xs–xl. */
export async function compressAvatarFile(file: File): Promise<CompressedAvatarSet> {
  const metaError = validateAvatarFileMeta({
    type: file.type,
    size: file.size,
    name: file.name,
  });
  if (metaError) throw new Error(metaError);

  const bitmap = await loadImageBitmap(file);
  try {
    const out = {} as CompressedAvatarSet;
    for (const size of AVATAR_SIZES) {
      const px = AVATAR_SOURCE_PX[size];
      const canvas = drawCover(bitmap, px);
      out[size] = await canvasToWebp(canvas, size === "xl" || size === "lg" ? 0.86 : 0.8);
    }
    return out;
  } finally {
    bitmap.close?.();
  }
}
