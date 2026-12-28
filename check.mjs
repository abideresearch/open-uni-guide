// Run with Node.js 20+ from any directory. No dependencies or network needed.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {Script} from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url),'utf8');
const json = html.match(/<script type="application\/json" id="catalog">([\s\S]*?)<\/script>/);
assert(json,'Missing inline catalog');
const {items,meta} = JSON.parse(json[1]);
const ids = new Set(), urls = new Set(), counts = {};
const youtube = url => ['youtube.com','www.youtube.com','youtu.be'].includes(new URL(url).hostname);
let direct = 0, alternate = 0;
function link(value,id) {
  const url = new URL(value);
  assert(url.protocol === 'https:' && !url.username && !url.password,'Unsafe URL at '+id);
  assert(!urls.has(url.href),'Duplicate URL at '+id);
  urls.add(url.href);
}
for (const item of items) {
  const {id,uni,section,subjects,title,desc,topics,url,video} = item;
  assert(Number.isSafeInteger(id) && id >= 0 && !ids.has(id),'Invalid or duplicate ID '+id);
  ids.add(id);
  assert(meta.uni[uni] && meta.section[section],'Unknown provider or type at '+id);
  assert(subjects.length && subjects.every(s=>meta.subject[s]),'Missing subject at '+id);
  for(const pair of [title,...(desc?[desc]:[]),...(topics||[])])
    assert(pair.zh?.trim() && pair.en?.trim(),'Missing translation at '+id);
  link(url,id);
  if (!youtube(url)) direct++;
  if (video) {
    assert(!youtube(url) && youtube(video),'Invalid alternate at '+id);
    link(video,id);
    alternate++;
  }
  counts[section] = (counts[section]||0)+1;
}
for (const list of [meta.featured,...Object.values(meta.paths).map(p=>p[2])]) {
  assert(list.length && list.every(id=>ids.has(id)),'Unknown resource in path or featured list');
  assert.equal(new Set(list).size,list.length,'Duplicate path entry');
}
for(const group of [meta.subject,meta.uni,meta.paths,meta.section])
  for(const pair of Object.values(group)) assert(pair[0]?.trim() && pair[1]?.trim());
assert(!/<(?:script|iframe|img)\b[^>]+\bsrc\s*=|@import\s|url\(https?:/i.test(html),'Unexpected remote asset');
new Script(html.split('<script>')[1].split('</script>')[0]);
console.log({entries:ids.size,providers:Object.keys(meta.uni).length,subjects:Object.keys(meta.subject).length,
  ...counts,direct,videoOnly:items.length-direct,alternate,urls:urls.size});
console.log('Static checks passed. Check external destinations separately.');
