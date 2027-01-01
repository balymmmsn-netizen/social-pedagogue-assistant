/**
 * Redraws the pictures in docs/images and the link preview from the app itself: node tools/images.mjs
 * The clock is fixed and the data is the built-in fictional sample, so pictures never contain real entries.
 */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = 4174;
const server = spawn(process.execPath, ['tools/serve.mjs', '.', String(port)], {cwd: root});
await once(server.stdout, 'data');
const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {});

async function shot(name, {language, hash, width, height, scale, prepare}) {
  const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: scale, locale: language, timezoneId: 'Asia/Almaty'});
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2027-01-15T10:00:00+05:00'));
  await page.goto(`http://127.0.0.1:${port}/${hash}`);
  await prepare?.(page);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({path: `${root}docs/images/${name}-${language}.png`});
  await context.close();
}

const quarter = page => page.locator('[data-act="quarter"][data-value="1"]').click();
for (const language of ['kk', 'ru', 'en']) {
  await shot('overview', {language, hash: '#overview', width: 1180, height: 800, scale: 1.5});
  await shot('plan', {language, hash: '#plan', width: 1180, height: 800, scale: 1.5});
  await shot('phone', {language, hash: '#overview', width: 390, height: 800, scale: 1.5, prepare: quarter});
}

const font = async name => `url(data:font/woff2;base64,${await readFile(`${root}assets/fonts/${name}.woff2`, 'base64')})`;
const icon = await readFile(`${root}assets/icon.svg`, 'base64');
const bars = [58, 44, 50, 30, 38, 52, 46, 56, 36].map((height, i) => `<i style="height:${height * 2.1}px${i === 2 || i === 3 ? ';background:#f7c95c' : ''}"></i>`).join('');
const page = await browser.newPage({viewport: {width: 1200, height: 630}});
await page.setContent(`<style>
  @font-face{font-family:G;src:${await font('golos-latin')};font-weight:400 900;unicode-range:U+0000-00FF,U+2000-206F}
  @font-face{font-family:G;src:${await font('golos-cyrillic')};font-weight:400 900;unicode-range:U+0400-045F,U+04B0-04B1,U+2116}
  @font-face{font-family:G;src:${await font('golos-cyrillic-ext')};font-weight:400 900;unicode-range:U+0460-04AF,U+04B2-052F}
  body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:72px 80px 0;background:#0a4a43;color:#e8f4f0;font-family:G;position:relative;overflow:hidden}
  img{width:84px;height:84px} h1{font-size:68px;line-height:1.08;font-weight:600;letter-spacing:-.015em;margin:28px 0 20px;color:#fff}
  p{font-size:30px;line-height:1.4;margin:0;max-width:960px} p+p{opacity:.8;font-size:26px;margin-top:10px}
  div{position:absolute;left:80px;right:80px;bottom:0;display:flex;align-items:flex-end;gap:26px} i{flex:1;background:#79bfae;border-radius:10px 10px 0 0}
</style><img src="data:image/svg+xml;base64,${icon}" alt=""><h1>Social Pedagogue Assistant</h1>
<p>Әлеуметтік педагогтің журналы, жоспары және Word есептері</p><p>An open, offline journal in Kazakh, Russian and English</p><div>${bars}</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({path: `${root}assets/og.png`});
await browser.close();
server.kill();
