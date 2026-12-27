// Builds the README artwork (light + dark SVGs) into /assets.
// Run after changing copy or screenshots:  node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets');
fs.mkdirSync(out, { recursive: true });

const themes = {
  light: { card: '#f5f5f7', ink: '#1d1d1f', sub: '#6e6e73', blue: '#0066cc', tile: '#ffffff' },
  dark: { card: '#161617', ink: '#f5f5f7', sub: '#a1a1a6', blue: '#2997ff', tile: '#232325' },
};
const font = `-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter','Segoe UI',Helvetica,Arial,sans-serif`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const shot = (name) =>
  `data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'docs/img', `${name}.jpg`)).toString('base64')}`;

const css = (fade) => `
text{font-family:${font}}
.up{animation:up 1.1s cubic-bezier(.16,1,.3,1) both}
.d1{animation-delay:.12s}.d2{animation-delay:.24s}.d3{animation-delay:.36s}.d4{animation-delay:.48s}
.zoom{animation:zoom 14s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center top}
.flow{animation:flow 6s ease-in-out infinite alternate}
@keyframes up{from{opacity:${fade};transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes zoom{from{transform:scale(1)}to{transform:scale(1.05)}}
@keyframes flow{from{transform:translateX(-40px)}to{transform:translateX(60px)}}
@media (prefers-reduced-motion:reduce){.up,.zoom,.flow{animation:none}}`;

function save(name, w, h, label, draw) {
  for (const [mode, t] of Object.entries(themes)) {
    fs.writeFileSync(
      path.join(out, `${name}-${mode}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>${css(name === 'hero' ? 0 : 1)}</style>
<defs>
<linearGradient id="hue" gradientUnits="userSpaceOnUse" x1="250" y1="0" x2="950" y2="0" spreadMethod="reflect">
<stop offset="0" stop-color="#2997ff"/><stop offset=".5" stop-color="#a45cff"/><stop offset="1" stop-color="#ff5f8f"/>
<animate attributeName="x1" values="0;500;0" dur="9s" repeatCount="indefinite"/>
<animate attributeName="x2" values="700;1200;700" dur="9s" repeatCount="indefinite"/>
</linearGradient>
<clipPath id="card"><rect width="${w}" height="${h}" rx="36"/></clipPath>
</defs>
<g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${t.card}"/>
${draw(t)}
</g></svg>`,
    );
  }
}

const text = (x, y, s, { size, fill, weight = 600, track = -0.02, anchor = 'middle', cls = '' }) =>
  `<g class="${cls}"><text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${(size * track).toFixed(2)}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text></g>`;

save('hero', 1200, 600, 'Enis Gjini. Complex products, made simple.', (t) =>
  [
    text(600, 118, 'Enis Gjini', { size: 30, fill: t.ink, cls: 'up' }),
    text(600, 260, 'Complex products.', { size: 108, fill: t.ink, weight: 700, track: -0.04, cls: 'up d1' }),
    text(600, 378, 'Made simple.', { size: 108, fill: 'url(#hue)', weight: 700, track: -0.04, cls: 'up d2' }),
    text(600, 450, '3D configurators, commerce and business software.', { size: 28, fill: t.sub, weight: 400, track: -0.01, cls: 'up d3' }),
    text(600, 490, 'Founder of ANEN Builds. Based in Kosovo.', { size: 28, fill: t.sub, weight: 400, track: -0.01, cls: 'up d3' }),
    `<g class="up d4"><rect x="470" y="522" width="260" height="50" rx="25" fill="#0071e3"/>${text(600, 554, 'Experience it  ›', { size: 20, fill: '#fff', weight: 500, track: 0 })}</g>`,
  ].join('\n'),
);

// Large feature tile: headline above a floating screenshot.
save('feature', 1200, 900, 'Project Mimic, a 3D glass door configurator', (t) =>
  [
    text(600, 92, 'Project Mimic', { size: 56, fill: t.ink, weight: 700, track: -0.035, cls: 'up' }),
    text(600, 140, 'See your glass doors in the room before you order.', { size: 26, fill: t.sub, weight: 400, cls: 'up d1' }),
    `<g class="up d2"><clipPath id="s"><rect x="90" y="190" width="1020" height="638" rx="22"/></clipPath>
<g clip-path="url(#s)"><image class="zoom" x="90" y="190" width="1020" height="638" href="${shot('mimic')}"/></g></g>`,
    text(600, 872, 'Three.js  ·  Live pricing  ·  PDF quotes  ·  Wix checkout', { size: 19, fill: t.sub, weight: 500, track: 0 }),
  ].join('\n'),
);

const tiles = [
  ['grill', 'Grill King', 'Design the backyard. To the millimetre.'],
  ['box', 'Box Studio', 'Luxury packaging, unfolded in 3D.'],
  ['jewel', 'Charm Studio', 'Jewellery you can turn in your hand.'],
  ['salonza', 'Salonza', 'One platform. Every appointment.'],
  ['novodach', 'Novodach', 'Balconies, priced as you build.'],
  ['anen', 'ANEN Builds', 'The studio behind the work.'],
];
for (const [id, title, line] of tiles) {
  save(`tile-${id}`, 600, 560, `${title}. ${line}`, (t) =>
    [
      text(300, 70, title, { size: 38, fill: t.ink, weight: 700, track: -0.03, cls: 'up' }),
      text(300, 108, line, { size: 20, fill: t.sub, weight: 400, track: -0.01, cls: 'up d1' }),
      `<g class="up d2"><clipPath id="s"><rect x="36" y="146" width="528" height="460" rx="20"/></clipPath>
<g clip-path="url(#s)"><image class="zoom" x="-36" y="146" width="736" height="460" href="${shot(id)}"/></g></g>`,
    ].join('\n'),
  );
}

save('bento', 1200, 640, 'Expertise: real-time 3D, commerce, platforms and AI', (t) => {
  const box = (x, y, w, h, big, small, d, fill) =>
    `<g class="up ${d}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="${t.tile}"/>
${text(x + 40, y + h - 72, big, { size: 46, fill, weight: 700, track: -0.035, anchor: 'start' })}
${text(x + 40, y + h - 36, small, { size: 20, fill: t.sub, weight: 400, track: -0.01, anchor: 'start' })}</g>`;
  return [
    box(24, 24, 700, 320, 'Real-time 3D.', 'Three.js, React Three Fiber, Babylon.js, glTF', '', t.ink),
    `<g clip-path="url(#three)"><clipPath id="three"><rect x="24" y="24" width="700" height="320" rx="30"/></clipPath>
<g class="flow"><ellipse cx="490" cy="128" rx="150" ry="54" fill="none" stroke="url(#hue)" stroke-width="14"/>
<ellipse cx="490" cy="128" rx="92" ry="92" fill="none" stroke="url(#hue)" stroke-width="3" opacity=".5"/></g></g>`,
    box(748, 24, 428, 320, 'Commerce.', 'Shopify, Liquid, WooCommerce', 'd1', t.ink),
    text(788, 170, '€609', { size: 110, fill: 'url(#hue)', weight: 700, track: -0.05, anchor: 'start', cls: 'up d2' }),
    box(24, 368, 428, 248, 'Platforms.', 'Next.js, Node, PHP, Supabase', 'd2', t.ink),
    text(64, 460, '{ }', { size: 72, fill: t.blue, weight: 300, anchor: 'start', cls: 'up d3' }),
    box(476, 368, 700, 248, 'Intelligence, built in.', 'AI assistants, automation and agent tooling', 'd3', 'url(#hue)'),
  ].join('\n');
});

save('contact', 1200, 340, "Let's build something. hello@enis.dev", (t) =>
  [
    text(600, 130, 'Let’s build something.', { size: 72, fill: t.ink, weight: 700, track: -0.04, cls: 'up' }),
    text(600, 190, 'Open to select projects and long-term work.', { size: 26, fill: t.sub, weight: 400, cls: 'up d1' }),
    text(600, 265, 'hello@enis.dev  ›', { size: 30, fill: t.blue, weight: 500, cls: 'up d2' }),
  ].join('\n'),
);

console.log(`built ${fs.readdirSync(out).length} files`);
