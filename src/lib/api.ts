import { backend } from './backend';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import type { Place, Thread, Message, Notification, Relok8User } from '../types/relok8';
const read = (operation: string, input: any = {}): Promise<any> => backend().query(api.domain.read, { operation, input });
const write = (operation: string, input: any = {}): Promise<any> => backend().mutation(api.domain.write, { operation, input });
export const getPlaces = (params?: any): Promise<Place[]> => read('places', params || {});
export const getThreads = (placeId?: string): Promise<Thread[]> => read('threads', placeId ? { placeId } : {});
export const createOrGetThread = (placeId: string): Promise<Thread> => write('createThread', { placeId });
export const getThreadMessages = async (threadId: string): Promise<Message[]> => { const messages = await read('messages', { threadId }); await write('markThreadRead', { threadId }).catch(() => {}); return messages; };
export const sendThreadMessage = (threadId: string, body: string): Promise<{ message: Message; thread: Thread; onloReply?: Message }> => write('sendMessage', { threadId, body });
export const takeOverThread = (threadId: string): Promise<Thread> => write('takeover', { threadId });
export const hideThread = (threadId: string): Promise<Thread> => write('hideThread', { threadId });
export const restoreThread = (threadId: string): Promise<Thread> => write('restoreThread', { threadId });
export const hideMessage = (messageId: string): Promise<Message> => write('hideMessage', { messageId });
export const restoreMessage = (messageId: string): Promise<Message> => write('restoreMessage', { messageId });
export const askOnloNow = (threadId: string, locale: 'en' | 'pl' = 'en'): Promise<{ draft: { id: string; content: string }; thread: Thread }> => backend().action((api as any).services.threadAssistant, { threadId, locale });
export const getPlaceRoomMessages = async (placeId: string): Promise<Message[]> => { const messages: Message[] = await read('roomMessages', { placeId }); if (messages.length) await write('markRoomRead', { placeId, readThrough: messages[messages.length - 1].createdAt }).catch(() => {}); return messages; };
export const sendPlaceRoomMessage = (placeId: string, body: string): Promise<Message> => write('roomMessage', { placeId, body });
export const onloTranslate = (text: string, targetLang: 'en' | 'pl'): Promise<string> => backend().action(api.services.helper, { action: 'translate', text, targetLang });
export const getNotifications = (): Promise<Notification[]> => read('notifications');
export const markNotificationRead = (id: string): Promise<void> => write('markRead', { id });
export const hideNotification = (id: string): Promise<Notification> => write('hideNotification', { id });
export const restoreNotification = (id: string): Promise<Notification> => write('restoreNotification', { id });
export const getRewards = (userId?: string): Promise<any> => read('rewards', userId ? { userId } : {});
export const getCurrentDevUser = (): Promise<Relok8User | null> => read('currentUser');
export const updateUserAvailability = (isAvailable: boolean, quietHours?: { enabled: boolean; start: string; end: string }): Promise<Relok8User> => write('availability', { isAvailable, ...(quietHours ? { quietHours } : {}) });
export function startPolling(callback: () => void | Promise<void>, intervalMs = 3000): () => void {
  let pending = false;
  const timer = setInterval(async () => { if (pending) return; pending = true; try { await callback(); } catch { /* Screens display their own load errors. */ } finally { pending = false; } }, intervalMs);
  return () => clearInterval(timer);
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Convert a local data URL without issuing a fetch request blocked by connect-src CSP. */
export function dataImageToBlob(source: string): Blob {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(source);
  if (!match || !IMAGE_TYPES.has(match[1])) throw new Error('Upload JPEG, PNG, or WebP photos from your device.');
  try {
    const binary = atob(match[2].replace(/[\r\n]/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: match[1] });
  } catch {
    throw new Error('One photo could not be read. Remove it and upload it again.');
  }
}

export async function uploadListingPhotos(images: string[]): Promise<string[]> {
  if (images.length > 12) throw new Error('Choose at most 12 photos.');
  const urls: string[] = [];
  for (let index = 0; index < images.length; index += 1) {
    const blob = dataImageToBlob(images[index]);
    if (blob.size === 0 || blob.size > 1_500_000) throw new Error(`Photo ${index + 1} must be below 1.5 MB.`);

    let uploadUrl: string;
    try {
      uploadUrl = await backend().mutation(api.uploads.generateUploadUrl, {});
    } catch (error: any) {
      throw new Error(error?.message || 'Could not prepare the photo upload. Please sign in again and retry.');
    }

    if (uploadUrl.startsWith('mock://upload/')) {
      const storageId = uploadUrl.replace('mock://upload/', '');
      const { mockStore } = await import('./mocks/store');
      mockStore.saveUploadedPhoto(storageId, images[index]);
      try {
        urls.push(await backend().mutation(api.uploads.claim, { storageId: storageId as Id<'_storage'> }));
      } catch (error: any) {
        throw new Error(error?.message || `Photo ${index + 1} could not be verified. Please upload it again.`);
      }
      continue;
    }

    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), 30_000);
    let response: Response;
    try {
      response = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': blob.type },
        body: blob,
        signal: controller.signal,
      });
    } catch {
      throw new Error(`Photo ${index + 1} could not reach secure storage. Check your connection and try publishing again.`);
    } finally {
      globalThis.clearTimeout(timeout);
    }
    if (!response.ok) throw new Error(`Photo ${index + 1} upload failed. Please try publishing again.`);

    let storageId: string;
    try {
      const payload = await response.json();
      storageId = payload.storageId;
      if (typeof storageId !== 'string' || !storageId) throw new Error();
    } catch {
      throw new Error(`Photo ${index + 1} upload returned an invalid response. Please try again.`);
    }
    try {
      urls.push(await backend().mutation(api.uploads.claim, { storageId: storageId as Id<'_storage'> }));
    } catch (error: any) {
      throw new Error(error?.message || `Photo ${index + 1} could not be verified. Please upload it again.`);
    }
  }
  return urls;
}
