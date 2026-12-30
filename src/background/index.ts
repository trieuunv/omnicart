import { snapshotKey, errorText, type Reply, type ToWorker } from '../shared/messages';
import { parseRates } from '../shared/money';
import { loadRates } from '../shared/settings';
import { addSaved, dropFlag, recordPrice, toSaved, updateSaved } from '../shared/store';
import { packLines, parseGoogle, unpackLines } from '../shared/translate';
import type { Snapshot } from '../shared/types';

/* Exchange rates */
let downloadingRates: Promise<boolean> | null = null;
function downloadRates(): Promise<boolean> {
  if (!downloadingRates) {
    downloadingRates = (async () => {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD', { credentials: 'omit', cache: 'no-cache' });
        const rates = response.ok ? parseRates(await response.json()) : null;
        if (rates) await chrome.storage.local.set({ rates });
        return !!rates;
      } catch {
        return false; // Offline: the saved rates stay in use, with their date shown.
      } finally {
        downloadingRates = null;
      }
    })();
  }
  return downloadingRates;
}
async function refreshRates() {
  const rates = await loadRates();
  if (!rates || Date.now() > rates.next) await downloadRates();
}
// Runs whenever the worker wakes up: install, update, browser start and the alarm.
void refreshRates();
void chrome.alarms.get('rates').then((alarm) => { if (!alarm) void chrome.alarms.create('rates', { periodInMinutes: 360 }); });
chrome.alarms.onAlarm.addListener(() => void refreshRates());
chrome.runtime.onStartup.addListener(() => undefined);
chrome.runtime.onInstalled.addListener(() => undefined);

/* Translation */
const cache = new Map<string, string>();
async function askGoogle(text: string, from: string, to: string): Promise<string> {
  const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}`, {
    method: 'POST', body: new URLSearchParams({ q: text }), credentials: 'omit',
  });
  if (response.status === 429) throw new Error('Google Dịch đang giới hạn lượt dùng. Thử lại sau ít phút.');
  if (!response.ok) throw new Error(`Google Dịch báo lỗi ${response.status}.`);
  return parseGoogle(await response.json());
}
async function translate(texts: string[], from: string, to: string): Promise<string[]> {
  const key = (text: string) => `${from}>${to}:${text}`;
  const clean = texts.map((text) => text.replace(/\s+/g, ' ').trim().slice(0, 4000));
  const known = new Map<string, string>();
  for (const text of clean) { const hit = cache.get(key(text)); if (hit !== undefined || !text) known.set(text, hit ?? ''); }
  const groups = packLines([...new Set(clean)].filter((text) => !known.has(text)));
  const work = async () => {
    for (let group = groups.shift(); group; group = groups.shift()) {
      const lines = unpackLines(await askGoogle(group.join('\n'), from, to), group.length);
      for (const [i, text] of group.entries()) {
        const result = lines?.[i] ?? (await askGoogle(text, from, to)).trim();
        known.set(text, result);
        if (cache.size >= 5000) cache.delete(cache.keys().next().value!);
        cache.set(key(text), result);
      }
    }
  };
  await Promise.all([work(), work(), work()]);
  return clean.map((text) => known.get(text) ?? text);
}

async function handle(message: ToWorker, sender: chrome.runtime.MessageSender): Promise<unknown> {
  const tabId = sender.tab?.id;
  switch (message.type) {
    case 'translate':
      return translate(message.texts, message.from, message.to);
    case 'rates:refresh':
      return downloadRates();
    case 'snapshot': {
      if (tabId === undefined) return null;
      if (!message.snapshot) { await chrome.storage.session.remove(snapshotKey(tabId)); return null; }
      await chrome.storage.session.set({ [snapshotKey(tabId)]: message.snapshot });
      const { product } = message.snapshot;
      await updateSaved((saved) => recordPrice(saved, product, Date.now()));
      return null;
    }
    case 'pin': {
      if (tabId === undefined) return null;
      const snapshot = (await chrome.storage.session.get(snapshotKey(tabId)))[snapshotKey(tabId)] as Snapshot | undefined;
      if (!snapshot) throw new Error('Chưa đọc được sản phẩm này. Chờ trang tải xong rồi thử lại.');
      const { product, selected } = snapshot;
      await updateSaved((saved) => (message.on ? addSaved(saved, toSaved(product, selected, Date.now(), message.as)) : dropFlag(saved, product.id, message.as)));
      return null;
    }
    case 'panel:open':
      return null;
  }
}

chrome.runtime.onMessage.addListener((message: ToWorker, sender, sendResponse: (reply: Reply<unknown>) => void) => {
  // The panel opens only while the click that asked for it is still fresh, so nothing may run before this call.
  const opening = message.type === 'panel:open' && sender.tab ? chrome.sidePanel.open({ windowId: sender.tab.windowId }) : Promise.resolve();
  opening.then(() => handle(message, sender)).then((data) => sendResponse({ ok: true, data }), (error: unknown) => sendResponse({ ok: false, error: errorText(error) }));
  return true;
});
chrome.tabs.onRemoved.addListener((tabId) => void chrome.storage.session.remove(snapshotKey(tabId)));
