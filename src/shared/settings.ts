import type { Rates } from './money';
import type { Lang } from './types';

export interface CostSettings {
  /** CNY for the whole order. */
  domestic: number;
  /** In the main currency. */
  perKg: number;
  feePercent: number;
}
export interface Settings {
  lang: Lang;
  bilingual: boolean;
  autoTranslate: boolean;
  searchTranslate: boolean;
  prices: boolean;
  currency: string;
  second: string;
  rateMode: 'live' | 'custom';
  /** 1 CNY in each currency. */
  customRates: Record<string, number>;
  cost: CostSettings;
  bar: boolean;
  barFolded: boolean;
  /** Lines of "中文 = meaning". */
  glossary: string;
}
export const DEFAULTS: Settings = {
  lang: 'vi', bilingual: false, autoTranslate: false, searchTranslate: true, prices: true, currency: 'VND', second: '', rateMode: 'live', customRates: {},
  cost: { domestic: 0, perKg: 0, feePercent: 0 }, bar: true, barFolded: false, glossary: '',
};

export async function loadSettings(): Promise<Settings> {
  const stored = (await chrome.storage.local.get('settings')).settings as Partial<Settings> | undefined;
  return { ...DEFAULTS, ...stored, cost: { ...DEFAULTS.cost, ...stored?.cost } };
}
let queue: Promise<unknown> = Promise.resolve();
/** One change at a time, so quick changes do not overwrite each other. */
export function patchSettings(patch: Partial<Settings>): Promise<void> {
  const done = queue.then(async () => chrome.storage.local.set({ settings: { ...(await loadSettings()), ...patch } }));
  queue = done.catch(() => undefined);
  return done;
}
export async function loadRates(): Promise<Rates | null> {
  return ((await chrome.storage.local.get('rates')).rates as Rates | undefined) ?? null;
}
export function onStorage(keys: string[], listener: () => void, area = 'local'): () => void {
  const handler = (changes: object, changed: string) => { if (changed === area && keys.some((key) => key in changes)) listener(); };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}
