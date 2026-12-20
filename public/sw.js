// OneSignal push + çevrimdışı önbellek için tek service worker.
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE = "bulgurlu-v6";
const MAX_CACHE_ENTRIES = 60;
const OFFLINE_URLS = ["/", "/manifest.webmanifest", "/icons/icon.svg", "/icons/logo-header.webp"];

async function cacheSinirla(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const silinecekAdet = keys.length - maxEntries;
  await Promise.all(keys.slice(0, silinecekAdet).map((k) => cache.delete(k)));
}

async function cacheEkle(req, res) {
  const cache = await caches.open(CACHE);
  await cache.put(req, res);
  await cacheSinirla(CACHE, MAX_CACHE_ENTRIES);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(OFFLINE_URLS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  // HTML sayfaları ve Next.js arayüz/kod istekleri: Network-First (önce ağ, internet yoksa önbellek)
  if (req.mode === "navigate" || url.pathname.startsWith("/_next/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const kopya = res.clone();
            cacheEkle(req, kopya);
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match("/") : undefined))
        )
    );
    return;
  }

  // Statik ikon ve font dosyaları: önbellek öncelikli
  const isStaticAsset =
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/app-icon.png" ||
    /\.(?:woff2?|ttf|otf|svg|png|ico)$/i.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const kopya = res.clone();
              cacheEkle(req, kopya);
            }
            return res;
          })
      )
    );
  }
});
