import { ApiError, sendJson } from '../src/api/client';
import { sendOp } from '../src/features/sell/outbox/send';
import type { OutboxOp } from '../src/features/sell/outbox/types';
import { uploadPhoto } from '../src/features/sell/photoUpload';
import { fitRoom } from '../src/features/sell/pickPhotos';

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  sendJson: jest.fn(),
}));
jest.mock('../src/features/sell/photoUpload', () => ({ uploadPhoto: jest.fn(), preparePhoto: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));

const steps: string[] = [];
const json = sendJson as jest.Mock;
const upload = uploadPhoto as jest.Mock;

const op = {
  id: 'op1',
  kind: 'saveListing',
  clientKey: 'key1',
  input: { title: 'Cassava' },
  send: true,
  photos: [
    { clientId: 'a', blob: {} },
    { clientId: 'b', blob: {} },
  ],
  queuedAt: 1,
} as unknown as OutboxOp;

beforeEach(() => {
  steps.length = 0;
  json.mockImplementation(async (_m: string, path: string) => {
    const submit = path.endsWith('/submit');
    steps.push(submit ? 'submit' : 'save');
    return { id: 'l1', status: submit ? 'pending_review' : 'draft' };
  });
  upload.mockImplementation(async (_id: string, _blob: Blob, clientId: string) => {
    steps.push(`photo ${clientId}`);
    return { id: 'l1', status: 'draft' };
  });
});

describe('sending new produce with photos', () => {
  it('sends the photos before the review', async () => {
    const saved = await sendOp(op, 'token');
    expect(steps).toEqual(['save', 'photo a', 'photo b', 'submit']);
    expect(saved.status).toBe('pending_review');
  });

  it('keeps it a draft when a photo is refused, and still sends the others', async () => {
    upload.mockRejectedValueOnce(new ApiError(400, 'photo_not_uploaded'));
    const saved = await sendOp(op, 'token');
    expect(steps).toEqual(['save', 'photo b']);
    expect(saved.status).toBe('draft');
  });

  it('fails as a whole on a network problem, so it is tried again later', async () => {
    upload.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(sendOp(op, 'token')).rejects.toThrow('Failed to fetch');
    expect(steps).toEqual(['save']);
  });
});

it('keeps only as many photos as there is room for', () => {
  expect(fitRoom([1, 2, 3], 5)).toEqual({ kept: [1, 2, 3], leftOut: 0 });
  expect(fitRoom([1, 2, 3], 2)).toEqual({ kept: [1, 2], leftOut: 1 });
  expect(fitRoom([1], 0)).toEqual({ kept: [], leftOut: 1 });
});
