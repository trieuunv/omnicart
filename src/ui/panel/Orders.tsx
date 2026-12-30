import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { convertLabel, formatMoney } from '../../shared/money';
import { agentText, itemUrlOk, ordersCsv, STATUSES, updateOrders } from '../../shared/store';
import type { Order, OrderStatus } from '../../shared/types';
import { Empty, saveFile } from '../components/controls';
import { NumberField } from '../components/Money';
import { Select } from '../components/Select';
import { useFlash, useTranslated, type Stored } from '../hooks';

const STATUS_OPTIONS = Object.entries(STATUSES) as [OrderStatus, string][];
const today = () => new Date().toISOString().slice(0, 10);

function OrderForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({ title: '', url: '', sku: '', price: 0, quantity: 1, tracking: '' });
  const [error, setError] = useState('');
  const text = (key: 'title' | 'url' | 'sku' | 'tracking', label: string) => (
    <label className="block"><span className="mb-1 block text-xs text-muted">{label}</span><input className="field w-full" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );
  return (
    <form className="grid gap-2 border-b border-line px-4 py-3" onSubmit={(e) => {
      e.preventDefault();
      const [title, url] = [form.title.trim(), form.url.trim()];
      if (!title) return setError('Nhập tên sản phẩm.');
      if (url && !itemUrlOk(url)) return setError('Liên kết phải bắt đầu bằng https://.');
      void updateOrders((orders) => [{ ...form, title, url, sku: form.sku.trim(), tracking: form.tracking.trim(), quantity: Math.floor(form.quantity), id: crypto.randomUUID(), createdAt: Date.now(), status: 'ordered', note: '' }, ...orders]).then(onDone);
    }}>
      {text('title', 'Tên sản phẩm')}{text('url', 'Liên kết')}{text('sku', 'Phân loại')}
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="Đơn giá" unit="CNY" value={form.price} onChange={(price) => setForm({ ...form, price })} />
        <NumberField label="Số lượng" min={1} step={1} value={form.quantity} onChange={(quantity) => setForm({ ...form, quantity })} />
      </div>
      {text('tracking', 'Mã vận đơn Trung Quốc')}
      {error && <p role="alert" className="text-xs text-bad">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={onDone}>Hủy</button><button className="btn btn-primary">Thêm đơn</button></div>
    </form>
  );
}

function Row({ order, stored, tr, onCopied }: { order: Order; stored: Stored; tr: (text: string) => string; onCopied: (text: string) => void }) {
  const [tracking, setTracking] = useState(order.tracking);
  const [note, setNote] = useState(order.note);
  const patch = (change: Partial<Order>) => void updateOrders((orders) => orders.map((o) => (o.id === order.id ? { ...o, ...change } : o)));
  const total = order.price * order.quantity;
  return (
    <li className="border-b border-line px-4 py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {order.url ? <a href={order.url} target="_blank" rel="noreferrer" className="line-clamp-2 font-medium hover:text-accent hover:underline" title={order.title}>{tr(order.title)}</a> : <span className="line-clamp-2 font-medium" title={order.title}>{tr(order.title)}</span>}
          {order.sku && <p className="text-xs text-muted" title={order.sku}>{tr(order.sku)}</p>}
          <p className="mt-0.5">{formatMoney(order.price, 'CNY')} × {order.quantity} = <b className="font-semibold">{formatMoney(total, 'CNY')}</b> <span className="text-muted">{convertLabel(total, stored.settings, stored.rates)}</span></p>
        </div>
        <button className="icon-btn" title="Chép cho đại lý" aria-label={`Chép đơn ${order.title}`} onClick={() => void navigator.clipboard.writeText(agentText(order, stored.settings, stored.rates)).then(() => onCopied('Đã chép đơn'))}><Copy size={15} /></button>
        <button className="icon-btn" title="Xóa đơn" aria-label={`Xóa đơn ${order.title}`} onClick={() => { if (confirm('Xóa đơn này khỏi sổ?')) void updateOrders((orders) => orders.filter((o) => o.id !== order.id)); }}><Trash2 size={15} /></button>
      </div>
      <div className="mt-2 grid grid-cols-[1fr_auto] gap-1.5">
        <input className="field w-full" aria-label="Mã vận đơn" placeholder="Mã vận đơn Trung Quốc" value={tracking} onChange={(e) => setTracking(e.target.value)} onBlur={() => { const code = tracking.trim(); if (code !== order.tracking) patch({ tracking: code, status: code && order.status === 'ordered' ? 'shipped' : order.status }); }} />
        <Select aria-label="Trạng thái" value={order.status} onChange={(status) => patch({ status })} options={STATUS_OPTIONS} />
        <input className="field col-span-2 w-full" aria-label="Ghi chú đơn" placeholder="Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note.trim() !== order.note && patch({ note: note.trim() })} />
      </div>
    </li>
  );
}

export function Orders({ stored }: { stored: Stored }) {
  const { orders, settings, rates } = stored;
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [query, setQuery] = useState('');
  const [flash, setFlash] = useFlash();
  const { tr } = useTranslated(orders.flatMap((o) => [o.title, o.sku]), settings);
  const needle = query.trim().toLowerCase();
  const shown = orders.filter((o) => (!filter || o.status === filter) && (!needle || [o.title, tr(o.title), o.tracking, o.sku, o.note].some((t) => t.toLowerCase().includes(needle))));
  const total = shown.reduce((sum, o) => sum + o.price * o.quantity, 0);
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <button className="btn btn-primary" onClick={() => setAdding(!adding)} aria-expanded={adding}><Plus size={15} />Thêm đơn</button>
        <span className="ml-auto" />
        <button className="btn" disabled={!shown.length} onClick={() => saveFile(ordersCsv(shown), `omnicart-don-hang-${today()}.csv`, 'text/csv')}>CSV</button>
        <button className="btn" disabled={!shown.length} onClick={() => saveFile(JSON.stringify(shown, null, 2), `omnicart-don-hang-${today()}.json`, 'application/json')}>JSON</button>
      </div>
      {adding && <OrderForm onDone={() => setAdding(false)} />}
      {!orders.length ? !adding && <Empty title="Sổ đơn hàng đang trống">Bấm “Thêm vào sổ đơn” ở thẻ Sản phẩm, hoặc thêm bằng tay. Ghi mã vận đơn để đối chiếu khi hàng về kho.</Empty> : (
        <>
          <div className="grid grid-cols-[1fr_auto] gap-2 px-4 py-2.5">
            <input type="search" className="field w-full" placeholder="Tìm tên hoặc mã vận đơn" aria-label="Tìm đơn hàng" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Select aria-label="Lọc trạng thái" value={filter} onChange={setFilter} options={[['', 'Mọi trạng thái'], ...STATUS_OPTIONS]} />
          </div>
          <p className="border-b border-line px-4 pb-2.5" role="status">{flash || <>{shown.length} đơn, tổng <b className="font-semibold">{formatMoney(total, 'CNY')}</b> <span className="text-muted">{total > 0 && convertLabel(total, settings, rates)}</span></>}</p>
          {shown.length ? <ul>{shown.map((o) => <Row key={o.id} order={o} stored={stored} tr={tr} onCopied={setFlash} />)}</ul> : <Empty title="Không có đơn phù hợp">Đổi từ khóa hoặc trạng thái đang lọc.</Empty>}
        </>
      )}
    </div>
  );
}
