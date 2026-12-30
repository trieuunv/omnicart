import css from './bar.css?inline';

interface BarState { visible: boolean; folded: boolean; lang: 'vi' | 'en'; translated: boolean; product: boolean; kept: boolean; compare: boolean }
interface BarActions {
  lang(lang: 'vi' | 'en'): void;
  translate(on: boolean): void;
  pin(as: 'kept' | 'compare', on: boolean): void;
  panel(): void;
  fold(folded: boolean): void;
}
const ICONS = {
  translate: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  save: '<path class="fill" d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  compare: '<path d="M8 3H4v18h4M16 3h4v18h-4M12 1v22"/>',
  panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/>',
  fold: '<path d="m15 18-6-6 6-6"/>',
  cart: '<path d="M3 4h3l3 11h9l2-8H7"/><circle cx="10" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>',
};

export class Bar {
  private root: HTMLDivElement;
  private toastBox: HTMLDivElement;
  private host = document.createElement('omnicart-bar');
  private buttons: Record<string, HTMLButtonElement> = {};
  private bar: HTMLDivElement;
  private state: BarState | null = null;
  private timer = 0;

  constructor(actions: BarActions) {
    const shadow = this.host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    this.root = document.createElement('div');
    this.root.className = 'wrap';
    this.toastBox = document.createElement('div');
    this.toastBox.className = 'toast';
    this.toastBox.setAttribute('role', 'status');
    this.toastBox.hidden = true;
    this.bar = document.createElement('div');
    this.bar.className = 'bar';
    this.bar.setAttribute('role', 'toolbar');
    this.bar.setAttribute('aria-label', 'OmniCart');
    this.root.append(this.toastBox, this.bar);
    shadow.append(style, this.root);

    const add = (key: string, icon: keyof typeof ICONS | null, label: string, className: string, onClick: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      if (icon) button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg>`;
      if (className === 'icon') { button.setAttribute('aria-label', label); button.title = label; } else { const span = document.createElement('span'); span.textContent = label; button.append(span); }
      button.addEventListener('click', onClick);
      this.buttons[key] = button;
      this.bar.append(button);
    };
    const separator = (key: string) => { const s = document.createElement('span'); s.className = 'sep'; s.dataset.key = key; this.bar.append(s); };
    add('open', 'cart', 'Mở thanh OmniCart', 'icon', () => actions.fold(false));
    add('vi', null, 'VI', 'lang', () => actions.lang('vi'));
    add('en', null, 'EN', 'lang', () => actions.lang('en'));
    this.buttons.vi!.title = 'Dịch sang tiếng Việt';
    this.buttons.en!.title = 'Dịch sang tiếng Anh';
    add('translate', 'translate', 'Dịch trang', '', () => actions.translate(!this.state?.translated));
    separator('product');
    add('kept', 'save', 'Lưu', '', () => actions.pin('kept', !this.state?.kept));
    add('compare', 'compare', 'So sánh', '', () => actions.pin('compare', !this.state?.compare));
    separator('end');
    add('panel', 'panel', 'Mở bảng', '', () => actions.panel());
    add('fold', 'fold', 'Thu gọn', 'icon', () => actions.fold(true));
  }
  render(state: BarState) {
    this.state = state;
    if (!this.host.isConnected) document.documentElement.append(this.host);
    this.bar.hidden = !state.visible;
    for (const [key, button] of Object.entries(this.buttons)) button.hidden = (key === 'open') !== state.folded;
    for (const s of this.bar.querySelectorAll<HTMLElement>('.sep')) s.hidden = state.folded || (s.dataset.key === 'product' && !state.product);
    if (!state.product) this.buttons.kept!.hidden = this.buttons.compare!.hidden = true;
    const press = (key: string, on: boolean, label?: string) => {
      this.buttons[key]!.setAttribute('aria-pressed', String(on));
      if (label) this.buttons[key]!.querySelector('span')!.textContent = label;
    };
    press('vi', state.lang === 'vi');
    press('en', state.lang === 'en');
    press('translate', state.translated, state.translated ? 'Xem bản gốc' : 'Dịch trang');
    press('kept', state.kept, state.kept ? 'Đã lưu' : 'Lưu');
    press('compare', state.compare, state.compare ? 'Đang so sánh' : 'So sánh');
  }
  toast = (text: string, tone: 'info' | 'error' = 'info') => {
    if (!this.host.isConnected) document.documentElement.append(this.host);
    this.toastBox.textContent = text;
    this.toastBox.className = `toast ${tone}`;
    this.toastBox.hidden = false;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.toastBox.hidden = true; }, tone === 'error' ? 6000 : 3000);
  };
}
