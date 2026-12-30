import type { Snapshot } from './types';

export type ToWorker =
  | { type: 'translate'; texts: string[]; from: string; to: string }
  | { type: 'snapshot'; snapshot: Snapshot | null }
  | { type: 'rates:refresh' }
  | { type: 'panel:open' }
  | { type: 'pin'; as: 'kept' | 'compare'; on: boolean };
export type ToPage = { type: 'page:translate'; on: boolean } | { type: 'page:status' };
export interface PageStatus { translated: boolean; product: boolean }
export type Reply<T> = { ok: true; data: T } | { ok: false; error: string };

export async function askWorker<T = null>(message: ToWorker): Promise<T> {
  const reply = (await chrome.runtime.sendMessage(message)) as Reply<T> | undefined;
  if (!reply) throw new Error('Tiện ích chưa sẵn sàng. Tải lại trang rồi thử lại.');
  if (!reply.ok) throw new Error(reply.error);
  return reply.data;
}
export const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
export const snapshotKey = (tabId: number) => `tab:${tabId}`;
export const BRIDGE = 'omnicart:data';
