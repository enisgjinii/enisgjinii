// Builds the whole profile: black-and-white SVGs in /assets (light + dark) and README.md.
//   node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const themes = {
  light: { bg: '#ffffff', ink: '#000000', sub: '#555555', line: '#d4d4d4' },
  dark: { bg: '#000000', ink: '#ffffff', sub: '#a3a3a3', line: '#333333' },
};
const R = 'https://raw.githubusercontent.com/enisgjinii/enisgjinii/main/assets';
const SITE = 'https://enisgjinii.github.io/enisgjinii/';
const GH = 'https://github.com/enisgjinii';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const css = `
text{font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter','Segoe UI',Helvetica,Arial,sans-serif}
.up{animation:up 1s cubic-bezier(.16,1,.3,1) both}
.d1{animation-delay:.1s}.d2{animation-delay:.2s}.d3{animation-delay:.3s}
.marquee{animation:marquee 40s linear infinite}.back{animation-direction:reverse}
.draw{animation:draw 1.6s cubic-bezier(.16,1,.3,1) .3s both}
.blink{animation:blink 2s steps(1) infinite}
.spin{animation:spin 18s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes up{from{transform:translateY(8px)}to{transform:none}}
@keyframes marquee{from{transform:none}to{transform:translateX(-1600px)}}
@keyframes draw{from{stroke-dasharray:0 1200}to{stroke-dasharray:1200 0}}
@keyframes blink{50%{opacity:.15}}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

function save(name, w, h, label, draw, border = true) {
  for (const [mode, t] of Object.entries(themes)) {
    fs.writeFileSync(
      path.join(out, `${name}-${mode}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>${css}</style>
<defs><filter id="bw" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter></defs>
${border ? `<rect width="${w}" height="${h}" fill="${t.bg}"/>` : ''}
${draw(t)}
${border ? `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="${t.line}" stroke-width="2"/>` : ''}
</svg>`,
    );
  }
}
const text = (x, y, s, { size, fill, weight = 500, track = -0.01, anchor = 'start', cls = '' }) =>
  `<g class="${cls}"><text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${(size * track).toFixed(2)}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text></g>`;
const caps = (x, y, s, fill, o = {}) => text(x, y, s.toUpperCase(), { size: 17, weight: 600, track: 0.18, fill, ...o });
const zoom = { gkau: 1.24, soderbloom: 1.05 };
const image = (name, x, y, w, h) =>
  `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="hidden"><image x="${(w - w * (zoom[name] || 1)) / 2}" width="${w * (zoom[name] || 1)}" height="${h * (zoom[name] || 1)}" preserveAspectRatio="xMidYMin slice" filter="url(#bw)" href="data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'docs/img', `${name}.jpg`)).toString('base64')}"/></svg>`;

// --- README blocks ----------------------------------------------------------
const md = [];
const pic = (n, alt, width, href) => {
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="${R}/${n}-dark.svg"><img src="${R}/${n}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
  return href ? `<a href="${href}">${p}</a>` : p;
};
const row = (...items) => md.push(`<p align="center">\n${items.join('\n')}\n</p>\n`);

function heading(id, number, title, note) {
  save(`h-${id}`, 1200, 150, `${title}. ${note}`, (t) =>
    [
      caps(0, 40, number, t.sub),
      text(0, 108, title, { size: 58, fill: t.ink, weight: 700, track: -0.035, cls: 'up' }),
      text(1200, 108, note, { size: 20, fill: t.sub, anchor: 'end' }),
      `<path d="M0 138H1200" stroke="${t.ink}" stroke-width="2"/>`,
    ].join(''), false);
  row(pic(`h-${id}`, title, '100%'));
}

// Hero
save('hero', 1200, 620, 'Enis Gjini. Complex products, made simple.', (t) =>
  [
    caps(56, 70, 'Enis Gjini', t.ink),
    caps(1144, 70, 'Kosovo · Working worldwide', t.sub, { anchor: 'end' }),
    text(52, 270, 'Complex products.', { size: 124, fill: t.ink, weight: 800, track: -0.05, cls: 'up' }),
    `<g class="up d1"><text x="52" y="405" font-size="124" font-weight="800" letter-spacing="-6.2" fill="${t.sub}">Made simple.</text></g>`,
    `<path d="M56 468H1144" stroke="${t.ink}" stroke-width="2"/>`,
    text(56, 522, 'Full-stack engineer and founder of ANEN Builds.', { size: 27, fill: t.ink, cls: 'up d2' }),
    text(56, 562, '3D configurators, commerce platforms, business software and AI tools.', { size: 24, fill: t.sub, weight: 400, cls: 'up d3' }),
    `<circle class="blink" cx="1138" cy="516" r="7" fill="${t.ink}"/>`,
    text(1118, 524, 'Open to select projects', { size: 21, fill: t.ink, anchor: 'end' }),
  ].join(''));
row(pic('hero', 'Enis Gjini. Complex products, made simple. Full-stack engineer and founder of ANEN Builds.', '100%', SITE));
md.push(`<p align="center">\n<a href="${SITE}"><b>Interactive site</b></a> &nbsp;·&nbsp; <a href="https://anenbuilds.com">ANEN Builds</a> &nbsp;·&nbsp; <a href="https://linkedin.com/in/enisgjinii">LinkedIn</a> &nbsp;·&nbsp; <a href="mailto:hello@enis.dev">hello@enis.dev</a>\n</p>\n`);

save('stats', 1200, 200, '76 public repositories, 8,700+ contributions in a year, 25+ live demos and sites', (t) =>
  [['76', 'Public repositories'], ['8,700+', 'Contributions · 12 months'], ['25+', 'Live sites and demos'], ['6', 'Services, one engineer']]
    .map(([n, l], i) =>
      `${i ? `<path d="M${i * 300} 30V170" stroke="${t.line}" stroke-width="2"/>` : ''}${text(i * 300 + 150, 108, n, { size: 70, fill: t.ink, weight: 800, track: -0.045, anchor: 'middle', cls: `up d${i}` })}${caps(i * 300 + 150, 152, l, t.sub, { anchor: 'middle', size: 13 })}`)
    .join(''));
row(pic('stats', '76 public repositories, 8,700+ contributions in the last 12 months, 25+ live sites and demos', '100%'));

save('marquee', 1200, 150, 'Technology: TypeScript, React, Next.js, Three.js and more', (t) => {
  const strip = (words, y, size, fill, cls) => {
    const one = (x) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" textLength="1588" lengthAdjust="spacingAndGlyphs" fill="${fill}">${esc(words.join('  /  ') + '  /')}</text>`;
    return `<g class="marquee ${cls}">${one(0)}${one(1600)}${one(3200)}</g>`;
  };
  return strip(['TypeScript', 'React', 'Next.js', 'Three.js', 'React Three Fiber', 'Node.js', 'PHP', 'Laravel', 'Shopify', 'Supabase'], 62, 32, t.ink, '') +
    strip(['PostgreSQL', 'MySQL', 'Expo', 'Astro', 'Babylon.js', 'WebGL', 'Liquid', 'Docker', 'Playwright', 'Blender', 'GSAP'], 115, 32, t.sub, 'back');
});
row(pic('marquee', 'TypeScript, React, Next.js, Three.js, Node.js, PHP, Laravel, Shopify, Supabase and more', '100%'));

// Featured
heading('featured', '01', 'Featured', 'The flagship configurator');
save('feature', 1200, 908, 'Project Mimic, a 3D glass door configurator', (t) =>
  image('mimic', 2, 2, 1196, 748) + `<path d="M0 750H1200" stroke="${t.line}" stroke-width="2"/>` +
  text(40, 822, 'Project Mimic', { size: 48, fill: t.ink, weight: 800, track: -0.035, cls: 'up' }) +
  text(40, 870, '3D glass doors and windows: live pricing, PDF quotes, admin and Wix checkout.', { size: 23, fill: t.sub, weight: 400 }) +
  caps(1160, 812, 'View code →', t.ink, { anchor: 'end' }));
row(pic('feature', 'Project Mimic: 3D glass door and window configurator', '100%', `${GH}/project-mimic`));

// [image, title, line, tech, kind, link]
const large = [
  ['grill', 'Grill King Outdoor', 'Gazebos and outdoor kitchens in 3D', 'React Three Fiber · Shopify', 'Live', 'https://grillkingbbqs-and-pergola.vercel.app'],
  ['pezi', 'PEZI', 'Lightbox configurator for an online shop', 'TanStack · WooCommerce', 'Concept', 'https://pezi-light-craft-main.vercel.app'],
  ['box', 'Box Studio', 'Foldable luxury packaging', 'Next.js · Three.js', 'Concept', 'https://box-customization-tool.vercel.app'],
  ['jewel', 'Kompsos', 'Jewellery designed in real time', 'React Three Fiber', 'Concept', 'https://3d-jewelry-configurator.vercel.app'],
  ['casacasette', 'CasaCasette', 'Parametric wooden cabin designer', 'React Three Fiber · Vite', 'Concept', 'https://casacassete.vercel.app'],
  ['pipowagen', 'Pipowagen Model D', 'A wagon you can walk around', 'React Three Fiber · Blender', 'Concept', 'https://pipowagen-model-d.vercel.app'],
];
const small = [
  ['treetosea', 'Tree to Sea', '3D surfboard designer', 'Concept', 'https://treetoseaau.vercel.app'],
  ['stacked', 'Stacked', 'Charm bracelet builder', 'Concept', 'https://stacked-v2.vercel.app'],
  ['consculpt', 'Consculpt Wānaka', 'Concrete basin in 3D', 'Concept', 'https://consculpt-wanaka-demo.vercel.app'],
  ['cap', 'OC LOCO', 'Snapback embroidery', 'Concept', 'https://oc-loco-builder.vercel.app'],
  ['designtool', 'Design Tool', '3D product workspace', 'Tool', 'https://v0-product-design-tool.vercel.app'],
  ['configurex', 'ConfigureX', 'Configurator platform', 'Tool', 'https://configurex.vercel.app'],
  ['granite', 'Granite', 'Worktop configurator', 'Concept', 'https://granite-installation-configurator.vercel.app'],
  ['arctic', 'Arctic Wellness', 'Sauna space designer', 'Concept', 'https://arcticwellness.vercel.app'],
  ['catmax', 'CATMAX', 'Cat enclosure builder', 'Concept', 'https://catmax-design-studio-concept.vercel.app'],
];
const platforms = [
  ['salonza', 'Salonza', 'Salon booking, mobile and web', 'Expo · Next.js · Supabase', 'Live', 'https://www.salonzaapp.com'],
  ['novodach', 'Novodach', 'Steel balconies priced in 3D', 'Astro · R3F · PHP', 'Live', 'https://novodach.de'],
  ['anen', 'ANEN Builds', 'Studio site and business console', 'Next.js · Supabase', 'Live', 'https://anenbuilds.com'],
  ['ari', 'ARI Outdoor Living', 'US storefront theme', 'Shopify Liquid', 'Live', 'https://arioutdoorliving.com'],
  ['gkau', 'Grill King Australia', 'Outdoor kitchen storefront', 'Shopify Liquid', 'Live', 'https://www.grillkingbbqs.com'],
  ['gknz', 'Grill King New Zealand', 'Localised storefront', 'Shopify Liquid', 'Live', 'https://www.grillkingbbqs.co.nz'],
  ['clickhome', 'Click Home Express', 'Custom storefront and cart', 'Shopify · Playwright', 'Live', 'https://clickhomeexpress.com.au'],
  ['stein', 'Stein Gartengestaltung', 'Garden landscaping website', 'PHP · SCSS', 'Live', 'https://www.stein-gartengestaltung.de/'],
];
const concepts = [
  ['soderbloom', 'Soderbloom', 'Dock maker rebuild', 'Concept', 'https://soderbloom-site.vercel.app'],
  ['brabant', 'Brabant Lodge', 'Booking enquiry flow', 'Concept', 'https://brabant-lodge-booking-demo.vercel.app'],
  ['besu', 'Besu Customs', 'AI uniform designer', 'Concept', 'https://besu-customs.vercel.app'],
  ['dive', 'divePRO+', 'Dive computer launch page', 'Concept', 'https://for-dive-pro-pre-final.vercel.app'],
  ['pools', 'TF Schwimmbadbau', 'Pool builder website', 'Concept', 'http://enisgj-11.epizy.com/'],
  ['cap', '', '', '', ''],
].slice(0, 5);

function cards(list) {
  for (let i = 0; i < list.length; i += 2) {
    row(...list.slice(i, i + 2).map(([id, title, line, tech, kind, href]) => {
      save(`c-${id}`, 600, 500, `${title}: ${line}`, (t) =>
        image(id, 2, 2, 596, 372) + `<path d="M0 374H600" stroke="${t.line}" stroke-width="2"/>` +
        text(26, 420, title, { size: 31, fill: t.ink, weight: 700, track: -0.025 }) +
        text(26, 450, line, { size: 19, fill: t.sub, weight: 400 }) +
        caps(26, 480, tech, t.sub, { size: 12 }) +
        caps(574, 480, `${kind} →`, t.ink, { size: 13, anchor: 'end' }));
      return pic(`c-${id}`, `${title}: ${line} (${kind})`, '49.5%', href);
    }));
  }
}
function minis(list) {
  for (let i = 0; i < list.length; i += 3) {
    row(...list.slice(i, i + 3).map(([id, title, line, kind, href]) => {
      save(`m-${id}`, 400, 360, `${title}: ${line}`, (t) =>
        image(id, 2, 2, 396, 248) + `<path d="M0 250H400" stroke="${t.line}" stroke-width="2"/>` +
        text(20, 290, title, { size: 25, fill: t.ink, weight: 700, track: -0.02 }) +
        text(20, 317, line, { size: 17, fill: t.sub, weight: 400 }) +
        caps(20, 343, `${kind} →`, t.ink, { size: 11 }));
      return pic(`m-${id}`, `${title}: ${line} (${kind})`, '32.8%', href);
    }));
  }
}

heading('configurators', '02', '3D configurators', 'Built to be touched');
cards(large);
heading('more', '03', 'More in 3D', 'Demos, concepts and tools');
minis(small);
heading('platforms', '04', 'Platforms and commerce', 'Running real businesses');
cards(platforms);
heading('web', '05', 'Web experiments', 'Concepts and launch pages');
minis(concepts);

heading('services', '06', 'What I do', 'From first screen to server');
save('services', 1200, 600, 'Services: 3D configurators, commerce, platforms, AI and automation, mobile apps, care after launch', (t) =>
  [
    ['3D configurators', 'Real-time products, pricing,', 'quotes and checkout'],
    ['Commerce', 'Shopify, WooCommerce, Wix', 'and custom storefronts'],
    ['Platforms', 'SaaS, admin consoles, APIs', 'and internal tools'],
    ['AI and automation', 'Assistants, agents, MCP', 'servers and scrapers'],
    ['Mobile apps', 'Expo and React Native,', 'connected to the web'],
    ['After launch', 'Support, performance', 'and new features'],
  ].map(([h, a, b], i) => {
    const x = (i % 3) * 400, y = Math.floor(i / 3) * 300;
    return `<path d="M${x} ${y}h400v300h-400z" fill="none" stroke="${t.line}" stroke-width="2"/>` +
      `<g class="spin" fill="none" stroke="${t.ink}" stroke-width="2"><rect x="${x + 36}" y="${y + 36}" width="${40 + i * 2}" height="${40 + i * 2}" rx="${i * 6}"/></g>` +
      caps(x + 364, y + 60, `0${i + 1}`, t.sub, { anchor: 'end' }) +
      text(x + 36, y + 178, h, { size: 34, fill: t.ink, weight: 700, track: -0.03, cls: 'up' }) +
      text(x + 36, y + 222, a, { size: 20, fill: t.sub, weight: 400 }) + text(x + 36, y + 250, b, { size: 20, fill: t.sub, weight: 400 });
  }).join(''));
row(pic('services', '3D configurators, commerce, platforms, AI and automation, mobile apps, support after launch', '100%'));

heading('process', '07', 'How I work', 'Four steps, no surprises');
save('process', 1200, 260, 'Process: understand, design, build, ship and support', (t) =>
  `<path d="M30 50H1110" stroke="${t.ink}" stroke-width="2"/>` +
  [['Understand', 'The product, the rules,', 'the customer'], ['Design', 'Flows and screens', 'you can click'], ['Build', 'Small releases you', 'can test early'], ['Ship', 'Launch, measure,', 'keep improving']]
    .map(([h, a, b], i) => {
      const x = i * 300 + 10;
      return `<circle cx="${x + 20}" cy="50" r="18" fill="${t.bg}" stroke="${t.ink}" stroke-width="2"/>` +
        text(x + 20, 56, String(i + 1), { size: 16, fill: t.ink, weight: 700, anchor: 'middle' }) +
        text(x, 130, h, { size: 30, fill: t.ink, weight: 700, track: -0.025, cls: `up d${i}` }) +
        text(x, 170, a, { size: 19, fill: t.sub, weight: 400 }) + text(x, 196, b, { size: 19, fill: t.sub, weight: 400 });
    }).join(''), false);
row(pic('process', '1 Understand, 2 Design, 3 Build, 4 Ship', '100%'));

heading('index', '08', 'Everything else', 'The full list');
const repo = (n) => `${GH}/${n}`;
const table = (title, rows) =>
  `<details>\n<summary><b>${title}</b> (${rows.length})</summary>\n<br>\n\n| Project | What it is | Built with |\n| :-- | :-- | :-- |\n${rows.map(([n, w, s, u]) => `| ${u ? `[${n}](${u})` : n} | ${w} | ${s} |`).join('\n')}\n\n</details>\n`;
md.push(table('Tools and automation', [
  ['Google Maps scraper', 'Self-hosted lead scraper with dashboard', 'Playwright, Express, TypeScript', repo('google-maps-scraper')],
  ['Finance app', 'Private finance platform: web, mobile, MCP', 'React, Expo, Supabase', repo('finance-app')],
  ['Salonza demo studio', 'Automated product demo videos', 'Remotion, Playwright', repo('salonza-demo-studio')],
  ['FivSync', 'Chrome extension that exports Fiverr chats', 'Firebase, Stripe', ''],
  ['Conversation extractor', 'Local-first Fiverr conversation capture', 'Chrome extension, TypeScript', repo('fiverr-conversation-extractor-1.0.3')],
  ['Configure3D', 'Shopify app for 3D product configuration', 'React Router, Prisma', repo('Configure3D')],
]));
md.push(table('More 3D and storefront work', [
  ['CLAUGO viewer', '3D viewer for a tote bag (concept)', 'React Three Fiber', repo('claugo-3d-viewer')],
  ['Glassique', 'Wix Studio storefront for glass doors', 'Wix Studio, Velo', repo('glassique-wix')],
  ['STACKD extension', 'Theme extension for a 3D configurator', 'Shopify, React', repo('stackd-configurator')],
  ['Furniture 3D', 'Design and order furniture', 'TypeScript', repo('v0-furniture')],
  ['AR.js studio', 'Web AR scene', 'AR.js', repo('AR.js-Studio')],
  ['PackTHC', 'Shopify theme', 'Liquid', repo('packthc-new-hyper')],
  ['GazeboMate', 'Shopify theme (earlier version)', 'Liquid', repo('GazeboMate---The-Hills-old--')],
  ['TheStitch', 'WordPress themes and plugins', 'PHP, JavaScript', repo('THESTITCH')],
]));

save('contact', 1200, 380, "Let's build something. hello@enis.dev", (t) =>
  `<rect width="1200" height="380" fill="${t.ink}"/>` +
  text(600, 160, 'Let’s build something.', { size: 86, fill: t.bg, weight: 800, track: -0.045, anchor: 'middle', cls: 'up' }) +
  text(600, 222, 'Have a product that doesn’t fit a template?', { size: 26, fill: t.bg, weight: 400, anchor: 'middle' }) +
  `<rect x="440" y="265" width="320" height="64" fill="${t.bg}"/>` +
  text(600, 306, 'hello@enis.dev →', { size: 26, fill: t.ink, weight: 600, anchor: 'middle' }), false);
row(pic('contact', "Let's build something. Email hello@enis.dev", '100%', 'mailto:hello@enis.dev'));

fs.writeFileSync(path.join(root, 'README.md'), md.join('\n'));
console.log(`built ${fs.readdirSync(out).length} assets`);
