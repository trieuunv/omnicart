import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { formatMoney } from '../../shared/money';
import { dropFlag, updateSaved } from '../../shared/store';
import type { PricePoint, Saved } from '../../shared/types';
import { Empty } from '../components/controls';
import { Price } from '../components/Money';
import { TagInput } from '../components/TagInput';
import { useTranslated, type Stored } from '../hooks';

const day = (at: number) => new Date(at).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: '2-digit' });

/** Prices hold until the next change, so the line moves in steps. */
function PriceLine({ history }: { history: PricePoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 300, H = 56, P = 5;
  const prices = history.map((p) => p.price);
  const [low, high, from, to] = [Math.min(...prices), Math.max(...prices), history[0]!.at, Date.now()];
  const x = (at: number) => P + ((at - from) / Math.max(1, to - from)) * (W - 2 * P);
  const y = (price: number) => (high === low ? H / 2 : P + ((high - price) / (high - low)) * (H - 2 * P));
  const path = history.map((p, i) => (i ? `H${x(p.at).toFixed(1)}V${y(p.price).toFixed(1)}` : `M${x(p.at)},${y(p.price).toFixed(1)}`)).join('') + `H${W - P}`;
  const point = hover === null ? null : history[hover]!;
  return (
    <figure className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-14 w-full overflow-visible" preserveAspectRatio="none" role="img" aria-label={`Lịch sử giá: ${history.map((p) => `${day(p.at)} ${formatMoney(p.price, 'CNY')}`).join(', ')}`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const at = from + (((e.clientX - box.left) / box.width) * W - P) / (W - 2 * P) * (to - from);
          setHover(Math.max(0, history.findLastIndex((p) => p.at <= at)));
        }}>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {point && <line x1={x(point.at)} x2={x(point.at)} y1="0" y2={H} stroke="var(--muted)" vectorEffect="non-scaling-stroke" />}
      </svg>
      <figcaption className="flex justify-between text-xs text-muted">{point ? <span>{day(point.at)}: {formatMoney(point.price, 'CNY')}</span> : <><span>{day(from)}: {formatMoney(prices[0]!, 'CNY')}</span><span>Thấp nhất {formatMoney(low, 'CNY')}, cao nhất {formatMoney(high, 'CNY')}</span></>}</figcaption>
    </figure>
  );
}

function Change({ history }: { history: PricePoint[] }) {
  const first = history[0]?.price;
  const last = history.at(-1)?.price;
  if (!first || !last || first === last) return null;
  const percent = Math.abs(((last - first) / first) * 100);
  const Icon = last < first ? ArrowDown : ArrowUp;
  return <span className={`inline-flex items-center gap-0.5 font-medium ${last < first ? 'text-good' : 'text-bad'}`}><Icon size={13} aria-hidden />{last < first ? 'Giảm' : 'Tăng'} {percent < 1 ? percent.toFixed(1) : Math.round(percent)}% từ lúc lưu</span>;
}

function Item({ item, stored, known, tr }: { item: Saved; stored: Stored; known: string[]; tr: (text: string) => string }) {
  const [note, setNote] = useState(item.note);
  const patch = (change: Partial<Saved>) => void updateSaved((list) => list.map((s) => (s.id === item.id ? { ...s, ...change } : s)));
  return (
    <li className="border-b border-line px-4 py-3">
      <div className="flex gap-3">
        {item.image && <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-16 shrink-0 rounded-md bg-raise object-cover" />}
        <div className="min-w-0 flex-1">
          <a href={item.url} target="_blank" rel="noreferrer" title={item.title} className="line-clamp-2 font-medium hover:text-accent hover:underline">{tr(item.title)}</a>
          <p className="mt-0.5"><Price cny={item.history.at(-1)?.price ?? null} settings={stored.settings} rates={stored.rates} /></p>
          <Change history={item.history} />
        </div>
        <button className="icon-btn shrink-0" title="Bỏ lưu" aria-label={`Bỏ lưu ${tr(item.title)}`} onClick={() => { if (!(item.note || item.tags.length || item.history.length > 1) || confirm('Bỏ lưu sẽ xóa cả ghi chú, nhãn và lịch sử giá của sản phẩm này. Bỏ lưu?')) void updateSaved((list) => dropFlag(list, item.id, 'kept')); }}><Trash2 size={15} /></button>
      </div>
      {item.history.length > 1 && <PriceLine history={item.history} />}
      <div className="mt-2 grid gap-1.5">
        <TagInput value={item.tags} known={known} onSave={(tags) => patch({ tags })} />
        <textarea className="field field-sizing-content w-full resize-none" rows={1} aria-label="Ghi chú" placeholder="Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => patch({ note: note.trim() })} />
      </div>
    </li>
  );
}

export function Library({ stored }: { stored: Stored }) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('');
  const items = stored.saved.filter((s) => s.kept);
  const { tr } = useTranslated(items.map((s) => s.title), stored.settings);
  if (!items.length) return <Empty title="Chưa lưu sản phẩm nào">Ở trang sản phẩm, bấm “Lưu”. Mỗi lần bạn mở lại trang đó, giá mới sẽ được ghi vào lịch sử.</Empty>;
  const tags = [...new Set(items.flatMap((s) => s.tags))].sort((a, b) => a.localeCompare(b, 'vi'));
  const active = tags.includes(tag) ? tag : '';
  const needle = query.trim().toLowerCase();
  const shown = items.filter((s) => (!active || s.tags.includes(active)) && (!needle || [s.title, tr(s.title), s.note, s.shop.name].some((t) => t.toLowerCase().includes(needle))));
  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-line bg-surface px-4 py-2.5">
        <input type="search" className="field w-full" placeholder="Tìm trong mục đã lưu" aria-label="Tìm trong mục đã lưu" value={query} onChange={(e) => setQuery(e.target.value)} />
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Lọc theo nhãn">
            {['', ...tags].map((t) => <button key={t} aria-pressed={active === t} onClick={() => setTag(t)} className="max-w-full truncate rounded-md px-2 py-0.5 text-muted hover:bg-raise aria-pressed:bg-raise aria-pressed:font-medium aria-pressed:text-ink">{t || 'Tất cả'}</button>)}
          </div>
        )}
      </div>
      {shown.length ? <ul>{shown.map((s) => <Item key={s.id} item={s} stored={stored} known={tags} tr={tr} />)}</ul> : <Empty title="Không tìm thấy">Thử từ khác hoặc bỏ nhãn đang chọn.</Empty>}
    </div>
  );
}
