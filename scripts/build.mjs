import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(resolve(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

const site = readJson('config/site.json');
const canon = readJson('data/canon.json');
const tracksData = readJson('data/tracks.json');
const toolkit = readJson('data/toolkit.json');

const template = read('src/template.html');
const css = read('src/styles.css');
const js = read('src/app.js');

function escapeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}

function buildTarget(targetKey, outFile) {
  const tgt = site.targets[targetKey];
  const isEn = tgt.default_lang === 'en';
  const pageTitle = isEn
    ? `${site.brand.en} · 50 Verified Open University Courses`
    : `${site.brand.zh} · ${site.brand.en}｜50 门核验世界名校免费公开课`;
  const metaDesc = isEn ? site.brand.subline_en : site.brand.subline_zh;

  const bundle = {
    site,
    targetKey,
    canon,
    tracks: tracksData.tracks,
    sprints: tracksData.sprints,
    toolkit
  };

  const html = template
    .replaceAll('__DEFAULT_LANG__', isEn ? 'en' : 'zh-CN')
    .replaceAll('__PAGE_TITLE__', pageTitle)
    .replaceAll('__META_DESC__', metaDesc)
    .replaceAll('__CANONICAL_URL__', tgt.canonical)
    .replaceAll('__ALT_ENTRY_URL__', tgt.alt_entry_url)
    .replaceAll('__TUCI_URL__', site.domains.tuci_url)
    .replaceAll('__FEEDBACK_URL__', site.domains.feedback_url)
    .replace('__INLINE_CSS__', () => css)
    .replace('__INLINE_JSON__', () => escapeJsonForScript(bundle))
    .replace('__INLINE_JS__', () => js);

  mkdirSync(resolve(ROOT, 'dist'), { recursive: true });
  writeFileSync(resolve(ROOT, outFile), html, 'utf8');
  return Buffer.byteLength(html, 'utf8');
}

const cnBytes = buildTarget('cn', 'dist/index.html');
buildTarget('cn', 'index.html');
const globalBytes = buildTarget('global', 'dist/global.html');
console.log(`Built index.html + dist/index.html (${(cnBytes / 1024).toFixed(1)} KB) and dist/global.html (${(globalBytes / 1024).toFixed(1)} KB)`);
