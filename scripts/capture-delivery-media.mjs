import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/delivery/assets/revisions');
const FRAMES = path.join(OUT, 'animation-frames');
const URL = process.env.PREVIEW_URL ?? 'http://localhost:5173/';

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(FRAMES, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const screenshot = async (page, name) => {
  await page.screenshot({ path: path.join(OUT, name), type: 'png' });
};

const browser = await puppeteer.launch({
  headless: true,
  timeout: 120000,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=swiftshader',
    '--enable-webgl',
    '--window-size=1400,900',
  ],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1 });
  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 120000 });

  await page.waitForSelector('canvas', { timeout: 90000 });
  await page.waitForFunction(
    () => document.body.textContent?.includes('Tap to open') || document.body.textContent?.includes('Tap to close'),
    { timeout: 15000 },
  ).catch(() => undefined);
  await wait(1800);

  await screenshot(page, '01-closed-level.png');

  const canvas = await page.$('canvas');
  if (!canvas) throw new Error('Canvas not found');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Canvas bounding box missing');

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

  for (let frame = 0; frame < 72; frame += 1) {
    await page.screenshot({
      path: path.join(FRAMES, `frame-${String(frame).padStart(4, '0')}.png`),
      type: 'png',
    });
    await wait(70);
  }

  await wait(600);
  await screenshot(page, '02-open-showcase.png');
  await screenshot(page, 'animation-proof-poster.png');

  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5, { steps: 12 });
  await page.mouse.up();
  await wait(800);
  await screenshot(page, '03-tray-markers-crayons.png');

  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.42, { steps: 10 });
  await page.mouse.up();
  await wait(800);
  await screenshot(page, '04-lid-supplies-ruler.png');

  execFileSync('ffmpeg', [
    '-y',
    '-framerate', '14',
    '-i', path.join(FRAMES, 'frame-%04d.png'),
    '-vf', 'scale=1200:-2:flags=lanczos,format=yuv420p',
    '-movflags', '+faststart',
    path.join(OUT, 'painter-pals-open-animation.mp4'),
  ], { stdio: 'inherit' });

  execFileSync('ffmpeg', [
    '-y',
    '-framerate', '14',
    '-i', path.join(FRAMES, 'frame-%04d.png'),
    '-vf', 'fps=10,scale=900:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5',
    '-loop', '0',
    path.join(OUT, 'painter-pals-open-animation.gif'),
  ], { stdio: 'inherit' });

  console.log('Delivery media saved to:', OUT);
} finally {
  await browser.close();
}
