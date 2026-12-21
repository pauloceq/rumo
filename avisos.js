// Rumo: avisos como no TickTick.
// 1) "Adiar" na notificação abre aqui a escolha de quanto adiar.
// 2) Concluiu ou apagou no app: a notificação some do celular.
(() => {
  'use strict';
  const FNx = typeof FN === 'string' ? FN : 'https://oggbfkdmbuwadoafnncd.supabase.co/functions/v1/rumo-push';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = document.createElement('style');
  css.textContent = `
  #adiarFolha{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center;background:rgba(15,23,42,.45)}
  #adiarFolha .f{width:100%;max-width:440px;background:var(--card,var(--bg,#fff));color:var(--tx,#111);border-radius:22px 22px 0 0;padding:10px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25)}
  @media (min-width:761px){#adiarFolha{align-items:center}#adiarFolha .f{border-radius:22px}}
  #adiarFolha .pu{width:36px;height:4px;border-radius:2px;background:var(--bg3,#ddd);margin:0 auto 12px}
  #adiarFolha h3{margin:0 0 2px;font-size:17px}
  #adiarFolha p{margin:0 0 14px;color:var(--tx2,#666);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #adiarFolha .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #adiarFolha button{min-height:48px;border-radius:14px;border:1px solid var(--ln,#e5e7eb);background:var(--bg2,#f4f6fa);color:inherit;font:inherit;font-size:15px;font-weight:500}
  #adiarFolha button.pri{background:var(--ac,#4772fa);color:#fff;border-color:transparent}
  #adiarFolha .lin{display:flex;gap:8px;margin-top:8px}#adiarFolha .lin>*{flex:1}
  #adiarFolha input{min-height:48px;border-radius:14px;border:1px solid var(--ln,#e5e7eb);background:var(--bg2,#f4f6fa);color:inherit;font:inherit;font-size:16px;padding:0 12px}`;
  document.head.appendChild(css);

  const aviso = m => { try { toast(m); } catch (_) { alert(m); } };
  async function manda(corpo) {
    const r = await fetch(FNx, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'falhou');
  }
  const hm = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  function folha(id, token, nome) {
    const div = document.createElement('div');
    div.id = 'adiarFolha';
    div.innerHTML = `<div class="f" role="dialog" aria-label="Adiar aviso"><div class="pu"></div><h3>Adiar</h3><p>${esc(nome || 'Aviso')}</p>
      <div class="g"><button data-m="15">15 minutos</button><button data-m="30">30 minutos</button><button data-m="60">1 hora</button><button data-m="180">3 horas</button>
      <button data-m="hoje-noite">Hoje à noite</button><button data-m="amanha">Amanhã, 9h</button></div>
      <div class="lin"><input type="time" aria-label="Escolher a hora" value="${hm(new Date(Date.now() + 36e5))}"><button data-m="hora">Nesta hora</button></div>
      <div class="lin"><button class="pri" data-m="feito">✓ Concluir</button><button data-m="x">Cancelar</button></div></div>`;
    document.body.appendChild(div);
    const fecha = () => div.remove();
    div.addEventListener('click', async e => {
      if (e.target === div) return fecha();
      const b = e.target.closest('button'); if (!b) return;
      const m = b.dataset.m;
      if (m === 'x') return fecha();
      const agora = new Date(); let quando = null;
      if (/^\d+$/.test(m)) quando = new Date(agora.getTime() + +m * 6e4);
      else if (m === 'hoje-noite') { quando = new Date(agora); quando.setHours(20, 0, 0, 0); if (quando <= agora) quando = new Date(agora.getTime() + 36e5); }
      else if (m === 'amanha') { quando = new Date(agora); quando.setDate(quando.getDate() + 1); quando.setHours(9, 0, 0, 0); }
      else if (m === 'hora') { const v = div.querySelector('input').value; if (!v) return; quando = new Date(agora); quando.setHours(+v.slice(0, 2), +v.slice(3), 0, 0); if (quando <= agora) quando.setDate(quando.getDate() + 1); }
      div.querySelectorAll('button').forEach(x => x.disabled = true);
      try {
        if (m === 'feito') { await manda({ acao: 'feito', id, token }); aviso('Concluída.'); try { await puxa(); desenha(); } catch (_) {} }
        else { await manda({ acao: 'adiar', id, token, min: Math.max(1, Math.round((quando - agora) / 6e4)) }); const dia = quando.toDateString() === agora.toDateString() ? '' : 'amanhã '; aviso(`Vou avisar de novo ${dia}às ${hm(quando)}.`); }
        fecha();
      } catch (er) { aviso('Não deu: ' + (er.message || er)); div.querySelectorAll('button').forEach(x => x.disabled = false); }
    });
  }

  const q = new URLSearchParams(location.search);
  if (q.get('adiar')) {
    const id = q.get('adiar'), k = q.get('k'), n = q.get('n');
    history.replaceState(null, '', location.pathname + location.hash);
    setTimeout(() => folha(id, k, n), 300);
  }

  // concluiu ou apagou no app: tira a notificação do celular
  async function limpa() {
    try {
      if (!('serviceWorker' in navigator)) return;
      const r = await navigator.serviceWorker.getRegistration(); if (!r) return;
      const ns = await r.getNotifications();
      const H = hoje();
      for (const n of ns) {
        const t = n.tag || '', x = S.it.get(t.slice(2).split('@')[0]);
        if (t.startsWith('t-') && (!x || x.apagado || x.data.st || (x.data.d && x.data.d > H))) n.close();
        if (t.startsWith('h-') && (!x || x.apagado || (x.data.log || []).includes(H))) n.close();
      }
    } catch (_) {}
  }
  // uma vez só: tarefas que vieram com "na hora" automático passam a usar o padrão (avisar antes e na hora)
  let migrou = false;
  function migra() {
    try {
      if (migrou || !S.user || !tarefas().length) return;
      migrou = true;
      const c = cfg();
      if (c.migLemb) return;
      let n = 0;
      for (const t of tarefas()) if (t && !t.st && t.lemb === '0') { muda(t._id, { lemb: '' }); n++; }
      salva('cfg', 'cfg', { ...c, migLemb: 1 });
      if (n) setTimeout(() => { try { revisaAvisos(); } catch (_) {} }, 500);
    } catch (e) { console.warn('migra', e); }
  }
  const orig = window.desenha;
  if (typeof orig === 'function') window.desenha = function () { const r = orig.apply(this, arguments); setTimeout(limpa, 0); setTimeout(migra, 1500); return r; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) limpa(); });
  // a notificação concluiu algo: atualiza a tela
  navigator.serviceWorker?.addEventListener('message', e => { const h = e.data && e.data.ir; if (typeof h === 'string' && /^#[\w-]*$/.test(h) && location.hash !== h) location.hash = h; });
  navigator.serviceWorker?.addEventListener('message', async e => { if (e.data === 'atualiza') { try { await puxa(); desenha(); } catch (_) {} } });
  // Toda vez que o app abre: se o celular já deu permissão, garante que o servidor tem este aparelho.
  // (A inscrição do Android pode expirar ou sumir depois de reinstalar o app; aí os avisos param sem dar erro.)
  async function confere() {
    try {
      if (!S.user || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return;
      try { await sb.auth.getSession(); } catch (_) {}
      const k = await chaves(), reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription(), novo = false;
      if (sub && LS.get('push-pub', '') && LS.get('push-pub', '') !== k.pub) { await sub.unsubscribe(); sub = null; }
      if (!sub) { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(k.pub) }); novo = true; }
      try { (await caches.open('rumo-cfg')).put('./_pub', new Response(k.pub)); } catch (_) {}
      const ap = /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : /Windows/i.test(navigator.userAgent) ? 'Windows' : 'Outro';
      let j = sub.toJSON();
      const { data } = await sb.from('rumo_push').select('endpoint').eq('endpoint', j.endpoint).maybeSingle();
      // Só refaz a inscrição quando o servidor registrou que o Google recusou ESTE endereço (410/404).
      // Nunca por "não achei a linha": logo depois de abrir, a sessão pode ainda não estar pronta e a busca volta vazia.
      if (!data && !novo) {
        let morto = false;
        try { const { data: v } = await sb.from('rumo_vapid').select('cfg').maybeSingle(); const pe = v?.cfg?.pushErro; morto = !!(pe && pe.ep && j.endpoint.startsWith(pe.ep)); } catch (_) {}
        if (morto) { try { await sub.unsubscribe(); } catch (_) {} sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(k.pub) }); j = sub.toJSON(); novo = true; }
      }
      try { (await caches.open('rumo-cfg')).put('./_ep', new Response(j.endpoint)); } catch (_) {}
      if (!data || novo) {
        const hm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        const { error } = await sb.from('rumo_push').upsert({ endpoint: j.endpoint, sub: j, aparelho: ap + ' · ' + hm + ' · ' + (data ? 'renovado' : novo ? 'novo' : 'recadastrado') }, { onConflict: 'endpoint' });
        if (error) throw error;
        LS.set('push-ok', true); LS.set('push-pub', k.pub); try { (await caches.open('rumo-cfg')).put('./_pub', new Response(k.pub)); } catch (_) {}
        try { await salvaCfgServ(); } catch (_) {}
        S.av = {}; LS.set('av', {}); revisaAvisos();
        console.log('Rumo: aparelho registrado de novo para avisos');
      }
    } catch (e) { console.warn('confere avisos', e); }
  }
  setTimeout(confere, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) confere(); });
  window.RUMO_confere = confere;
  setInterval(() => { if (!document.hidden) confere(); }, 6e5);
  // aviso na tela quando este aparelho não pode receber
  function faixa() {
    try {
      const c = document.querySelector('#main .corpo'); if (!c || S.rota !== 'hoje' || c.querySelector('.av-off')) return;
      const p = 'Notification' in window ? Notification.permission : 'x';
      if (p === 'granted') return;
      // Tocar no aviso às vezes abre o Rumo numa aba do Chrome, e não no app instalado. Ali o Chrome diz "permissão não pedida",
      // mesmo com os avisos chegando no app. Fora do app instalado, só alerta se nenhum aparelho recebe avisos.
      const instalado = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
      if (!instalado) { if (faixa.ok === undefined) { faixa.ok = null; Promise.resolve(sb.from('rumo_push').select('endpoint', { count: 'exact', head: true })).then(({ count }) => { faixa.ok = (count || 0) > 0; if (!faixa.ok) faixa(); }).catch(() => { faixa.ok = undefined; }); } if (faixa.ok !== false) return; }
      if (c.querySelector('.av-off')) return;
      c.insertAdjacentHTML('afterbegin', `<div class="av-off" style="display:flex;gap:10px;align-items:center;padding:12px 14px;margin:0 0 10px;border-radius:14px;background:color-mix(in srgb,var(--red) 14%,var(--bg));font-size:14px"><span style="flex:1">${p === 'denied' ? '🔕 Avisos <b>bloqueados</b> no navegador. Libere em Chrome › ⋮ › Configurações › Notificações.' : p === 'x' ? '🔕 Este navegador não recebe avisos. No iPhone, instale o Rumo na Tela de Início.' : '🔕 Este aparelho ainda não recebe os avisos do Rumo.'}</span>${p === 'default' ? '<button class="btn sm pri" data-act="ativaPush">Ativar</button>' : ''}</div>`);
    } catch (_) {}
  }
  // Diagnóstico dos avisos em etapas, na tela de Configurações
  async function diag() {
    const c = document.querySelector('#main .corpo > .card'); if (!c || S.rota !== 'config' || c.querySelector('#avDiag')) return;
    (c.querySelector(':scope > h2') || c).insertAdjacentHTML(c.querySelector(':scope > h2') ? 'afterend' : 'beforeend', '<div id="avDiag" class="av-diag" aria-live="polite"><p class="soft sm">Conferindo os avisos…</p></div>');
    const L = [], ok = (b, t, dica = '') => L.push(`<li class="${b === true ? 'ok' : b === false ? 'nao' : 'meio'}"><span>${b === true ? '✅' : b === false ? '⛔' : '⚪'}</span><span>${t}${dica ? `<small>${dica}</small>` : ''}</span></li>`);
    const perm = 'Notification' in window ? Notification.permission : 'x';
    ok(perm === 'granted' ? true : perm === 'denied' ? false : null, 'Permissão do navegador', perm === 'denied' ? 'Bloqueada: Chrome › ⋮ › Configurações › Notificações' : perm === 'default' ? 'Ainda não pedida: toque em Ativar' : perm === 'x' ? 'Este navegador não tem avisos' : '');
    let reg = null, sub = null, serv = null, erro = null;
    try { reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 3000))]); } catch (_) {}
    ok(!!reg, 'Serviço de fundo do app', reg ? '' : 'Feche e abra o app');
    try { sub = reg && await reg.pushManager.getSubscription(); } catch (_) {}
    ok(!!sub, 'Inscrição neste aparelho', sub ? '' : 'Toque em Ativar');
    try { if (sub) { const { data } = await sb.from('rumo_push').select('endpoint').eq('endpoint', sub.endpoint).maybeSingle(); serv = !!data; } const { data: v } = await sb.from('rumo_vapid').select('cfg').maybeSingle(); erro = v?.cfg?.pushErro || null; } catch (_) {}
    ok(sub ? serv : null, 'Servidor conhece este aparelho', sub && !serv ? 'Toque em Consertar' : '');
    if (erro) { const daqui = sub && sub.endpoint.startsWith(erro.ep); L.push(`<li class="meio"><span>ℹ️</span><span>Última recusa do Google: ${new Date(erro.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}<small>${daqui ? 'Foi este aparelho: toque em Consertar' : 'Foi outro aparelho ou uma instalação antiga'}</small></span></li>`); }
    const d = document.querySelector('#avDiag'); if (!d) return;
    const tudo = perm === 'granted' && reg && sub && serv;
    const est = tudo ? '<p class="av-est ok">✅ <b>Ativo:</b> este aparelho recebe os avisos.</p>' : perm === 'denied' ? '<p class="av-est nao">⛔ <b>Bloqueado</b> no navegador. Libere em Chrome › ⋮ › Configurações › Notificações.</p>' : perm === 'granted' ? '<p class="av-est meio">⚠️ <b>Precisa de ação:</b> toque em Consertar avisos.</p>' : '<p class="av-est meio">⚠️ <b>Desligado:</b> toque em Ativar avisos neste aparelho.</p>';
    { const p0 = c.querySelector(':scope > p'); if (p0 && !p0.closest('#avDiag')) p0.hidden = true; }
    d.innerHTML = est + `<ul>${L.join('')}</ul>${perm === 'granted' ? '<button class="btn sm" data-act="consertaAv">Consertar avisos</button>' : ''}`;
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest('[data-act="consertaAv"]')) return;
    e.stopPropagation();
    try { const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription(); if (s) { const { data } = await sb.from('rumo_push').select('endpoint').eq('endpoint', s.endpoint).maybeSingle(); if (!data) { await s.unsubscribe(); } } } catch (_) {}
    await confere(); toast('Avisos conferidos neste aparelho.'); document.querySelector('#avDiag')?.remove(); diag();
  }, true);
  const od2 = window.desenha;
  window.desenha = function () { const r = od2.apply(this, arguments); faixa(); setTimeout(diag, 0); return r; };
  window.RUMO_adiar = folha;
})();
