import { Crown, Gem, Heart } from 'lucide-react';
import { shopLevel } from '../../shared/reviews';
import type { Lang, Shop } from '../../shared/types';

export function Level({ level, lang }: { level: number | null; lang: Lang }) {
  const info = shopLevel(level, lang);
  if (!info) return null;
  const Icon = [Heart, Gem, Crown, Crown][info.tier]!;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      <span className={`inline-flex gap-0.5 ${info.tier === 3 ? 'text-warn' : 'text-accent'}`} aria-hidden>{Array.from({ length: info.count }, (_, i) => <Icon key={i} size={14} fill="currentColor" />)}</span>
      {info.label}
    </span>
  );
}

/** Taobao scores sit between 4.5 and 5, so the bar covers 4 to 5 and the verdict is also written out. */
function Score({ label, value }: { label: string; value: number | null }) {
  const verdict = value === null ? null : value >= 4.8 ? ['Cao', 'text-good', 'var(--good)'] : value >= 4.6 ? ['Trung bình', 'text-warn', 'var(--warn)'] : ['Thấp', 'text-bad', 'var(--bad)'];
  return (
    <div className="grid grid-cols-[88px_1fr_auto] items-center gap-3 py-1">
      <dt className="text-muted">{label}</dt>
      <span className="h-1.5 overflow-hidden rounded-full bg-raise" aria-hidden>
        {verdict && <span className="block h-full rounded-full" style={{ width: `${Math.max(4, Math.min(1, value! - 4) * 100)}%`, background: verdict[2] }} />}
      </span>
      <dd className="min-w-24 text-right">{verdict ? <><b className="font-semibold">{value!.toFixed(1)}</b> <span className={`text-xs ${verdict[1]}`}>{verdict[0]}</span></> : <span className="text-muted">Không có</span>}</dd>
    </div>
  );
}

export function TrustCard({ shop, lang }: { shop: Shop; lang: Lang }) {
  const facts: [string, string][] = [
    ...(shop.years ? [['Hoạt động', `${shop.years} năm`] as [string, string]] : []),
    ...(shop.repeatRate !== null ? [['Khách quay lại', `${shop.repeatRate}%`] as [string, string]] : []),
    ...(shop.goodRate !== null ? [['Tỷ lệ khen', `${shop.goodRate}%`] as [string, string]] : []),
  ];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {shop.url ? <a className="font-medium wrap-anywhere text-accent hover:underline" href={shop.url} target="_blank" rel="noreferrer">{shop.name || 'Xem shop'}</a> : <span className="font-medium wrap-anywhere">{shop.name || 'Không rõ tên shop'}</span>}
        <span className="text-xs text-muted">{shop.tmall ? 'Tmall' : 'Taobao'}</span>
        <Level level={shop.level} lang={lang} />
      </div>
      <dl className="mt-2">
        <Score label="Đúng mô tả" value={shop.description} />
        <Score label="Phục vụ" value={shop.service} />
        <Score label="Vận chuyển" value={shop.shipping} />
      </dl>
      {facts.length > 0 && (
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
          {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
      )}
      {facts.length < 3 && <p className="mt-2 text-xs text-muted">Mục không hiện là mục trang không cung cấp.</p>}
    </div>
  );
}
