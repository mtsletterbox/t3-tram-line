const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'));

async function startServer() {
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

async function main() {
  const server = await startServer();
  let browser;
  try {
    const address = server.address();
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
      ],
    });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.title(), 'Copperloop T3 · Tram Line Simulator');
    await page.waitForFunction(() => window.__t3ready === true, { timeout: 60000 });
    await page.locator('#scene-wrap canvas').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#scene-wrap canvas').count(), 1, 'WebGL canvas should render');
    await page.locator('#loader').waitFor({ state: 'detached', timeout: 5000 });

    await page.locator('#btnHelp').click();
    assert.equal(await page.locator('#help').isVisible(), true, 'Help dialog should open');
    await page.locator('#helpClose').click();
    assert.equal(await page.locator('#help').isVisible(), false, 'Help dialog should close');

    await page.locator('#btnPause').click();
    assert.equal(await page.locator('#btnPause').evaluate(el => el.classList.contains('warn-on')), true,
      'Pause control should enter paused state');
    await page.locator('#btnPause').click();

    await page.locator('#modeManual').click();
    assert.equal(await page.locator('#rngThrottle').isDisabled(), false, 'Throttle should enable in manual mode');
    await page.locator('#rngThrottle').evaluate(el => {
      el.value = '45';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.equal(await page.locator('#valThrottle').textContent(), '45 %', 'Throttle input should update its readout');
    await page.locator('#modeAuto').click();
    assert.equal(await page.locator('#rngThrottle').isDisabled(), true, 'Throttle should disable in auto mode');

    assert.deepEqual(pageErrors, [], `Unexpected browser JavaScript errors: ${pageErrors.join('; ')}`);
    console.log('PASS: simulator starts, renders WebGL, and responds to help, pause, and driving controls');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
