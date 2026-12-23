// The outbox keeps changes that could not be sent yet (no network), in the order they were made,
// and sends them when the connection is back. Each item carries ids made up on the device, so a
// retry never creates a second listing or photo.
import type { ApiListingInput } from '../../../api/types';

export type OutboxOp =
  | {
      id: string;
      kind: 'saveListing';
      /** Sent with a new listing on every try; the API treats the same key as the same listing. */
      clientKey: string;
      /** Set when an existing draft is being changed. */
      listingId?: string;
      input: ApiListingInput;
      /** Send it for review after saving. */
      send: boolean;
      /** Photos chosen before the first save, already shrunk. Sent before the listing goes to review. */
      photos?: { clientId: string; blob: Blob; small?: Blob }[];
      queuedAt: number;
    }
  | {
      id: string;
      kind: 'addPhoto';
      listingId: string;
      /** Makes the stored file name, so the same photo sent twice is one file. */
      clientId: string;
      /** The photo, already shrunk. */
      blob: Blob;
      /** Its small copy for lists. */
      small?: Blob;
      queuedAt: number;
    };

export interface OutboxStore {
  all(): Promise<OutboxOp[]>;
  put(op: OutboxOp): Promise<void>;
  remove(id: string): Promise<void>;
}
