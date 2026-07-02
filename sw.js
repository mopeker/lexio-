/*
  Lexio Service Worker
  ---------------------
  Ne yapar: uygulamanın temel dosyalarını (HTML, manifest, ikonlar) tarayıcının
  kendi önbelleğine kopyalar. İnternet olmasa bile bu dosyalar buradan verilir,
  böylece uygulama açılır ve çalışır. localStorage'daki kelime/ilerleme verisi
  zaten cihazda olduğu için o kısım çevrimdışıyken de sorunsuz çalışıyor.

  CACHE_NAME'i her önemli güncellemede değiştir (v1 -> v2 gibi). Böylece eski
  önbellek silinip yenisi kurulur; yoksa kullanıcı eski bir sürümde takılı kalabilir.
*/
const CACHE_NAME = "lexio-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return; // sadece okuma isteklerini önbellekle

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached; // önbellekte varsa direkt ondan ver, internete hiç gitme

      return fetch(req)
        .then((res) => {
          // aynı siteden gelen başarılı yanıtları da önbelleğe ekle (ör. font dosyaları)
          if (res && res.ok && new URL(req.url).origin === self.location.origin) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => {
          // ne önbellekte var ne internet var: sayfa isteğiyse ana sayfayı göster
          if (req.mode === "navigate") return caches.match("./index.html");
        });
    })
  );
});
