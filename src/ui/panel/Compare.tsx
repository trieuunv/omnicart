import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { formatMoney, landedCost, rateOf } from '../../shared/money';
import { dropFlag, updateSaved } from '../../shared/store';
import type { Saved } from '../../shared/types';
import { Empty } from '../components/controls';
import { Price } from '../components/Money';
import { Level } from '../components/Trust';
import { useTranslated, type Stored } from '../hooks';

const soldCount = (text: string) => { const m = /([\d.]+)\s*(万)?/.exec(text); return m ? Number(m[1]) * (m[2] ? 10_000 : 1) : null; };

export function Compare({ stored }: { stored: Stored }) {
  const { settings, rates } = stored;
  const items = stored.saved.filter((s) => s.compare);
  const { tr } = useTranslated(items.flatMap((s) => [s.title, s.shipping, s.sold, s.sku]), settings);
  if (!items.length) return <Empty title="Chưa có gì để so sánh">Ở trang sản phẩm, bấm “So sánh”. Chọn từ hai sản phẩm trở lên để thấy chỗ tốt nhất ở từng dòng.</Empty>;
  const rate = rateOf(settings.currency, settings, rates);
  const priceOf = (s: Saved) => s.history.at(-1)?.price ?? null;
  const landed = (s: Saved) => { const price = priceOf(s); return price && rate ? landedCost({ ...settings.cost, price, quantity: 1, weightKg: 0, rate }).total : null; };
  /** The best value of a row is marked only when the products differ. */
  const best = (values: (number | null)[], pick: 'min' | 'max') => {
    const known = values.filter((v): v is number => v !== null);
    if (known.length < 2 || new Set(known).size < 2) return null;
    return Math[pick](...known);
  };
  const rows: { label: string; pick?: 'min' | 'max'; value?: (s: Saved) => number | null; show: (s: Saved) => ReactNode }[] = [
    { label: 'Giá', pick: 'min', value: priceOf, show: (s) => <Price cny={priceOf(s)} settings={settings} rates={rates} /> },
    { label: 'Về tay, chưa ship quốc tế', pick: 'min', value: landed, show: (s) => { const v = landed(s); return v === null ? '–' : formatMoney(settings.currency === 'VND' ? Math.round(v) : v, settings.currency); } },
    { label: 'Đã bán', pick: 'max', value: (s) => soldCount(s.sold), show: (s) => tr(s.sold).replace(/^đã bán\s*/i, '') || '–' },
    { label: 'Đúng mô tả', pick: 'max', value: (s) => s.shop.description, show: (s) => s.shop.description?.toFixed(1) ?? '–' },
    { label: 'Phục vụ', pick: 'max', value: (s) => s.shop.service, show: (s) => s.shop.service?.toFixed(1) ?? '–' },
    { label: 'Vận chuyển', pick: 'max', value: (s) => s.shop.shipping, show: (s) => s.shop.shipping?.toFixed(1) ?? '–' },
    { label: 'Uy tín shop', pick: 'max', value: (s) => s.shop.level, show: (s) => <Level level={s.shop.level} lang={settings.lang} /> },
    { label: 'Số năm', pick: 'max', value: (s) => s.shop.years, show: (s) => (s.shop.years ? `${s.shop.years} năm` : '–') },
    { label: 'Khách quay lại', pick: 'max', value: (s) => s.shop.repeatRate, show: (s) => (s.shop.repeatRate !== null ? `${s.shop.repeatRate}%` : '–') },
    { label: 'Giao hàng', show: (s) => tr(s.shipping) || '–' },
    { label: 'Phân loại', show: (s) => tr(s.sku) || '–' },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left align-top">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 w-20 min-w-20 bg-surface px-3 py-3"><span className="sr-only">Tiêu chí</span></th>
            {items.map((s) => (
              <th key={s.id} scope="col" className="w-44 min-w-32 px-2 py-3 align-top font-medium">
                <div className="relative">
                  {s.image && <img src={s.image} alt="" referrerPolicy="no-referrer" className="mb-2 aspect-square w-full max-w-36 rounded-md bg-raise object-cover" />}
                  <button className="icon-btn absolute top-1 left-1 bg-surface" title="Bỏ khỏi bảng" aria-label={`Bỏ ${tr(s.title)} khỏi bảng`} onClick={() => void updateSaved((list) => dropFlag(list, s.id, 'compare'))}><X size={15} /></button>
                </div>
                <a href={s.url} target="_blank" rel="noreferrer" className="line-clamp-3 hover:text-accent hover:underline" title={s.title}>{tr(s.title)}</a>
                <span className="mt-0.5 block text-xs font-normal wrap-anywhere text-muted">{s.shop.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const top = row.pick && row.value ? best(items.map(row.value), row.pick) : null;
            return (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 align-top text-xs font-normal text-muted">{row.label}</th>
                {items.map((s) => {
                  const isBest = top !== null && row.value!(s) === top;
                  return <td key={s.id} className="px-2 py-2 align-top"><span className={isBest ? 'font-semibold' : ''}>{row.show(s)}</span>{isBest && <span className="block text-xs font-medium text-good">Tốt nhất</span>}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
