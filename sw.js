const PREFIX = "/now-what-preview/";
const BUILD = "39f276662d641ad2";
const PRECACHE = ["/now-what-preview/index.html","/now-what-preview/app-icon.svg","/now-what-preview/app-180.png","/now-what-preview/app-192.png","/now-what-preview/app-512.png","/now-what-preview/app-maskable.png","/now-what-preview/manifest.webmanifest","/now-what-preview/app-180-U5Dz2dbN.png","/now-what-preview/app-icon-C7QX_o75.svg","/now-what-preview/gallery-1280-CrN2HKtn.webp","/now-what-preview/gallery-480-2d2F2TjB.webp","/now-what-preview/gallery-800-CJcLnT8w.webp","/now-what-preview/ibm-plex-mono-latin-500-normal-DCk7SIos.woff2","/now-what-preview/ibm-plex-mono-latin-500-normal-DRBRHyJt.woff","/now-what-preview/index-B-eVO9Ul.css","/now-what-preview/index-i1St0wYZ.js","/now-what-preview/manifest--Qhp-g9A.webmanifest","/now-what-preview/manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","/now-what-preview/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","/now-what-preview/manrope-greek-wght-normal-DYTlBpHj.woff2","/now-what-preview/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","/now-what-preview/manrope-latin-wght-normal-B6Sd7_ZV.woff2","/now-what-preview/manrope-vietnamese-wght-normal-CYN2vEce.woff2","/now-what-preview/space-grotesk-latin-ext-wght-normal-D9tNdqV9.woff2","/now-what-preview/space-grotesk-latin-wght-normal-BhU9QXUp.woff2","/now-what-preview/space-grotesk-vietnamese-wght-normal-D0rl6rjA.woff2"];
/* BUILD and PRECACHE are injected. Never cache a private response or retry a mutation. */
const NAME = 'now-what-shell-' + BUILD;
const EDITION = 'now-what-public-edition-v1';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(NAME).then(cache => cache.addAll(PRECACHE)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('now-what-shell-') && k !== NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname === '/api/today' && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(EDITION);
      try {
        const response = await fetch(event.request);
        if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
          try { await cache.put('/api/today', response.clone()); } catch { /* storage quota is optional */ }
        }
        if (response.ok || response.status < 500) return response;
      } catch { /* offline */ }
      const old = await cache.match('/api/today');
      if (old) {
        const headers = new Headers(old.headers);
        headers.set('X-NowWhat-Offline', '1');
        return new Response(await old.arrayBuffer(), { headers, status: 200 });
      }
      return new Response('{}', {status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
    })());
  } else if (event.request.mode === 'navigate' && (url.pathname === PREFIX || url.pathname === PREFIX+'index.html')) {
    event.respondWith(fetch(event.request).catch(async () =>
      await (await caches.open(NAME)).match(PREFIX+'index.html') || Response.error()));
  } else if (!url.search && PRECACHE.includes(url.pathname)) {
    event.respondWith((async () => (await (await caches.open(NAME)).match(url.pathname)) ?? fetch(event.request))());
  }
});
