// Builds the installable web app into dist/: exports the site, then writes the offline worker and hosting rules.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import woff2 from 'wawoff2';

const env = { ...process.env, CI: '1' };
// sample data and the pinned clock are for development only
if (!process.argv.includes('--demo')) for (const k of ['EXPO_PUBLIC_DEMO', 'EXPO_PUBLIC_TODAY']) delete env[k];
execSync('npx expo export --platform web --clear', { stdio: 'inherit', env });

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : join(d, f)));
// Hosts leave out folders called node_modules when uploading, and the fonts would go missing.
if (existsSync('dist/assets/node_modules')) {
  renameSync('dist/assets/node_modules', 'dist/assets/vendor');
  const js = 'dist/_expo/static/js/web';
  for (const f of readdirSync(js)) writeFileSync(join(js, f), readFileSync(join(js, f), 'utf8').replaceAll('assets/node_modules/', 'assets/vendor/'));
}
// Fonts are over half the download. This squeezes them to a third with nothing lost; browsers go by the contents, not the name.
const fonts = walk('dist/assets').filter((f) => f.endsWith('.ttf'));
for (const f of fonts) writeFileSync(f, await woff2.compress(readFileSync(f)));
// Fetch them alongside the code rather than after it, since the first screen waits for both.
const html = readFileSync('dist/index.html', 'utf8');
const early = fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${encodeURI('/' + f.slice(5).replaceAll('\\', '/'))}" />`).join('\n    ');
writeFileSync('dist/index.html', html.replace('</head>', `  ${early}\n  </head>`));

const skip = /^\/(launch\/|metadata\.json|sw\.js|index\.html|404\.html|_redirects|_headers|vercel|assetmap)|\.map$/;
const files = walk('dist').map((f) => '/' + f.slice(5).replaceAll('\\', '/')).filter((f) => !skip.test(f));
if (!files.some((f) => f.endsWith('.js')) || !files.some((f) => f.endsWith('.ttf'))) throw new Error('Offline list is missing the app code or fonts');
const hash = createHash('sha256');
for (const f of ['/index.html', ...files]) hash.update(f).update(readFileSync('dist' + f));
const version = hash.digest('hex').slice(0, 12);

writeFileSync(
  'dist/sw.js',
  `const CACHE = 'kharcha-${version}';
const FILES = ${JSON.stringify(['/', ...files.map(encodeURI)])};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Versions whose pages can't switch to a new version by themselves (newer ones do it in index.html).
const STUCK = ['kharcha-c72e1436f9c0', 'kharcha-3801ea4cbf8b'];
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(async (ks) => {
      await Promise.all(ks.filter((k) => k.startsWith('kharcha-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
      if (!ks.some((k) => STUCK.includes(k))) return;
      // Not awaited: the reloaded page needs this worker to have finished starting.
      self.clients.matchAll({ type: 'window' }).then((cs) => cs.forEach((c) => c.navigate(c.url).catch(() => {})));
    }),
  );
});
// Everything comes from the phone first, so the app opens instantly and works with no connection.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || fetch(e.request)));
});
`,
);

// Any path opens the app (needed for /j/CODE invite links); the worker itself must never be cached.
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/_redirects', '/*  /index.html  200\n');
writeFileSync('dist/_headers', '/sw.js\n  Cache-Control: no-cache\n/_expo/*\n  Cache-Control: public, max-age=31536000, immutable\n');
writeFileSync(
  'dist/vercel.json',
  JSON.stringify({ rewrites: [{ source: '/(.*)', destination: '/index.html' }], headers: [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }] }, null, 2),
);
console.log(`\nWeb app ready in dist/ (version ${version}, ${files.length} files kept offline)`);
