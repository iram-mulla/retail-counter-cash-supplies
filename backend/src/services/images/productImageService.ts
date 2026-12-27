import { createHash, randomUUID } from 'crypto';
import { access, mkdir, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { ENV } from '../../config/env';

const imageTypes = [
  { mimeType: 'image/jpeg', extension: 'jpg' },
  { mimeType: 'image/png', extension: 'png' },
  { mimeType: 'image/webp', extension: 'webp' },
] as const;

export function getProductImageDirectory(): string {
  if (ENV.NODE_ENV === 'test') {
    return path.join(os.tmpdir(), `retail-cash-test-uploads-${process.pid}`);
  }
  return path.resolve(__dirname, '../../../uploads/products');
}

export function isLocalProductImageStorageAvailable(nodeEnv: string): boolean {
  return (
    ENV.PRODUCT_IMAGE_PROVIDER === 'local' &&
    (nodeEnv === 'development' || nodeEnv === 'test')
  );
}

function isCloudinaryConfigured(): boolean {
  return !!(
    ENV.CLOUDINARY_CLOUD_NAME &&
    /^[a-z0-9-]+$/i.test(ENV.CLOUDINARY_CLOUD_NAME) &&
    ENV.CLOUDINARY_API_KEY &&
    ENV.CLOUDINARY_API_SECRET
  );
}

export function isProductImageStorageAvailable(nodeEnv = ENV.NODE_ENV): boolean {
  return (
    isLocalProductImageStorageAvailable(nodeEnv) ||
    (ENV.PRODUCT_IMAGE_PROVIDER === 'cloudinary' && isCloudinaryConfigured())
  );
}

function detectImageType(buffer: Buffer): (typeof imageTypes)[number] | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return imageTypes[0];
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return imageTypes[1];
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return imageTypes[2];
  }
  return null;
}

export async function storeProductImage(
  buffer: Buffer,
  fetcher: typeof fetch = fetch
): Promise<{ imageUrl: string; mimeType: string }> {
  const imageType = detectImageType(buffer);
  if (!imageType) {
    throw new Error('Unsupported image content. Upload a JPEG, PNG, or WebP image.');
  }

  if (ENV.PRODUCT_IMAGE_PROVIDER === 'cloudinary') {
    if (!isCloudinaryConfigured()) {
      throw new Error('Cloudinary product image storage is selected but not configured.');
    }
    return uploadToCloudinary(buffer, imageType, fetcher);
  }
  if (!isLocalProductImageStorageAvailable(ENV.NODE_ENV)) {
    throw new Error('Product image storage is not configured for this environment.');
  }

  const directory = getProductImageDirectory();
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}.${imageType.extension}`;
  await writeFile(path.join(directory, filename), buffer, { flag: 'wx' });

  return {
    imageUrl: `/uploads/products/${filename}`,
    mimeType: imageType.mimeType,
  };
}

async function uploadToCloudinary(
  buffer: Buffer,
  imageType: (typeof imageTypes)[number],
  fetcher: typeof fetch
): Promise<{ imageUrl: string; mimeType: string }> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const publicId = randomUUID();
  const parameters: Record<string, string> = {
    public_id: publicId,
    timestamp,
  };
  if (ENV.CLOUDINARY_FOLDER) parameters.folder = ENV.CLOUDINARY_FOLDER;

  const canonicalParameters = Object.keys(parameters)
    .sort()
    .map((key) => `${key}=${parameters[key]}`)
    .join('&');
  const signature = createHash('sha256')
    .update(`${canonicalParameters}${ENV.CLOUDINARY_API_SECRET}`)
    .digest('hex');
  const form = new FormData();
  const imageBytes = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(imageBytes).set(buffer);
  form.append(
    'file',
    new Blob([imageBytes], { type: imageType.mimeType }),
    `product.${imageType.extension}`
  );
  form.append('api_key', ENV.CLOUDINARY_API_KEY);
  form.append('timestamp', timestamp);
  form.append('public_id', publicId);
  if (ENV.CLOUDINARY_FOLDER) form.append('folder', ENV.CLOUDINARY_FOLDER);
  form.append('signature', signature);

  let response: Response;
  try {
    response = await fetcher(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(ENV.CLOUDINARY_CLOUD_NAME)}/image/upload`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(15_000),
      }
    );
  } catch {
    throw new Error('Cloudinary product image upload request failed.');
  }
  if (!response.ok) {
    throw new Error(`Cloudinary product image upload failed (HTTP ${response.status}).`);
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error('Cloudinary returned an invalid product image response.');
  }
  if (
    typeof result !== 'object' ||
    result === null ||
    !('secure_url' in result) ||
    typeof result.secure_url !== 'string'
  ) {
    throw new Error('Cloudinary returned an invalid product image response.');
  }
  let imageUrl: URL;
  try {
    imageUrl = new URL(result.secure_url);
  } catch {
    throw new Error('Cloudinary returned an unexpected product image URL.');
  }
  if (
    imageUrl.protocol !== 'https:' ||
    imageUrl.hostname !== 'res.cloudinary.com' ||
    !imageUrl.pathname.startsWith(`/${ENV.CLOUDINARY_CLOUD_NAME}/image/upload/`)
  ) {
    throw new Error('Cloudinary returned an unexpected product image URL.');
  }
  return { imageUrl: imageUrl.toString(), mimeType: imageType.mimeType };
}

export async function productImageExists(imageUrl: string): Promise<boolean> {
  const match = /^\/uploads\/products\/([a-f0-9-]{36}\.(?:png|jpe?g|webp))$/i.exec(imageUrl);
  if (!imageUrl.startsWith('/uploads/products/')) return true;
  if (!match) return false;
  try {
    await access(path.join(getProductImageDirectory(), match[1]));
    return true;
  } catch {
    return false;
  }
}
