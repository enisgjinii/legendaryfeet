import puppeteer from 'puppeteer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, '../docs/delivery/assets/revisions');
const URL = process.env.PREVIEW_URL ?? 'http://localhost:5173/';

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 });
  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 120000 });

  await page.waitForFunction(
    () => document.body.textContent?.includes('Tap to open') || document.body.textContent?.includes('Tap to close'),
    { timeout: 90000 },
  );
  await new Promise((r) => setTimeout(r, 2000));

  await page.screenshot({ path: path.join(OUT, '01-closed-level.png'), type: 'png' });

  const canvas = await page.$('canvas');
  if (!canvas) throw new Error('Canvas not found');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Canvas bounding box missing');

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await new Promise((r) => setTimeout(r, 4500));

  await page.screenshot({ path: path.join(OUT, '02-open-showcase.png'), type: 'png' });

  // Slight orbit for tray detail
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5, { steps: 12 });
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: path.join(OUT, '03-tray-markers-crayons.png'), type: 'png' });

  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.42, { steps: 10 });
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: path.join(OUT, '04-lid-supplies-ruler.png'), type: 'png' });

  console.log('Screenshots saved to', OUT);
} finally {
  await browser.close();
}
