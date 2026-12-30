import { itemUrl, skuFor, skuName } from './extract';
import { convertLabel, formatMoney, type Rates } from './money';
import type { Settings } from './settings';
import type { Order, OrderStatus, Product, Saved } from './types';

export const STATUSES: Record<OrderStatus, string> = { ordered: 'Đã đặt', shipped: 'Shop đã gửi', warehouse: 'Đã đến kho', done: 'Đã nhận' };
const HISTORY_LIMIT = 200;
export const MAX_COMPARE = 6;

export async function loadSaved(): Promise<Saved[]> { return ((await chrome.storage.local.get('saved')).saved as Saved[] | undefined) ?? []; }
export async function loadOrders(): Promise<Order[]> { return ((await chrome.storage.local.get('orders')).orders as Order[] | undefined) ?? []; }
/** The panel and the worker may write at the same moment, so each change holds a lock. */
export const updateSaved = (change: (saved: Saved[]) => Saved[]) =>
  navigator.locks.request('saved', async () => { const before = await loadSaved(); const after = change(before); if (after !== before) await chrome.storage.local.set({ saved: after }); });
export const updateOrders = (change: (orders: Order[]) => Order[]) =>
  navigator.locks.request('orders', async () => chrome.storage.local.set({ orders: change(await loadOrders()) }));

export const currentPrice = (product: Product, skuId: string) => product.skus.find((s) => s.id === skuId)?.price ?? product.price;

export function toSaved(product: Product, selected: string[], now: number, as: 'kept' | 'compare'): Saved {
  const skuId = skuFor(product, selected)?.id ?? '';
  const price = currentPrice(product, skuId);
  return {
    id: product.id, url: itemUrl(product.id, product.shop.tmall, skuId), title: product.title, image: product.images[0] ?? '', skuId, sku: skuName(product, selected), shop: product.shop, sold: product.sold,
    shipping: product.shipping, note: '', tags: [], compare: as === 'compare', kept: as === 'kept', savedAt: now, history: price === null ? [] : [{ at: now, price }],
  };
}
/** Adds the item, or turns the flag on when it is already there. Notes, tags and price history stay. */
export function addSaved(saved: Saved[], item: Saved): Saved[] {
  const old = saved.find((s) => s.id === item.id);
  if (!old) return [item, ...saved];
  return saved.map((s) => (s === old ? { ...s, compare: s.compare || item.compare, kept: s.kept || item.kept } : s));
}
export const dropFlag = (saved: Saved[], id: string, flag: 'compare' | 'kept'): Saved[] =>
  saved.map((s) => (s.id === id ? { ...s, [flag]: false } : s)).filter((s) => s.compare || s.kept);

/** Records a price only when it differs from the last one. A partial reading may show another variant, so it is ignored. */
export function recordPrice(saved: Saved[], product: Product, now: number): Saved[] {
  const item = saved.find((s) => s.id === product.id);
  const price = item && !product.partial ? currentPrice(product, item.skuId) : null;
  if (!item || price === null || item.history.at(-1)?.price === price) return saved;
  // The first price is what every later one is compared with, so it is never dropped.
  const history = [...item.history, { at: now, price }];
  return saved.map((s) => (s === item ? { ...s, history: history.length > HISTORY_LIMIT ? [history[0]!, ...history.slice(1 - HISTORY_LIMIT)] : history } : s));
}

export function agentText(order: Pick<Order, 'title' | 'url' | 'sku' | 'quantity' | 'price' | 'note'>, settings: Settings, rates: Rates | null): string {
  const total = order.price * order.quantity;
  const converted = convertLabel(total, settings, rates);
  return [
    order.title,
    `Link: ${order.url}`,
    order.sku && `Phân loại: ${order.sku}`,
    `Số lượng: ${order.quantity}`,
    order.price > 0 && `Giá: ${formatMoney(order.price, 'CNY')}${order.quantity > 1 ? ` × ${order.quantity} = ${formatMoney(total, 'CNY')}` : ''}${converted && ` (${converted})`}`,
    order.note && `Ghi chú: ${order.note}`,
  ].filter(Boolean).join('\n');
}

const cell = (value: string | number) => {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};
export function ordersCsv(orders: Order[]): string {
  const rows = orders.map((o) => [new Date(o.createdAt).toISOString().slice(0, 10), o.title, o.sku, o.quantity, o.price, +(o.price * o.quantity).toFixed(2), o.tracking, STATUSES[o.status], o.url, o.note]);
  // The mark at the start makes Excel read UTF-8.
  return `\ufeff${[['Ngày', 'Sản phẩm', 'Phân loại', 'Số lượng', 'Đơn giá (CNY)', 'Thành tiền (CNY)', 'Mã vận đơn', 'Trạng thái', 'Liên kết', 'Ghi chú'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}`;
}

export interface Backup { app: 'omnicart'; version: 1; settings: Settings; saved: Saved[]; orders: Order[] }
/** Checks a backup file before anything is replaced. */
export function parseBackup(input: string): Backup {
  let data: Partial<Backup> | null = null;
  try { data = JSON.parse(input) as Partial<Backup> | null; } catch { /* reported below */ }
  if (data?.app !== 'omnicart' || !Array.isArray(data.saved) || !Array.isArray(data.orders) || typeof data.settings !== 'object') throw new Error('Tệp này không phải bản sao lưu của OmniCart.');
  const saved = data.saved.filter((s) => s && /^\d+$/.test(s.id) && itemUrlOk(s.url) && Array.isArray(s.history) && Array.isArray(s.tags) && typeof s.shop === 'object' && s.shop);
  const orders = data.orders.filter((o) => o && typeof o.id === 'string' && typeof o.title === 'string' && (o.url === '' || itemUrlOk(o.url)) && Number.isFinite(o.price) && Number.isFinite(o.quantity) && o.status in STATUSES);
  return { app: 'omnicart', version: 1, settings: data.settings as Settings, saved, orders };
}
/** Links from files and typed text are opened later, so only web links pass. */
export const itemUrlOk = (url: unknown) => typeof url === 'string' && /^https?:\/\//.test(url);
