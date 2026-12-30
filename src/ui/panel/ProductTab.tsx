import { useEffect, useState, type ReactNode } from 'react';
import { Bookmark, Columns2, Copy, Download, NotebookPen } from 'lucide-react';
import { itemUrl, skuFor, skuName } from '../../shared/extract';
import { errorText } from '../../shared/messages';
import { addSaved, agentText, currentPrice, dropFlag, MAX_COMPARE, toSaved, updateOrders, updateSaved } from '../../shared/store';
import type { Snapshot } from '../../shared/types';
import { Empty } from '../components/controls';
import { LandedCost, NumberField, Price } from '../components/Money';
import { TrustCard } from '../components/Trust';
import { useFlash, useTranslated, type Stored } from '../hooks';
import { savePictures, saveVideos, type MediaGroup } from '../media';

export function Block({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line px-4 py-4">
      <div className="mb-2 flex items-baseline justify-between gap-3"><h2 className="text-base font-semibold">{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

export function ProductTab({ stored, snapshot, onItemPage }: { stored: Stored; snapshot: Snapshot | null; onItemPage: boolean }) {
  const { settings, rates, saved } = stored;
  const product = snapshot?.product;
  const [selected, setSelected] = useState<string[]>(snapshot?.selected ?? []);
  const [quantity, setQuantity] = useState(1);
  const [weightKg, setWeight] = useState(0);
  const [flash, setFlash] = useFlash();
  const pageChoice = JSON.stringify(snapshot?.selected ?? []);
  useEffect(() => setSelected(JSON.parse(pageChoice) as string[]), [pageChoice]);
  const { tr, error } = useTranslated(product ? [product.title, product.shipping, product.sold, product.shipsFrom, ...product.props.flatMap((p) => [p.name, ...p.values.map((v) => v.name)]), ...product.specs.flatMap((s) => [s.name, s.value])] : [], settings);

  if (!product || !snapshot) {
    return onItemPage
      ? <Empty title="Đang đọc sản phẩm">Nếu chờ lâu không thấy, tải lại trang sản phẩm. Trang đã mở từ trước khi cài tiện ích cũng cần tải lại.</Empty>
      : <Empty title="Mở một sản phẩm để bắt đầu">Vào trang chi tiết sản phẩm trên Taobao hoặc Tmall. Giá, phân loại, độ tin cậy của shop và ảnh sẽ hiện ở đây.</Empty>;
  }
  const sku = skuFor(product, selected);
  const price = currentPrice(product, sku?.id ?? '');
  const item = saved.find((s) => s.id === product.id);
  const draft = { title: product.title, url: itemUrl(product.id, product.shop.tmall, sku?.id), sku: skuName(product, selected), quantity, price: price ?? 0, note: '' };
  const incomplete = product.props.length > 0 && !sku;
  const pin = (as: 'kept' | 'compare', on: boolean) => {
    if (as === 'compare' && on && saved.filter((s) => s.compare).length >= MAX_COMPARE) return setFlash(`Bảng so sánh chứa tối đa ${MAX_COMPARE} sản phẩm.`);
    void updateSaved((list) => (on ? addSaved(list, toSaved(product, selected, Date.now(), as)) : dropFlag(list, product.id, as)));
  };
  const addOrder = async () => {
    await updateOrders((orders) => [{ ...draft, id: crypto.randomUUID(), createdAt: Date.now(), tracking: '', status: 'ordered' }, ...orders]);
    setFlash('Đã thêm vào sổ đơn hàng');
  };

  return (
    <div>
      <div className="flex gap-3 px-4 py-4">
        {product.images[0] && <img src={product.images[0]} alt="" referrerPolicy="no-referrer" className="size-20 shrink-0 rounded-md bg-raise object-cover" />}
        <div className="min-w-0">
          <h1 className="text-base font-semibold text-balance">{tr(product.title)}</h1>
          {tr(product.title) !== product.title && <p lang="zh" className="mt-0.5 line-clamp-2 text-xs text-muted">{product.title}</p>}
        </div>
      </div>
      <div className="px-4 pb-4">
        <Price cny={price} settings={settings} rates={rates} size="xl" />
        <p className="mt-1 text-xs text-muted">
          {[sku || !product.skus.length ? '' : 'Giá thấp nhất, chọn phân loại để xem giá đúng.', product.sold && `Đã bán ${tr(product.sold).replace(/^đã bán\s*/i, '')}.`, product.shipping && `${tr(product.shipping)}.`, product.shipsFrom && `Gửi từ ${tr(product.shipsFrom)}.`].filter(Boolean).join(' ')}
        </p>
        {product.partial && <p className="mt-2 text-xs text-warn">Trang không gửi dữ liệu chi tiết, nên phần này chỉ có những gì đọc được trên màn hình.</p>}
        {error && <p role="alert" className="mt-2 text-xs text-bad">{error}</p>}

        {product.props.map((prop, i) => (
          <fieldset key={prop.id} className="mt-3">
            <legend className="mb-1.5 text-xs text-muted">{tr(prop.name)}</legend>
            <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto p-0.5">
              {prop.values.map((value) => (
                <button key={value.id} title={value.name} aria-pressed={selected[i] === value.id} onClick={() => setSelected(product.props.map((_, j) => (j === i ? (selected[i] === value.id ? '' : value.id) : selected[j] ?? '')))}
                  className="flex max-w-full items-center gap-1.5 rounded-md border border-line px-2 py-1 text-left hover:bg-raise aria-pressed:border-accent aria-pressed:bg-raise aria-pressed:font-medium">
                  {value.image && <img src={value.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-6 rounded-sm object-cover" />}
                  <span className="truncate">{tr(value.name)}</span>
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        {sku?.stock === 0 && <p className="mt-2 font-medium text-bad">Phân loại này đã hết hàng.</p>}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <NumberField label="Số lượng" min={1} step={1} value={quantity} onChange={(v) => setQuantity(Math.floor(v))} />
          <NumberField label="Cân nặng cả đơn" unit="kg" value={weightKg} onChange={setWeight} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn btn-primary" onClick={() => void addOrder()}><NotebookPen size={15} />Thêm vào sổ đơn</button>
          <button className="btn" onClick={() => void navigator.clipboard.writeText(agentText(draft, settings, rates)).then(() => setFlash('Đã chép thông tin đơn'))}><Copy size={15} />Chép cho đại lý</button>
          <button className="btn aria-pressed:text-accent" aria-pressed={!!item?.kept} onClick={() => pin('kept', !item?.kept)}><Bookmark size={15} fill={item?.kept ? 'currentColor' : 'none'} />{item?.kept ? 'Đã lưu' : 'Lưu'}</button>
          <button className="btn aria-pressed:text-accent" aria-pressed={!!item?.compare} onClick={() => pin('compare', !item?.compare)}><Columns2 size={15} />{item?.compare ? 'Đang so sánh' : 'So sánh'}</button>
        </div>
        <p role="status" className="mt-2 min-h-4 text-xs text-muted">{flash || (incomplete ? 'Chưa chọn đủ phân loại, đơn sẽ ghi thiếu.' : '')}</p>
      </div>

      {price !== null && <Block title="Chi phí về tay"><LandedCost price={price} quantity={quantity} weightKg={weightKg} cost={settings.cost} settings={settings} rates={rates} />
        {!settings.cost.perKg && <p className="mt-2 text-xs text-muted">Chưa có phí ship quốc tế. <button className="text-accent underline" onClick={() => void chrome.runtime.openOptionsPage()}>Nhập phí mặc định</button></p>}
      </Block>}
      <Block title="Độ tin cậy của shop"><TrustCard shop={product.shop} lang={settings.lang} /></Block>
      {product.specs.length > 0 && (
        <Block title="Thông số">
          <dl>
            {product.specs.map((spec, i) => (
              <div key={i} className="grid grid-cols-[38%_1fr] gap-3 border-b border-line py-1.5 last:border-0">
                <dt className="text-muted">{tr(spec.name)}</dt>
                <dd>{tr(spec.value)}{settings.bilingual && tr(spec.value) !== spec.value && <span lang="zh" className="block text-xs text-muted">{spec.value}</span>}</dd>
              </div>
            ))}
          </dl>
        </Block>
      )}
      <Media snapshot={snapshot} />
    </div>
  );
}

function Media({ snapshot }: { snapshot: Snapshot }) {
  const { product, reviews, description } = snapshot;
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState('');
  const name = `${product.id} ${product.title.slice(0, 30)}`;
  const groups: (MediaGroup & { label: string })[] = [
    { label: 'Ảnh chính', folder: 'chinh', files: product.images.map((url) => ({ url })) },
    { label: 'Ảnh phân loại', folder: 'phan-loai', files: product.props.flatMap((p) => p.values.filter((v) => v.image).map((v) => ({ url: v.image, name: v.name }))) },
    { label: 'Ảnh mô tả', folder: 'mo-ta', files: description.map((url) => ({ url })) },
    { label: 'Ảnh đánh giá', folder: 'danh-gia', files: reviews.flatMap((r) => r.images.map((url) => ({ url }))) },
  ];
  const videos = [{ label: 'Video sản phẩm', name: `${name}_video`, urls: product.videos }, { label: 'Video đánh giá', name: `${name}_danh-gia`, urls: reviews.flatMap((r) => r.videos) }];
  const run = async (label: string, work: () => Promise<number | void>) => {
    setBusy(label);
    setResult('');
    try {
      const failed = await work();
      setResult(failed ? `Đã tải, thiếu ${failed} ảnh không đọc được.` : 'Đã tải xong.');
    } catch (error) {
      setResult(errorText(error));
    } finally {
      setBusy('');
    }
  };
  const pictures = (label: string, chosen: MediaGroup[]) => run(label, () => savePictures(chosen, name, (done, total) => setResult(`Đang tải ${done}/${total} ảnh`)));
  const full = groups.filter((g) => g.files.length);
  return (
    <Block title="Ảnh và video" aside={full.length > 1 && <button className="font-medium text-accent hover:underline" disabled={!!busy} onClick={() => void pictures('all', full)}>Tải tất cả ảnh</button>}>
      <ul>
        {groups.map((g) => <MediaRow key={g.label} label={g.label} count={g.files.length} busy={!!busy} onClick={() => void pictures(g.label, [g])} />)}
        {videos.map((v) => <MediaRow key={v.label} label={v.label} count={v.urls.length} busy={!!busy} onClick={() => void run(v.label, () => saveVideos(v.urls, v.name))} />)}
      </ul>
      <p role="status" className="mt-1 min-h-4 text-xs text-muted">{result || (description.length ? '' : 'Cuộn trang tới phần mô tả để đọc ảnh mô tả.')}</p>
    </Block>
  );
}
function MediaRow({ label, count, busy, onClick }: { label: string; count: number; busy: boolean; onClick: () => void }) {
  return (
    <li className="flex items-center gap-2 py-0.5">
      <span className="flex-1">{label}</span>
      <span className="text-muted">{count || 'Không có'}</span>
      <button className="icon-btn" aria-label={`Tải ${label.toLowerCase()}`} title={`Tải ${label.toLowerCase()}`} disabled={!count || busy} onClick={onClick}><Download size={15} /></button>
    </li>
  );
}
