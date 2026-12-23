// Sending a profile photo or a certificate: shrink it, ask the API for a signed form, send the file
// straight to storage, then tell the API it is there. Same steps as a listing photo.
import { sendJson } from '../../api/client';
import type { ApiMe } from '../../api/types';
import { UploadError } from './outbox/run';
import { prepareOne } from './photoUpload';

const SHOP_PHOTO_SIDE = 640; // only ever shown as a circle

export type MediaKind = 'photo' | 'certificate';

interface UploadForm {
  key: string;
  url: string;
  fields: Record<string, string>;
}

export async function uploadMedia(
  kind: MediaKind,
  picked: { uri: string; width: number; height: number },
  token: string,
): Promise<ApiMe> {
  const blob = await prepareOne(picked, kind === 'photo' ? SHOP_PHOTO_SIDE : undefined);
  const form = await sendJson<UploadForm>('POST', `/me/${kind}/upload`, token, {
    content_type: 'image/jpeg',
  });
  const body = new FormData();
  Object.entries(form.fields).forEach(([k, v]) => body.append(k, v));
  body.append('file', blob, 'photo.jpg'); // the file must come last
  const res = await fetch(form.url, { method: 'POST', body });
  if (!res.ok) throw new UploadError(res.status);
  return sendJson<ApiMe>('POST', `/me/${kind}`, token, { key: form.key });
}
