// Regenerates public/icons from the drawing below. Run: node scripts/icons.mjs
import { chromium } from '@playwright/test';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
<rect width="64" height="64" rx="14" fill="#ad430d"/>
<path d="M12 15h7l6 27h22l5-19H22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="28" cy="51" r="4" fill="#fff"/><circle cx="44" cy="51" r="4" fill="#fff"/></svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;display:flex">${svg}`);
  await page.screenshot({ path: `public/icons/${size}.png`, omitBackground: true });
}
await browser.close();
