// Rumo: abre rápido (guarda a casca do app) e mostra os avisos que o servidor manda.
const V = 'rumo-v2';
const FN = 'https://oggbfkdmbuwadoafnncd.supabase.co/functions/v1/rumo-push';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './celular.css?v=1', './celular.js?v=1'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.endsWith('supabase.co')) return;
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
  } else if (/cdn\.jsdelivr\.net/.test(u.hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => { const c = x.clone(); caches.open(V).then(k => k.put(e.request, c)); return x; })));
  }
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Rumo', body: e.data && e.data.text() }; }
  const op = { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, renotify: true, data: { url: d.url || './', id: d.id, token: d.token }, vibrate: [200, 100, 200] };
  if (d.acoes) op.actions = [{ action: 'feito', title: '✓ Feito' }, { action: 'adiar', title: '⏰ Adiar 30 min' }];
  e.waitUntil(self.registration.showNotification(d.title || 'Rumo', op));
});
self.addEventListener('notificationclick', e => {
  const n = e.notification, d = n.data || {};
  n.close();
  if (e.action === 'feito' || e.action === 'adiar') {
    e.waitUntil(fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: e.action, id: d.id, token: d.token }) })
      .then(() => self.clients.matchAll({ type: 'window' })).then(cs => cs.forEach(c => c.postMessage('atualiza'))).catch(() => {}));
    return;
  }
  const alvo = new URL(d.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.navigate(alvo).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(alvo);
  }));
});
