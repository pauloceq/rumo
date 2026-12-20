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
  navigator.serviceWorker?.addEventListener('message', async e => { if (e.data === 'atualiza') { try { await puxa(); desenha(); } catch (_) {} } });
  window.RUMO_adiar = folha;
})();
