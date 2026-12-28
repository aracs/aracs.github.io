/**
 * OAK Serinity SPA — Client-side photo compression & sample souvenir generator
 *
 * Every uploaded image is resized (longest edge <= PHOTO_MAX_DIM) and re-encoded
 * as a quality-tuned JPEG before previewing or uploading.
 */
import { PHOTO_MAX_DIM, PHOTO_QUALITY, TEST_SOUVENIR_SCENES } from './config.js';

export function createPhotoId() {
  return 'ph-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

/** Resize + JPEG-compress an image source (Blob, File, or data/object URL) */
export async function compressImageSource(source, metaPrefix = 'photo') {
  let image;
  let sourceWidth = 0;
  let sourceHeight = 0;

  if (typeof createImageBitmap === 'function' && (source instanceof Blob || source instanceof File)) {
    try {
      image = await createImageBitmap(source, { imageOrientation: 'from-image' });
      sourceWidth = image.width;
      sourceHeight = image.height;
    } catch {
      image = null;
    }
  }

  if (!image) {
    const url = source instanceof Blob ? URL.createObjectURL(source) : source;
    try {
      image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Invalid image'));
        img.src = url;
      });
      sourceWidth = image.naturalWidth || image.width;
      sourceHeight = image.naturalHeight || image.height;
    } finally {
      if (source instanceof Blob) URL.revokeObjectURL(url);
    }
  }

  let { width, height } = { width: sourceWidth, height: sourceHeight };
  if (width > PHOTO_MAX_DIM || height > PHOTO_MAX_DIM) {
    if (width > height) {
      height = Math.round((height * PHOTO_MAX_DIM) / width);
      width = PHOTO_MAX_DIM;
    } else {
      width = Math.round((width * PHOTO_MAX_DIM) / height);
      height = PHOTO_MAX_DIM;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  if (typeof image.close === 'function') image.close();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Compression failed'))),
      'image/jpeg',
      PHOTO_QUALITY
    );
  });

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Preview generation failed'));
    reader.readAsDataURL(blob);
  });

  const kb = Math.round(blob.size / 1024);
  return {
    id: createPhotoId(),
    blob,
    dataUrl,
    width,
    height,
    bytes: blob.size,
    meta: `${metaPrefix} · ${width}×${height}px · ~${kb} KB`,
    caption: '',
    fallbackUrl: 'https://placehold.co/800x600/EAE4DA/2D2722?text=OAK+Souvenir',
  };
}

/** Artistic canvas print used as the first test souvenir preset */
export function createTeaLoungeCanvasDataUrl() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, 800, 600);
  bgGrad.addColorStop(0, '#E8DFD2');
  bgGrad.addColorStop(0.55, '#D7CBB9');
  bgGrad.addColorStop(1, '#BFAEA0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 800, 600);

  ctx.fillStyle = 'rgba(45, 39, 34, 0.08)';
  ctx.beginPath();
  ctx.arc(400, 320, 210, Math.PI, 0);
  ctx.lineTo(610, 600);
  ctx.lineTo(190, 600);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C9B9A6';
  ctx.fillRect(0, 440, 800, 160);
  ctx.fillStyle = 'rgba(45, 39, 34, 0.08)';
  ctx.fillRect(0, 440, 800, 3);

  ctx.fillStyle = '#4B4138';
  ctx.beginPath();
  ctx.ellipse(360, 455, 62, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6A5D52';
  ctx.beginPath();
  ctx.moveTo(300, 410);
  ctx.quadraticCurveTo(305, 462, 360, 462);
  ctx.quadraticCurveTo(415, 462, 420, 410);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E5DACB';
  ctx.beginPath();
  ctx.ellipse(360, 410, 60, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7C876F';
  ctx.beginPath();
  ctx.ellipse(360, 411, 50, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 252, 247, 0.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  [345, 372].forEach((x, idx) => {
    ctx.beginPath();
    ctx.moveTo(x, 385);
    ctx.bezierCurveTo(x - 14, 345, x + 16, 315, x - 4, 270 - idx * 18);
    ctx.stroke();
  });

  ctx.strokeStyle = '#556353';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(495, 445);
  ctx.quadraticCurveTo(505, 310, 540, 210);
  ctx.stroke();

  const leaves = [
    [502, 355, -0.7],
    [512, 325, 0.65],
    [515, 290, -0.6],
    [526, 260, 0.55],
    [532, 230, -0.5],
  ];
  ctx.fillStyle = '#647361';
  leaves.forEach(([lx, ly, angle]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(16, 0, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.fillStyle = '#9D7356';
  ctx.beginPath();
  ctx.moveTo(478, 375);
  ctx.quadraticCurveTo(458, 425, 470, 458);
  ctx.lineTo(520, 458);
  ctx.quadraticCurveTo(532, 425, 512, 375);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(45, 39, 34, 0.35)';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('OAK Serinity · Sanctuary Lounge', 42, 558);

  return canvas.toDataURL('image/jpeg', 0.88);
}

/** Build a compressed sample photo from the curated presets (no CORS issues fallback-safe) */
export async function createSamplePhoto(cursor, lang) {
  const preset = TEST_SOUVENIR_SCENES[cursor % TEST_SOUVENIR_SCENES.length];
  const caption = lang === 'fr' ? preset.captionFr : preset.captionEn;

  if (preset.type === 'canvas') {
    const dataUrl = createTeaLoungeCanvasDataUrl();
    const blob = await (await fetch(dataUrl)).blob();
    return {
      ...(await compressImageSource(blob, preset.meta)),
      caption,
    };
  }

  try {
    const response = await fetch(preset.url, { mode: 'cors' });
    if (!response.ok) throw new Error('Sample fetch failed');
    const blob = await response.blob();
    return {
      ...(await compressImageSource(blob, preset.meta)),
      caption,
      fallbackUrl: preset.fallback,
    };
  } catch {
    // Offline / CORS: fall back to the locally drawn compressed canvas print
    const dataUrl = createTeaLoungeCanvasDataUrl();
    const blob = await (await fetch(dataUrl)).blob();
    return {
      ...(await compressImageSource(blob, preset.meta)),
      caption,
      fallbackUrl: preset.fallback,
    };
  }
}
