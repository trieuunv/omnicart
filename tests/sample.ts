import type { Product } from '../src/shared/types';

const IMG = 'https://img.alicdn.com/imgextra/i1/';
/** Shaped like the answer behind Taobao's product page. */
export const DETAIL = {
  data: {
    seller: {
      shopName: '静音外设旗舰店', sellerType: 'B', creditLevel: '14', pcShopUrl: '//shop123.taobao.com', evaluates: [{ type: 'desc', title: '宝贝描述', score: '4.9 ' }, { type: 'serv', title: '卖家服务', score: '4.7 ' }, { type: 'post', title: '物流服务', score: '4.5 ' }],
    },
    item: { itemId: '683486837498', title: '无线机械键盘 静音红轴 三模', vagueSellCount: '1万+', images: [`//img.alicdn.com/imgextra/i1/a.jpg_640x640q90.jpg_.webp`, `${IMG}b.png`], videos: [{ url: 'https://cloud.video.taobao.com/play/v.mp4' }] },
    skuBase: {
      props: [
        { pid: '1627207', name: '颜色分类', values: [{ vid: '1', name: '黑色', image: `${IMG}black.jpg` }, { vid: '2', name: '白色', image: `${IMG}white.jpg` }] },
        { pid: '20509', name: '套餐类型', values: [{ vid: '10', name: '官方标配' }] },
      ],
      skus: [{ skuId: '5001', propPath: '1627207:1;20509:10' }, { skuId: '5002', propPath: '1627207:2;20509:10' }],
    },
    skuCore: { sku2info: {
      0: { price: { priceText: '199-229' }, quantity: '300' },
      5001: { price: { priceText: '229' }, subPrice: { priceText: '199' }, quantity: '120' },
      5002: { price: { priceText: '229' }, quantity: '0' },
    } },
    componentsVO: {
      deliveryVO: { freight: '快递: 包邮', deliveryFromAddr: '广东深圳' },
      extensionInfoVO: { infos: [{ title: '参数', type: 'BASE_PROPS', items: [{ title: '品牌', text: ['示例'] }, { title: '毛重', text: ['2.4斤'] }] }] },
      storeCardVO: { labelList: [{ text: '7年老店' }, { text: '回头客36%' }, { text: '好评率98%' }] },
    },
  },
};
export const REVIEWS = {
  data: { rateList: [
    { id: '1', userNick: 'a**1', feedback: '质量很好，没有异味，物流很快', feedbackDate: '2026-12-01', skuValueStr: '颜色分类:黑色', rateType: '1', feedPicPathList: ['//img.alicdn.com/bao/uploaded/r1.jpg_400x400.jpg'] },
    { id: '2', userNick: 'b**2', feedback: '用了三天就坏了，客服不理人', feedbackDate: '2026-12-02', rateType: '-1' },
    { id: '3', userNick: 'c**3', feedback: '有异味，包装破损', feedbackDate: '2026-12-03', video: { cloudVideoUrl: 'https://cloud.video.taobao.com/play/r.mp4' } },
  ] },
};
export const DESCRIPTION = { data: { components: { componentData: { pic1: { model: { picUrl: '//img.alicdn.com/imgextra/i3/d1.jpg' } }, pic2: { model: { picUrl: 'https://img.alicdn.com/imgextra/i3/d2.jpg_q75.jpg' } } } } } };
export const RATES = { rates: { VND: 3500, USD: 0.138, EUR: 0.12, JPY: 22 }, updated: Date.UTC(2026, 11, 28), next: Date.now() + 9e8 };
export type { Product };
