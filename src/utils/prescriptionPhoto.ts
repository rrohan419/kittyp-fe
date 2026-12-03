const MAX_DIMENSION = 2800;
const MAX_OUTPUT_BYTES = 700 * 1024;

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This photo could not be opened. Please take a new photo or choose a JPEG.'));
    };
    image.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not compress this photo'));
    }, 'image/jpeg', quality);
  });
}

function isApplePhoto(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return type.includes('heic') || type.includes('heif') ||
    name.endsWith('.heic') || name.endsWith('.heif');
}

async function decodeApplePhoto(file: File): Promise<Blob> {
  try {
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9,
    });
    return Array.isArray(converted) ? converted[0] : converted;
  } catch {
    throw new Error(
      'This Apple photo could not be converted. Choose “Most Compatible” photos in iPhone camera settings, or take a new photo.'
    );
  }
}

export async function preparePrescriptionPhoto(file: File): Promise<File> {
  if (!file.type.startsWith('image/') && !isApplePhoto(file)) {
    throw new Error('Prescription uploads must be photos');
  }
  const source = isApplePhoto(file) ? await decodeApplePhoto(file) : file;
  const image = await loadImage(source);
  let scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  let output: Blob | null = null;
  while (!output || output.size > MAX_OUTPUT_BYTES) {
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Photo compression is not available in this browser');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    for (const quality of [0.86, 0.78, 0.7, 0.62]) {
      output = await canvasBlob(canvas, quality);
      if (output.size <= MAX_OUTPUT_BYTES) break;
    }
    if (output && output.size > MAX_OUTPUT_BYTES) {
      if (Math.max(width, height) <= 900) {
        throw new Error('This prescription photo is too detailed to compress. Take a closer, clearer photo.');
      }
      scale *= 0.8;
    }
  }

  const base = file.name.replace(/\.[^.]+$/, '') || 'prescription';
  return new File([output], `${base}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
}
