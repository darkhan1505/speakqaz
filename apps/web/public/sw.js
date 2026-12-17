/* SpeakQaz AI service worker (hand-written, no plugins).
 * - precaches a tiny app shell
 * - static assets (/_next/static, icons): stale-while-revalidate
 * - page navigations + RSC payloads: network-first, falling back to the cache
 * - API GET /lessons and /lessons/:id: stale-while-revalidate (opened lessons work offline)
 * Disable: set NEXT_PUBLIC_DISABLE_SW=1 (the page then unregisters it) or bump VERSION to reset caches.
 */
const VERSION = "v2-aiya";
const SHELL = `sq-shell-${VERSION}`;
const STATIC = `sq-static-${VERSION}`;
const PAGES = `sq-pages-${VERSION}`;
const API = `sq-api-${VERSION}`;
const KEEP = [SHELL, STATIC, PAGES, API];
const PRECACHE = ["/", "/app", "/app/learn", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sq-") && !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "clear-api") event.waitUntil(caches.delete(API));
});

async function staleWhileRevalidate(request, cacheName, matchOpts) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, matchOpts);
  const network = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => undefined);
  if (cached) {
    network.catch(() => undefined);
    return cached;
  }
  const res = await network;
  return res || Response.error();
}

async function networkFirst(request, cacheName, matchOpts, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    const cached = (await cache.match(request, matchOpts)) || (fallbackUrl ? await (await caches.open(SHELL)).match(fallbackUrl) : undefined);
    return cached || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // API: only the lesson endpoints are cached.
  if (url.origin !== self.location.origin) {
    if (/^\/lessons(\/[^/]+)?$/.test(url.pathname)) event.respondWith(staleWhileRevalidate(req, API));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(staleWhileRevalidate(req, STATIC));
    return;
  }
  if (url.pathname.startsWith("/_next/") || url.pathname.startsWith("/api/")) return; // HMR, images, etc.

  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req, PAGES, { ignoreSearch: true }, "/app"));
    return;
  }
  if (url.searchParams.has("_rsc") || req.headers.get("RSC")) {
    event.respondWith(networkFirst(req, PAGES + "-rsc", { ignoreSearch: true }));
  }
});
