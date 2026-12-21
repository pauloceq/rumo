// Rumo: ajustes como no TickTick — série de cores, data e hora, gestos e padrões,
// som e vibração, bloqueio por PIN, ditado de várias tarefas e modelos de tarefa.
(() => {
  'use strict';
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];

  // ---------- série de cores
  const CORES = [['padrao', 'Padrão', '#3b66f5', '#6b8efe'], ['teal', 'Azul teal', '#0e8fa6', '#38bdd8'], ['turquesa', 'Turquesa', '#0f9f8f', '#2dd4bf'], ['junco', 'Junco', '#5f8a3c', '#93c56b'], ['amarelo', 'Amarelo', '#b97a0b', '#f2b43a'], ['rosa', 'Rosa Pêra', '#d14d72', '#f07a9b'], ['lilas', 'Lilás', '#7c5ce0', '#a78bfa'], ['perola', 'Pérola', '#5b6b82', '#9aa8bd'], ['pebble', 'Pebble', '#55595f', '#a1a5ab']];
  const escuroAgora = () => document.documentElement.classList.contains('escuro') || (!document.documentElement.classList.contains('claro') && matchMedia('(prefers-color-scheme: dark)').matches);
  function aplicaCor() {
    const c = CORES.find(x => x[0] === LS.get('cor', 'padrao')) || CORES[0], r = document.documentElement.style;
    if (c[0] === 'padrao') { r.removeProperty('--ac'); r.removeProperty('--ac2'); r.removeProperty('--blu'); }
    else { const v = escuroAgora() ? c[3] : c[2]; r.setProperty('--ac', v); r.setProperty('--blu', v); r.setProperty('--ac2', `color-mix(in srgb, ${v} ${escuroAgora() ? 22 : 13}%, var(--bg))`); }
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', escuroAgora() ? '#0f1117' : '#f8fafc');
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicaCor);
  const tOrig = window.tema;
  if (typeof tOrig === 'function') window.tema = function () { const r = tOrig.apply(this, arguments); aplicaCor(); return r; };
  aplicaCor();

  // ---------- data e hora: 12h e número da semana
  const h12 = () => LS.get('hora12', false);
  const conv = t => t.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (m, h, mi) => { h = +h; const s = h < 12 ? 'AM' : 'PM'; return `${h % 12 || 12}:${mi} ${s}`; });
  const semanaISO = iso => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - y) / 864e5 - 3 + (y.getDay() + 6) % 7) / 7); };
  function horas() {
    if (!h12()) return;
    qq('#main .tk .meta, #main .ev, #main .cv-tl .hr, #main .cel-n, #main .hora, #main .ev b, #snP .h').forEach(el => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) if (/\d:\d\d/.test(n.nodeValue) && !/[AP]M/.test(n.nodeValue)) n.nodeValue = conv(n.nodeValue);
    });
  }
  function semanas() {
    if (!LS.get('numSem', false) || S.rota !== 'calendario') return;
    const cel = qq('#main .cal .dia[data-d]');
    cel.forEach((c, i) => { if (i % 7 === 0 && !c.querySelector('.wk')) c.insertAdjacentHTML('afterbegin', `<span class="wk">S${semanaISO(c.dataset.d)}</span>`); });
    const st = q('#main .cv-strip button[data-d]'); const tit = q('#main .topo h1');
    if (st && tit && !tit.querySelector('.wk2')) tit.insertAdjacentHTML('beforeend', ` <span class="wk2">S${semanaISO(st.dataset.d)}</span>`);
  }

  // ---------- bloqueio com PIN (neste aparelho)
  const hash = async t => {
    const tx = 'rumo-pin:' + t;
    if (crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tx)))].map(b => b.toString(16).padStart(2, '0')).join('');
    let h = 2166136261; for (const c of tx) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16);
  };
  const temPin = () => !!LS.get('pinHash', '');
  let saiu = 0;
  function tranca() {
    if (!temPin() || q('#pinV')) return;
    const v = document.createElement('div'); v.id = 'pinV';
    v.innerHTML = `<div class="pin"><div class="pin-l">🔒</div><h2>Rumo bloqueado</h2><p>Digite seu PIN</p><div class="pin-d">${'<i></i>'.repeat(4)}</div><div class="pin-t">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-pin="${k}">${k}</button>`).join('')}</div><button class="pin-e" data-pin="esq">Esqueci o PIN</button></div>`;
    document.body.appendChild(v);
    let dig = '';
    const pinta = () => qq('#pinV .pin-d i').forEach((x, i) => x.classList.toggle('on', i < dig.length));
    v.addEventListener('click', async e => {
      const b = e.target.closest('[data-pin]'); if (!b) return;
      const k = b.dataset.pin;
      if (k === 'esq') { if (confirm('Para tirar o PIN você precisa sair da conta e entrar de novo com seu e-mail e senha. Sair agora?')) { LS.set('pinHash', ''); q('[data-act="sair"]') ? q('[data-act="sair"]').click() : (await sb.auth.signOut(), location.reload()); } return; }
      if (k === '⌫') dig = dig.slice(0, -1); else if (dig.length < 4) dig += k;
      pinta();
      if (dig.length === 4) {
        if ((await hash(dig)) === LS.get('pinHash', '')) { sessionStorage.setItem('rumo-pin-ok', '1'); v.remove(); }
        else { v.querySelector('.pin-d').classList.add('erro'); try { navigator.vibrate?.([60, 40, 60]); } catch (_) {} setTimeout(() => { dig = ''; pinta(); v.querySelector('.pin-d').classList.remove('erro'); }, 450); }
      }
    });
  }
  if (temPin() && !sessionStorage.getItem('rumo-pin-ok')) tranca();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saiu = Date.now();
    else if (temPin() && saiu && Date.now() - saiu > (+LS.get('pinMin', 5)) * 6e4) { sessionStorage.removeItem('rumo-pin-ok'); tranca(); }
  });
  async function definePin() {
    const a = prompt('Novo PIN de 4 números:'); if (a == null) return;
    if (!/^\d{4}$/.test(a)) return toast('O PIN precisa ter 4 números.');
    const b = prompt('Repita o PIN:'); if (b !== a) return toast('Os PINs não batem.');
    LS.set('pinHash', await hash(a)); sessionStorage.setItem('rumo-pin-ok', '1'); toast('PIN ligado neste aparelho.'); desenha();
  }

  // ---------- ditado com várias tarefas
  const divide = txt => {
    let t = String(txt || '').trim(); if (!t) return [];
    t = t.replace(/\s*(?:[.;]|\b(?:outra tarefa|próxima tarefa|nova tarefa)\b)\s*/gi, '\n');
    t = t.replace(/,?\s+(?:e\s+depois\s+|e\s+também\s+|depois\s+|em seguida\s+|também\s+|e\s+)(?=(?:ligar|mandar|enviar|comprar|pagar|levar|buscar|pegar|marcar|agendar|fazer|revisar|ver|verificar|responder|lembrar|falar|conversar|terminar|preparar|organizar|limpar|arrumar|estudar|ler|escrever|criar|atualizar|conferir|cobrar|reservar|tirar|trocar|consertar|lavar|passar|renovar|cancelar|confirmar|imprimir|assinar|entregar|retirar|devolver|ir)\b)/gi, '\n');
    return t.split('\n').map(x => x.trim().replace(/^(?:e|depois|também)\s+/i, '')).filter(x => x.length > 2);
  };
  const vOrig = window.voz;
  if (typeof vOrig === 'function') window.voz = function (b) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return vOrig.apply(this, arguments);
    const r = new R(); r.lang = 'pt-BR'; r.interimResults = true; r.continuous = true;
    let fim = '', pausa = null;
    b.style.color = 'var(--red)'; b.classList.add('ouvindo');
    const i = q('#qadd'); if (i) i.placeholder = 'Fale… pode dizer várias tarefas, uma depois da outra';
    r.onresult = e => { fim = [...e.results].map(x => x[0].transcript).join(' '); const i = q('#qadd'); if (i) { i.value = fim; try { chips(); } catch (_) {} } clearTimeout(pausa); pausa = setTimeout(() => { try { r.stop(); } catch (_) {} }, 2500); };
    r.onerror = () => { b.style.color = ''; b.classList.remove('ouvindo'); };
    r.onend = () => {
      b.style.color = ''; b.classList.remove('ouvindo');
      const L = divide(fim), i = q('#qadd');
      if (L.length >= 2 && i) {
        const dt = new DataTransfer(); dt.setData('text/plain', L.join('\n'));
        i.value = ''; i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      } else i?.focus();
    };
    r.start();
  };
  window.RUMO_divide = divide;

  // ---------- modelos de tarefa
  const modelos = () => todos('modelo').map(x => Object.assign({}, x.data, { _id: x.id })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  function salvaModelo(id) {
    const t = tk(id); if (!t) return;
    const nome = prompt('Nome do modelo:', String(t.t).replace(/^(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u, '')); if (!nome) return;
    salva('m' + uid(), 'modelo', { nome: nome.trim(), t: t.t, n: t.n || '', sub: (t.sub || []).map(s => ({ t: s.t, f: false })), l: t.l || '', pri: +t.pri || 0, tags: t.tags || [], h: t.h || '', est: t.est || '', lemb: t.lemb ?? '' });
    toast('Modelo salvo.');
  }
  function usaModelo(mid) {
    const m = S.it.get(mid)?.data; if (!m) return;
    const id = 't' + uid();
    salva(id, 'tarefa', { t: m.t, n: m.n || '', l: m.l || '', d: S.rota === 'calendario' && S.calD ? S.calD : hoje(), h: m.h || '', rep: '', pri: +m.pri || 0, tags: m.tags || [], sub: (m.sub || []).map(s => ({ t: s.t, f: false })), st: 0, cr: new Date().toISOString(), lemb: m.lemb ?? '', est: m.est || '' });
    document.body.classList.remove('compondo');
    S.sel = id; desenha(); toast('Tarefa criada do modelo.');
  }
  function escolheModelo() {
    const M = modelos();
    modal(`<h2>📋 Usar modelo</h2>${M.length ? `<div style="max-height:360px;overflow:auto">${M.map(m => `<button class="tk" data-mod="usa" data-id="${m._id}" style="width:100%;text-align:left;border:0;background:none;color:inherit;font:inherit"><span class="ck p${m.pri}"></span><div class="tx"><div class="tt">${E(m.nome)}</div><div class="meta">${(m.sub || []).length ? `<span>${m.sub.length} subtarefas</span>` : ''}${m.h ? `<span>${m.h}</span>` : ''}${m.l && lista(m.l) ? `<span>${E(lista(m.l).nome)}</span>` : ''}</div></div></button>`).join('')}</div>` : '<p style="color:var(--tx2)">Nenhum modelo ainda. Abra uma tarefa (com as subtarefas que quiser) e toque em <b>Salvar como modelo</b>.</p>'}<div class="lin" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="modalFecha">Fechar</button></div>`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mod]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.mod;
    document.querySelector('#mm')?.remove(); document.querySelector('#mmV')?.remove();
    if (a === 'salva') salvaModelo(S.sel);
    if (a === 'escolhe') escolheModelo();
    if (a === 'usa') { b.closest('.modal')?.remove(); usaModelo(b.dataset.id); }
    if (a === 'apaga' && confirm('Apagar este modelo?')) { const x = S.it.get(b.dataset.id); if (x) salva(b.dataset.id, 'modelo', x.data, true); desenha(); }
  }, true);
  window.RUMO_modelos = { escolheModelo, salvaModelo };

  // ---------- cartões de Configurações
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${k}"${String(v) === String(k) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  const GOPS = () => Object.entries(GESTO).map(([k, v]) => [k, v[0]]);
  function cartoes() {
    const L = listas();
    return `<div class="card aj-card" id="ajCores"><h2>🎨 Série de cores</h2><div class="aj-cores">${CORES.map(([k, n, c1, c2]) => `<button data-aj="cor" data-k="${k}" class="${LS.get('cor', 'padrao') === k ? 'on' : ''}" aria-label="${n}"><i style="background:linear-gradient(135deg,${c2},${c1})"></i><span>${n}</span></button>`).join('')}</div></div>
    <div class="card aj-card"><h2>🗓️ Data e hora</h2>
      <label class="aj-l"><span>Dia de início da semana</span>${sel('ajSem', [[0, 'Domingo'], [1, 'Segunda-feira'], [6, 'Sábado']], SEM0())}</label>
      <label class="aj-l"><span>Formato da hora</span>${sel('ajH12', [['0', '24 horas (14:30)'], ['1', '12 horas (2:30 PM)']], h12() ? '1' : '0')}</label>
      <label class="aj-l"><span>Mostrar números da semana (S)</span><input type="checkbox" id="ajNumS"${LS.get('numSem', false) ? ' checked' : ''}></label></div>
    <div class="card aj-card"><h2>👆 Gestos e padrões</h2>
      <label class="aj-l"><span>Deslizar para a direita →</span>${sel('ajGD', GOPS(), LS.get('gestoDir', 'feito'))}</label>
      <label class="aj-l"><span>← Deslizar para a esquerda</span>${sel('ajGE', GOPS(), LS.get('gestoEsq', 'amanha'))}</label>
      <h3 class="aj-s">Padrão de tarefa nova</h3>
      <label class="aj-l"><span>Lista</span>${sel('ajPL', [['', '📥 Caixa de entrada'], ...L.map(l => [l._id, (l.emoji || '') + ' ' + l.nome])], LS.get('padL', ''))}</label>
      <label class="aj-l"><span>Prioridade</span>${sel('ajPP', [[0, 'Nenhuma'], [1, 'Baixa'], [2, 'Média'], [3, 'Alta']], +LS.get('padP', 0) || 0)}</label>
      <label class="aj-l"><span>Data (fora do Hoje)</span>${sel('ajPD', [['', 'Sem data'], ['hoje', 'Hoje'], ['amanha', 'Amanhã']], LS.get('padD', ''))}</label>
      <p class="aj-p">Na tela Hoje a tarefa nova já cai em hoje. O que você escreve (#etiqueta, ~lista, !!, amanhã 10h) vale mais que o padrão.</p></div>
    <div class="card aj-card"><h2>🔊 Som e vibração</h2>
      <label class="aj-l"><span>Som ao concluir</span>${sel('ajSom', [['bip', 'Bip'], ['jingle', 'Jingle'], ['gota', 'Gota'], ['nada', 'Sem som']], LS.get('somConc', 'bip'))}</label>
      <label class="aj-l"><span>Vibrar ao concluir ou arrastar</span><input type="checkbox" id="ajVib"${LS.get('vibra', true) ? ' checked' : ''}></label>
      <p class="aj-p">O som e a vibração dos <b>avisos</b> são do Android: Configurações do celular → Apps → Rumo → Notificações.</p></div>
    <div class="card aj-card"><h2>🔒 Bloqueio com PIN</h2><p class="aj-p">Pede um PIN de 4 números para abrir o Rumo neste aparelho. Esqueceu? Basta sair da conta e entrar de novo.</p>
      ${temPin() ? `<label class="aj-l"><span>Pedir de novo depois de</span>${sel('ajPinM', [[0, 'Sempre que voltar'], [1, '1 minuto'], [5, '5 minutos'], [30, '30 minutos']], +LS.get('pinMin', 5))}</label><div class="lin"><button class="btn sm" data-aj="pin">Trocar PIN</button><button class="btn sm ver" data-aj="semPin">Tirar o PIN</button></div>` : '<button class="btn pri sm" data-aj="pin">Ligar o PIN</button>'}</div>
    <div class="card aj-card"><h2>📋 Modelos de tarefa</h2>${(() => { const M = modelos(); return M.length ? M.map(m => `<div class="aj-l"><span>${E(m.nome)}${(m.sub || []).length ? ` <small style="color:var(--tx3)">· ${m.sub.length} subtarefas</small>` : ''}</span><button class="btn sm ver" data-mod="apaga" data-id="${m._id}">Apagar</button></div>`).join('') : '<p class="aj-p">Nenhum ainda. Abra uma tarefa e toque em <b>Salvar como modelo</b>. Para usar, toque em <b>📋 Modelo</b> na caixa de nova tarefa ou no menu ⋯.</p>'; })()}</div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aj]'); if (!b) return;
    e.stopPropagation();
    const a = b.dataset.aj;
    if (a === 'cor') { LS.set('cor', b.dataset.k); aplicaCor(); desenha(); }
    if (a === 'pin') definePin();
    if (a === 'semPin' && confirm('Tirar o PIN deste aparelho?')) { LS.set('pinHash', ''); toast('PIN desligado.'); desenha(); }
  }, true);
  document.addEventListener('change', e => {
    const t = e.target, m = { ajSem: ['semIni', +t.value], ajH12: ['hora12', t.value === '1'], ajNumS: ['numSem', t.checked], ajGD: ['gestoDir', t.value], ajGE: ['gestoEsq', t.value], ajPL: ['padL', t.value], ajPP: ['padP', +t.value], ajPD: ['padD', t.value], ajSom: ['somConc', t.value], ajVib: ['vibra', t.checked], ajPinM: ['pinMin', +t.value] }[t.id];
    if (!m) return;
    LS.set(m[0], m[1]);
    if (t.id === 'ajSom') { try { som(); } catch (_) {} }
    toast('Salvo neste aparelho.');
    if (['ajSem', 'ajH12', 'ajNumS'].includes(t.id)) desenha();
  });

  const css = document.createElement('style');
  css.textContent = `
  .aj-cores{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:12px 10px}
  .aj-cores button{border:0;background:none;color:var(--tx2);font:inherit;font-size:12.5px;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer}
  .aj-cores i{width:56px;height:56px;border-radius:16px;display:block;position:relative}
  .aj-cores button.on i{outline:3px solid var(--ac);outline-offset:2px}
  .aj-cores button.on span{color:var(--tx);font-weight:600}
  .aj-l{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:4px 0;border-bottom:1px solid var(--ln)}
  .aj-l:last-of-type{border-bottom:0}.aj-l span{flex:1}.aj-l select{max-width:55%}
  .aj-l input[type=checkbox]{width:22px;height:22px;accent-color:var(--ac)}
  .aj-s{margin:14px 0 2px;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--tx3)}
  .aj-p{color:var(--tx2);font-size:13px;margin:8px 0}
  .cal .dia .wk{position:absolute;left:3px;bottom:2px;font-size:9.5px;color:var(--tx3)}.cal .dia{position:relative}
  .wk2{font-size:13px;color:var(--tx3);font-weight:500}
  button.ouvindo{animation:pulsa 1s infinite}@keyframes pulsa{50%{transform:scale(1.15)}}
  #pinV{position:fixed;inset:0;z-index:200;background:var(--bg);display:grid;place-items:center;padding:20px}
  #pinV .pin{text-align:center;width:min(300px,100%)}
  #pinV .pin-l{font-size:34px}#pinV h2{margin:6px 0 2px}#pinV p{color:var(--tx2);margin:0 0 18px}
  #pinV .pin-d{display:flex;gap:16px;justify-content:center;margin-bottom:24px}
  #pinV .pin-d i{width:14px;height:14px;border-radius:50%;border:2px solid var(--tx3)}#pinV .pin-d i.on{background:var(--ac);border-color:var(--ac)}
  #pinV .pin-d.erro i{border-color:var(--red);background:var(--red)}
  #pinV .pin-t{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  #pinV .pin-t button{height:64px;border-radius:50%;border:0;background:var(--bg2);color:var(--tx);font:inherit;font-size:24px;width:64px;margin:0 auto}
  #pinV .pin-e{margin-top:22px;border:0;background:none;color:var(--ac);font:inherit;font-size:14px}`;
  document.head.appendChild(css);

  // ---------- encaixe
  const od = window.desenha;
  window.desenha = function () {
    const r = od.apply(this, arguments);
    try {
      if (S.rota === 'config' && !q('#ajCores')) { const a = qq('#main .corpo > .card').find(c => /Aparência/.test(c.querySelector('h2')?.textContent || '')); (a || qq('#main .corpo > .card')[0])?.insertAdjacentHTML('afterend', cartoes()); }
      const d = q('#det'); if (S.sel && d && d.innerHTML && !d.querySelector('[data-mod="salva"]')) { const ap = d.querySelector('[data-act="apaga"]'); (ap?.parentElement || d).insertAdjacentHTML(ap ? 'afterbegin' : 'beforeend', `<button class="ico" data-mod="salva" title="Salvar como modelo" aria-label="Salvar como modelo">📋</button>`); }
      const at = q('#celAt'); if (at && !at.querySelector('[data-mod]')) at.insertAdjacentHTML('afterbegin', '<button type="button" data-mod="escolhe">📋 Modelo</button>');
      horas(); semanas();
    } catch (er) { console.warn('ajustes', er); }
    return r;
  };
  // "Usar modelo" no menu ⋯ (ao lado de Selecionar)
  new MutationObserver(() => { const m = q('#mm'); if (m && m.querySelector('[data-mm="sel"]') && !m.querySelector('[data-mod]')) m.querySelector('[data-mm="sel"]').insertAdjacentHTML('beforebegin', `<button class="it" data-mod="escolhe"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5h6v3H9zM9 11h6M9 15h4"/></svg><span>Usar modelo</span></button>`); }).observe(document.body, { childList: true });
  // atalhos dos widgets: #nova-hoje e #nova-entrada abrem a caixa de nova tarefa
  function atalho() {
    const h = location.hash.slice(1);
    if (h === 'nova-modelo') { history.replaceState(null, '', location.pathname + location.search + '#hoje'); try { rota(); } catch (_) {} setTimeout(escolheModelo, 300); return; }
    if (!['nova-hoje', 'nova-entrada', 'nova-amanha'].includes(h)) return;
    history.replaceState(null, '', location.pathname + location.search + '#' + (h === 'nova-entrada' ? 'entrada' : 'hoje'));
    try { rota(); } catch (_) { S.rota = h === 'nova-entrada' ? 'entrada' : 'hoje'; desenha(); }
    setTimeout(() => { q('[data-act="rapido"]')?.click(); if (h === 'nova-amanha') setTimeout(() => { const i = q('#qadd'); if (i) { i.value = 'amanhã '; i.dispatchEvent(new Event('input', { bubbles: true })); } }, 120); }, 250);
  }
  addEventListener('hashchange', atalho); setTimeout(atalho, 600);
  try { desenha(); } catch (_) {}
})();
