#!/usr/bin/env node
/* Builds the parts of the pages that come from content/*.json, which the
   admin panel (/admin) edits:
     content/profile.json     status badge and hero numbers
     content/projects.json    project cards (homepages) and app list (CV)
     content/experience.json  jobs and education (homepages and CV)

   Each generated part sits between <!-- build:NAME --> and
   <!-- /build:NAME --> in the HTML; everything else in the pages is left
   as written. Run it with:  node scripts/build.mjs
   The "Build pages" GitHub Action runs it after every content change. */

import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
const load = (path) => JSON.parse(read(path));

const profile = load('content/profile.json');
const { projects } = load('content/projects.json');
const { jobs, education } = load('content/experience.json');

/* Words the pages use around the content, per language. */
const LANGS = {
  en: {
    page: 'index.html',
    featured: 'Featured',
    roles: { built: 'Built', worked: 'Worked on', published: 'Published' },
    downloads: (n) => `${n} downloads`,
    private: 'Private',
    privateNote: 'Private client system',
  },
  ar: {
    page: 'ar/index.html',
    featured: 'مميّز',
    roles: { built: 'من بنائي', worked: 'شاركت فيه', published: 'نشرته' },
    downloads: (n) => `${n} تحميل`,
    private: 'خاص',
    privateNote: 'نظام خاص بالعميل',
  },
  ku: {
    page: 'ku/index.html',
    featured: 'دیار',
    roles: { built: 'دروستم کردووە', worked: 'بەشداربووم', published: 'بڵاوم کردووەتەوە' },
    downloads: (n) => `${n} داگرتن`,
    private: 'تایبەت',
    privateNote: 'سیستەمی تایبەتی کڕیار',
  },
};
const CV_GROUPS = [['built', 'Built'], ['worked', 'Worked On'], ['published', 'Published']];

/* Helpers */
const esc = (value = '') => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Text in the page's language; Arabic and Kurdish fall back to English when left empty.
const tr = (item, field, lang) => (item[`${field}_${lang}`] || item[`${field}_en`] || '').trim();
const pad = (n) => ' '.repeat(n);
const lines = (indent, rows) => rows.filter((row) => row !== null).map((row) => pad(indent) + row).join('\n');
const ROLES = Object.keys(LANGS.en.roles);
const roleOf = (project) => (ROLES.includes(project.role) ? project.role : 'built');

function fill(html, name, content, file) {
  const pattern = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(\\n[ \\t]*<!-- /build:${name} -->)`);
  if (!pattern.test(html)) throw new Error(`${file}: missing <!-- build:${name} --> marker`);
  return html.replace(pattern, (_, open, close) => `${open}\n${content}${close}`);
}

/* Homepage parts */
const statusBadge = (lang) => (profile.available
  ? lines(20, [`<p class="status"><span class="status__dot" aria-hidden="true"></span> ${esc(tr(profile, 'status', lang))}</p>`])
  : '');

const heroStats = (lang) => profile.stats.map((stat) => lines(20, [
  '<div class="hero__stat">',
  `    <dt>${esc(tr(stat, 'label', lang))}</dt>`,
  `    <dd>${esc(stat.value)}</dd>`,
  '</div>',
])).join('\n');

const arrow = ' <i class="ri-arrow-right-up-line" aria-hidden="true"></i>';
const storeLink = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noreferrer">${label}${arrow}</a>`;

function projectCard(project, lang) {
  const words = LANGS[lang];
  const role = roleOf(project);
  const meta = [tr(project, 'meta', lang), project.private ? words.private : (project.downloads ? words.downloads(project.downloads) : '')]
    .filter(Boolean).join(' · ');
  const description = tr(project, 'description', lang);
  const tags = (project.tags || []).filter(Boolean);
  const links = [project.app_store && storeLink(project.app_store, 'App Store'), project.google_play && storeLink(project.google_play, 'Google Play')]
    .filter(Boolean);

  let footer = null;
  if (links.length) footer = `<div class="app__links">${links.join('')}</div>`;
  else if (project.private) footer = `<p class="app__links app__links--note"><i class="ri-lock-line" aria-hidden="true"></i> ${words.privateNote}</p>`;

  return lines(20, [
    `<li class="app${project.featured ? ' app--featured' : ''}" data-role="${role}"${project.featured ? ' data-featured="true"' : ''}>`,
    `    <img class="app__icon" src="${esc(project.icon)}" alt="${esc(project.name)} app icon" loading="lazy" width="56" height="56">`,
    '    <div class="app__body">',
    project.featured ? `        <p class="app__flag"><i class="ri-star-fill" aria-hidden="true"></i> ${words.featured}</p>` : null,
    `        <h3 class="app__name">${esc(project.name)} <span class="app__role">${words.roles[role]}</span></h3>`,
    meta ? `        <p class="app__meta">${esc(meta)}</p>` : null,
    description ? `        <p class="app__description">${esc(description)}</p>` : null,
    tags.length ? `        <ul class="tags app__tags">${tags.map((tag) => `<li>${esc(tag)}</li>`).join('')}</ul>` : null,
    footer && `        ${footer}`,
    '    </div>',
    '</li>',
  ]);
}

const timelineItem = (entry, lang) => {
  const org = tr(entry, 'org', lang);
  const description = tr(entry, 'description', lang);
  return lines(28, [
    '<li class="timeline__item reveal">',
    `    <span class="timeline__date">${esc(tr(entry, 'date', lang))}</span>`,
    `    <h4 class="timeline__title">${esc(tr(entry, 'title', lang))}</h4>`,
    org ? `    <p class="timeline__org">${esc(org)}</p>` : null,
    description ? `    <p class="timeline__description">${esc(description)}</p>` : null,
    '</li>',
  ]);
};

/* CV parts (English) */
const cvJob = (job) => lines(16, [
  '<div class="tl-item">',
  '    <div class="tl-head">',
  `        <span class="tl-title">${esc(job.title_en)}</span>`,
  `        <span class="tl-date">${esc(job.date_en)}</span>`,
  '    </div>',
  job.org_en ? `    <div class="tl-org">${esc(job.org_en)}</div>` : null,
  job.description_en ? `    <p class="tl-desc">${esc(job.description_en)}</p>` : null,
  '</div>',
]);

const cvEducation = (item) => lines(12, [
  '<div class="edu-item">',
  '    <div class="edu-head">',
  `        <span class="edu-title">${esc(item.title_en)}</span>`,
  `        <span class="edu-date">${esc(item.date_en)}</span>`,
  '    </div>',
  item.description_en ? `    <p style="font-size:1.4rem;color:var(--color-text);">${esc(item.description_en)}</p>` : null,
  '</div>',
]);

const cvApp = (project) => {
  const pills = [
    project.google_play && '<span class="store-pill play"><i class="ri-google-play-fill"></i> Play</span>',
    project.app_store && '<span class="store-pill apple"><i class="ri-apple-fill"></i> App Store</span>',
  ].filter(Boolean).join('');
  return `<div class="app-card"><div class="app-title">${esc(project.name)}</div><span class="app-pub">${esc(project.publisher || '—')}</span><div class="app-stores">${pills}</div></div>`;
};

const cvApps = () => CV_GROUPS.map(([role, title]) => {
  const apps = projects.filter((p) => roleOf(p) === role && !p.private && (p.app_store || p.google_play));
  if (!apps.length) return null;
  return lines(12, [
    `<h3 style="font-size:1.5rem;font-weight:600;color:var(--color-white);margin:1.6rem 0 0.8rem;">${title}</h3>`,
    '<div class="apps-grid">',
    ...apps.map((app) => `    ${cvApp(app)}`),
    '</div>',
  ]);
}).filter(Boolean).join('\n');

/* Write the pages */
const changed = [];
function update(file, parts) {
  const before = read(file);
  let html = before;
  for (const [name, content] of Object.entries(parts)) html = fill(html, name, content, file);
  if (html !== before) {
    writeFileSync(new URL(file, ROOT), html);
    changed.push(file);
  }
}

for (const [lang, words] of Object.entries(LANGS)) {
  update(words.page, {
    status: statusBadge(lang),
    stats: heroStats(lang),
    projects: projects.map((p) => projectCard(p, lang)).join('\n'),
    jobs: jobs.map((j) => timelineItem(j, lang)).join('\n'),
    education: education.map((e) => timelineItem(e, lang)).join('\n'),
  });
}

update('cv.html', {
  'cv-jobs': jobs.map(cvJob).join('\n'),
  'cv-education': education.map(cvEducation).join('\n'),
  'cv-apps': cvApps(),
});

console.log(changed.length ? `Updated ${changed.join(', ')}` : 'Pages already match the content.');
