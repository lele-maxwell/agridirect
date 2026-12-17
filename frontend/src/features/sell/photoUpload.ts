// Sending one photo: shrink it on the phone, ask the API for a signed form, send the file
// straight to storage, then tell the API it is there. The API never receives the photo itself.
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { sendJson } from '../../api/client';
import type { ApiMyListing } from '../../api/types';
import { UploadError } from './outbox/run';

export const MAX_SIDE = 1280; // pixels on the longer side
export const MAX_BYTES = 5 * 1024 * 1024; // storage refuses anything bigger

interface UploadForm {
  key: string;
  url: string;
  fields: Record<string, string>;
}

/** The size to shrink to: the longer side becomes at most 1280, the shape stays. */
export function targetSize(width: number, height: number): { width?: number; height?: number } {
  if (Math.max(width, height) <= MAX_SIDE) return {};
  return width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE };
}

// Re-encoding also drops the location data a phone puts in a photo.
async function shrink(uri: string, width: number, height: number): Promise<Blob> {
  const size = targetSize(width, height);
  const actions = size.width || size.height ? [{ resize: size }] : [];
  const out = await manipulateAsync(uri, actions, { compress: 0.7, format: SaveFormat.JPEG });
  return (await fetch(out.uri)).blob();
}

/** Picked photo -> small JPEG, checked against the size limit. */
export async function preparePhoto(picked: { uri: string; width: number; height: number }): Promise<Blob> {
  const blob = await shrink(picked.uri, picked.width, picked.height);
  if (blob.size > MAX_BYTES) throw new Error('photo too big');
  return blob;
}

/** Sends a prepared photo. `clientId` (a UUID) makes the stored file name, so repeating it is safe. */
export async function uploadBlob(
  listingId: string,
  blob: Blob,
  clientId: string,
  token: string,
): Promise<ApiMyListing> {
  const form = await sendJson<UploadForm>('POST', `/me/listings/${listingId}/photos/upload`, token, {
    content_type: 'image/jpeg',
    client_id: clientId,
  });
  const body = new FormData();
  Object.entries(form.fields).forEach(([k, v]) => body.append(k, v));
  body.append('file', blob, 'photo.jpg'); // the file must come last
  const res = await fetch(form.url, { method: 'POST', body });
  if (!res.ok) throw new UploadError(res.status);
  return sendJson<ApiMyListing>('POST', `/me/listings/${listingId}/photos`, token, { key: form.key });
}
