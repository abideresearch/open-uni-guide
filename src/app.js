'use strict';
const $ = id => document.getElementById(id);
const BUNDLE = JSON.parse($('bundle').textContent);
const { site, targetKey, canon, tracks, sprints, toolkit } = BUNDLE;
const ITEMS = canon.items;
const BY_SLUG = new Map(ITEMS.map(x => [x.slug, x]));
const BY_TRACK = new Map(tracks.map(tr => [tr.id, tr]));
const BY_SPRINT = new Map(sprints.map(sp => [sp.id, sp]));

const ICONS = {
  save: 'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0M16 16l5 5',
  out: 'M5 19 19 5M7 5h12v12',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  share: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  cs: 'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
  ai: 'M12 3 3 17h18ZM12 3v14m-9 0 9-6 9 6',
  math: 'M3 6h18M8 6l-2 14M16 6l-1 11q0 4 5 2',
  sci: 'M9 3h6M10 3v7l-6 10h16l-6-10V3M8 14h8',
  econ_soc: 'M4 4v16h17M7 15l5-6 3 3 6-8',
  hum: 'M2 8l10-6 10 6ZM3 21h18M5 18v-7m5 7v-7m4 7v-7m5 7v-7',
  method: 'M3 21l2-6L17 3l4 4L9 19ZM14 6l4 4'
};
const COLORS = {
  cs: ['#1b6561', '#e1f0ea'],
  ai: ['#6a4a8e', '#f0e9f9'],
  math: ['#2c5588', '#e6eef9'],
  sci: ['#226552', '#e2f2eb'],
  econ_soc: ['#8c5424', '#f8ece0'],
  hum: ['#944153', '#f7e6e9'],
  method: ['#48596b', '#eaeff4']
};
const icon = k => '<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="' + (ICONS[k] || ICONS.method) + '"/></svg>';
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const norm = s => String(s ?? '').toLowerCase().normalize('NFKC').replace(/[\s.,，。·:：_–-]/g, '');

for (const x of ITEMS) {
  x._terms = [
    x.title.zh, x.title.en, x.code, x.instructor, x.uni,
    ...(canon.unis[x.uni] || []),
    x.summary.zh, x.summary.en,
    x.prereq.zh, x.prereq.en,
    x.honest_note.who_for.zh, x.honest_note.who_for.en,
    ...(x.tuci_terms || [])
  ].map(norm);
}

function readStore(k) { try { return localStorage.getItem(k); } catch { return null; } }
function writeStore(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }

let saved = new Set();
try {
  saved = new Set(JSON.parse(readStore('oc-saved') || '[]').filter(s => BY_SLUG.has(s)));
} catch {}

const DEFAULTS = { q: '', track: '', access: '', uni: '', section: '', saved: false, sprint: '', course: '', toolkit: false };
let state = { ...DEFAULTS };
let en = (site.targets[targetKey].default_lang === 'en');
let aiTab = 'tutor';
let toastTimer;

const t = (zh, english) => (en ? english : zh);
const L = obj => (obj ? (en ? obj.en : obj.zh) : '');
const uniName = code => (canon.unis[code] ? canon.unis[code][en ? 1 : 0] : code);
const secName = code => (canon.sections[code] ? canon.sections[code][en ? 1 : 0] : code);

function toast(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent = msg;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2400);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.readOnly = true;
    ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    if (!ok) {
      window.prompt(t('请手动复制', 'Copy manually'), text);
      return;
    }
  }
  toast(okMsg || t('已复制到剪贴板', 'Copied to clipboard'));
}

function buildHash(overrides) {
  const s = { ...state, ...(overrides || {}) };
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  if (s.track) p.set('track', s.track);
  if (s.access) p.set('access', s.access);
  if (s.uni) p.set('uni', s.uni);
  if (s.section) p.set('section', s.section);
  if (s.saved) p.set('saved', '1');
  if (s.sprint) p.set('sprint', s.sprint);
  if (s.course) p.set('course', s.course);
  if (s.toolkit) p.set('toolkit', '1');
  if (en !== (site.targets[targetKey].default_lang === 'en')) p.set('lang', en ? 'en' : 'zh');
  const qs = p.toString();
  return location.href.split('#')[0] + (qs ? '#' + qs : '');
}

function syncUrl() {
  try { history.replaceState(null, '', buildHash()); } catch {}
}

function restoreFromHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const savedLang = readStore('oc-lang');
  if (p.get('lang') === 'en' || p.get('lang') === 'zh') {
    en = p.get('lang') === 'en';
  } else if (savedLang === 'en' || savedLang === 'zh') {
    en = savedLang === 'en';
  } else {
    en = site.targets[targetKey].default_lang === 'en';
  }
  state = {
    ...DEFAULTS,
    q: (p.get('q') || '').slice(0, 100),
    track: BY_TRACK.has(p.get('track')) ? p.get('track') : '',
    access: ['direct_text', 'official_media', 'transcript', 'cn_friendly'].includes(p.get('access')) ? p.get('access') : '',
    uni: canon.unis[p.get('uni')] ? p.get('uni') : '',
    section: canon.sections[p.get('section')] ? p.get('section') : '',
    saved: p.get('saved') === '1',
    sprint: BY_SPRINT.has(p.get('sprint')) ? p.get('sprint') : '',
    course: BY_SLUG.has(p.get('course')) ? p.get('course') : '',
    toolkit: p.get('toolkit') === '1'
  };
  $('q').value = state.q;
  paintStatic();
  renderAll();
}

function setState(patch) {
  Object.assign(state, patch);
  syncUrl();
  renderAll();
}

function accessBadge(x) {
  const m = x.access.mode;
  if (m === 'direct_text') return ['b-blue', t('纯文字/教材直读', 'Direct Web Text')];
  if (m === 'official_media') return ['b-green', t('官方直连音视频', 'Direct Official Media')];
  if (m === 'text_plus_embedded_yt') {
    return ['b-amber', x.access.transcript ? t('官方逐字稿直读 · 视频内嵌 YT', 'Transcript Direct · Embedded YT') : t('官方讲义直读 · 视频内嵌 YT', 'Notes Direct · Embedded YT')];
  }
  return ['b-amber', t('课件作业直读 · 录像在 YT', 'Materials Direct · YT Video')];
}

function buildPrompt(x, mode) {
  const courseName = `${uniName(x.uni)}《${L(x.title)}》${x.code ? ' (' + x.code + ')' : ''}`;
  if (mode === 'prep') {
    return t(
      `我准备开始学习 ${courseName}。\n请先用 5 分钟能读完的篇幅，为我生成一份「课前概念地图」：\n1. 这门课核心想解决哪 3 个本质问题？\n2. 列出开课前必须分清的 8–10 个高频英文专业术语（附简洁中文解释与易混点）。\n3. 给出我作为自学者的预习重点：${x.ai_kit.custom_focus.zh}。\n\n要求：忠实于课程本身，若涉及具体讲次细节但你无法确认，请直接说明并让我粘贴官方讲义。`,
      `I am preparing to study ${courseName}.\nPlease create a concise 5-minute Pre-Lecture Concept Map:\n1. What 3 fundamental questions does this course answer?\n2. List 8–10 essential domain terms with clear definitions and common misconceptions.\n3. Specific focus: ${x.ai_kit.custom_focus.en}.\n\nRule: Do not guess lecture-specific details you cannot verify; ask me to paste the official syllabus or transcript.`
    );
  }
  if (mode === 'feynman') {
    return t(
      `我刚学完 ${courseName} 的一个单元，现在要用费曼学习法向你复述核心逻辑。\n规则：\n1. 先等我发出自己的中文复述，不要提前替我总结。\n2. 听完后，请你严格挑出我理解中的 2 个模糊点、逻辑跳跃或概念混淆。\n3. 结合本课特点（${x.ai_kit.custom_focus.zh}），给我出一道真实场景迁移题检验我是否真懂。`,
      `I just finished a unit of ${courseName} and want to test my grasp using the Feynman technique.\nRules:\n1. Wait for my explanation first—do not summarize for me.\n2. Identify 2 gaps, fuzzy assumptions, or confusions in my reasoning.\n3. Give me one concrete real-world transfer question tailored to: ${x.ai_kit.custom_focus.en}.`
    );
  }
  return t(
    `我正在自学 ${courseName}，希望你担任我的「防幻觉苏格拉底助教」。\n我会陆续粘贴官方英文逐字稿、PDF 讲义或作业思路给你。\n协作规则：\n1. 每次只讲清一个核心概念，保留关键英文专业术语，用平实简体中文解释。\n2. 讲完后先问我 1 个检验问题，确认我真懂了再推进。\n3. 本课重点辅导方向：${x.ai_kit.custom_focus.zh}。\n4. 严禁直接替我写完作业或代码；凡我未提供的具体页码、公式或讲次细节，严禁凭空编造，必须明确提醒我补充官方原文。`,
    `Act as my source-grounded Socratic tutor for ${courseName}. I will paste official lecture transcripts, PDF notes, or my draft solutions.\nRules:\n1. Teach one concept at a time in clear prose while preserving original technical terms.\n2. Check my understanding with one question before moving on.\n3. Focus area: ${x.ai_kit.custom_focus.en}.\n4. Never spoil homework solutions and never invent page numbers, citations, or lecture details not present in the materials I share.`
  );
}

function buildCourseMarkdown(x) {
  const qs = x.check_questions.map((q, i) => `- [ ] Q${i + 1}: ${L(q)}`).join('\n');
  const terms = x.tuci_terms ? `\n## ${t('核心英文术语预热', 'Core Vocabulary')}\n${x.tuci_terms.map(w => '`' + w + '`').join(' · ')}\n` : '';
  return `# ${L(x.title)} (${uniName(x.uni)}${x.code ? ' · ' + x.code : ''})

- **${t('官方入口', 'Official URL')}**: ${x.url}
- **${t('授课教师/团队', 'Instructor')}**: ${x.instructor}
- **${t('先修要求', 'Prerequisites')}**: ${L(x.prereq)}
- **${t('真实门槛提醒', 'Honest Friction')}**: ${L(x.honest_note.friction)}

## ${t('15 分钟最小启动任务', '15-Minute Starter')}
- [ ] ${L(x.starter_15min)}

## ${t('双轨修读计划', 'Dual-Track Study Plan')}
- [ ] **${t('轻量通识版', 'Light Track')}**: ${L(x.dual_track.light)}
- [ ] **${t('完整硬核版', 'Full Track')}**: ${L(x.dual_track.full)}

## ${t('费曼输出检验题', 'Feynman Check Questions')}
${qs}
${terms}
> Generated by ${site.brand.zh} · ${site.brand.en} (${buildHash({ course: x.slug })})
`;
}

function buildSprintMarkdown(sp) {
  const lines = sp.steps.map(st => {
    const c = BY_SLUG.get(st.slug);
    return `- [ ] **${st.week}** · [${L(c.title)}](${c.url}) (${uniName(c.uni)})\n  - ${t('本周任务', 'Goal')}: ${en ? st.focus_en : st.focus_zh}`;
  }).join('\n');
  return `# ${en ? sp.title_en : sp.title_zh}\n\n> ${en ? sp.subtitle_en : sp.subtitle_zh}\n\n${lines}\n\n> ${site.brand.zh} · ${site.brand.en} (${buildHash({ sprint: sp.id, course: '' })})\n`;
}

function wrapCanvasText(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    if (ch === '\n') { lines.push(line); line = ''; continue; }
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function openShareCardModal(config) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');

  // Warm archival paper background
  ctx.fillStyle = '#f8f7f2';
  ctx.fillRect(0, 0, 900, 1200);
  // Top deep ink header bar
  ctx.fillStyle = '#16383e';
  ctx.fillRect(0, 0, 900, 18);
  // Inner border frame
  ctx.strokeStyle = '#d3d8cf';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 54, 816, 1092);

  // Eyebrow
  ctx.fillStyle = '#a34327';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(config.eyebrow, 82, 118);

  // Title
  ctx.fillStyle = '#16383e';
  ctx.font = '700 46px Georgia, "Songti SC", serif';
  let y = 188;
  for (const ln of wrapCanvasText(ctx, config.title, 736)) {
    ctx.fillText(ln, 82, y);
    y += 60;
  }

  // Subtitle
  ctx.fillStyle = '#536763';
  ctx.font = '400 25px system-ui, -apple-system, sans-serif';
  y += 10;
  for (const ln of wrapCanvasText(ctx, config.subtitle, 736)) {
    ctx.fillText(ln, 82, y);
    y += 38;
  }

  // Divider
  y += 18;
  ctx.strokeStyle = '#d6dad2';
  ctx.beginPath(); ctx.moveTo(82, y); ctx.lineTo(818, y); ctx.stroke();
  y += 42;

  // Rows / items
  for (const row of config.rows) {
    ctx.fillStyle = '#fffefa';
    const textLines = wrapCanvasText(ctx, row.body, 690);
    const boxH = 54 + textLines.length * 34;
    ctx.fillRect(82, y, 736, boxH);
    ctx.strokeStyle = '#dce0d8';
    ctx.strokeRect(82, y, 736, boxH);

    ctx.fillStyle = '#a34327';
    ctx.font = '700 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.label, 106, y + 36);

    ctx.fillStyle = '#1d3c41';
    ctx.font = '500 23px system-ui, -apple-system, sans-serif';
    let ry = y + 72;
    for (const ln of textLines) {
      ctx.fillText(ln, 106, ry);
      ry += 34;
    }
    y += boxH + 18;
    if (y > 970) break;
  }

  // Footer
  ctx.strokeStyle = '#d6dad2';
  ctx.beginPath(); ctx.moveTo(82, 1038); ctx.lineTo(818, 1038); ctx.stroke();
  ctx.fillStyle = '#16383e';
  ctx.font = '700 28px Georgia, "Songti SC", serif';
  ctx.fillText(`${site.brand.zh} · ${site.brand.en}`, 82, 1086);
  ctx.fillStyle = '#536763';
  ctx.font = '400 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(t('50 门核验世界名校免费课 · 双轨学法与 AI 伴学', '50 Verified Open University Courses · Zero Paywall'), 82, 1122);
  ctx.fillStyle = '#a34327';
  ctx.font = '600 20px ui-monospace, Menlo, monospace';
  ctx.fillText(site.targets[targetKey].canonical.replace(/^https?:\/\//, '').replace(/\/$/, ''), 615, 1086);

  const dataUrl = canvas.toDataURL('image/png');
  $('cardSheet').innerHTML = `
    <div class="sheet-top">
      <span class="sheet-crumb" id="cardModalTitle">${t('竖版分享卡（长按或点击下载发朋友圈 / 小红书）', 'Vertical Share Card (Save & Share)')}</span>
      <button class="close-btn" id="closeCardModal" aria-label="Close">×</button>
    </div>
    <div id="cardImgHost"></div>
    <div class="sheet-cta" style="justify-content:center">
      <a class="solid" id="cardDownloadBtn" download="${esc(config.filename)}">${t('下载高清 PNG', 'Download PNG')}</a>
      <button class="ghost" id="copyCardLink">${icon('share')}${t('同时复制本页链接', 'Copy Page Link')}</button>
    </div>
  `;
  const previewImg = document.createElement('img');
  previewImg.className = 'share-preview-img';
  previewImg.alt = 'Share Card';
  previewImg.src = dataUrl;
  $('cardImgHost').append(previewImg);
  $('cardDownloadBtn').href = dataUrl;
  $('cardBackdrop').hidden = false;
  $('closeCardModal').onclick = () => { $('cardBackdrop').hidden = true; };
  $('copyCardLink').onclick = () => copyText(config.shareUrl, t('链接已复制', 'Link copied'));
}

function renderSprints() {
  $('sprintStripTitle').textContent = t('不知道从哪门课开始？试试 4 套可完成的「30 天微冲刺课单」', 'Not sure where to start? Pick a finishable 30-Day Micro-Sprint');
  $('sprintRow').innerHTML = sprints.map(sp => `
    <button class="sprint-card" data-sprint="${sp.id}" aria-pressed="${state.sprint === sp.id}">
      <span class="sprint-badge">${en ? sp.badge_en : sp.badge_zh}</span>
      <span class="sprint-name">${en ? sp.title_en : sp.title_zh}</span>
      <span class="sprint-sub">${en ? sp.subtitle_en : sp.subtitle_zh}</span>
    </button>
  `).join('');

  if (!state.sprint) {
    $('sprintPanel').hidden = true;
    return;
  }
  const sp = BY_SPRINT.get(state.sprint);
  $('sprintPanel').hidden = false;
  $('sprintPanel').innerHTML = `
    <div class="sprint-panel-head">
      <div>
        <h3>${en ? sp.title_en : sp.title_zh}</h3>
        <p class="sprint-panel-sub">${en ? sp.subtitle_en : sp.subtitle_zh}</p>
      </div>
      <div class="sprint-actions">
        <button class="ghost" id="sprintMdBtn">${icon('copy')}${t('复制 Markdown / Notion 课单', 'Copy Markdown Checklist')}</button>
        <button class="solid" id="sprintCardBtn">${t('生成分享卡', 'Share Card')}</button>
        <button class="ghost" id="sprintCloseBtn">${t('收起', 'Hide')}</button>
      </div>
    </div>
    <div class="sprint-steps">
      ${sp.steps.map(st => {
        const c = BY_SLUG.get(st.slug);
        return `<button class="sprint-step" data-open-course="${c.slug}">
          <span class="step-wk">${esc(st.week)} · ${esc(uniName(c.uni))}</span>
          <span class="step-course">${esc(L(c.title))}</span>
          <span class="step-focus">${esc(en ? st.focus_en : st.focus_zh)}</span>
        </button>`;
      }).join('')}
    </div>
  `;
  $('sprintCloseBtn').onclick = () => setState({ sprint: '' });
  $('sprintMdBtn').onclick = () => copyText(buildSprintMarkdown(sp), t('Markdown 课单已复制，可直接粘贴进 Notion / Obsidian', 'Markdown checklist copied'));
  $('sprintCardBtn').onclick = () => openShareCardModal({
    eyebrow: (en ? sp.badge_en : sp.badge_zh).toUpperCase(),
    title: en ? sp.title_en : sp.title_zh,
    subtitle: en ? sp.subtitle_en : sp.subtitle_zh,
    rows: sp.steps.map(st => {
      const c = BY_SLUG.get(st.slug);
      return {
        label: `${st.week} · ${uniName(c.uni)} · ${L(c.title)}`,
        body: en ? st.focus_en : st.focus_zh
      };
    }),
    filename: `${sp.id}.png`,
    shareUrl: buildHash({ sprint: sp.id, course: '' })
  });
}

function renderTracks() {
  const allBtn = `<button data-track="" aria-pressed="${state.track === ''}">${t('全部 50 门', 'All 50')}</button>`;
  $('trackPills').innerHTML = allBtn + tracks.map(tr => {
    const cnt = ITEMS.filter(x => x.track === tr.id).length;
    return `<button data-track="${tr.id}" aria-pressed="${state.track === tr.id}">${esc(en ? tr.en : tr.zh)} (${cnt})</button>`;
  }).join('');

  if (state.track && BY_TRACK.has(state.track)) {
    const tr = BY_TRACK.get(state.track);
    $('trackDesc').hidden = false;
    $('trackDesc').textContent = en ? tr.desc_en : tr.desc_zh;
    if (tr.branches) {
      $('branchGrid').hidden = false;
      $('branchGrid').innerHTML = tr.branches.map(br => `
        <div class="branch-box">
          <strong>${esc(en ? br.goal_en : br.goal_zh)}</strong>
          <div class="branch-links">
            ${br.slugs.map((slug, idx) => {
              const c = BY_SLUG.get(slug);
              return (idx ? '<span>→</span>' : '') + `<button data-open-course="${slug}">${esc(c.code || L(c.title))}</button>`;
            }).join('')}
          </div>
        </div>
      `).join('');
    } else {
      $('branchGrid').hidden = true;
    }
  } else {
    $('trackDesc').hidden = true;
    $('branchGrid').hidden = true;
  }
}

function matchesAccess(x) {
  if (!state.access) return true;
  if (state.access === 'direct_text') return x.access.mode === 'direct_text';
  if (state.access === 'official_media') return x.access.mode === 'official_media';
  if (state.access === 'transcript') return x.access.transcript === true;
  if (state.access === 'cn_friendly') return x.access.cn_friendly === true;
  return true;
}

function renderGrid() {
  $('savedBtn').innerHTML = icon('save') + t('收藏', 'Saved') + ' ' + saved.size;
  $('savedBtn').setAttribute('aria-pressed', String(state.saved));
  $('accessFilter').value = state.access;
  $('uniFilter').value = state.uni;
  $('sectionFilter').value = state.section;

  const words = state.q.trim().split(/\s+/).filter(Boolean).map(norm);
  const filtered = ITEMS.filter(x =>
    (!state.saved || saved.has(x.slug)) &&
    (!state.track || x.track === state.track) &&
    matchesAccess(x) &&
    (!state.uni || x.uni === state.uni) &&
    (!state.section || x.section === state.section) &&
    words.every(w => x._terms.some(tok => tok.includes(w)))
  );

  const label = state.saved
    ? t('我的收藏', 'Saved Courses')
    : state.track
      ? (en ? BY_TRACK.get(state.track).en : BY_TRACK.get(state.track).zh)
      : t('50 门核验核心课典', '50 Verified Core Courses');
  $('listLabel').textContent = label;
  $('count').textContent = t(`共 ${filtered.length} 门`, `${filtered.length} courses`);

  $('empty').hidden = filtered.length > 0;
  if (!filtered.length) {
    $('emptyText').textContent = state.saved && !saved.size
      ? t('还没有收藏课程。点击卡片右上角的书签即可收藏。', 'No saved courses yet. Tap the bookmark icon on any card.')
      : t('当前筛选条件下没有匹配课程，试试放宽访问条件或清空搜索词。', 'No matching courses. Try loosening your filters.');
  }

  $('grid').innerHTML = filtered.map(x => {
    const [ink, bg] = COLORS[x.track] || ['#1b6561', '#e1f0ea'];
    const [bCls, bTxt] = accessBadge(x);
    return `<article class="card" style="--accent:${ink};--tint:${bg}">
      <div class="card-meta">
        <span class="emblem">${icon(x.track)}</span>
        <span>${esc(uniName(x.uni))}${x.code ? ' · ' + esc(x.code) : ''}</span>
        <button class="save" data-save="${x.slug}" aria-pressed="${saved.has(x.slug)}" aria-label="${esc(t('收藏', 'Bookmark'))}">${icon('save')}</button>
      </div>
      <h3><button data-open-course="${x.slug}">${esc(L(x.title))}</button></h3>
      ${!en && x.title.en !== x.title.zh ? `<p class="original" lang="en">${esc(x.title.en)}</p>` : ''}
      <p class="summary">${esc(L(x.summary))}</p>
      <p class="prereq-line"><strong>${t('先修：', 'Prereq: ')}</strong>${esc(L(x.prereq))}</p>
      <div class="badges">
        <span class="badge ${bCls}">${esc(bTxt)}</span>
        ${x.access.cn_friendly ? `<span class="badge b-green">${t('含官方中文版', 'Official ZH')}</span>` : ''}
        ${x.access.assignments ? `<span class="badge">${t('含习题/项目', 'Exercises')}</span>` : ''}
        ${x.tuci_terms ? `<span class="badge">${t('含术语词包', 'Vocab Pack')}</span>` : ''}
      </div>
      <div class="card-foot">
        <button class="open-detail" data-open-course="${x.slug}">${t('双轨学法 & AI 伴学 →', 'Study Guide & AI Kit →')}</button>
        <a class="direct-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${t('直达官网', 'Official')}${icon('out')}</a>
      </div>
    </article>`;
  }).join('');
}

function renderDrawer() {
  if (!state.course || !BY_SLUG.has(state.course)) {
    $('drawerBackdrop').hidden = true;
    return;
  }
  const x = BY_SLUG.get(state.course);
  const [bCls, bTxt] = accessBadge(x);
  const verifiedLabel = x.access.verified === 'page_checked'
    ? t('已逐页实测资源结构', 'Lecture/book page verified')
    : t('来自核验目录（持续复核中）', 'Catalog verified');
  const issueUrl = `${site.domains.feedback_url}?title=${encodeURIComponent('[Access Feedback] ' + x.title.en)}&body=${encodeURIComponent('Course: ' + x.title.en + '\nURL: ' + x.url + '\nNetwork/Region (e.g. China Telecom / Unicom / Mobile / Overseas):\nObserved status:')}`;

  $('drawerSheet').innerHTML = `
    <div class="sheet-top">
      <span class="sheet-crumb">${esc(uniName(x.uni))}${x.code ? ' · ' + esc(x.code) : ''} · ${esc(secName(x.section))}</span>
      <button class="close-btn" id="closeDrawerBtn" aria-label="Close">×</button>
    </div>
    <h2 id="drawerTitle">${esc(L(x.title))}</h2>
    ${!en && x.title.en !== x.title.zh ? `<p class="sheet-en" lang="en">${esc(x.title.en)}</p>` : ''}
    <p class="sheet-meta">${t('授课 / 作者：', 'Instructor / Authors: ')}<strong>${esc(x.instructor)}</strong></p>

    <div class="sheet-cta">
      <a class="solid" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${t('前往课程官网', 'Open Official Site')}${icon('out')}</a>
      ${x.video ? `<a class="ghost" href="${esc(x.video)}" target="_blank" rel="noopener noreferrer">YouTube ${icon('out')}</a>` : ''}
      <button class="ghost" id="drawerMdBtn">${icon('copy')}${t('复制 Markdown / Notion 清单', 'Copy Markdown')}</button>
      <button class="ghost" id="drawerCardBtn">${t('单课分享卡', 'Share Card')}</button>
      <button class="ghost" id="drawerLinkBtn">${icon('share')}${t('复制链接', 'Copy Link')}</button>
    </div>

    <div class="box">
      <h4>${t('真实访问与免费核验', 'Verified Access & Free Tier')}</h4>
      <div class="badges" style="padding:0 0 6px">
        <span class="badge ${bCls}">${esc(bTxt)}</span>
        <span class="badge b-green">${t('100% 公开免费 · 无首周付费墙', '100% Free · No Paywall')}</span>
        <span class="badge">${esc(verifiedLabel)}</span>
      </div>
      <div class="access-grid">
        <div><strong>${t('先修门槛：', 'Prerequisites: ')}</strong>${esc(L(x.prereq))}</div>
        <div><strong>${t('注册说明：', 'Registration: ')}</strong>${esc(x.access.signup_note || t('无需注册，直接浏览', 'No sign-up needed'))}</div>
        <div><strong>${t('文字自学：', 'Text-First: ')}</strong>${x.access.text_readable ? t('支持（官网讲义/教材/逐字稿可直读）', 'Yes (notes/book/transcripts readable)') : t('以视频为主', 'Video-first')}</div>
        <div><strong>${t('社区探活：', 'Status Check: ')}</strong><a href="${esc(issueUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--rust);text-decoration:underline">${t('报告国内打开情况 ↗', 'Report access issue ↗')}</a></div>
      </div>
    </div>

    <div class="box warn">
      <h4>${t('适合谁 & 诚实劝退提示', 'Who This Is For & Honest Friction')}</h4>
      <p style="margin-bottom:8px"><strong>${t('最适合：', 'Best for: ')}</strong>${esc(L(x.honest_note.who_for))}</p>
      <p><strong>${t('真实劝退点：', 'Watch out: ')}</strong>${esc(L(x.honest_note.friction))}</p>
    </div>

    <div class="dual-grid">
      <div class="dual-card">
        <strong>${t('轨道 A · 轻量通识版', 'Track A · Light General-Ed')}</strong>
        <p>${esc(L(x.dual_track.light))}</p>
      </div>
      <div class="dual-card">
        <strong>${t('轨道 B · 完整硬核版', 'Track B · Full Rigorous')}</strong>
        <p>${esc(L(x.dual_track.full))}</p>
      </div>
    </div>

    <div class="box">
      <h4>${t('15 分钟最小启动任务 + 费曼检验题', '15-Minute Starter & Feynman Check')}</h4>
      <p><strong>${t('今天就做这一步：', 'Do this today: ')}</strong>${esc(L(x.starter_15min))}</p>
      <ol class="q-list">
        ${x.check_questions.map(q => `<li>${esc(L(q))}</li>`).join('')}
      </ol>
    </div>

    <div class="box">
      <h4>${t('国内外双轨 AI 伴学包（防幻觉提示词）', 'Source-Grounded AI Companion Kit')}</h4>
      <p class="ai-platforms">
        <strong>${t('国内免翻墙推荐：', 'China Direct: ')}</strong>DeepSeek · Kimi（上传官方 PDF/逐字稿极佳）· 豆包<br>
        <strong>${t('海外增强推荐：', 'Global Stack: ')}</strong>Google NotebookLM${x.ai_kit.notebooklm_ready ? t('（本课极适合导入逐字稿/讲义生成播客与溯源问答）', ' (ideal for transcripts/PDFs & Audio Overviews)') : ''} · ChatGPT · Claude · Gemini
      </p>
      <div class="ai-tabs" id="aiTabs">
        <button data-ai-tab="prep" aria-pressed="${aiTab === 'prep'}">${t('① 课前概念地图', '1. Concept Map')}</button>
        <button data-ai-tab="tutor" aria-pressed="${aiTab === 'tutor'}">${t('② 防幻觉苏格拉底助教', '2. Socratic Tutor')}</button>
        <button data-ai-tab="feynman" aria-pressed="${aiTab === 'feynman'}">${t('③ 费曼复述拷问', '3. Feynman Check')}</button>
      </div>
      <pre class="prompt-pre" id="promptPreview">${esc(buildPrompt(x, aiTab))}</pre>
      <button class="solid" id="copyPromptBtn">${icon('copy')}${t('复制当前提示词', 'Copy Prompt')}</button>
    </div>

    ${x.tuci_terms ? `
    <div class="box">
      <h4>${t('开课前必背高频英文术语（Tuci 图词联动）', 'Pre-Lecture Academic Glossary (Tuci)')}</h4>
      <div class="term-chips">${x.tuci_terms.map(w => `<span class="term-chip">${esc(w)}</span>`).join('')}</div>
      <a class="ghost" href="${esc(site.domains.tuci_url)}" target="_blank" rel="noopener noreferrer">${t('前往 Tuci 图词预习英文词汇', 'Practice in Tuci Visual Vocab')}${icon('out')}</a>
    </div>` : ''}
  `;

  $('drawerBackdrop').hidden = false;
  $('closeDrawerBtn').onclick = () => setState({ course: '' });
  $('drawerLinkBtn').onclick = () => copyText(buildHash({ course: x.slug }), t('单课直达链接已复制', 'Course link copied'));
  $('drawerMdBtn').onclick = () => copyText(buildCourseMarkdown(x), t('课程 Markdown 清单已复制', 'Course Markdown copied'));
  $('copyPromptBtn').onclick = () => copyText(buildPrompt(x, aiTab), t('AI 伴学提示词已复制，粘贴给 DeepSeek / Kimi / NotebookLM 即可使用', 'AI prompt copied'));
  $('drawerCardBtn').onclick = () => openShareCardModal({
    eyebrow: `${uniName(x.uni)}${x.code ? ' · ' + x.code : ''}`,
    title: L(x.title),
    subtitle: `${x.title.en !== L(x.title) ? x.title.en + ' · ' : ''}${x.instructor}`,
    rows: [
      { label: t('先修与真实访问', 'ACCESS & PREREQ'), body: `${bTxt}｜${L(x.prereq)}` },
      { label: t('轻量通识版', 'LIGHT TRACK'), body: L(x.dual_track.light) },
      { label: t('15 分钟最小启动任务', '15-MIN STARTER'), body: L(x.starter_15min) },
      { label: t('诚实劝退提示', 'HONEST FRICTION'), body: L(x.honest_note.friction) }
    ],
    filename: `${x.slug}.png`,
    shareUrl: buildHash({ course: x.slug })
  });
  $('aiTabs').onclick = e => {
    const b = e.target.closest('button[data-ai-tab]');
    if (!b) return;
    aiTab = b.dataset.aiTab;
    for (const btn of $('aiTabs').querySelectorAll('button')) btn.setAttribute('aria-pressed', String(btn.dataset.aiTab === aiTab));
    $('promptPreview').textContent = buildPrompt(x, aiTab);
  };
}

function renderToolkit() {
  if (!state.toolkit) {
    $('toolkitBackdrop').hidden = true;
    return;
  }
  $('toolkitSheet').innerHTML = `
    <div class="sheet-top">
      <span class="sheet-crumb">${t('常青指南 · 跨过语言、网络与遗忘门槛', 'EVERGREEN GUIDE · SELF-STUDY STACK')}</span>
      <button class="close-btn" id="closeToolkitBtn" aria-label="Close">×</button>
    </div>
    <h2 id="toolkitTitle">${esc(L(toolkit.title))}</h2>
    <p class="sheet-meta" style="margin-top:6px">${esc(L(toolkit.subtitle))}</p>
    <div class="pillar-grid">
      ${toolkit.pillars.map(p => `
        <div class="pillar">
          <span class="pillar-num">STEP ${esc(p.step)}</span>
          <h4>${esc(L(p.title))}</h4>
          <p>${esc(L(p.body))}</p>
          <div class="stack-line"><strong>${t('国内直连：', 'CN Stack: ')}</strong>${esc(p.cn_stack)}</div>
          <div class="stack-line"><strong>${t('海外增强：', 'Global: ')}</strong>${esc(p.global_stack)}</div>
        </div>
      `).join('')}
    </div>
  `;
  $('toolkitBackdrop').hidden = false;
  $('closeToolkitBtn').onclick = () => setState({ toolkit: false });
}

function paintStatic() {
  document.documentElement.lang = t('zh-CN', 'en');
  document.title = t(`${site.brand.zh} · ${site.brand.en}｜50 门核验世界名校免费公开课`, `${site.brand.en} · 50 Verified Open University Courses`);
  $('brandMain').textContent = t(site.brand.zh, site.brand.en);
  $('brandSub').textContent = t(site.brand.en, site.brand.zh);
  $('toolkitBtn').textContent = t('自学工具箱', 'Toolkit');
  $('langBtn').textContent = t('EN', '中文');
  $('eyebrow').textContent = t(site.brand.eyebrow_zh, site.brand.eyebrow_en);
  $('heroTitle').textContent = t(site.brand.zh, site.brand.en);
  $('heroTagline').textContent = t(site.brand.tagline_zh, site.brand.tagline_en);
  $('stats').textContent = t(site.brand.subline_zh, site.brand.subline_en);
  $('lensIcon').innerHTML = icon('search');
  $('q').placeholder = t('搜索课程、学校、课程号、术语…', 'Search course, school, code, term…');
  $('searchBtn').textContent = t('搜索', 'Search');

  $('accessFilter').innerHTML = [
    ['', t('全部访问方式（50 门均 100% 免费）', 'All access modes (All 50 free)')],
    ['direct_text', t('🔵 纯文字 / 开源教材直读（零视频依赖）', '🔵 Direct web text / open books')],
    ['official_media', t('🟢 官方直连音视频（不经 YouTube）', '🟢 Direct official video / audio')],
    ['transcript', t('📄 含官方英文逐字稿（极适合双语精读）', '📄 Official English transcripts')],
    ['cn_friendly', t('🇨🇳 含官方中文版', '🇨🇳 Official Chinese edition')]
  ].map(([v, label]) => `<option value="${v}">${esc(label)}</option>`).join('');

  $('uniFilter').innerHTML = `<option value="">${esc(t('全部院校与机构 (17)', 'All institutions (17)'))}</option>` +
    Object.entries(canon.unis).map(([k, pair]) => `<option value="${k}">${esc(pair[en ? 1 : 0])}</option>`).join('');

  $('sectionFilter').innerHTML = `<option value="">${esc(t('全部资源类型', 'All formats'))}</option>` +
    Object.entries(canon.sections).map(([k, pair]) => `<option value="${k}">${esc(pair[en ? 1 : 0])}</option>`).join('');

  $('resetBtn').innerHTML = icon('reset') + t('重置筛选', 'Reset');
  $('shareListBtn').innerHTML = icon('share') + t('复制当前视图链接', 'Share Current View');
  $('clearEmptyBtn').textContent = t('恢复全部 50 门课典', 'Show All 50 Courses');

  $('footNote').textContent = t(
    '声明：本站为独立整理的非学历开放大学自学指南，不隶属亦不代管所列高校。全部 50 门资源均筛选自公开免费的官方课程页、讲义或同行评审开源教材；外站内嵌视频、课程学期更新与本地网络连通性可能随时间变化，欢迎随时通过课程详情页反馈。收藏仅保存在当前浏览器。',
    'Independent, non-degree self-study guide with no institutional affiliation. All 50 entries link directly to free official university sites, notes, or open textbooks. Bookmarks stay in your local browser.'
  );
  $('footBrand').textContent = `${site.brand.zh} · ${site.brand.en}  /  Curated Open University Canon`;
  const tgt = site.targets[targetKey];
  $('altEntryLink').textContent = t(tgt.alt_entry_label_zh, tgt.alt_entry_label_en) + ' ↗';
  $('tuciFootLink').textContent = t('Tuci 图词（学术词汇）', 'Tuci Vocab') + ' ↗';
  $('feedbackLink').textContent = t('反馈访问状态 / 建议', 'Feedback') + ' ↗';
  $('topLink').textContent = t('回到顶部 ↑', 'Top ↑');
}

function renderAll() {
  renderSprints();
  renderTracks();
  renderGrid();
  renderDrawer();
  renderToolkit();
}

// Event bindings (state-preserving: switching track/saved never wipes access/uni filters!)
$('langBtn').onclick = () => {
  en = !en;
  writeStore('oc-lang', en ? 'en' : 'zh');
  syncUrl();
  paintStatic();
  renderAll();
};
$('toolkitBtn').onclick = () => setState({ toolkit: true });
$('savedBtn').onclick = () => setState({ saved: !state.saved });
$('q').oninput = e => setState({ q: e.target.value });
$('searchForm').onsubmit = e => {
  e.preventDefault();
  $('resultsHeading').focus();
  $('resultsHeading').scrollIntoView({ behavior: 'smooth' });
};
$('accessFilter').onchange = e => setState({ access: e.target.value });
$('uniFilter').onchange = e => setState({ uni: e.target.value });
$('sectionFilter').onchange = e => setState({ section: e.target.value });
$('resetBtn').onclick = $('clearEmptyBtn').onclick = () => {
  $('q').value = '';
  setState({ q: '', track: '', access: '', uni: '', section: '', saved: false });
};
$('shareListBtn').onclick = () => copyText(buildHash(), t('当前筛选视图链接已复制', 'View link copied'));

document.addEventListener('click', e => {
  const spBtn = e.target.closest('button[data-sprint]');
  if (spBtn) {
    const id = spBtn.dataset.sprint;
    setState({ sprint: state.sprint === id ? '' : id });
    return;
  }
  const trBtn = e.target.closest('button[data-track]');
  if (trBtn) {
    const id = trBtn.dataset.track;
    setState({ track: state.track === id ? '' : id });
    return;
  }
  const openBtn = e.target.closest('[data-open-course]');
  if (openBtn) {
    setState({ course: openBtn.dataset.openCourse });
    return;
  }
  const saveBtn = e.target.closest('button[data-save]');
  if (saveBtn) {
    const slug = saveBtn.dataset.save;
    if (saved.has(slug)) saved.delete(slug); else saved.add(slug);
    writeStore('oc-saved', JSON.stringify([...saved]));
    toast(saved.has(slug) ? t('已收藏到本机', 'Saved locally') : t('已取消收藏', 'Removed from saved'));
    renderGrid();
  }
});

$('drawerBackdrop').onclick = e => { if (e.target === $('drawerBackdrop')) setState({ course: '' }); };
$('toolkitBackdrop').onclick = e => { if (e.target === $('toolkitBackdrop')) setState({ toolkit: false }); };
$('cardBackdrop').onclick = e => { if (e.target === $('cardBackdrop')) $('cardBackdrop').hidden = true; };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('cardBackdrop').hidden) { $('cardBackdrop').hidden = true; return; }
    if (state.toolkit) { setState({ toolkit: false }); return; }
    if (state.course) { setState({ course: '' }); return; }
  }
});

window.addEventListener('hashchange', restoreFromHash);
restoreFromHash();
