// Rumo: barra de abas configurável (como no TickTick), sino de avisos e Contagem regressiva.
(() => {
  'use strict';
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];
  const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const ICONT = svg('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4"/><path d="m12 10.5 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>');
  const ABAS = {
    hoje: ['Hoje', () => I('hoje'), 'Tarefas de hoje, atrasadas e hábitos'],
    entrada: ['Entrada', () => I('entrada'), 'Caixa de entrada'],
    sete: ['7 dias', () => I('sete'), 'Próximos 7 dias'],
    calendario: ['Calendário', () => I('cal'), 'Lista, Ano, Mês, Semana, 3 Dias e Dia'],
    habitos: ['Hábitos', () => I('hab'), 'Desenvolva hábitos e acompanhe'],
    foco: ['Foco', () => I('foco'), 'Pomodoro e cronômetro'],
    matriz: ['Matriz', () => I('mat'), 'Matriz de Eisenhower: importante e urgente'],
    contagem: ['Contagem', () => ICONT, 'Contagem regressiva para datas especiais'],
    busca: ['Buscar', () => I('busca'), 'Busca rápida'],
    stats: ['Estatísticas', () => I('sete'), 'Quanto você concluiu'],
    config: ['Ajustes', () => I('cfg'), 'Configurações do Rumo'],
  };
  const PADRAO = ['hoje', 'entrada', 'habitos'];
  const ordem = () => { const o = LS.get('abasOrdem', null); const base = Array.isArray(o) ? o.filter(k => ABAS[k]) : []; return [...base, ...Object.keys(ABAS).filter(k => !base.includes(k))]; };
  const ativas = () => { const a = LS.get('abasAtivas', null); return (Array.isArray(a) ? a : PADRAO).filter(k => ABAS[k]); };
  const maximo = () => Math.min(4, Math.max(2, +LS.get('abasMax', 3) || 3));
  const css = document.createElement('style');
  css.textContent = `
  .ab-card .ab{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--ln)}
  .ab-card .ab:last-of-type{border-bottom:0}
  .ab-card .ab .tg{width:28px;height:28px;border-radius:50%;border:0;display:grid;place-items:center;color:#fff;font-size:18px;font-weight:700;flex:none;line-height:1}
  .ab-card .ab .tg.on{background:var(--red)}.ab-card .ab .tg.off{background:var(--gre,#16a34a)}
  .ab-card .ab .i{width:26px;height:26px;flex:none;color:var(--tx)}.ab-card .ab .i svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8}
  .ab-card .ab .tx{flex:1;min-width:0}.ab-card .ab .tx b{display:block;font-size:15.5px;font-weight:600}.ab-card .ab .tx small{color:var(--tx3);font-size:13px}
  .ab-card .ab .mv{width:36px;height:36px;border-radius:10px;border:1px solid var(--ln);background:none;color:var(--tx2);flex:none}
  .ab-card .ab.dim .tx{opacity:.55}
  .ab-card h3{font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--tx3);margin:14px 4px 4px}
  .sino-bt{position:relative;width:40px;height:40px;border-radius:12px;border:0;background:none;color:var(--tx2);display:inline-grid;place-items:center;flex:none}
  .sino-bt svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}
  .sino-bt b{position:absolute;top:4px;right:3px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--red);color:#fff;font-size:10.5px;font-weight:700;display:grid;place-items:center;line-height:1}
  #snV{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.3)}
  #snP{position:fixed;z-index:81;top:calc(56px + env(safe-area-inset-top));right:12px;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 100px);overflow:auto;background:var(--card,var(--bg));color:var(--tx);border:1px solid var(--ln);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.3);padding:12px 0}
  #snP h3{margin:4px 18px 8px;font-size:17px;display:flex;align-items:center;gap:8px}#snP h3 span{flex:1}
  #snP h4{margin:10px 18px 2px;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--tx3)}
  #snP .av{display:flex;gap:12px;padding:10px 18px;align-items:flex-start}
  #snP .av .h{width:52px;flex:none;font-size:13.5px;color:var(--tx2);font-variant-numeric:tabular-nums;padding-top:1px}
  #snP .av .t{flex:1;min-width:0}#snP .av .t b{display:block;font-weight:600;font-size:15px}#snP .av .t small{display:block;color:var(--tx3);font-size:12.5px;white-space:pre-line}
  #snP .av button{flex:none;height:34px;padding:0 10px;border-radius:10px;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);font:inherit;font-size:13px}
  #snP .av.ok{opacity:.6}
  #snP .pe{padding:6px 18px 0;color:var(--tx3);font-size:13px}
  #snP .ft{display:flex;gap:8px;padding:12px 18px 4px}#snP .ft button{flex:1;min-height:42px;border-radius:12px;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);font:inherit;font-size:14px}
  .ct-l{display:grid;gap:10px}
  .ct{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:var(--bg2);cursor:pointer}
  .ct .e{font-size:28px;width:40px;text-align:center}
  .ct .tx{flex:1;min-width:0}.ct .tx b{display:block;font-size:16px}.ct .tx small{color:var(--tx3);font-size:13px}
  .ct .n{text-align:right;font-variant-numeric:tabular-nums}.ct .n b{display:block;font-size:26px;line-height:1;color:var(--ac)}.ct .n small{font-size:12px;color:var(--tx3)}
  .ct.pass .n b{color:var(--tx3)}
  .ct-f{display:grid;grid-template-columns:52px 1fr;gap:8px;margin-bottom:14px}
  .ct-f input,.ct-f select{min-height:44px;border-radius:12px;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);font:inherit;font-size:15px;padding:0 10px;min-width:0}
  .ct-f .l2{grid-column:1/-1;display:flex;gap:8px}.ct-f .l2>*{flex:1}
@media (max-width:560px){.ct-f .l2{flex-wrap:wrap}.ct-f .l2>input[type=date]{flex:1 1 100%}.ct-f .l2>select{flex:1 1 55%}.ct-f .l2>button{flex:1 1 35%}}`;
  document.head.appendChild(css);

  // ---------- barra de baixo
  window.tab = function () {
    const r = S.rota, on = ativas().slice(0, maximo()), meio = Math.ceil(on.length / 2);
    const b = k => `<button data-go="${k}" class="${r === k || (k === 'calendario' && r === 'calendario') ? 'on' : ''}">${ABAS[k][1]()}<span>${ABAS[k][0]}</span></button>`;
    q('#tab').innerHTML = on.slice(0, meio).map(b).join('') + `<button class="mais" data-act="rapido" aria-label="Nova tarefa"><span>${I('mais')}</span></button>` + on.slice(meio).map(b).join('') + `<button data-act="menu">${I('menu')}<span>Menu</span></button>`;
  };

  function cartaoAbas() {
    const at = ativas(), mx = maximo(), o = ordem(), lst = [...at, ...o.filter(k => !at.includes(k))];
    const linha = (k, i) => {
      const ativa = at.includes(k), visivel = ativa && at.indexOf(k) < mx;
      return `<div class="ab${ativa && !visivel ? ' dim' : ''}"><button class="tg ${ativa ? 'on' : 'off'}" data-ab="tg" data-k="${k}" aria-label="${ativa ? 'Tirar da barra' : 'Pôr na barra'}: ${ABAS[k][0]}">${ativa ? '−' : '+'}</button><span class="i">${ABAS[k][1]()}</span><div class="tx"><b>${ABAS[k][0]}</b><small>${ativa && !visivel ? 'Passa do máximo · fica no Menu' : ABAS[k][2]}</small></div>${ativa ? `<button class="mv" data-ab="up" data-k="${k}" aria-label="Subir ${ABAS[k][0]}"${at.indexOf(k) === 0 ? ' disabled' : ''}>↑</button><button class="mv" data-ab="dn" data-k="${k}" aria-label="Descer ${ABAS[k][0]}"${at.indexOf(k) === at.length - 1 ? ' disabled' : ''}>↓</button>` : ''}</div>`;
    };
    return `<div class="card ab-card" id="abCard"><h2>📱 Barra de abas</h2><p style="margin:0 0 6px;color:var(--tx2);font-size:13.5px">Escolha o que aparece na barra de baixo e a ordem. O botão + Nova e o Menu ficam sempre.</p>
      <h3>Na barra</h3>${at.map(linha).join('') || '<p style="color:var(--tx3);font-size:13px">Nenhuma.</p>'}
      <h3>Fora da barra</h3>${lst.filter(k => !at.includes(k)).map(linha).join('')}
      <div class="lin" style="margin-top:12px"><label>Número máximo de abas <select id="abMax">${[2, 3, 4].map(n => `<option value="${n}"${mx === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn sm" data-ab="padrao">Voltar ao padrão</button></div></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ab]'); if (!b) return;
    e.stopPropagation();
    const k = b.dataset.k, at = ativas();
    if (b.dataset.ab === 'tg') { const i = at.indexOf(k); i >= 0 ? at.splice(i, 1) : at.push(k); LS.set('abasAtivas', at); }
    if (b.dataset.ab === 'up' || b.dataset.ab === 'dn') { const i = at.indexOf(k), j = i + (b.dataset.ab === 'up' ? -1 : 1); if (i >= 0 && j >= 0 && j < at.length) { [at[i], at[j]] = [at[j], at[i]]; LS.set('abasAtivas', at); } }
    if (b.dataset.ab === 'padrao') { LS.set('abasAtivas', PADRAO); LS.set('abasMax', 3); }
    redesenhaCartao(); tab();
  }, true);
  document.addEventListener('change', e => { if (e.target.id === 'abMax') { LS.set('abasMax', +e.target.value); redesenhaCartao(); tab(); } });
  function redesenhaCartao() { const c = q('#abCard'); if (c) c.outerHTML = cartaoAbas(); }

  // ---------- sino de avisos
  const proxAvisos = () => {
    const agora = Date.now(), fim = agora + 864e5;
    return Object.entries(S.av || {}).map(([id, ch]) => ({ id, t: Date.parse(String(ch).split('|')[0]) })).filter(x => x.t > agora && x.t <= fim).length;
  };
  function poeSino() {
    const tp = q('#main .topo'); if (!tp || tp.querySelector('.sino-bt')) return;
    const n = proxAvisos();
    const bt = `<button class="sino-bt" data-sino aria-label="Avisos${n ? ': ' + n + ' nas próximas 24 horas' : ''}">${I('sino')}${n ? `<b>${n > 9 ? '9+' : n}</b>` : ''}</button>`;
    const mm = tp.querySelector('.mm-bt');
    mm ? mm.insertAdjacentHTML('beforebegin', bt) : tp.insertAdjacentHTML('beforeend', bt);
  }
  const hm = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const diaN = d => { const s = d.toLocaleDateString('sv'), h = hoje(); return s === h ? 'Hoje' : s === soma(h, 1) ? 'Amanhã' : s === soma(h, -1) ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', ''); };
  const fechaS = () => { q('#snP')?.remove(); q('#snV')?.remove(); };
  async function abreSino() {
    fechaS();
    const v = document.createElement('div'); v.id = 'snV'; v.addEventListener('click', fechaS);
    const p = document.createElement('div'); p.id = 'snP'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Avisos');
    p.innerHTML = `<h3><span>🔔 Avisos</span></h3><p class="pe">Carregando…</p>`;
    document.body.append(v, p);
    let prox = [], foi = [];
    try {
      const agora = new Date();
      const r1 = await sb.from('rumo_avisos').select('id,quando,titulo,corpo,url,token,enviado').eq('enviado', false).gte('quando', new Date(agora - 6e4).toISOString()).order('quando').limit(40);
      const r2 = await sb.from('rumo_avisos').select('id,quando,titulo,corpo,url,token,enviado').eq('enviado', true).gte('quando', new Date(agora - 864e5).toISOString()).lte('quando', agora.toISOString()).order('quando', { ascending: false }).limit(20);
      prox = (r1.data || []).filter(a => a.id.startsWith('t-') || a.id.startsWith('h-'));
      // o mesmo compromisso com aviso antes e na hora aparece numa linha só
      const g = new Map(); for (const a of prox) { const k = a.id.split('@')[0], x = g.get(k); if (x) (x.mais ||= []).push(a.quando); else g.set(k, { ...a }); } prox = [...g.values()];
      foi = (r2.data || []).filter(a => a.id.startsWith('t-') || a.id.startsWith('h-'));
    } catch (er) { console.warn(er); }
    const nomeR = a => a.titulo === 'manha' ? 'Resumo da manhã' : a.titulo === 'noite' ? 'Pergunta do fim do dia' : a.titulo;
    const item = (a, ja) => { const d = new Date(a.quando); return `<div class="av${ja ? ' ok' : ''}"><div class="h">${diaN(d) === 'Hoje' ? '' : diaN(d) + '<br>'}${hm(d)}</div><div class="t" data-sn="abre" data-u="${E(a.url || '')}"><b>${E(nomeR(a))}</b><small>${E((a.corpo || '').replace(/(^|·\s*)(Hoje|Amanhã|Ontem),\s*/g, '$1'))}${a.mais ? `<br>e de novo às ${a.mais.map(q => hm(new Date(q))).join(', ')}` : ''}</small></div>${ja ? '' : `<button data-sn="adiar" data-id="${E(a.id)}" data-k="${E(a.token)}" data-n="${E(a.titulo)}">Adiar</button>`}</div>`; };
    p.innerHTML = `<h3><span>🔔 Avisos</span></h3>`
      + `<h4>Próximos</h4>${prox.length ? prox.map(a => item(a, false)).join('') : '<p class="pe">Nenhum aviso agendado.</p>'}`
      + (foi.length ? `<h4>Últimas 24 horas</h4>${foi.map(a => item(a, true)).join('')}` : '')
      + `<div class="ft"><button data-sn="cfg">Configurar avisos</button><button data-sn="teste">Testar agora</button></div>`;
  }
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-sino]')) { e.preventDefault(); e.stopPropagation(); abreSino(); return; }
    const b = e.target.closest('[data-sn]'); if (!b) return;
    e.stopPropagation();
    const a = b.dataset.sn;
    if (a === 'cfg') { fechaS(); location.hash = 'config'; setTimeout(() => qq('#main .card').find(c => /Avisos|aviso/i.test(c.querySelector('h2')?.textContent || ''))?.scrollIntoView({ behavior: 'smooth' }), 300); }
    if (a === 'teste') { fechaS(); location.hash = 'config'; setTimeout(() => q('[data-act="testaPush"]')?.click(), 400); }
    if (a === 'adiar') { fechaS(); window.RUMO_adiar?.(b.dataset.id, b.dataset.k, b.dataset.n); }
    if (a === 'abre') { const u = b.dataset.u; fechaS(); if (u) location.hash = u.replace(/^\.\/?#?/, '').replace(/\?.*$/, '') || 'hoje'; }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fechaS(); });

  // ---------- contagem regressiva
  const contagens = () => todos('contagem').map(x => Object.assign(x.data, { _id: x.id }));
  function proxData(c) { // datas que se repetem todo ano (aniversários)
    if (!c.anual) return c.data;
    const h = hoje(); let y = +h.slice(0, 4), d = `${y}${c.data.slice(4)}`;
    if (d < h) d = `${y + 1}${c.data.slice(4)}`;
    return d;
  }
  const dias = d => Math.round((dt(d) - dt(hoje())) / 864e5);
  function vContagem() {
    const L = contagens().map(c => ({ ...c, prox: proxData(c) })).sort((a, b) => { const fa = dias(a.prox) < 0, fb = dias(b.prox) < 0; return fa - fb || (fa ? b.prox.localeCompare(a.prox) : a.prox.localeCompare(b.prox)); });
    const linha = c => { const n = dias(c.prox), p = n < 0; return `<div class="ct${p ? ' pass' : ''}" data-ct="edita" data-id="${c._id}"><div class="e">${E(c.emoji || '⭐')}</div><div class="tx"><b>${E(c.nome)}</b><small>${longa(c.prox)}${c.anual ? ' · todo ano' : ''}</small></div><div class="n"><b>${Math.abs(n)}</b><small>${n === 0 ? 'é hoje!' : p ? (Math.abs(n) === 1 ? 'dia atrás' : 'dias atrás') : (n === 1 ? 'dia' : 'dias')}</small></div></div>`; };
    return topo('Contagem regressiva') + `<div class="corpo" style="max-width:720px">
      <form class="ct-f" id="ctForm" autocomplete="off"><input id="ctEmo" value="⭐" aria-label="Emoji" maxlength="4" style="text-align:center;font-size:20px"><input id="ctNome" placeholder="Data especial (ex. Aniversário da Renata)" aria-label="Nome"><div class="l2"><input type="date" id="ctData" aria-label="Data" value="${soma(hoje(), 30)}"><select id="ctAnual" aria-label="Repetir"><option value="0">Só uma vez</option><option value="1">Todo ano</option></select><button class="btn pri" type="submit">Adicionar</button></div></form>
      ${L.length ? `<div class="ct-l">${L.map(linha).join('')}</div>` : vazio('⭐', 'Nenhuma data ainda. Adicione aniversários, viagens, entregas e prazos.')}
      <p style="color:var(--tx3);font-size:12px;margin-top:14px">Toque numa data para editar ou apagar.</p></div>`;
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'ctForm') return;
    e.preventDefault();
    const nome = q('#ctNome').value.trim(), data = q('#ctData').value; if (!nome || !data) return toast('Ponha o nome e a data.');
    salva('c' + uid(), 'contagem', { nome, data, emoji: q('#ctEmo').value.trim() || '⭐', anual: q('#ctAnual').value === '1', cr: new Date().toISOString() });
    toast('Data adicionada.'); desenha();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ct="edita"]'); if (!b) return;
    const x = S.it.get(b.dataset.id); if (!x) return;
    const c = x.data, op = prompt(`${c.nome}\n\nEscreva a nova data (AAAA-MM-DD), um novo nome, ou APAGAR:`, c.data);
    if (op == null) return;
    const v = op.trim();
    if (/^apagar$/i.test(v)) { salva(b.dataset.id, 'contagem', c, true); toast('Apagada.'); }
    else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) salva(b.dataset.id, 'contagem', { ...c, data: v });
    else if (v) salva(b.dataset.id, 'contagem', { ...c, nome: v });
    desenha();
  });

  // ---------- encaixe no desenho
  const od = window.desenha;
  window.desenha = function () {
    if (S.rota === 'contagem') {
      const sc = q('#main').scrollTop;
      q('#main').innerHTML = vContagem(); nav(); tab(); det(); q('#main').scrollTop = sc;
      poeSino(); return;
    }
    const r = od.apply(this, arguments);
    try {
      poeSino();
      if (S.rota === 'config' && !q('#abCard')) { const cs = qq('#main .corpo > .card'); (cs[1] || cs[0])?.insertAdjacentHTML('afterend', cartaoAbas()); }
    } catch (er) { console.warn('abas', er); }
    return r;
  };
  // a Contagem também aparece no menu lateral
  const on = window.nav;
  window.nav = function () {
    const r = on.apply(this, arguments);
    try {
      const n = q('#nav'); if (n && !n.querySelector('[data-go="contagem"]')) {
        const ref = n.querySelector('[data-go="feitas"]');
        const html = `<button class="ni${S.rota === 'contagem' ? ' on' : ''}" data-go="contagem">${ICONT}<span>Contagem regressiva</span></button><button class="ni${S.rota === 'matriz' ? ' on' : ''}" data-go="matriz">${I('mat')}<span>Matriz de Eisenhower</span></button>`;
        if (ref) ref.insertAdjacentHTML('beforebegin', n.querySelector('[data-go="matriz"]') ? html.replace(/<button class="ni[^"]*" data-go="matriz">.*$/, '') : html);
      }
    } catch (_) {}
    return r;
  };
  setInterval(() => { const b = q('#main .sino-bt'); if (b) { b.remove(); poeSino(); } }, 60000);
  try { desenha(); } catch (_) {}
})();
