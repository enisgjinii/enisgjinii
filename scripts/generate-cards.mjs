#!/usr/bin/env node
/**
 * Generates the animated SVG cards in /assets from live GitHub data.
 * Used by .github/workflows/profile-cards.yml and can be run locally:
 *   GITHUB_TOKEN=$(gh auth token) node scripts/generate-cards.mjs
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USER = 'enisgjinii';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
fs.mkdirSync(ASSETS, { recursive: true });

const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || (() => {
  try { return execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
})();
if (!TOKEN) throw new Error('GITHUB_TOKEN is required');

const H = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: 'application/vnd.github+json',
  'User-Agent': 'enisgjinii-profile-cards',
};

async function getJSON(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!res.ok) throw new Error(`${res.status} ${url} :: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n) => Number(n).toLocaleString('en-US');

const MONO = `'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace`;
const SANS = `'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif`;
const FONT_CSS = `<style>.mono{font-family:${MONO}}.sans{font-family:${SANS}}</style>`;

function svgWrap(w, h, body, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<defs>
${defs}
<pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="#22345C"/></pattern>
<filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1224"/><stop offset="1" stop-color="#070B16"/></linearGradient>
${FONT_CSS}
</defs>
${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const user = await getJSON(`https://api.github.com/users/${USER}`);

let repos = [];
for (let page = 1; page <= 3; page++) {
  const batch = await getJSON(`https://api.github.com/users/${USER}/repos?per_page=100&page=${page}&type=owner&sort=pushed`);
  if (!Array.isArray(batch) || !batch.length) break;
  repos.push(...batch);
}
const publicRepos = repos.filter((r) => !r.private);
const repoByName = Object.fromEntries(repos.map((r) => [r.name, r]));

const langBytes = {};
{
  let i = 0;
  async function worker() {
    while (i < publicRepos.length) {
      const r = publicRepos[i++];
      try {
        const langs = await getJSON(`https://api.github.com/repos/${r.full_name}/languages`);
        for (const [k, v] of Object.entries(langs)) langBytes[k] = (langBytes[k] || 0) + v;
      } catch { /* skip empty/unavailable repo */ }
    }
  }
  await Promise.all(Array.from({ length: 5 }, () => worker()));
}
const totalBytes = Object.values(langBytes).reduce((a, b) => a + b, 0) || 1;
const topLangs = Object.entries(langBytes)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 7)
  .map(([name, bytes]) => ({ name, bytes, pct: (bytes / totalBytes) * 100 }));

const gql = await getJSON('https://api.github.com/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query($login:String!){
      user(login:$login){
        contributionsCollection{
          contributionCalendar{
            totalContributions
            weeks{ contributionDays{ contributionCount date weekday } }
          }
        }
      }
    }`,
    variables: { login: USER },
  }),
});
if (gql.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(gql.errors).slice(0, 300)}`);
const calendar = gql.data.user.contributionsCollection.contributionCalendar;
const weeks = calendar.weeks || [];
const days = weeks.flatMap((w) => w.contributionDays).sort((a, b) => a.date.localeCompare(b.date));

const totalContributions = calendar.totalContributions;
const activeDays = days.filter((d) => d.contributionCount > 0).length;

let longestStreak = 0;
let run = 0;
for (const d of days) {
  if (d.contributionCount > 0) { run++; longestStreak = Math.max(longestStreak, run); } else run = 0;
}
let currentStreak = 0;
{
  let end = days.length - 1;
  // Today may not have activity yet — keep the streak alive from yesterday.
  if (end >= 0 && days[end].contributionCount === 0) end--;
  for (let i = end; i >= 0 && days[i].contributionCount > 0; i--) currentStreak++;
}

const weekTotals = weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
const last52 = weekTotals.slice(-52);
const peakWeek = Math.max(...weekTotals);
const maxDay = Math.max(...days.map((d) => d.contributionCount), 1);

const updated = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();

// ---------------------------------------------------------------------------
// 1. Stats strip
// ---------------------------------------------------------------------------
function statsSVG() {
  const tiles = [
    { label: 'PUBLIC REPOS', value: num(publicRepos.length), color: '#8B7CFF' },
    { label: 'CONTRIBUTIONS · 12 MO', value: num(totalContributions), color: '#22D3EE' },
    { label: 'ACTIVE DAYS', value: num(activeDays), color: '#F472B6' },
    { label: 'LONGEST STREAK · DAYS', value: num(longestStreak), color: '#34D399' },
  ];
  const centers = [157, 442, 736, 1023];
  const seps = [295, 589, 883];
  const tileSvg = tiles.map((t, i) => `
  <g opacity="0">
    <animate attributeName="opacity" values="0;1" dur="0.5s" begin="${0.08 + i * 0.1}s" fill="freeze"/>
    <animateTransform attributeName="transform" type="translate" values="0 7;0 0" dur="0.55s" begin="${0.08 + i * 0.1}s" fill="freeze"/>
    <text x="${centers[i]}" y="74" text-anchor="middle" class="mono" font-size="9.5" font-weight="700" letter-spacing="1.8" fill="#8FA4CE">${esc(t.label)}</text>
    <text x="${centers[i]}" y="117" text-anchor="middle" class="sans" font-size="40" font-weight="800" letter-spacing="-1" fill="${t.color}">${esc(t.value)}</text>
    <rect x="${centers[i] - 16}" y="130" width="32" height="3" rx="1.5" fill="${t.color}" opacity="0.85">
      <animate attributeName="width" values="20;36;20" dur="3.6s" begin="${i * 0.4}s" repeatCount="indefinite"/>
      <animate attributeName="x" values="${centers[i] - 10};${centers[i] - 18};${centers[i] - 10}" dur="3.6s" begin="${i * 0.4}s" repeatCount="indefinite"/>
    </rect>
  </g>`).join('');
  const sepSvg = seps.map((x) => `<line x1="${x}" y1="62" x2="${x}" y2="132" stroke="#1E2D4E" stroke-width="1"/>`).join('');
  const body = `
  <rect x="1" y="1" width="1178" height="158" rx="24" fill="url(#cardBg)" stroke="#1D2C4E" stroke-width="1.2"/>
  <rect x="16" y="12" width="1148" height="136" rx="16" fill="url(#dots)" opacity="0.32"/>
  <g transform="translate(44 31)">
    <circle cx="4" cy="-4" r="3.5" fill="#34D399"><animate attributeName="opacity" values="1;0.25;1" dur="2s" repeatCount="indefinite"/></circle>
    <text x="16" y="0" class="mono" font-size="10" font-weight="700" letter-spacing="2.2" fill="#93A8D8">GITHUB SIGNAL // LIVE SNAPSHOT</text>
  </g>
  <text x="1136" y="31" text-anchor="end" class="mono" font-size="9" letter-spacing="1.6" fill="#5E729C">UPDATED ${esc(updated)}</text>
  <line x1="44" y1="46" x2="1136" y2="46" stroke="#1E2D4E" stroke-width="1"/>
  ${sepSvg}
  ${tileSvg}`;
  return svgWrap(1180, 160, body);
}

// ---------------------------------------------------------------------------
// 2. Top languages
// ---------------------------------------------------------------------------
const LANG_COLORS = {
  PHP: ['#6D5DF6', '#A78BFA'],
  JavaScript: ['#D9A521', '#F7DF1E'],
  TypeScript: ['#2563EB', '#22D3EE'],
  Liquid: ['#059669', '#34D399'],
  CSS: ['#DB2777', '#F472B6'],
  HTML: ['#EA580C', '#FDBA74'],
  SCSS: ['#BE185D', '#F9A8D4'],
  default: ['#6D5DF6', '#22D3EE'],
};

function languagesSVG() {
  const maxPct = topLangs[0]?.pct || 1;
  const trackX = 158, trackW = 320, pctX = 524;
  const defs = topLangs.map((l, i) => {
    const [a, b] = LANG_COLORS[l.name] || LANG_COLORS.default;
    return `<linearGradient id="lang${i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }).join('');
  const rows = topLangs.map((l, i) => {
    const y = 88 + i * 27;
    const w = Math.max(4, (l.pct / maxPct) * trackW);
    return `<g opacity="0">
    <animate attributeName="opacity" values="0;1" dur="0.45s" begin="${0.1 + i * 0.08}s" fill="freeze"/>
    <text x="36" y="${y + 1}" class="sans" font-size="12.5" font-weight="600" fill="#E7EEFF">${esc(l.name)}</text>
    <rect x="${trackX}" y="${y - 7}" width="${trackW}" height="7" rx="3.5" fill="#111B31"/>
    <rect x="${trackX}" y="${y - 7}" width="0" height="7" rx="3.5" fill="url(#lang${i})">
      <animate attributeName="width" from="0" to="${w.toFixed(1)}" dur="1.1s" begin="${0.18 + i * 0.08}s" fill="freeze"/>
    </rect>
    <text x="${pctX}" y="${y + 1}" text-anchor="end" class="mono" font-size="10" fill="#93A8D8">${l.pct.toFixed(1)}%</text>
  </g>`;
  }).join('');
  const body = `
  <rect x="1" y="1" width="558" height="298" rx="24" fill="url(#cardBg)" stroke="#1D2C4E" stroke-width="1.2"/>
  <rect x="14" y="12" width="532" height="276" rx="16" fill="url(#dots)" opacity="0.28"/>
  <g transform="translate(36 44)">
    <circle cx="4" cy="-4" r="3.5" fill="#8B7CFF"/>
    <text x="16" y="0" class="mono" font-size="10" font-weight="700" letter-spacing="2.2" fill="#93A8D8">TOP LANGUAGES</text>
  </g>
  <text x="524" y="44" text-anchor="end" class="mono" font-size="9" letter-spacing="1.4" fill="#5E729C">BY CODE VOLUME</text>
  <line x1="36" y1="59" x2="524" y2="59" stroke="#1E2D4E" stroke-width="1"/>
  ${rows}
  <text x="36" y="281" class="mono" font-size="8.5" letter-spacing="1.2" fill="#5E729C">${Object.keys(langBytes).length} LANGUAGES · ${publicRepos.length} PUBLIC REPOSITORIES</text>`;
  return svgWrap(560, 300, body, defs);
}

// ---------------------------------------------------------------------------
// 3. Weekly rhythm
// ---------------------------------------------------------------------------
function rhythmSVG() {
  const x0 = 36, width = 488, baseline = 194, maxH = 112;
  const count = last52.length;
  const step = width / count;
  const barW = Math.max(4.2, step - 3.6);
  const maxWeek = Math.max(...last52, 1);
  const bars = last52.map((v, i) => {
    const h = v === 0 ? 2 : Math.max(4, (v / maxWeek) * maxH);
    const x = x0 + i * step;
    const isPeak = v === maxWeek;
    const fill = isPeak ? '#22D3EE' : 'url(#rhythmBar)';
    return `<rect x="${x.toFixed(1)}" y="${baseline}" width="${barW.toFixed(1)}" height="0" rx="${(barW / 2).toFixed(1)}" fill="${fill}" opacity="${isPeak ? 1 : 0.82}">
      <animate attributeName="height" from="0" to="${h.toFixed(1)}" dur="0.9s" begin="${(0.08 + i * 0.012).toFixed(3)}s" fill="freeze"/>
      <animate attributeName="y" from="${baseline}" to="${(baseline - h).toFixed(1)}" dur="0.9s" begin="${(0.08 + i * 0.012).toFixed(3)}s" fill="freeze"/>
    </rect>`;
  }).join('');
  const grid = [0.25, 0.5, 0.75].map((f) => `<line x1="${x0}" y1="${(baseline - maxH * f).toFixed(1)}" x2="${x0 + width}" y2="${(baseline - maxH * f).toFixed(1)}" stroke="#1A2948" stroke-width="1" stroke-dasharray="2 5"/>`).join('');
  const metrics = [
    { label: 'CURRENT STREAK · DAYS', value: num(currentStreak), color: '#22D3EE' },
    { label: 'LONGEST STREAK · DAYS', value: num(longestStreak), color: '#8B7CFF' },
    { label: 'PEAK WEEK · CONTRIBS', value: num(peakWeek), color: '#34D399' },
  ];
  const metricSvg = metrics.map((m, i) => {
    const cx = 36 + width * ((i + 0.5) / 3);
    return `<g opacity="0">
      <animate attributeName="opacity" values="0;1" dur="0.5s" begin="${0.7 + i * 0.12}s" fill="freeze"/>
      <text x="${cx.toFixed(1)}" y="250" text-anchor="middle" class="sans" font-size="25" font-weight="800" fill="${m.color}">${esc(m.value)}</text>
      <text x="${cx.toFixed(1)}" y="267" text-anchor="middle" class="mono" font-size="7.8" font-weight="700" letter-spacing="1.2" fill="#8FA4CE">${esc(m.label)}</text>
    </g>`;
  }).join('');
  const body = `
  <rect x="1" y="1" width="558" height="298" rx="24" fill="url(#cardBg)" stroke="#1D2C4E" stroke-width="1.2"/>
  <rect x="14" y="12" width="532" height="276" rx="16" fill="url(#dots)" opacity="0.28"/>
  <g transform="translate(36 44)">
    <circle cx="4" cy="-4" r="3.5" fill="#22D3EE"><animate attributeName="opacity" values="1;0.25;1" dur="2s" repeatCount="indefinite"/></circle>
    <text x="16" y="0" class="mono" font-size="10" font-weight="700" letter-spacing="2.2" fill="#93A8D8">WEEKLY RHYTHM</text>
  </g>
  <text x="524" y="44" text-anchor="end" class="mono" font-size="9" letter-spacing="1.4" fill="#5E729C">LAST 52 WEEKS</text>
  <line x1="36" y1="59" x2="524" y2="59" stroke="#1E2D4E" stroke-width="1"/>
  ${grid}
  <line x1="${x0}" y1="${baseline}" x2="${x0 + width}" y2="${baseline}" stroke="#22345C" stroke-width="1"/>
  ${bars}
  <line x1="36" y1="214" x2="524" y2="214" stroke="#1E2D4E" stroke-width="1"/>
  ${metricSvg}`;
  const defs = `<linearGradient id="rhythmBar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4F46E5"/><stop offset="1" stop-color="#8B7CFF"/></linearGradient>`;
  return svgWrap(560, 300, body, defs);
}

// ---------------------------------------------------------------------------
// 4. Contribution heatmap
// ---------------------------------------------------------------------------
function contributionsSVG() {
  const cell = 14, step = 18, gridW = weeks.length * step - (step - cell);
  const xStart = Math.round((1180 - gridW) / 2);
  const yStart = 86;
  const gridH = 7 * step - (step - cell);
  const counts = days.map((d) => d.contributionCount).filter((c) => c > 0).sort((a, b) => a - b);
  const q = [0.25, 0.5, 0.75, 0.9].map((p) => counts[Math.min(counts.length - 1, Math.floor(counts.length * p))] || 1);
  const level = (c) => {
    if (c === 0) return 0;
    let l = 1;
    for (const t of q) if (c > t) l++;
    return Math.min(4, l);
  };
  const colors = ['#111B31', '#252A6B', '#453FB0', '#7C6BFF', '#22D3EE'];

  const monthLabels = [];
  const seen = new Set();
  weeks.forEach((w, wi) => {
    for (const d of w.contributionDays) {
      const m = d.date.slice(0, 7);
      if (d.date.endsWith('-01') && !seen.has(m)) {
        seen.add(m);
        monthLabels.push({ wi, label: new Date(`${d.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase() });
      }
    }
  });
  const monthSvg = monthLabels.map((m) => `<text x="${xStart + m.wi * step}" y="76" class="mono" font-size="8.5" letter-spacing="1.2" fill="#6E82AB">${m.label}</text>`).join('');

  const dayLabels = [[1, 'MON'], [3, 'WED'], [5, 'FRI']].map(([row, label]) =>
    `<text x="${xStart - 10}" y="${yStart + row * step + 11}" text-anchor="end" class="mono" font-size="8" fill="#5E729C">${label}</text>`).join('');

  const weekSvg = weeks.map((w, wi) => {
    const cells = w.contributionDays.map((d) => {
      const c = d.contributionCount;
      const lvl = level(c);
      return `<rect x="${xStart + wi * step}" y="${yStart + d.weekday * step}" width="${cell}" height="${cell}" rx="3.5" fill="${colors[lvl]}"/>`;
    }).join('');
    return `<g opacity="0"><animate attributeName="opacity" values="0;1" dur="0.45s" begin="${(wi * 0.018).toFixed(3)}s" fill="freeze"/>${cells}</g>`;
  }).join('');

  const legendSquares = colors.map((c, i) => `<rect x="${1012 + i * 17}" y="226" width="12" height="12" rx="3" fill="${c}"/>`).join('');

  const body = `
  <rect x="1" y="1" width="1178" height="264" rx="24" fill="url(#cardBg)" stroke="#1D2C4E" stroke-width="1.2"/>
  <rect x="16" y="12" width="1148" height="242" rx="16" fill="url(#dots)" opacity="0.26"/>
  <g transform="translate(44 42)">
    <circle cx="4" cy="-4" r="3.5" fill="#8B7CFF"/>
    <text x="16" y="0" class="mono" font-size="10" font-weight="700" letter-spacing="2.2" fill="#93A8D8">CONTRIBUTION SIGNAL</text>
  </g>
  <text x="1136" y="42" text-anchor="end" class="mono" font-size="9" letter-spacing="1.4" fill="#5E729C">${num(totalContributions)} CONTRIBUTIONS · ${num(activeDays)} ACTIVE DAYS</text>
  <line x1="44" y1="58" x2="1136" y2="58" stroke="#1E2D4E" stroke-width="1"/>
  ${monthSvg}
  ${dayLabels}
  ${weekSvg}
  <rect x="${xStart - 18}" y="${yStart - 2}" width="18" height="${gridH + 4}" fill="url(#scan)" opacity="0.55">
    <animate attributeName="x" values="${xStart - 18};${xStart + gridW + 4};${xStart - 18}" dur="9s" repeatCount="indefinite"/>
  </rect>
  <g transform="translate(44 238)">
    <circle cx="4" cy="-4" r="3" fill="#34D399"/>
    <text x="14" y="0" class="mono" font-size="9" letter-spacing="1.3" fill="#8FA4CE">LONGEST STREAK ${longestStreak} DAYS</text>
    <circle cx="196" cy="-4" r="3" fill="#22D3EE"/>
    <text x="208" y="0" class="mono" font-size="9" letter-spacing="1.3" fill="#8FA4CE">CURRENT STREAK ${currentStreak} DAYS</text>
  </g>
  <text x="1004" y="236" text-anchor="end" class="mono" font-size="8" letter-spacing="1.2" fill="#5E729C">LESS</text>
  ${legendSquares}
  <text x="1094" y="236" class="mono" font-size="8" letter-spacing="1.2" fill="#5E729C">MORE</text>`;
  const defs = `<linearGradient id="scan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22D3EE" stop-opacity="0"/><stop offset="0.5" stop-color="#22D3EE" stop-opacity="0.35"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></linearGradient>`;
  return svgWrap(1180, 266, body, defs);
}

// ---------------------------------------------------------------------------
// 5. Featured project cards
// ---------------------------------------------------------------------------
const WORK = [
  {
    repo: 'ANEN-Builds', slug: 'anen-builds', title: 'ANEN Builds', accent: '#8B7CFF', lang: 'TypeScript · Next.js',
    lines: ['Studio platform: public website + private business console for', 'projects, CRM, billing, invoicing, finance and AI operations.'],
  },
  {
    repo: 'project-mimic', slug: 'project-mimic', title: 'Project Mimic', accent: '#22D3EE', lang: 'TypeScript · Next.js · Three.js',
    lines: ['3D glass door & window configurator with server-validated pricing,', 'PDF quotes, sharing, admin workspace and Wix checkout.'],
  },
  {
    repo: 'Novodach', slug: 'novodach', title: 'Novodach', accent: '#34D399', lang: 'Astro · PHP · MariaDB',
    lines: ['Marketing website + native 3D balcony configurator — Astro', 'frontend, PHP backend, MariaDB and Supabase persistence.'],
  },
  {
    repo: 'salonza-booking-app', slug: 'salonza-booking-app', title: 'Salonza Booking Platform', accent: '#F472B6', lang: 'Expo · Next.js · Supabase',
    lines: ['Salon booking platform — React Native customer app, Next.js', 'web app and Supabase backend for customers, salons and admins.'],
  },
  {
    repo: 'google-maps-scraper', slug: 'google-maps-scraper', title: 'Google Maps Scraper', accent: '#FBBF24', lang: 'TypeScript · Playwright',
    lines: ['Self-hosted Google Maps lead scraper with a LeadMap dashboard,', 'website email enrichment and configurable CSV export.'],
  },
  {
    repo: 'cuban-chain', slug: 'cuban-chain', title: 'Cuban Chain Customizer', accent: '#A78BFA', lang: 'Next.js · React Three Fiber',
    lines: ['Interactive 3D Cuban link chain customizer — length, links,', 'materials and product visual export in the browser.'],
  },
];

function workCardSVG(project) {
  const accent = project.accent;
  const repo = repoByName[project.repo];
  const repoUrl = `https://github.com/${USER}/${project.repo}`;
  const defs = `
    <linearGradient id="workBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0C1326"/><stop offset="1" stop-color="#070B16"/></linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}"/><stop offset="0.5" stop-color="#22D3EE"/><stop offset="1" stop-color="${accent}"/></linearGradient>
    <radialGradient id="glow" cx="0" cy="0" r="1"><stop offset="0" stop-color="${accent}" stop-opacity="0.22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>`;
  const body = `
  <rect x="1" y="1" width="558" height="134" rx="20" fill="url(#workBg)" stroke="#1D2C4E" stroke-width="1.2"/>
  <ellipse cx="30" cy="10" rx="260" ry="110" fill="url(#glow)"/>
  <rect x="1" y="1" width="558" height="134" rx="20" fill="none" stroke="url(#edge)" stroke-width="1.4" stroke-dasharray="120 1320" stroke-linecap="round" opacity="0.85">
    <animate attributeName="stroke-dashoffset" from="0" to="-1440" dur="8s" repeatCount="indefinite"/>
  </rect>
  <g transform="translate(28 28)">
    <circle cx="4" cy="-4" r="3.5" fill="${accent}">
      <animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite"/>
    </circle>
    <text x="16" y="0" class="mono" font-size="8.8" font-weight="700" letter-spacing="1.5" fill="#8FA4CE">${esc(project.lang.toUpperCase())}</text>
  </g>
  <text x="532" y="28" text-anchor="end" class="mono" font-size="8.2" letter-spacing="1.3" fill="#6E82AB">PUBLIC REPO ↗</text>
  <text x="28" y="62" class="sans" font-size="21" font-weight="700" letter-spacing="-0.4" fill="#F2F6FF">${esc(project.title)}</text>
  <text x="28" y="88" class="sans" font-size="12" fill="#93A8D8">${esc(project.lines[0])}</text>
  <text x="28" y="106" class="sans" font-size="12" fill="#93A8D8">${esc(project.lines[1])}</text>
  <rect x="28" y="122" width="54" height="2" rx="1" fill="${accent}" opacity="0.9">
    <animate attributeName="width" values="36;78;36" dur="4s" repeatCount="indefinite"/>
  </rect>`;
  return svgWrap(560, 136, body, defs);
}

// ---------------------------------------------------------------------------
// Write files
// ---------------------------------------------------------------------------
const outputs = {
  'stats.svg': statsSVG(),
  'languages.svg': languagesSVG(),
  'rhythm.svg': rhythmSVG(),
  'contributions.svg': contributionsSVG(),
};
for (const p of WORK) outputs[`work-${p.slug}.svg`] = workCardSVG(p);

for (const [name, content] of Object.entries(outputs)) {
  fs.writeFileSync(path.join(ASSETS, name), content);
}
console.log(`Generated ${Object.keys(outputs).length} cards in assets/`);
console.log(JSON.stringify({
  publicRepos: publicRepos.length,
  contributions: totalContributions,
  activeDays,
  currentStreak,
  longestStreak,
  peakWeek,
  topLanguages: topLangs.map((l) => `${l.name} ${l.pct.toFixed(1)}%`),
}, null, 2));
