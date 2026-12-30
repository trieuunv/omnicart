import type { CostSettings, Settings } from './settings';

export interface Rates { rates: Record<string, number>; updated: number; next: number }

export const CURRENCIES: Record<string, { name: string; symbol: string; digits: number }> = {
  VND: { name: 'Đồng Việt Nam', symbol: '₫', digits: 0 },
  USD: { name: 'Đô la Mỹ', symbol: '$', digits: 2 },
  JPY: { name: 'Yên Nhật', symbol: 'JP¥', digits: 0 },
  EUR: { name: 'Euro', symbol: '€', digits: 2 },
  KRW: { name: 'Won Hàn Quốc', symbol: '₩', digits: 0 },
  GBP: { name: 'Bảng Anh', symbol: '£', digits: 2 },
  AUD: { name: 'Đô la Úc', symbol: 'A$', digits: 2 },
  CAD: { name: 'Đô la Canada', symbol: 'C$', digits: 2 },
  SGD: { name: 'Đô la Singapore', symbol: 'S$', digits: 2 },
  THB: { name: 'Baht Thái', symbol: '฿', digits: 0 },
  MYR: { name: 'Ringgit Malaysia', symbol: 'RM', digits: 2 },
  TWD: { name: 'Đô la Đài Loan', symbol: 'NT$', digits: 0 },
};

/** Reads open.er-api.com's USD table and turns it into "1 CNY = ?". */
export function parseRates(input: unknown): Rates | null {
  const data = input as { result?: string; rates?: Record<string, unknown>; time_last_update_unix?: number; time_next_update_unix?: number } | null;
  const cny = data?.rates?.CNY;
  if (data?.result !== 'success' || typeof cny !== 'number' || !(cny > 0)) return null;
  const rates: Record<string, number> = {};
  for (const code of Object.keys(CURRENCIES)) {
    const rate = data.rates![code];
    if (typeof rate === 'number' && rate > 0) rates[code] = rate / cny;
  }
  return rates.VND ? { rates, updated: (data.time_last_update_unix ?? 0) * 1000, next: (data.time_next_update_unix ?? 0) * 1000 } : null;
}

/** 1 CNY in `code`. A currency without a manual rate falls back to the live one. */
export function rateOf(code: string, settings: Pick<Settings, 'rateMode' | 'customRates'>, rates: Rates | null): number | null {
  const custom = settings.customRates[code];
  if (settings.rateMode === 'custom' && custom && custom > 0) return custom;
  return rates?.rates[code] ?? null;
}

const group = (value: number, digits: number) => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export function formatMoney(value: number, code: string): string {
  if (code === 'CNY') return `¥${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  const { symbol, digits } = CURRENCIES[code] ?? { symbol: code, digits: 2 };
  return code === 'VND' ? `${group(value, 0)}${symbol}` : `${symbol}${group(value, digits)}`;
}
/** Đồng amounts are rounded to the thousand: the smaller digits are noise in a converted price. */
const roundFor = (value: number, code: string) => (code === 'VND' && value >= 10_000 ? Math.round(value / 1000) * 1000 : value);

type PriceSettings = Pick<Settings, 'currency' | 'second' | 'rateMode' | 'customRates'>;
/** "~700,000₫ | $27.50", or an empty string without a rate. */
export function convertLabel(cny: number, settings: PriceSettings, rates: Rates | null): string {
  const parts = [settings.currency, settings.second].flatMap((code, i, all) => {
    const rate = code && all.indexOf(code) === i ? rateOf(code, settings, rates) : null;
    return rate ? [formatMoney(roundFor(cny * rate, code!), code!)] : [];
  });
  return parts.length ? `~${parts.join(' | ')}` : '';
}

/** "~54.3tr₫" for places too narrow for the full label. Only the main currency. */
export function compactLabel(cny: number, settings: PriceSettings & Pick<Settings, 'lang'>, rates: Rates | null): string {
  const rate = rateOf(settings.currency, settings, rates);
  if (!rate) return '';
  const value = cny * rate;
  const [unit, suffix] = value >= 1e6 ? [1e6, settings.lang === 'vi' ? 'tr' : 'M'] : value >= 1e4 ? [1e3, 'k'] : [1, ''];
  const { symbol, digits } = CURRENCIES[settings.currency] ?? { symbol: settings.currency, digits: 2 };
  const text = unit === 1 ? group(value, digits) : (value / unit).toLocaleString('en-US', { maximumFractionDigits: 1 }) + suffix;
  return settings.currency === 'VND' ? `~${text}${symbol}` : `~${symbol}${text}`;
}

export interface Landed { goods: number; domestic: number; fee: number; freight: number; total: number; each: number }
/** Everything in the target currency. `rate` is 1 CNY in that currency. */
export function landedCost(input: { price: number; quantity: number; weightKg: number; rate: number } & CostSettings): Landed {
  const n = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
  const quantity = Math.max(1, Math.floor(n(input.quantity)));
  const goods = n(input.price) * quantity * input.rate;
  const domestic = n(input.domestic) * input.rate;
  const fee = ((goods + domestic) * n(input.feePercent)) / 100;
  const freight = n(input.weightKg) * n(input.perKg);
  const total = goods + domestic + fee + freight;
  return { goods, domestic, fee, freight, total, each: total / quantity };
}

const NUMBER = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const toNumber = (text: string, wan?: string) => Number(text.replaceAll(',', '')) * (wan ? 10_000 : 1);
/** Prices in one run of text: "¥12.5", "¥12-30", "¥1.2万", or a text that is only "199元". */
export function findPrices(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(new RegExp(`[¥￥]\\s*(${NUMBER})\\s*(万)?(?:\\s*[-~–]\\s*(${NUMBER})\\s*(万)?)?`, 'g'))) {
    found.push(toNumber(m[1]!, m[2]));
    if (m[3]) found.push(toNumber(m[3], m[4]));
  }
  const yuan = new RegExp(`^\\s*(?:约|共|合计|现价|原价|价格)?[:：]?\\s*(${NUMBER})\\s*(万)?元起?\\s*$`).exec(text);
  if (!found.length && yuan) found.push(toNumber(yuan[1]!, yuan[2]));
  return found.filter((value) => value > 0 && value < 1e8);
}
/**
 * Whether the text of the next element continues an unfinished price.
 * "¥35.0" followed by "1000+人付款" (buyers) must not become 35.01000.
 */
export function continuesPrice(soFar: string, next: string): boolean {
  const part = next.trim();
  if (!part) return true;
  const digits = soFar.replace(/^[\s\S]*[¥￥]/, '').trim();
  if (!digits) return /^[\d,]+(?:\.\d*)?万?$/.test(part);
  if (digits.endsWith('.')) return /^\d{1,2}$/.test(part);
  return /^[\d,]+$/.test(digits) && /^(?:\.\d{0,2}|万)$/.test(part);
}
export function parsePrice(value: unknown): number | null {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(typeof value === 'number' ? String(value) : typeof value === 'string' ? value : '');
  const price = m ? Number(m[0].replaceAll(',', '')) : NaN;
  return price > 0 && price < 1e8 ? price : null;
}
