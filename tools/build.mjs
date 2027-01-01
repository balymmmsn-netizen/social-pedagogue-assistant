/**
 * Packs the app into one HTML file that opens without a server and without internet: npm run build
 * The result is kept in the repository, so the website can offer it. A test fails when it falls behind the app.
 */
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
export const target = new URL('download/social-pedagogue-assistant.html', root);

const read = (path, encoding = 'utf8') => readFile(new URL(path, root), encoding);
const types = {svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2'};
const dataUrl = async path => `data:${types[path.split('.').pop()]};base64,${await read(path, 'base64')}`;

async function replaceAsync(text, pattern, replace) {
  const parts = await Promise.all([...text.matchAll(pattern)].map(match => replace(...match)));
  return text.replace(pattern, () => parts.shift());
}

export async function singleFile() {
  const index = await read('index.html');
  const styles = await replaceAsync(await read('css/app.css'), /url\(['"]?\.\.\/(assets\/[^'")]+)['"]?\)/g, async (_, path) => `url(${await dataUrl(path)})`);
  const names = [...index.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(match => match[1]);
  const sources = await Promise.all(names.map(name => read(name)));
  const icon = await dataUrl('assets/icon.svg');
  // Scripts share one strict block. Views draw the icon by its path, so the path becomes the image itself.
  const script = `'use strict';\n${sources.map(source => source.replace(/^'use strict';\n/m, '')).join('\n')}`.replaceAll('assets/icon.svg', icon).replaceAll('</script', '<\\/script');
  const hash = createHash('sha256').update(script).digest('base64');
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;

  return index
    .replace(/content="default-src[^"]+"/, `content="${policy}"`)
    .replace(/<link rel="(?:apple-touch-icon|manifest)"[^>]*>\n/g, '')
    .replace(/<meta property="og:[^>]*>\n/g, '')
    .replace('<link rel="icon" href="assets/icon.svg" type="image/svg+xml">', () => `<link rel="icon" href="${icon}">`)
    .replace('<link rel="stylesheet" href="css/app.css">', () => `<style>${styles}</style>`)
    .replace(/<script defer src="[^"]+"><\/script>\n/g, '')
    // A script at the end of the body sees the whole page, which "defer" guaranteed before.
    .replace('</body>', () => `<script>${script}</script>\n</body>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = await singleFile();
  await writeFile(target, html);
  console.log(`${fileURLToPath(target)} (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
}
