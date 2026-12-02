const CACHE = "screenshot-v15";
const PRECACHE = [
  "/",
  "/index.html",
  "/android.html",
  "/ios.html",
  "/mac.html",
  "/chromebook.html",
  "/chrome-os.html",
  "/linux.html",
  "/about.html",
  "/privacy.html",
  "/terms.html",
  "/404.html",
  "/css/site.css",
  "/llms.txt",
  "/js/hint.js",
  "/js/capture.js",
  "/js/pwa.js",
  "/favicon.svg",
  "/favicon.ico",
  "/favicon-32.png",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
  "/img/og-image.png",
  "/img/windows.svg",
  "/img/mac.svg",
  "/img/android.svg",
  "/img/ios.svg",
  "/img/chrome-os.svg",
  "/img/linux.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/ads.txt" || url.pathname === "/sitemap.xml" || url.pathname === "/robots.txt") return;

  const isPage = request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/";
  if (isPage) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await cache.match(request) || await cache.match("/index.html");
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, fresh.clone());
  }
  return fresh;
}
