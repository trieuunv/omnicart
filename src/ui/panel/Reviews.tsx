import { useMemo, useState } from 'react';
import { Languages, Minus, Play, Plus } from 'lucide-react';
import { soundsNegative } from '../../shared/extract';
import { summarize, type Theme } from '../../shared/reviews';
import type { Review, Snapshot } from '../../shared/types';
import { Empty } from '../components/controls';
import { useTranslated, type Stored } from '../hooks';

const FILTERS = { all: 'Tất cả', media: 'Có ảnh, video', bad: 'Chê' } as const;
type Filter = keyof typeof FILTERS;
const isNegative = (r: Review) => r.negative ?? soundsNegative(r.text);

function Themes({ title, items, tone, total, tr }: { title: string; items: Theme[]; tone: 'good' | 'bad'; total: number; tr: (t: string) => string }) {
  const Icon = tone === 'good' ? Plus : Minus;
  return (
    <div>
      <h3 className={`mb-1 flex items-center gap-1 font-semibold ${tone === 'good' ? 'text-good' : 'text-bad'}`}><Icon size={14} strokeWidth={3} aria-hidden />{title}</h3>
      {items.length === 0 && <p className="text-muted">Chưa ai nhắc tới.</p>}
      <ul className="space-y-1.5">
        {items.map((t) => (
          <li key={t.label}>
            <span className="flex justify-between gap-2"><span className="font-medium">{t.label}</span><span className="text-muted">{t.count}</span></span>
            <span className="mt-0.5 block h-1 rounded-full bg-raise" aria-hidden><span className="block h-full rounded-full" style={{ width: `${Math.max(3, (t.count / total) * 100)}%`, background: `var(--${tone})` }} /></span>
            {t.sample && <span className="mt-0.5 block text-xs text-muted" title={t.sample}>“{tr(t.sample)}”</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Reviews({ stored, snapshot }: { stored: Stored; snapshot: Snapshot | null }) {
  const { settings } = stored;
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [all, setAll] = useState(false);
  const reviews = snapshot?.reviews ?? [];
  const summary = useMemo(() => summarize(reviews, settings.lang), [reviews, settings.lang]);
  const shown = reviews.filter((r) => filter === 'all' || (filter === 'media' ? r.images.length + r.videos.length > 0 : isNegative(r)));
  const { tr, error } = useTranslated([...[...summary.pros, ...summary.cons].map((t) => t.sample), ...shown.filter((r) => all || open.has(r.id)).flatMap((r) => [r.text, r.sku])], settings);
  if (!reviews.length) return <Empty title="Chưa có đánh giá nào">{snapshot ? 'Mở phần đánh giá trên trang sản phẩm. Đánh giá trang tải về sẽ hiện ở đây.' : 'Mở một trang sản phẩm trên Taobao hoặc Tmall, rồi mở phần đánh giá.'}</Empty>;
  return (
    <div>
      <section className="px-4 py-4">
        <h2 className="text-base font-semibold">Người mua nói gì</h2>
        <div className="mt-2 grid grid-cols-2 gap-5">
          <Themes title="Ưu điểm" items={summary.pros} tone="good" total={summary.read} tr={tr} />
          <Themes title="Nhược điểm" items={summary.cons} tone="bad" total={summary.read} tr={tr} />
        </div>
        <p className="mt-3 text-xs text-muted">Đếm theo từ khóa trong {summary.read} đánh giá đã đọc. Cuộn thêm phần đánh giá trên trang để tăng số này.</p>
      </section>
      <div className="sticky top-0 flex items-center gap-1 border-y border-line bg-surface px-3 py-2">
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)} className="rounded-md px-2 py-1 text-muted hover:bg-raise aria-pressed:bg-raise aria-pressed:font-medium aria-pressed:text-ink">
            {FILTERS[key]} {key === 'all' ? reviews.length : reviews.filter((r) => (key === 'media' ? r.images.length + r.videos.length > 0 : isNegative(r))).length}
          </button>
        ))}
        <button className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 font-medium text-accent hover:bg-raise" onClick={() => { setAll(!all); setOpen(new Set()); }}><Languages size={14} />{all ? 'Bản gốc' : 'Dịch hết'}</button>
      </div>
      {error && <p role="alert" className="px-4 pt-3 text-xs text-bad">{error}</p>}
      {!shown.length && <Empty title="Không có đánh giá phù hợp">Chọn “Tất cả” để xem lại toàn bộ.</Empty>}
      <ul>
        {shown.map((r) => {
          const translated = all || open.has(r.id);
          return (
            <li key={r.id} className="border-b border-line px-4 py-3 last:border-0">
              <p className="flex items-baseline gap-2 text-xs text-muted"><span>{r.user || 'Người mua'}</span><span>{r.date}</span>{isNegative(r) && <span className="font-medium text-bad">Chê</span>}</p>
              {r.text && <p lang={translated ? settings.lang : 'zh'} className="mt-1 text-base break-words">{translated ? tr(r.text) : r.text}</p>}
              {r.sku && <p className="mt-1 text-xs text-muted">{translated ? tr(r.sku) : r.sku}</p>}
              {r.images.length + r.videos.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.videos.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" aria-label="Xem video đánh giá" className="grid size-16 place-items-center rounded-md bg-raise text-ink"><Play size={20} /></a>)}
                  {r.images.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" aria-label="Xem ảnh đánh giá"><img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-16 rounded-md bg-raise object-cover" /></a>)}
                </div>
              )}
              {!all && r.text && <button className="mt-1.5 text-xs font-medium text-accent hover:underline" onClick={() => setOpen((old) => { const next = new Set(old); if (!next.delete(r.id)) next.add(r.id); return next; })}>{translated ? 'Xem bản gốc' : 'Dịch'}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
