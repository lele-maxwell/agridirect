// Sending one photo: shrink it on the phone (and make a small copy for lists), ask the API for a signed form, send the file
// straight to storage, then tell the API it is there. The API never receives the photo itself.
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { sendJson } from '../../api/client';
import type { ApiMyListing } from '../../api/types';
import { shouldRetry, UploadError } from './outbox/run';

export const MAX_SIDE = 1280; // pixels on the longer side
export const SMALL_SIDE = 480; // the copy for lists and cards
export const MAX_BYTES = 5 * 1024 * 1024; // storage refuses anything bigger

interface UploadForm {
  key: string;
  url: string;
  fields: Record<string, string>;
}

/** The size to shrink to: the longer side becomes at most `max`, the shape stays. */
export function targetSize(
  width: number,
  height: number,
  max: number = MAX_SIDE,
): { width?: number; height?: number } {
  if (Math.max(width, height) <= max) return {};
  return width >= height ? { width: max } : { height: max };
}

export interface PickedPhoto {
  uri: string;
  width: number;
  height: number;
}

/** A photo ready to send. `small` is the copy for lists, when the photo is bigger than that. */
export interface ReadyPhoto {
  blob: Blob;
  small?: Blob;
}

// Re-encoding also drops the location data a phone puts in a photo.
async function shrink(photo: PickedPhoto, max: number): Promise<PickedPhoto & { blob: Blob }> {
  const size = targetSize(photo.width, photo.height, max);
  const actions = size.width || size.height ? [{ resize: size }] : [];
  const out = await manipulateAsync(photo.uri, actions, { compress: 0.7, format: SaveFormat.JPEG });
  const blob = await (await fetch(out.uri)).blob();
  return { uri: out.uri, width: out.width, height: out.height, blob };
}

/** Picked photo -> one JPEG, checked against the size limit. */
export async function prepareOne(picked: PickedPhoto, max: number = MAX_SIDE): Promise<Blob> {
  const { blob } = await shrink(picked, max);
  if (blob.size > MAX_BYTES) throw new Error('photo too big');
  return blob;
}

/** Picked photo -> the JPEG and its small copy. Without a small copy, lists show the full photo. */
export async function preparePhoto(picked: PickedPhoto): Promise<ReadyPhoto> {
  const full = await shrink(picked, MAX_SIDE);
  if (full.blob.size > MAX_BYTES) throw new Error('photo too big');
  if (Math.max(full.width, full.height) <= SMALL_SIDE) return { blob: full.blob };
  const small = await shrink(full, SMALL_SIDE).catch(() => undefined);
  return { blob: full.blob, small: small?.blob };
}

async function sendFile(form: UploadForm, blob: Blob): Promise<void> {
  const body = new FormData();
  Object.entries(form.fields).forEach(([k, v]) => body.append(k, v));
  body.append('file', blob, 'photo.jpg'); // the file must come last
  const res = await fetch(form.url, { method: 'POST', body });
  if (!res.ok) throw new UploadError(res.status);
}

/** Sends a prepared photo. `clientId` (a UUID) makes the stored file name, so repeating it is safe. */
export async function uploadPhoto(
  listingId: string,
  photo: ReadyPhoto,
  clientId: string,
  token: string,
): Promise<ApiMyListing> {
  const send = async (blob: Blob, small: boolean) => {
    const form = await sendJson<UploadForm>('POST', `/me/listings/${listingId}/photos/upload`, token, {
      content_type: 'image/jpeg',
      client_id: clientId,
      small,
    });
    await sendFile(form, blob);
    return form.key;
  };
  // The small copy first: the API looks for it when the photo is recorded.
  if (photo.small) {
    try {
      await send(photo.small, true);
    } catch (error) {
      if (shouldRetry(error)) throw error; // the full photo would fail too
    }
  }
  const key = await send(photo.blob, false);
  return sendJson<ApiMyListing>('POST', `/me/listings/${listingId}/photos`, token, { key });
}
