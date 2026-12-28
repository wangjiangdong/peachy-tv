/* 桃气 TV · 轻量离线缓存 Service Worker（使用相对路径，兼容 GitHub Pages 子路径部署） */
const CACHE_NAME = 'peachy-tv-v3';
const SCOPE = self.registration.scope;
const scoped = (path) => new URL(path, SCOPE).href;

const APP_SHELL = [
  SCOPE,
  scoped('index.html'),
  scoped('manifest.webmanifest'),
  scoped('icons/icon.svg'),
  scoped('icons/icon-192.png'),
  scoped('icons/icon-512.png'),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          APP_SHELL.map((url) =>
            cache.add(url).catch(() => {
              // 单个资源缺失不应阻断整个安装流程
            }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：优先网络，离线时回退到缓存的应用外壳
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(scoped('index.html'), copy));
          return response;
        })
        .catch(() => caches.match(scoped('index.html')).then((cached) => cached || caches.match(SCOPE))),
    );
    return;
  }

  // 静态资源与示例视频：缓存优先，同时后台更新；首次播放的视频会被缓存以供离线观看
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
