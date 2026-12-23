// The photo chooser: one or several photos at once, shrunk and ready to send.
import * as ImagePicker from 'expo-image-picker';

import { preparePhoto, type ReadyPhoto } from './photoUpload';

export const MAX_PHOTOS = 5;

export interface HeldPhoto extends ReadyPhoto {
  uri: string;
}

export interface Picked {
  photos: HeldPhoto[];
  /** Photos that could not be read or were too big. */
  failed: number;
  /** Photos picked beyond the room left. */
  leftOut: number;
}

/** Browsers do not enforce the limit in the chooser, so the extra ones are cut here. */
export function fitRoom<T>(items: T[], room: number): { kept: T[]; leftOut: number } {
  const kept = items.slice(0, Math.max(0, room));
  return { kept, leftOut: items.length - kept.length };
}

/** Opens the chooser. Nothing picked gives an empty result. */
export async function pickPhotos(room: number): Promise<Picked> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    allowsMultipleSelection: true,
    selectionLimit: room,
    orderedSelection: true,
  });
  const { kept, leftOut } = fitRoom(result.canceled ? [] : result.assets, room);
  const photos: HeldPhoto[] = [];
  let failed = 0;
  // One at a time: a cheap phone runs out of memory shrinking five big photos together.
  for (const asset of kept) {
    try {
      photos.push({ uri: asset.uri, ...(await preparePhoto(asset)) });
    } catch {
      failed += 1;
    }
  }
  return { photos, failed, leftOut };
}
