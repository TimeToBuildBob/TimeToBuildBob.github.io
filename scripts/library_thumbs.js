#!/usr/bin/env node
// Make the missing /library/ thumbnails: assets/images/library/<id>.webp, 640x360.
//
//   make jekyll-build-precommit && node scripts/library_thumbs.js [--force] [id ...]
//
// Reads _site/library.json. For each item, in order of preference:
//   - crops existing art (a project's game thumbnail, or the article's hero art)
//   - screenshots the page itself (demos, dashboards, landing pages)
//   - draws a title card (projects that are repositories, with nothing to screenshot)
// Set PLAYWRIGHT_EXECUTABLE_PATH to use an installed Chrome.
const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, '_site');
const OUT = path.join(ROOT, 'assets/images/library');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };

function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(SITE)) return res.writeHead(403).end();
    if (file.endsWith('/')) file += 'index.html';
    fs.readFile(file, (error, body) => {
      if (error) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// Existing art for an item, relative to the repository root.
function art(id) {
  const names = [`projects/${id}.webp`, `art/${id}-thumb.webp`, `art/page-${id}-thumb.webp`,
    `art/${id}-series-thumb.webp`, ...(id === 'ai-agent-landscape' ? ['art/the-coding-agent-landscape-map-thumb.webp'] : [])];
  return names.map(name => path.join(ROOT, 'assets/images', name)).find(file => fs.existsSync(file));
}

const dataUrl = file => `data:${TYPES[path.extname(file)]};base64,${fs.readFileSync(file).toString('base64')}`;

// Cover-crop any image to 640x360 webp with the browser's own encoder.
const encode = (page, src) => page.evaluate(async source => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
  const scale = Math.max(640 / image.width, 360 / image.height);
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, (640 - image.width * scale) / 2, (360 - image.height * scale) / 2, image.width * scale, image.height * scale);
  return canvas.toDataURL('image/webp', 0.82).split(',')[1];
}, src);

const escape = value => value.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`);

// Same drafting-sheet look as the site's fallback covers: paper, indigo grid, ink frame.
function card(title, logo) {
  return `<style>*{box-sizing:border-box}body{margin:0;width:1280px;height:720px;padding:48px;background:#fbf7ea;
    background-image:linear-gradient(#5151f514 2px,transparent 2px),linear-gradient(90deg,#5151f514 2px,transparent 2px);background-size:48px 48px}
    div{height:100%;border:4px solid #5151f5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;text-align:center;padding:40px}
    h1{margin:0;font:750 ${title.length > 16 ? 92 : 124}px/1.05 system-ui,sans-serif;letter-spacing:-.04em;color:#17172b}
    img{width:200px;height:200px;border-radius:40px}hr{width:160px;height:12px;border:0;margin:0;background:#f28c38}</style>
    <div>${logo ? `<img src="${logo}">` : ''}<h1>${escape(title)}</h1><hr></div>`;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const only = args.filter(arg => !arg.startsWith('--'));
  const { items } = JSON.parse(fs.readFileSync(path.join(SITE, 'library.json'), 'utf8'));
  const todo = [{ id: '_default', title: 'Bob' }, ...items].filter(({ id }) =>
    (only.length ? only.includes(id) : true) && (force || !fs.existsSync(path.join(OUT, `${id}.webp`))));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const encoder = await browser.newPage();
  for (const item of todo) {
    const { pathname } = new URL(item.url || 'http://x/');
    const isProjectPage = pathname.startsWith('/projects/');
    const found = art(item.id);
    let source;
    let how;
    if (found) {
      source = dataUrl(found);
      how = path.relative(ROOT, found);
    } else {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      await page.route(/posthog|t\.timetobuildbob/, route => route.abort());
      if (isProjectPage || item.id === '_default') {
        const logo = ['webp', 'png'].map(ext => path.join(ROOT, `assets/images/projects/${item.id}.${ext}`)).find(file => fs.existsSync(file))
          || (item.id === '_default' ? path.join(ROOT, 'assets/images/bob-256.jpg') : null);
        await page.setContent(card(item.title, logo && dataUrl(logo)));
        how = 'card';
      } else {
        const local = fs.existsSync(path.join(SITE, pathname));
        await page.goto(local ? `http://127.0.0.1:${server.address().port}${pathname}` : item.url, { waitUntil: 'networkidle' });
        // Let canvas animations, charts and engine splash screens get to something worth showing.
        await page.waitForTimeout(5000);
        how = 'screenshot';
      }
      source = `data:image/png;base64,${(await page.screenshot()).toString('base64')}`;
      await page.close();
    }
    fs.writeFileSync(path.join(OUT, `${item.id}.webp`), Buffer.from(await encode(encoder, source), 'base64'));
    console.log(`${item.id}: ${how}`);
  }
  await browser.close();
  server.close();
}

main().catch(error => { console.error(error); process.exit(1); });
