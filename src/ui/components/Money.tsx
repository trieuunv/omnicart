import { useEffect, useRef, useState } from 'react';
import { convertLabel, CURRENCIES, formatMoney, landedCost, rateOf, type Landed, type Rates } from '../../shared/money';
import type { CostSettings, Settings } from '../../shared/settings';
import { Select } from './Select';

export function Price({ cny, settings, rates, size = 'base' }: { cny: number | null; settings: Settings; rates: Rates | null; size?: 'base' | 'xl' }) {
  if (cny === null) return <span className="text-muted">Chưa có giá</span>;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={size === 'xl' ? 'text-xl font-semibold' : 'font-semibold'}>{formatMoney(cny, 'CNY')}</span>
      <span className={size === 'xl' ? 'text-base text-muted' : 'text-muted'}>{convertLabel(cny, settings, rates)}</span>
    </span>
  );
}

export function NumberField({ label, value, onChange, unit, min = 0, step = 'any', className = '' }: {
  label: string; value: number; onChange: (value: number) => void; unit?: string; min?: number; step?: number | 'any'; className?: string;
}) {
  // Settings are saved asynchronously, so the typed text wins until the field loses focus.
  const [draft, setDraft] = useState(value ? String(value) : '');
  const parse = (text: string) => Math.max(min, Number(text) || 0);
  const typing = useRef(false);
  const sync = () => { if (parse(draft) !== value) setDraft(value ? String(value) : ''); };
  useEffect(() => { if (!typing.current) sync(); }, [value]);
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <span className="relative block">
        <input type="number" inputMode="decimal" min={min} step={step} value={draft} placeholder={String(min)} onFocus={() => { typing.current = true; }} onBlur={() => { typing.current = false; if (draft === '' && min > 0) setDraft(String(min)); }} onChange={(e) => { setDraft(e.target.value); onChange(parse(e.target.value)); }} className={`field w-full ${unit ? 'pr-11' : ''}`} />
        {unit && <span className="pointer-events-none absolute inset-y-0 right-2.5 grid place-items-center text-xs text-muted">{unit}</span>}
      </span>
    </label>
  );
}

const PARTS: [keyof Landed, string, string][] = [
  ['goods', 'Tiền hàng', 'var(--part-1)'], ['domestic', 'Ship nội địa', 'var(--part-2)'], ['fee', 'Phí dịch vụ', 'var(--part-3)'], ['freight', 'Ship quốc tế', 'var(--part-4)'],
];
export function LandedCost({ price, quantity, weightKg, cost, settings, rates }: { price: number; quantity: number; weightKg: number; cost: CostSettings; settings: Settings; rates: Rates | null }) {
  const rate = rateOf(settings.currency, settings, rates);
  if (!rate) return <p className="text-muted">Chưa có tỷ giá {settings.currency}. Kết nối mạng hoặc nhập tỷ giá trong cài đặt.</p>;
  const landed = landedCost({ ...cost, price, quantity, weightKg, rate });
  const show = (value: number) => formatMoney(settings.currency === 'VND' ? Math.round(value) : value, settings.currency);
  const parts = PARTS.filter(([key]) => landed[key] > 0);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">Tổng về tay</span>
        <output className="text-lg font-semibold">{show(landed.total)}</output>
      </div>
      {landed.total > 0 && (
        <div className="mt-2 flex h-2.5 gap-0.5" aria-hidden>
          {parts.map(([key, , color]) => <span key={key} className="min-w-1 first:rounded-l-sm last:rounded-r-sm" style={{ flexGrow: landed[key] / landed.total, background: color }} />)}
        </div>
      )}
      <dl className="mt-2 space-y-1">
        {parts.map(([key, label, color]) => (
          <div key={key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-xs" style={{ background: color }} aria-hidden />
            <dt className="flex-1 text-muted">{label}</dt>
            <dd>{show(landed[key])}</dd>
          </div>
        ))}
        {quantity > 1 && <div className="flex justify-between border-t border-line pt-1"><dt className="text-muted">Mỗi chiếc</dt><dd>{show(landed.each)}</dd></div>}
      </dl>
    </div>
  );
}

export function CurrencySelect({ label, value, onChange, none }: { label: string; value: string; onChange: (code: string) => void; none?: string }) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <Select className="w-full" value={value} onChange={onChange} options={[...(none ? [['', none] as const] : []), ...Object.entries(CURRENCIES).map(([code, { name }]) => [code, `${code} – ${name}`] as const)]} />
    </label>
  );
}

export function RateNote({ settings, rates }: { settings: Settings; rates: Rates | null }) {
  const rate = rateOf(settings.currency, settings, rates);
  if (!rate) return <span className="text-bad">Chưa tải được tỷ giá</span>;
  const custom = settings.rateMode === 'custom' && !!settings.customRates[settings.currency];
  const value = rate.toLocaleString('en-US', { maximumSignificantDigits: 6 });
  return <span>1 CNY = {value} {settings.currency}, {custom ? 'tỷ giá tự nhập' : `cập nhật ${new Date(rates!.updated).toLocaleDateString('vi-VN')}`}</span>;
}
