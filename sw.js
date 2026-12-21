// Rumo: abre rápido (guarda a casca do app) e mostra os avisos que o servidor manda.
const V = 'rumo-v39';
const FN = 'https://oggbfkdmbuwadoafnncd.supabase.co/functions/v1/rumo-push';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './celular.css?v=3', './celular.js?v=7', './badge-96.png', './avisos.js?v=14', './menu.js?v=2', './cal.js?v=1', './abas.js?v=3', './ajustes.js?v=2','./rapido.js?v=7','./noite.js?v=3'];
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
// Avisos no estilo do TickTick: título é a tarefa, ficam até você agir, botões Concluir e Adiar.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Rumo', body: e.data && e.data.text() }; }
  const op = {
    body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png', tag: d.tag || undefined, renotify: true,
    requireInteraction: !!d.fixo, timestamp: d.ts || Date.now(), vibrate: [250, 120, 250],
    data: { url: d.url || './', id: d.id, token: d.token, tipo: d.tipo },
  };
  if (d.acoes) op.actions = [{ action: 'feito', title: '✓ Concluir' }, { action: 'adiar', title: '⏰ Adiar' }];
  e.waitUntil(self.registration.showNotification(d.title || 'Rumo', op));
});
const abre = alvo => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
  // Prefere a janela do app que já está aberta; só troca de tela se precisar (evita recarregar à toa).
  const meus = cs.filter(c => c.url.startsWith(self.registration.scope)).sort((a, b) => (b.focused - a.focused) || ((b.visibilityState === 'visible') - (a.visibilityState === 'visible')));
  const c = meus[0];
  if (c) {
    if (c.url !== alvo) {
      const a = new URL(alvo), u = new URL(c.url);
      if (a.pathname === u.pathname && a.search === u.search) c.postMessage({ ir: a.hash });
      else c.navigate(alvo).catch(() => c.postMessage({ ir: a.hash }));
    }
    return c.focus();
  }
  return self.clients.openWindow(alvo);
});
self.addEventListener('notificationclick', e => {
  const n = e.notification, d = n.data || {};
  n.close();
  if (e.action === 'feito') {
    e.waitUntil(fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'feito', id: d.id, token: d.token }) })
      .then(r => { if (!r.ok) throw 0; return self.clients.matchAll({ type: 'window' }); })
      .then(cs => cs.forEach(c => c.postMessage('atualiza')))
      .catch(() => self.registration.showNotification('Não deu para concluir', { body: 'Sem internet agora. Toque para abrir o Rumo.', badge: 'badge-96.png', icon: 'icon-192.png', tag: d.tag, data: { url: d.url } })));
    return;
  }
  if (e.action === 'adiar') {
    // igual ao TickTick: abre a escolha de quanto adiar
    const u = new URL('./', self.registration.scope);
    u.searchParams.set('adiar', d.id || ''); u.searchParams.set('k', d.token || ''); u.searchParams.set('n', n.title || '');
    u.hash = 'hoje';
    e.waitUntil(abre(u.href));
    return;
  }
  e.waitUntil(abre(new URL(d.url || './', self.registration.scope).href));
});

// O Chrome às vezes renova a inscrição de avisos sozinho; aqui o novo endereço vai para o servidor na hora.
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    let velho = e.oldSubscription && e.oldSubscription.endpoint;
    if (!velho) { const r = await (await caches.open('rumo-cfg')).match('./_ep'); if (r) velho = await r.text(); }
    let sub = e.newSubscription;
    if (!sub) {
      let key = e.oldSubscription && e.oldSubscription.options && e.oldSubscription.options.applicationServerKey;
      if (!key) { const r = await (await caches.open('rumo-cfg')).match('./_pub'); if (r) key = b64u(await r.text()); }
      if (!key) return;
      sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    try { (await caches.open('rumo-cfg')).put('./_ep', new Response(sub.endpoint)); } catch (_) {}
    if (velho) await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'troca', velho, sub: sub.toJSON() }) });
  })().catch(() => {}));
});
