/* Gestão Renascer — service worker */
const VERSAO = 'v43';
const CACHE = 'gestao-renascer-' + VERSAO;
const BASE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './pdf-lib.min.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE.map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // a página: sempre tenta a versão nova primeiro (assim as atualizações chegam sozinhas)
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // arquivos do app e bibliotecas: usa o que tem guardado e atualiza por trás
  // index.html pedido direto também sempre vem da internet primeiro
  if (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith(fetch(req.url, { cache: 'no-store' }).catch(() => caches.match('./index.html')));
    return;
  }
  const estatico = url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net' || (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'));
  if (!estatico) return;
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
