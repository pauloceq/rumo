// Rumo no celular: resumo do dia, folha de adicionar, puxar para atualizar.
// Só age em tela estreita; no PC nada muda.
(() => {
  'use strict';
  const mq = matchMedia('(max-width:760px)');
  const cel = () => mq.matches;
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const agoraHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  // ---------- resumo do dia (topo do Hoje)
  function resumo() {
    const H = hoje(), T = tarefas().filter(Boolean);
    const doDia = T.filter(t => t.d === H && t.st !== 2);
    const feitas = doDia.filter(t => t.st === 1).length;
    const atras = T.filter(t => !t.st && t.d && t.d < H && !t.esp).length;
    const hb = habitos().filter(h => habVale(h, H)), hbF = hb.filter(h => (h.log || []).includes(H)).length;
    const total = doDia.length + hb.length, ok = feitas + hbF, p = total ? Math.round(ok / total * 100) : 0;
    const hm = agoraHM();
    const prox = doDia.filter(t => !t.st && t.h && t.h >= hm).sort((a, b) => a.h.localeCompare(b.h))[0];
    const resto = doDia.filter(t => !t.st).length;
    const dt = new Date(H + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const nome = t => esc(String(t.t).replace(/^(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u, ''));
    const linha = prox ? `Próximo, <b>${prox.h}</b> · ${nome(prox)}`
      : resto ? `${resto} ${resto === 1 ? 'tarefa aberta' : 'tarefas abertas'} hoje` : total && ok === total ? 'Dia concluído. Bom trabalho.' : hb.length - hbF ? `Sem tarefas abertas · ${hb.length - hbF} ${hb.length - hbF === 1 ? 'hábito' : 'hábitos'} a marcar` : 'Nada marcado para hoje';
    return `<div class="cel-hero" role="group" aria-label="Resumo do dia">
      <div class="cel-anel" style="--p:${p}" aria-label="${ok} de ${total} feitos"><b>${total ? ok + '/' + total : '–'}</b></div>
      <div class="cel-hi"><div class="cel-d">${esc(dt.charAt(0).toUpperCase() + dt.slice(1))}</div><div class="cel-n">${linha}</div>
      <div class="cel-ch">${atras ? `<a class="r" href="#hoje" data-cel="atr">${atras} ${atras === 1 ? 'atrasada' : 'atrasadas'}</a>` : ''}${hb.length ? `<a class="${hbF === hb.length ? 'ok' : ''}" href="#habitos">Hábitos ${hbF}/${hb.length}</a>` : ''}<a href="#calendario">Agenda</a></div></div></div>`;
  }

  function depois() {
    const corpo = q('#main .corpo');
    if (!corpo) return;
    // no computador também: o que está em "Faça agora" não se repete logo abaixo
    if (!cel()) {
      const ag0 = new Set(qq('#main .agora .tk[data-tk]').map(e => e.dataset.tk));
      if (ag0.size) qq('#main .corpo > .tk[data-tk]').forEach(e => { if (ag0.has(e.dataset.tk)) e.classList.add('pc-dup'); });
      const g0 = q('#main .corpo > .grp.red');
      if (g0) { let n = g0.nextElementSibling, vis = 0; while (n && n.classList.contains('tk')) { if (!n.classList.contains('pc-dup')) vis++; n = n.nextElementSibling; } g0.classList.toggle('pc-vazio', !vis); }
      return;
    }
    if (S.rota === 'hoje' && !corpo.querySelector('.cel-hero')) corpo.insertAdjacentHTML('afterbegin', resumo());
    // o que já está em "Faça agora" não se repete nas atrasadas
    const ag = new Set(qq('#main .agora .tk[data-tk]').map(e => e.dataset.tk));
    if (ag.size) qq('#main .corpo > .tk[data-tk]').forEach(e => { if (ag.has(e.dataset.tk)) e.classList.add('cel-dup'); });
    // cabeçalho de atrasadas sem nenhuma visível some
    const g = q('#main .corpo > .grp.red');
    if (g) { let n = g.nextElementSibling, vis = 0; while (n && n.classList.contains('tk')) { if (!n.classList.contains('cel-dup')) vis++; n = n.nextElementSibling; } g.classList.toggle('cel-vazio', !vis); }
    const ad = q('#main .corpo > .add:has(#qadd)');
    if (ad && !ad.querySelector('#celEnv')) { ad.insertAdjacentHTML('beforeend', '<button type="button" id="celEnv" aria-label="Adicionar tarefa" disabled>↑</button>'); }
    if (S.rota === 'hoje' && !LSg('rumo-dica-gesto') && !corpo.querySelector('.cel-dica') && corpo.querySelector('.tk')) {
      corpo.querySelector('.cel-hero')?.insertAdjacentHTML('afterend', '<div class="cel-dica" role="note"><span style="flex:1">Deslize a tarefa: → conclui, ← amanhã</span><button type="button" data-cel="dica" aria-label="Fechar dica">×</button></div>');
    }
    if (document.body.classList.contains('compondo') && !q('#qadd')) fecha();
  }
  const LSg = k => { try { return localStorage.getItem(k); } catch (_) { return '1'; } };
  const orig = window.desenha;
  if (typeof orig === 'function') window.desenha = function () { const r = orig.apply(this, arguments); try { depois(); } catch (e) { console.warn(e); } return r; };

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cel="atr"]');
    if (a) { e.preventDefault(); e.stopPropagation(); const g = qq('#main .grp.red')[0] || q('#main .agora'); g?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    const x = e.target.closest('[data-cel="dica"]');
    if (x) { e.stopPropagation(); try { localStorage.setItem('rumo-dica-gesto', '1'); } catch (_) {} x.closest('.cel-dica')?.remove(); }
    const env = e.target.closest('#celEnv');
    if (env) { e.stopPropagation(); const i = q('#qadd'); if (i && i.value.trim()) { i.focus(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } }
  }, true);

  // ---------- folha de adicionar
  const at = document.createElement('div');
  at.id = 'celAt';
  at.innerHTML = [['hoje', 'Hoje'], ['amanhã', 'Amanhã'], ['sexta', 'Sexta'], ['!!', 'Prioridade'], ['9h', '9h'], ['14h', '14h']].map(([v, n]) => `<button type="button" data-v="${v}">${n}</button>`).join('');
  document.body.appendChild(at);
  const folha = document.createElement('div'); folha.id = 'celFolha'; document.body.appendChild(folha);
  folha.addEventListener('pointerdown', e => e.preventDefault());
  document.addEventListener('keydown', e => { if (e.target.id === 'qadd' && e.key === 'Enter') setTimeout(() => { const b = q('#celEnv'), i = q('#qadd'); if (b && i) b.disabled = !i.value.trim(); }, 60); });
  document.addEventListener('input', e => { if (e.target.id === 'qadd') { const b = q('#celEnv'); if (b) b.disabled = !e.target.value.trim(); } });
  document.addEventListener('pointerdown', e => { if (e.target.closest('#celEnv')) e.preventDefault(); }, true);
  at.addEventListener('pointerdown', e => e.preventDefault());
  at.addEventListener('click', e => {
    const b = e.target.closest('button'), i = q('#qadd');
    if (!b || !i) return;
    i.value = (i.value.trim() + ' ' + b.dataset.v).trim() + ' ';
    i.dispatchEvent(new Event('input', { bubbles: true }));
    i.focus();
  });
  const abre = () => { if (cel()) document.body.classList.add('compondo'); };
  const fecha = () => document.body.classList.remove('compondo');
  // o botão "Nova" e a caixa abrem a folha antes do foco
  document.addEventListener('click', e => { if (e.target.closest('[data-act="rapido"]')) abre(); }, true);
  document.addEventListener('focusin', e => { if (e.target.id === 'qadd') abre(); });
  document.addEventListener('focusout', e => {
    if (e.target.id !== 'qadd') return;
    setTimeout(() => { if (document.activeElement?.id !== 'qadd') fecha(); }, 120);
  });
  document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('compondo')) return;
    if (e.target.closest('.corpo>.add,#qchips,#celAt,#celFolha')) return;
    q('#qadd')?.blur(); fecha();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('compondo')) { q('#qadd')?.blur(); fecha(); } });
  // teclado aberto (para esconder a barra de baixo)
  if (window.visualViewport) visualViewport.addEventListener('resize', () => document.body.classList.toggle('tecl', cel() && visualViewport.height < innerHeight * 0.75));

  // ---------- puxar para atualizar
  const pl = document.createElement('div');
  pl.id = 'celPull'; pl.textContent = '↻'; pl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pl);
  let y0 = null, dy = 0;
  const topo = () => (document.scrollingElement?.scrollTop || 0) <= 0 && ((q('#main')?.scrollTop || 0) <= 0);
  addEventListener('touchstart', e => { y0 = cel() && topo() && !document.body.classList.contains('compondo') && !e.target.closest('#det,#nav,.modal,dialog') ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); pl.style.transform = `translateY(${Math.min(dy, 110) - 60}px)`; pl.style.rotate = dy * 2 + 'deg'; }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 == null) return; y0 = null;
    if (dy < 80) { pl.style.transform = ''; return; }
    pl.classList.add('gira');
    try { navigator.vibrate?.(10); } catch (_) {}
    try { await puxa(); desenha(); } catch (_) {}
    pl.classList.remove('gira'); pl.style.transform = ''; pl.style.rotate = '';
  });

  mq.addEventListener?.('change', () => desenha());
  try { desenha(); } catch (_) {}
})();
