import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(resolve(ROOT, rel), 'utf8');
const readJson = rel => JSON.parse(read(rel));

const site = readJson('config/site.json');
const canon = readJson('data/canon.json');
const tracksData = readJson('data/tracks.json');
const toolkit = readJson('data/toolkit.json');

// 1. Validate Canon & Tracks data integrity
assert.equal(canon.items.length, 50, `Expected exactly 50 canon courses, got ${canon.items.length}`);
const ids = new Set(), slugs = new Set(), urls = new Set();
const trackIds = new Set(tracksData.tracks.map(t => t.id));
const allowedModes = new Set(['direct_text', 'official_media', 'text_plus_embedded_yt', 'direct_materials_yt_video']);

for (const item of canon.items) {
  assert(Number.isSafeInteger(item.id) && !ids.has(item.id), `Invalid/duplicate ID: ${item.id}`);
  ids.add(item.id);
  assert(/^[a-z0-9-]+$/.test(item.slug) && !slugs.has(item.slug), `Invalid/duplicate slug: ${item.slug}`);
  slugs.add(item.slug);
  assert(canon.unis[item.uni], `Unknown uni: ${item.uni}`);
  assert(canon.sections[item.section], `Unknown section: ${item.section}`);
  assert(trackIds.has(item.track), `Unknown track: ${item.track}`);
  assert(allowedModes.has(item.access.mode), `Unknown access mode: ${item.access.mode}`);

  const u = new URL(item.url);
  assert(u.protocol === 'https:', `Non-HTTPS URL at ${item.slug}`);
  assert(!urls.has(u.href), `Duplicate URL at ${item.slug}: ${u.href}`);
  urls.add(u.href);

  for (const pair of [
    item.title, item.summary, item.prereq,
    item.honest_note.who_for, item.honest_note.friction,
    item.dual_track.light, item.dual_track.full,
    item.starter_15min, item.ai_kit.custom_focus,
    ...item.check_questions
  ]) {
    assert(pair?.zh?.trim() && pair?.en?.trim(), `Missing bilingual field at ${item.slug}`);
  }
  assert(item.check_questions.length >= 2, `Need at least 2 check questions at ${item.slug}`);
}

for (const tr of tracksData.tracks) {
  if (tr.branches) {
    for (const br of tr.branches) {
      for (const s of br.slugs) assert(slugs.has(s), `Unknown branch slug: ${s}`);
    }
  }
}
for (const sp of tracksData.sprints) {
  assert(sp.steps.length >= 3, `Sprint too short: ${sp.id}`);
  for (const st of sp.steps) assert(slugs.has(st.slug), `Unknown sprint slug: ${st.slug}`);
}
assert(toolkit.pillars.length === 4, 'Expected 4 toolkit pillars');

// 2. Validate both compiled single-file HTML outputs
const FORBIDDEN_MARKERS = [
  'Abide Research', 'StudyBench', 'courses.dts.edu', 'biblicaltraining.org',
  'stepbible.org', 'rlst-145', 'rlst-152', '达拉斯神学院', '释经讲道', '/Users/'
];

for (const out of ['index.html', 'dist/index.html', 'dist/global.html']) {
  const html = read(out);
  assert(!/<(?:script|iframe|img)\b[^>]+\bsrc\s*=|@import\s|url\(https?:/i.test(html), `Unexpected remote asset in ${out}`);
  for (const marker of FORBIDDEN_MARKERS) {
    assert(!html.includes(marker), `Forbidden brand/theology/local marker "${marker}" leaked into ${out}`);
  }
  const bundleMatch = html.match(/<script type="application\/json" id="bundle">([\s\S]*?)<\/script>/);
  assert(bundleMatch, `Missing inline bundle in ${out}`);
  JSON.parse(bundleMatch[1]);
  const jsPart = html.split('</script>\n<script>\n')[1].split('\n</script>')[0];
  new Script(jsPart);
}

console.log({
  status: 'ALL CHECKS PASSED',
  brand: `${site.brand.zh} (${site.brand.en})`,
  canonCourses: canon.items.length,
  institutions: Object.keys(canon.unis).length,
  tracks: tracksData.tracks.length,
  sprints: tracksData.sprints.length,
  tuciLinked: canon.items.filter(x => x.tuci_terms).length,
  isolationGate: 'ZERO theology / StudyBench / local-path leaks in dist/*'
});
