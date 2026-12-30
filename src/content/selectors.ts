/** Every selector that depends on Taobao's own markup. Class names end in a build hash, so only their stable part is used. */
export const SELECTORS = {
  searchInput: 'input[name="q"], input#mq',
  searchButton: '.btn-search, button[type="submit"], [class*="searchButton" i]',
  title: '[class*="mainTitle--"], [class*="ItemTitle--"] h1, .tb-main-title, h1[class*="title" i]',
  price: '[class*="highlightPrice--"], [class*="priceWrap--"], [class*="Price--"], #J_StrPrice, .tm-price',
  gallery: '[class*="thumbnailPic--"], [class*="mainPic--"], #J_UlThumb img, #J_ThumbView',
  description: '.desc-root img, .descV8-container img, #description img, #J_DivItemDesc img, [class*="descV8"] img',
  shop: '[class*="shopHeader--" i], [class*="ShopHeader" i], [class*="shopName--"], .shop-name-link',
  review: '[class*="Comment--"]',
  reviewText: '[class*="content--"]',
  reviewMeta: '[class*="meta--"]',
  reviewUser: '[class*="userName--"]',
  reviewPhotos: '[class*="photo--"] img, [class*="album--"] img',
};
export const selectedValue = (id: string) => `[data-vid="${CSS.escape(id)}"][class*="selected" i]`;
/** Never read or changed. */
export const SKIP = 'script, style, noscript, textarea, input, select, code, [contenteditable=""], [contenteditable="true"], omnicart-bar';
