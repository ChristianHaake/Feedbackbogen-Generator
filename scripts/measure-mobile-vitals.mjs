import { chromium } from '@playwright/test';
import { preview } from 'vite';

const samples = Number(process.env.VITALS_SAMPLES ?? 3);
if (!Number.isInteger(samples) || samples < 1 || samples > 10) {
  throw new Error('VITALS_SAMPLES must be an integer from 1 to 10');
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const address = server.httpServer.address();
if (!address || typeof address === 'string') throw new Error('Preview server has no port');
let browser;

try {
  browser = await chromium.launch({ headless: true });
  const results = [];
  for (let sample = 0; sample < samples; sample++) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__seoVitals = { lcp: 0, cls: 0, maxEvent: null };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__seoVitals.lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__seoVitals.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      if (PerformanceObserver.supportedEntryTypes.includes('event')) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__seoVitals.maxEvent = Math.max(window.__seoVitals.maxEvent ?? 0, entry.duration);
          }
        }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
      }
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 200_000,
      uploadThroughput: 93_750,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    await page.locator('#header-info-menu summary').click();
    await page.waitForTimeout(300);
    await page.locator('#header-info-menu summary').click();
    await page.waitForTimeout(300);
    results.push(await page.evaluate(() => window.__seoVitals));
    await context.close();
  }
  const median = (key) => {
    const values = results.map(result => result[key]).filter(value => value !== null).sort((a, b) => a - b);
    return values.length ? values[Math.floor(values.length / 2)] : null;
  };
  console.log(JSON.stringify({
    kind: 'local mobile lab, not CrUX field data',
    viewport: '390x844, 4x CPU, 150 ms RTT, 1.6 Mbps download',
    samples,
    medianLcpMs: median('lcp'),
    medianCls: median('cls'),
    medianMaxObservedEventMs: median('maxEvent'),
    note: 'Event duration is only an interaction proxy, not field INP.',
  }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
