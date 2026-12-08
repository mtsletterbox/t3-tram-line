const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'));

async function main() {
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

  try {
    const address = server.address();
    const reportsDir = path.join(root, 'artifacts');
    fs.mkdirSync(reportsDir, { recursive: true });
    const cli = path.join(root, 'node_modules', '.bin', 'lighthouse');
    const args = [
      `http://127.0.0.1:${address.port}/`,
      '--only-categories=performance',
      '--output=html',
      '--output=json',
      '--output-path=artifacts/lighthouse-audit',
      '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage --enable-webgl --ignore-gpu-blocklist --enable-unsafe-swiftshader',
      '--no-enable-error-reporting',
      '--quiet',
    ];
    const result = await new Promise((resolve, reject) => {
      const child = spawn(cli, args, {
        cwd: root,
        env: { ...process.env, CHROME_PATH: chromium.executablePath() },
        stdio: 'inherit',
      });
      child.once('error', reject);
      child.once('exit', code => resolve(code));
    });
    if (result !== 0) throw new Error(`Lighthouse exited with status ${result}`);

    const jsonPath = path.join(reportsDir, 'lighthouse-audit.report.json');
    const report = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const score = report.categories?.performance?.score;
    if (typeof score !== 'number') throw new Error('Lighthouse performance score was missing from the report');
    console.log(`Lighthouse performance score: ${Math.round(score * 100)}/100`);
    console.log('Reports saved to artifacts/lighthouse-audit.report.html and .report.json');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
