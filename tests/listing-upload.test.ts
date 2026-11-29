import { afterEach, describe, expect, test, vi } from 'vitest';
import { configureBackend } from '../src/lib/backend';
import { dataImageToBlob, uploadListingPhotos } from '../src/lib/api';

const jpegData = `data:image/jpeg;base64,${btoa('test-image-bytes')}`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listing photo publishing', () => {
  test('decodes local data URLs without making a fetch request', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const blob = dataImageToBlob(jpegData);
    expect(blob.type).toBe('image/jpeg');
    expect(blob.size).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('uploads the decoded photo only to the generated storage URL', async () => {
    const mutation = vi.fn(async (_reference: unknown, args: Record<string, unknown>) => (
      args.storageId ? 'https://storage.example.test/photo.jpg' : 'https://upload.example.test/photo'
    ));
    configureBackend({ mutation } as any);
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      expect(String(input)).toBe('https://upload.example.test/photo');
      expect(init?.method).toBe('POST');
      expect(init?.body).toBeInstanceOf(Blob);
      return Response.json({ storageId: 'storage_test' });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(uploadListingPhotos([jpegData])).resolves.toEqual(['https://storage.example.test/photo.jpg']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mutation).toHaveBeenCalledTimes(2);
  });

  test('shows a useful storage error instead of a generic fetch failure', async () => {
    configureBackend({ mutation: vi.fn(async () => 'https://upload.example.test/photo') } as any);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(uploadListingPhotos([jpegData])).rejects.toThrow('could not reach secure storage');
  });

  test('rejects malformed or unsupported local photo data', () => {
    expect(() => dataImageToBlob('data:image/gif;base64,R0lGODlhAQABAIAAAAUEBA==')).toThrow('JPEG, PNG, or WebP');
    expect(() => dataImageToBlob('https://example.test/photo.jpg')).toThrow('from your device');
  });
});
