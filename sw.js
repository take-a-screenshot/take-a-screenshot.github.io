const CACHE = "screenshot-v28";
const PRECACHE = [
  "/",
  "/android.html",
  "/ios.html",
  "/mac.html",
  "/chromebook.html",
  "/chrome-os.html",
  "/linux.html",
  "/white-screen.html",
  "/js/words-more.js?v=28",
  "/js/words.js?v=28",
  "/css/words.css?v=28",
  "/how-to-use-word-counter.html",
  "/word-counter.html",
  "/js/counter.js?v=28",
  "/css/counter.css?v=28",
  "/countdown.webmanifest",
  "/vi/countdown.html",
  "/countdown.html",
  "/lunar-new-year-countdown.html",
  "/new-year-countdown.html",
  "/tools.html",
  "/about.html",
  "/privacy.html",
  "/terms.html",
  "/404.html",
  "/css/site.css?v=28",
  "/llms.txt",
  "/js/hint.js?v=28",
  "/js/capture.js?v=28",
  "/js/pwa.js?v=28",
  "/js/share.js?v=28",
  "/js/countdown.js?v=28",
  "/js/white-screen.js?v=28",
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
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" })))).then(() => self.skipWaiting()));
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
    const cached = await cache.match(request) || await cache.match("/");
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

// A tap on a reminder opens the day counter.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window" }).then((list) => {
    const open = list.find((client) => client.url.includes("/countdown.html"));
    return open ? open.focus() : self.clients.openWindow("/countdown.html");
  }));
});
