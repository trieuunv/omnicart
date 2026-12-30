import { itemId } from '../shared/extract';
import { askWorker, errorText, type PageStatus, type ToPage } from '../shared/messages';
import { compactLabel, convertLabel, rateOf, type Rates } from '../shared/money';
import { DEFAULTS, loadRates, loadSettings, onStorage, patchSettings, type Settings } from '../shared/settings';
import { loadSaved } from '../shared/store';
import type { Saved } from '../shared/types';
import { Bar } from './bar';
import { annotate, clearPrices } from './prices';
import { ProductReader } from './product';
import { watchSearch } from './search';
import { PageTranslator } from './translator';

let settings: Settings = DEFAULTS;
let rates: Rates | null = null;
let saved: Saved[] = [];
let hasProduct = false;

const attempt = (work: Promise<unknown>) => void work.catch((error: unknown) => bar.toast(errorText(error), 'error'));
const bar = new Bar({
  lang: (lang) => attempt(patchSettings({ lang })),
  translate: (on) => setTranslated(on),
  pin: (as, on) => attempt(askWorker({ type: 'pin', as, on }).then(() => bar.toast(as === 'kept' ? (on ? 'Đã lưu vào danh sách' : 'Đã bỏ khỏi danh sách') : on ? 'Đã thêm vào bảng so sánh' : 'Đã bỏ khỏi bảng so sánh'))),
  panel: () => attempt(askWorker({ type: 'panel:open' })),
  fold: (barFolded) => attempt(patchSettings({ barFolded })),
});
const translator = new PageTranslator((message) => bar.toast(message, 'error'));
const reader = new ProductReader((snapshot) => {
  hasProduct = true;
  render();
  attempt(askWorker({ type: 'snapshot', snapshot }));
});

function render() {
  const item = saved.find((s) => s.id === itemId(location.href));
  bar.render({ visible: settings.bar, folded: settings.barFolded, lang: settings.lang, translated: translator.on, product: hasProduct, kept: !!item?.kept, compare: !!item?.compare });
}
function setTranslated(on: boolean) {
  if (on) translator.start(settings);
  else translator.stop();
  render();
}
const priceLabel = (cny: number) => ({ full: convertLabel(cny, settings, rates), short: compactLabel(cny, settings, rates) });
const refreshPrices = (root: Element = document.body) => { if (settings.prices) annotate(root, priceLabel); };
let askingRates = false;
function ensureRates() {
  if (!settings.prices || askingRates || rateOf(settings.currency, settings, rates) !== null) return;
  askingRates = true;
  void askWorker<boolean>({ type: 'rates:refresh' }).catch(() => false).finally(() => { askingRates = false; });
}

/* Follow what the page adds or rewrites. */
const changed = new Set<Element>();
let timer = 0;
function flush() {
  timer = 0;
  const roots = [...changed].filter((el) => el.isConnected);
  changed.clear();
  for (const el of roots.length > 60 ? [document.body] : roots) {
    if (roots.length <= 60 && roots.some((other) => other !== el && other.contains(el))) continue;
    // A price may be spread over siblings, so the check starts a little higher.
    refreshPrices(el.parentElement?.parentElement?.parentElement ?? document.body);
    translator.scan(el);
  }
  reader.update();
}
const observer = new MutationObserver((records) => {
  for (const record of records) {
    const el = record.target instanceof Element ? record.target : record.target.parentElement;
    if (el) changed.add(el);
  }
  if (changed.size && !timer) timer = window.setTimeout(flush, 250);
});

async function start() {
  [settings, rates, saved] = await Promise.all([loadSettings(), loadRates(), loadSaved()]);
  if (document.readyState === 'loading') await new Promise((done) => document.addEventListener('DOMContentLoaded', done, { once: true }));
  for (const [file, unicodeRange] of [['latin', 'U+0-24F,U+2000-206F,U+20A0-20CF'], ['vietnamese', 'U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9,U+20AB']]) {
    document.fonts.add(new FontFace('OmniCart Inter', `url(${chrome.runtime.getURL(`fonts/inter-${file}-wght-normal.woff2`)})`, { weight: '100 900', unicodeRange }));
  }
  refreshPrices();
  ensureRates();
  setTranslated(settings.autoTranslate);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  reader.update();
  if (itemId(location.href)) window.setTimeout(() => reader.update(true), 4000);
}
void start();
watchSearch(() => settings.searchTranslate && !/(^|\.)1688\.com$/.test(location.hostname), bar.toast);

let moved = 0;
const onMove = () => { if (translator.on && !moved) moved = window.setTimeout(() => { moved = 0; translator.flush(); }, 200); };
window.addEventListener('scroll', onMove, { passive: true, capture: true });
window.addEventListener('pointerover', onMove, { passive: true }); // Menus that only show on hover.
window.addEventListener('click', () => window.setTimeout(() => reader.update(), 300), true);

onStorage(['settings', 'rates', 'saved'], () => void (async () => {
  const before = settings;
  [settings, rates, saved] = await Promise.all([loadSettings(), loadRates(), loadSaved()]);
  if (!document.body) return;
  if (settings.prices) { refreshPrices(); ensureRates(); } else clearPrices();
  if (translator.on && (before.lang !== settings.lang || before.bilingual !== settings.bilingual || before.glossary !== settings.glossary)) translator.start(settings);
  render();
})());

chrome.runtime.onMessage.addListener((message: ToPage, _sender, reply: (status: PageStatus) => void) => {
  if (message.type === 'page:translate') setTranslated(message.on);
  reply({ translated: translator.on, product: hasProduct });
});
