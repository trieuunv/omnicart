import { useState } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import { useSnapshot, useStored } from '../hooks';
import { mount } from '../mount';
import { Compare } from './Compare';
import { Library } from './Library';
import { Orders } from './Orders';
import { ProductTab } from './ProductTab';
import { Reviews } from './Reviews';

const TABS = { product: 'Sản phẩm', reviews: 'Đánh giá', compare: 'So sánh', saved: 'Đã lưu', orders: 'Đơn hàng' } as const;
type Tab = keyof typeof TABS;

function Panel() {
  const [tab, setTab] = useState<Tab>('product');
  const stored = useStored();
  const { snapshot, onItemPage } = useSnapshot();
  if (!stored) return null;
  const counts: Partial<Record<Tab, number>> = { reviews: snapshot?.reviews.length, compare: stored.saved.filter((s) => s.compare).length, saved: stored.saved.filter((s) => s.kept).length, orders: stored.orders.length };
  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center border-b border-line bg-surface pr-1.5 pl-1">
        <div role="tablist" aria-label="OmniCart" className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]" onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          const keys = Object.keys(TABS) as Tab[];
          const next = keys[(keys.indexOf(tab) + step + keys.length) % keys.length]!;
          setTab(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}>
          {(Object.keys(TABS) as Tab[]).map((key) => (
            <button key={key} id={`tab-${key}`} role="tab" aria-selected={tab === key} aria-controls="panel" tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}
              className="border-b-2 border-transparent px-1.5 py-2.5 font-medium whitespace-nowrap text-muted -outline-offset-2 hover:text-ink aria-selected:border-accent aria-selected:text-ink">
              {TABS[key]}{counts[key] ? <span className="ml-1 hidden text-xs font-normal text-muted min-[430px]:inline">{counts[key]}</span> : null}
            </button>
          ))}
        </div>
        <button className="icon-btn" title="Cài đặt" aria-label="Cài đặt" onClick={() => void chrome.runtime.openOptionsPage()}><SettingsIcon size={16} /></button>
      </header>
      <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-surface">
        {tab === 'product' && <ProductTab key={snapshot?.product.id} stored={stored} snapshot={snapshot} onItemPage={onItemPage} />}
        {tab === 'reviews' && <Reviews stored={stored} snapshot={snapshot} />}
        {tab === 'compare' && <Compare stored={stored} />}
        {tab === 'saved' && <Library stored={stored} />}
        {tab === 'orders' && <Orders stored={stored} />}
      </main>
    </div>
  );
}
mount(<Panel />);
