export type Lang = 'vi' | 'en';

interface SkuValue { id: string; name: string; image: string }
export interface SkuProp { id: string; name: string; values: SkuValue[] }
export interface Sku {
  id: string;
  /** Chosen value id for each property, in the order of `Product.props`. */
  values: string[];
  /** CNY. Null when the page does not give one. */
  price: number | null;
  stock: number | null;
}
export interface Shop {
  name: string;
  url: string;
  tmall: boolean;
  /** The three core ratings, out of 5. */
  description: number | null;
  service: number | null;
  shipping: number | null;
  /** 1–20: hearts, diamonds, crowns, gold crowns. */
  level: number | null;
  years: number | null;
  repeatRate: number | null;
  goodRate: number | null;
}
export interface Spec { name: string; value: string }
export interface Product {
  id: string;
  url: string;
  title: string;
  images: string[];
  videos: string[];
  price: number | null;
  props: SkuProp[];
  skus: Sku[];
  specs: Spec[];
  sold: string;
  shipping: string;
  shipsFrom: string;
  shop: Shop;
  /** True when only the visible page could be read, not its data. */
  partial: boolean;
}
export interface Review {
  id: string;
  user: string;
  text: string;
  date: string;
  sku: string;
  images: string[];
  videos: string[];
  /** Null when the page does not say. */
  negative: boolean | null;
}
/** What the content script knows about the open product page. */
export interface Snapshot { product: Product; reviews: Review[]; description: string[]; selected: string[] }

export interface PricePoint { at: number; price: number }
export interface Saved {
  id: string;
  url: string;
  title: string;
  image: string;
  skuId: string;
  sku: string;
  shop: Shop;
  sold: string;
  shipping: string;
  note: string;
  tags: string[];
  compare: boolean;
  /** False when the item was only pinned for comparison. */
  kept: boolean;
  savedAt: number;
  history: PricePoint[];
}
export type OrderStatus = 'ordered' | 'shipped' | 'warehouse' | 'done';
export interface Order {
  id: string;
  createdAt: number;
  title: string;
  url: string;
  sku: string;
  quantity: number;
  /** CNY for one piece. */
  price: number;
  tracking: string;
  status: OrderStatus;
  note: string;
}
