// Draws public/share.jpg, the picture that LinkedIn, WhatsApp and others show with a link to the site.
// Run: npm run build && npm run share
import { chromium } from 'playwright-core';
import { preview } from 'astro';

const hour = process.argv[2] ?? 18.8;
const out = process.argv[3] ?? 'public/share.jpg';
const server = await preview({ root: '.', server: { port: 4392 }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`http://localhost:${server.port}/?test&hour=${hour}`, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  document.querySelector('.stop.on p').textContent = 'I map poverty in Africa using AI and satellite images.';
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style>header, .foot { display: none !important; } .words { top: 34px !important; } .stop p { font-size: 38px !important; }</style>',
  );
  dispatchEvent(new Event('resize'));
});
await page.waitForTimeout(2500);
await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
await browser.close();
await server.stop();
