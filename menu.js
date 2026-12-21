// Rumo: menu "⋯" das listas, no estilo do TickTick.
// Visualização, Contexto, Mostrar detalhes, Esconder concluídas, Mostrar subtarefas,
// Agrupar e ordenar, Selecionar, Compartilhar e Configurações.
(() => {
  'use strict';
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = (k, d) => { try { const v = localStorage.getItem('rumo-m-' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem('rumo-m-' + k, JSON.stringify(v)); } catch (_) {} };
  const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    vis: ic('<rect x="4" y="4" width="16" height="5" rx="2"/><rect x="4" y="11" width="16" height="4" rx="2"/><rect x="4" y="17" width="16" height="3" rx="1.5"/>'),
    ctx: ic('<path d="M5 4h11a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5z"/><path d="M11 11v4"/><circle cx="11" cy="18" r="2"/><circle cx="6" cy="16" r="1.5"/>'),
    det: ic('<path d="M9 6h11M9 12h11M9 18h8"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
    feit: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12 2.5 2.5 5-5"/>'),
    sub: ic('<rect x="4" y="4" width="14" height="14" rx="3"/><path d="M8 9h6M8 13h4"/><circle cx="17.5" cy="17.5" r="3"/>'),
    opc: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2.5 20.2 7v10L12 21.5 3.8 17V7z"/>'),
    ord: ic('<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>'),
    sel: ic('<path d="m4 6 1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/>'),
    comp: ic('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
    mais: ic('<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'),
    seta: ic('<path d="m9 6 6 6-6 6"/>'),
    volta: ic('<path d="m15 6-6 6 6 6"/>'),
    ok: ic('<path d="m5 12 4.5 4.5L19 7"/>'),
  };

  const css = document.createElement('style');
  css.textContent = `
  .mm-bt{width:40px;height:40px;border-radius:12px;display:inline-grid;place-items:center;color:var(--tx2);background:none;border:0;flex:none}
  .mm-bt:hover{background:var(--bg2)}
  #mmV{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.25)}
  #mm{position:fixed;z-index:81;top:calc(56px + env(safe-area-inset-top));right:12px;width:min(340px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;background:var(--card,var(--bg));color:var(--tx);border:1px solid var(--ln);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.3);padding:8px 0}
  #mm .it{display:flex;align-items:center;gap:16px;width:100%;min-height:52px;padding:8px 20px;border:0;background:none;color:inherit;font:inherit;font-size:16px;text-align:left}
  #mm .it:active,#mm .it:hover{background:var(--bg2)}
  #mm .it svg{flex:none;color:var(--tx2)}
  #mm .it span{flex:1}
  #mm .it .v{flex:none;color:var(--ac);font-size:14px}
  #mm hr{border:0;border-top:1px solid var(--ln);margin:6px 20px}
  #mm .ti{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 8px;font-weight:650;font-size:15px}
  #mm .ti button{width:40px;height:40px;border:0;background:none;color:inherit;border-radius:10px;display:grid;place-items:center}
  #mm .sec{padding:10px 20px 2px;font-size:12.5px;font-weight:600;color:var(--tx3);text-transform:uppercase;letter-spacing:.04em}
  #mm .it .chk{width:22px;height:22px;flex:none;color:var(--ac);display:grid;place-items:center}
  .tk .mm-x{grid-column:2/-1;font-size:13px;color:var(--tx2);margin:2px 0 0;line-height:1.4;white-space:pre-line;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
  .tk .mm-s{margin:4px 0 0;padding:0;list-style:none;font-size:13.5px;color:var(--tx2)}
  .tk .mm-s li{display:flex;gap:8px;align-items:center;padding:2px 0}
  .tk .mm-s li i{width:14px;height:14px;border:1.5px solid var(--tx3);border-radius:4px;flex:none}
  .tk .mm-s li.f{text-decoration:line-through;color:var(--tx3)}
  .tk .mm-s li.f i{background:var(--tx3)}
  .mm-esc{display:none!important}
  body.mm-sel .tk{cursor:pointer}
  body.mm-sel .tk .ck{border-radius:50%!important}
  body.mm-sel .tk.mm-on{background:color-mix(in srgb,var(--ac) 14%,transparent)}
  body.mm-sel .tk.mm-on .ck{background:var(--ac);border-color:var(--ac)}
  #mmBar{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:70;display:flex;gap:6px;align-items:center;padding:8px;border-radius:18px;background:var(--card,var(--bg));border:1px solid var(--ln);box-shadow:0 10px 40px rgba(0,0,0,.25);overflow-x:auto}
  #mmBar b{padding:0 8px;font-size:14px;white-space:nowrap}
  #mmBar button{flex:none;min-height:42px;padding:0 12px;border-radius:12px;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);font:inherit;font-size:14px}
  #mmBar button.r{color:var(--red)}
  @media (min-width:761px){#mmBar{left:50%;right:auto;transform:translateX(-50%);max-width:720px}}
  body.mm-sel #tab{display:none!important}`;
  document.head.appendChild(css);

  // ---------- menu
  let painel = 'raiz';
  const fecha = () => { q('#mm')?.remove(); q('#mmV')?.remove(); painel = 'raiz'; };
  const item = (act, icone, nome, extra = '') => `<button class="it" data-mm="${act}">${icone}<span>${nome}</span>${extra}</button>`;
  const marca = on => on ? `<span class="chk">${IC.ok}</span>` : '<span class="chk"></span>';
  const ctxs = () => [...new Set(tarefas().filter(t => t && !t.st).flatMap(t => (t.tags || []).filter(g => g.startsWith('@'))))].sort();
  const titulo = (t) => `<div class="ti"><button data-mm="raiz" aria-label="Voltar">${IC.volta}</button>${t}</div>`;
  function monta() {
    const m = q('#mm'); if (!m) return;
    if (painel === 'raiz') {
      m.innerHTML = item('p-vis', IC.vis, 'Visualização', IC.seta)
        + item('p-ctx', IC.ctx, 'Contexto', S.ctxF ? `<span class="v">${esc(S.ctxF)}</span>` : IC.seta)
        + item('det', IC.det, get('det', false) ? 'Esconder detalhes' : 'Mostrar detalhes')
        + item('feitas', IC.feit, get('escFeitas', false) ? 'Mostrar concluídas' : 'Esconder concluídas')
        + item('sub', IC.sub, get('sub', false) ? 'Esconder subtarefas' : 'Mostrar subtarefas')
        + item('opc', IC.opc, 'Opções de visualização')
        + '<hr>'
        + item('p-ord', IC.ord, 'Agrupar e ordenar', IC.seta)
        + item('sel', IC.sel, 'Selecionar')
        + item('comp', IC.comp, 'Compartilhar');
    } else if (painel === 'p-vis') {
      const md = LS.get('calModo', 'mes'), r = S.rota;
      const op = [['lista', 'Lista', !String(r).startsWith('calendario')], ['mes', 'Calendário do mês', r === 'calendario' && md === 'mes'], ['semana', 'Semana', r === 'calendario' && md === 'semana'], ['dia', 'Linha do dia', r === 'calendario' && md === 'dia']];
      m.innerHTML = titulo('Visualização') + op.map(([k, n, on]) => `<button class="it" data-mm="vis" data-k="${k}">${marca(on)}<span>${n}</span></button>`).join('');
    } else if (painel === 'p-ctx') {
      const cs = ctxs();
      m.innerHTML = titulo('Contexto') + ['', ...cs].map(c => `<button class="it" data-mm="ctx" data-c="${esc(c)}">${marca((S.ctxF || '') === c)}<span>${c ? esc(c) : 'Todos'}</span></button>`).join('')
        + (cs.length ? '' : '<p style="padding:4px 20px 12px;color:var(--tx3);font-size:14px;margin:0">Use etiquetas com @ nas tarefas (ex. @rua, @computador, @telefone) para filtrar por contexto.</p>');
    } else if (painel === 'p-ord') {
      const o = LS.get('ord', 'auto'), g = get('agrupa', 'auto');
      m.innerHTML = titulo('Agrupar e ordenar')
        + '<div class="sec">Agrupar por</div>' + [['auto', 'Data'], ['lista', 'Lista'], ['pri', 'Prioridade'], ['nada', 'Não agrupar']].map(([k, n]) => `<button class="it" data-mm="agr" data-k="${k}">${marca(g === k)}<span>${n}</span></button>`).join('')
        + '<div class="sec">Ordenar por</div>' + ORD.map(([k, n]) => `<button class="it" data-mm="ord" data-k="${k}">${marca(o === k)}<span>${n}</span></button>`).join('');
    }
  }
  function abre() {
    fecha();
    const v = document.createElement('div'); v.id = 'mmV'; v.addEventListener('click', fecha);
    const m = document.createElement('div'); m.id = 'mm'; m.setAttribute('role', 'menu');
    document.body.append(v, m); monta();
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-mm]'); if (!b) return;
      const a = b.dataset.mm;
      if (a === 'raiz' || a.startsWith('p-')) { painel = a; monta(); return; }
      if (a === 'det' || a === 'sub') { put(a, !get(a, false)); fecha(); desenha(); return; }
      if (a === 'feitas') { put('escFeitas', !get('escFeitas', false)); fecha(); desenha(); return; }
      if (a === 'opc') { fecha(); location.hash = 'config'; return; }
      if (a === 'comp') { fecha(); compartilha(); return; }
      if (a === 'sel') { fecha(); entraSel(); return; }
      if (a === 'ctx') { S.ctxF = b.dataset.c || ''; fecha(); desenha(); return; }
      if (a === 'ord') { LS.set('ord', b.dataset.k); fecha(); desenha(); return; }
      if (a === 'agr') { put('agrupa', b.dataset.k); fecha(); desenha(); return; }
      if (a === 'vis') { const k = b.dataset.k; fecha(); if (k === 'lista') { location.hash = 'hoje'; } else { LS.set('calModo', k); if (S.rota === 'calendario') desenha(); else location.hash = 'calendario'; } return; }
    });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (q('#mm')) fecha(); else if (document.body.classList.contains('mm-sel')) saiSel(); } });

  // ---------- compartilhar a lista que está na tela
  async function compartilha() {
    const tit = (q('#main .topo h1')?.textContent || 'Rumo').trim();
    const linhas = qq('#main .corpo .tk[data-tk]').filter(e => e.offsetParent && !e.classList.contains('cel-dup')).map(e => {
      const t = tk(e.dataset.tk); if (!t) return null;
      return `${t.st ? '☑' : '☐'} ${t.t}${t.h ? ' · ' + t.h : ''}`;
    }).filter(Boolean);
    const texto = `${tit}\n\n${linhas.join('\n') || 'Nada na lista.'}`;
    try { if (navigator.share) { await navigator.share({ title: tit, text: texto }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(texto); toast('Lista copiada.'); } catch (_) { toast('Não deu para compartilhar.'); }
  }

  // ---------- selecionar várias
  const sel = new Set();
  function barra() {
    let b = q('#mmBar');
    if (!document.body.classList.contains('mm-sel')) { b?.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'mmBar'; document.body.appendChild(b); b.addEventListener('click', lote); }
    b.innerHTML = `<b>${sel.size} ${sel.size === 1 ? 'selecionada' : 'selecionadas'}</b><button data-l="tudo">Todas</button><button data-l="ok" ${sel.size ? '' : 'disabled'}>✓ Concluir</button><button data-l="hoje" ${sel.size ? '' : 'disabled'}>Hoje</button><button data-l="amanha" ${sel.size ? '' : 'disabled'}>Amanhã</button><button data-l="mover" ${sel.size ? '' : 'disabled'}>Mover</button><button data-l="apaga" class="r" ${sel.size ? '' : 'disabled'}>Apagar</button><button data-l="sai">Pronto</button>`;
  }
  function entraSel() { sel.clear(); document.body.classList.add('mm-sel'); S.sel = null; desenha(); barra(); toast('Toque nas tarefas para selecionar.'); }
  function saiSel() { sel.clear(); document.body.classList.remove('mm-sel'); barra(); desenha(); }
  function marcaSel() { qq('#main .tk[data-tk]').forEach(e => e.classList.toggle('mm-on', sel.has(e.dataset.tk))); barra(); }
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('mm-sel')) return;
    const t = e.target.closest('#main .tk[data-tk]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const id = t.dataset.tk; sel.has(id) ? sel.delete(id) : sel.add(id); marcaSel();
  }, true);
  async function lote(e) {
    const b = e.target.closest('button[data-l]'); if (!b) return;
    const l = b.dataset.l, ids = [...sel];
    if (l === 'sai') return saiSel();
    if (l === 'tudo') { qq('#main .tk[data-tk]').filter(x => x.offsetParent).forEach(x => sel.add(x.dataset.tk)); return marcaSel(); }
    if (l === 'mover') {
      const L = listas();
      const div = document.createElement('div'); div.id = 'mmV';
      const m = document.createElement('div'); m.id = 'mm';
      m.innerHTML = `<div class="ti" style="padding-left:20px">Mover ${ids.length} para</div>` + [{ _id: '', nome: 'Caixa de entrada', emoji: '📥' }, ...L].map(x => `<button class="it" data-mv="${x._id}"><span>${esc((x.emoji ? x.emoji + ' ' : '') + x.nome)}</span></button>`).join('');
      const fim = () => { div.remove(); m.remove(); };
      div.addEventListener('click', fim);
      m.addEventListener('click', ev => { const x = ev.target.closest('[data-mv]'); if (!x) return; ids.forEach(id => muda(id, { l: x.dataset.mv })); fim(); toast(`${ids.length} movida(s).`); saiSel(); });
      document.body.append(div, m); return;
    }
    if (l === 'apaga' && !confirm(`Apagar ${ids.length} ${ids.length === 1 ? 'tarefa' : 'tarefas'}?`)) return;
    const H = hoje();
    for (const id of ids) {
      if (l === 'ok') { const t = tk(id); if (t && !t.st) conclui(id); }
      else if (l === 'hoje') muda(id, { d: H });
      else if (l === 'amanha') muda(id, { d: soma(H, 1) });
      else if (l === 'apaga') apaga(id);
    }
    toast({ ok: 'Concluídas', hoje: 'Passadas para hoje', amanha: 'Passadas para amanhã', apaga: 'Apagadas' }[l] + ` (${ids.length}).`);
    saiSel();
  }

  // ---------- depois de desenhar: botão ⋯ e opções aplicadas
  function grupoDe(t) {
    const g = get('agrupa', 'auto');
    if (g === 'lista') { const l = lista(t.l); return l ? (l.emoji ? l.emoji + ' ' : '') + l.nome : 'Caixa de entrada'; }
    if (g === 'pri') return ['Sem prioridade', 'Baixa', 'Média', 'Alta'][+t.pri || 0];
    return null;
  }
  function depois() {
    const ord = q('#ordSel');
    if (ord && !q('#main .mm-bt')) {
      ord.style.display = 'none';
      ord.insertAdjacentHTML('afterend', `<button class="mm-bt" data-mmabre aria-label="Mais opções">${IC.mais}</button>`);
    }
    const corpo = q('#main .corpo'); if (!corpo || !ord) return;
    // contexto em toda a lista
    if (S.ctxF) qq('#main .corpo .tk[data-tk]').forEach(e => { const t = tk(e.dataset.tk); if (t && !(t.tags || []).includes(S.ctxF)) e.classList.add('mm-esc'); });
    // esconder concluídas
    if (get('escFeitas', false)) {
      qq('#main .corpo .tk.feito').forEach(e => e.classList.add('mm-esc'));
      qq('#main .corpo > .grp').forEach(g => { if (/^Conclu/.test(g.textContent.trim())) g.classList.add('mm-esc'); });
      qq('#main .corpo .fe-bx').forEach(g => g.classList.add('mm-esc'));
    }
    // detalhes e subtarefas
    const det = get('det', false), sub = get('sub', false);
    if (det || sub) qq('#main .corpo .tk[data-tk]').forEach(e => {
      const t = tk(e.dataset.tk); if (!t || e.querySelector('.mm-x,.mm-s')) return;
      const tx = e.querySelector('.tx') || e;
      if (det && t.n) tx.insertAdjacentHTML('beforeend', `<div class="mm-x">${esc(String(t.n).trim().slice(0, 300))}</div>`);
      if (sub && (t.sub || []).length) tx.insertAdjacentHTML('beforeend', `<ul class="mm-s">${t.sub.map(s => `<li class="${s.f ? 'f' : ''}"><i></i>${esc(s.t)}</li>`).join('')}</ul>`);
    });
    // agrupar por lista ou prioridade (fora do "Hoje", que já agrupa por dia)
    const g = get('agrupa', 'auto');
    if (g !== 'auto' && S.rota !== 'hoje') {
      const rows = qq('#main .corpo > .tk[data-tk]').filter(e => !e.classList.contains('feito'));
      if (rows.length) {
        qq('#main .corpo > .grp').forEach(x => { if (!/^Conclu/.test(x.textContent.trim())) x.classList.add('mm-esc'); });
        const G = new Map();
        rows.forEach(e => { const t = tk(e.dataset.tk); const k = g === 'nada' ? '' : (grupoDe(t) || ''); if (!G.has(k)) G.set(k, []); G.get(k).push(e); });
        const mk = document.createComment('grupos'); rows[0].before(mk);
        const ord2 = g === 'pri' ? [...G.keys()].sort((a, b) => ['Alta', 'Média', 'Baixa', 'Sem prioridade'].indexOf(a) - ['Alta', 'Média', 'Baixa', 'Sem prioridade'].indexOf(b)) : [...G.keys()].sort((a, b) => a === 'Caixa de entrada' ? -1 : b === 'Caixa de entrada' ? 1 : a.localeCompare(b, 'pt'));
        const frag = document.createDocumentFragment();
        ord2.forEach(k => { if (k) { const h = document.createElement('div'); h.className = 'grp'; h.textContent = k; frag.appendChild(h); } G.get(k).forEach(e => frag.appendChild(e)); });
        mk.replaceWith(frag);
      }
    }
    if (document.body.classList.contains('mm-sel')) marcaSel();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mmabre]')) { e.preventDefault(); abre(); } });
  const orig = window.desenha;
  if (typeof orig === 'function') window.desenha = function () { const r = orig.apply(this, arguments); try { depois(); } catch (er) { console.warn('menu', er); } return r; };
  addEventListener('hashchange', () => { if (document.body.classList.contains('mm-sel')) saiSel(); });
  try { desenha(); } catch (_) {}
})();
