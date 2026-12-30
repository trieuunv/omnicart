import { useEffect, useMemo, useState } from 'react';
import { itemId } from '../shared/extract';
import { parseGlossary, translateOffline, hasChinese, convertJin, applyOwnTerms } from '../shared/glossary';
import { askWorker, errorText, snapshotKey } from '../shared/messages';
import type { Rates } from '../shared/money';
import { loadRates, loadSettings, onStorage, type Settings } from '../shared/settings';
import { loadOrders, loadSaved } from '../shared/store';
import type { Order, Saved, Snapshot } from '../shared/types';

export interface Stored { settings: Settings; rates: Rates | null; saved: Saved[]; orders: Order[] }
export function useStored(): Stored | null {
  const [stored, setStored] = useState<Stored | null>(null);
  useEffect(() => {
    const load = () => void Promise.all([loadSettings(), loadRates(), loadSaved(), loadOrders()]).then(([settings, rates, saved, orders]) => setStored({ settings, rates, saved, orders }));
    load();
    return onStorage(['settings', 'rates', 'saved', 'orders'], load);
  }, []);
  return stored;
}

export async function activeTab(): Promise<chrome.tabs.Tab | undefined> {
  return (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
}

/** The product on the tab the user is looking at. */
export function useSnapshot(): { snapshot: Snapshot | null; onItemPage: boolean } {
  const [state, setState] = useState<{ snapshot: Snapshot | null; onItemPage: boolean }>({ snapshot: null, onItemPage: false });
  useEffect(() => {
    const load = async () => {
      const tab = await activeTab();
      const id = itemId(tab?.url ?? '');
      const key = snapshotKey(tab?.id ?? -1);
      const snapshot = id ? ((await chrome.storage.session.get(key))[key] as Snapshot | undefined) : undefined;
      setState({ snapshot: snapshot?.product.id === id ? snapshot : null, onItemPage: !!id });
    };
    const run = () => void load();
    run();
    const onStorageChange = (_: unknown, area: string) => { if (area === 'session') run(); };
    chrome.storage.onChanged.addListener(onStorageChange);
    chrome.tabs.onActivated.addListener(run);
    chrome.tabs.onUpdated.addListener(run);
    return () => {
      chrome.storage.onChanged.removeListener(onStorageChange);
      chrome.tabs.onActivated.removeListener(run);
      chrome.tabs.onUpdated.removeListener(run);
    };
  }, []);
  return state;
}

/** Translations for the given texts: built-in terms at once, the rest when the service answers. */
export function useTranslated(texts: string[], settings: Settings): { tr: (text: string) => string; error: string } {
  const [online, setOnline] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const own = useMemo(() => parseGlossary(settings.glossary), [settings.glossary]);
  const keyOf = (text: string) => `${settings.lang}|${text}`;
  const missing = [...new Set(texts)].filter((t) => hasChinese(t) && !(keyOf(t) in online) && !translateOffline(t, settings.lang, own));
  const wanted = JSON.stringify(missing);
  useEffect(() => {
    if (!missing.length) return;
    let live = true;
    askWorker<string[]>({ type: 'translate', texts: missing.map((t) => convertJin(applyOwnTerms(t, own))), from: 'zh-CN', to: settings.lang }).then(
      (answers) => { if (live) { setOnline((old) => ({ ...old, ...Object.fromEntries(missing.map((t, i) => [keyOf(t), answers[i] || t])) })); setError(''); } },
      (e: unknown) => { if (live) setError(errorText(e)); },
    );
    return () => { live = false; };
  }, [wanted, settings.lang]);
  return { tr: (text) => (hasChinese(text) ? translateOffline(text, settings.lang, own) ?? online[keyOf(text)] ?? text : text), error };
}

export function useFlash(): [string, (text: string) => void] {
  const [text, setText] = useState('');
  useEffect(() => { if (!text) return; const t = setTimeout(() => setText(''), 2500); return () => clearTimeout(t); }, [text]);
  return [text, setText];
}
