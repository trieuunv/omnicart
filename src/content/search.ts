import { isLatinQuery } from '../shared/glossary';
import { askWorker, errorText } from '../shared/messages';
import { SELECTORS } from './selectors';

/** Turns a Vietnamese or English query into Chinese before the site searches for it. */
export function watchSearch(enabled: () => boolean, notify: (text: string, tone?: 'info' | 'error') => void) {
  let busy = false;
  const inputOf = (target: EventTarget | null): HTMLInputElement | null => {
    if (!(target instanceof Element)) return null;
    if (target.matches(SELECTORS.searchInput)) return target as HTMLInputElement;
    return target.closest(SELECTORS.searchButton)?.closest('form')?.querySelector<HTMLInputElement>(SELECTORS.searchInput) ?? null;
  };
  const go = (input: HTMLInputElement, query: string) => {
    let base = new URL('https://s.taobao.com/search');
    try {
      const action = new URL(input.form?.getAttribute('action') ?? '', location.href);
      if (/(^|\.)(taobao|tmall)\.com$/.test(action.hostname) && /search/.test(action.pathname)) base = action;
    } catch { /* The default address works everywhere. */ }
    base.protocol = 'https:';
    base.searchParams.set('q', query);
    location.assign(base.href);
  };
  const intercept = (event: Event, input: HTMLInputElement | null) => {
    const query = input?.value.trim() ?? '';
    if (!input || !enabled() || !isLatinQuery(query)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy) return;
    busy = true;
    notify('Đang dịch từ khóa…');
    askWorker<string[]>({ type: 'translate', texts: [query], from: 'auto', to: 'zh-CN' }).then(
      ([answer]) => { notify(`${query}: ${answer || query}`); go(input, answer || query); },
      (error: unknown) => { notify(`${errorText(error)} Tìm bằng chữ gốc.`, 'error'); go(input, query); },
    ).finally(() => { busy = false; });
  };
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && event.target instanceof Element && event.target.matches(SELECTORS.searchInput)) intercept(event, event.target as HTMLInputElement);
  }, true);
  window.addEventListener('click', (event) => { if (!(event.target instanceof HTMLInputElement)) intercept(event, inputOf(event.target)); }, true);
  window.addEventListener('submit', (event) => intercept(event, (event.target as Element).querySelector<HTMLInputElement>(SELECTORS.searchInput)), true);
}
