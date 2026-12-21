// Rumo: menos toques no dia a dia.
// Caixa de entrada com botões de triagem em cada tarefa, atrasadas para amanhã de uma vez,
// e caixinha de concluir com área de toque maior.
(() => {
  'use strict';
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];
  const seg = () => { const x = new Date(hoje() + 'T12:00'); const n = ((8 - x.getDay()) % 7) || 7; return soma(hoje(), n); };
  let filaDesde = 0;
  const agCache = { dia: '', em: 0, L: [] };
  async function puxaAgenda() {
    const H = hoje(); if (!S.user || puxaAgenda.ja) return; puxaAgenda.ja = true;
    try {
      const { data, error } = await sb.from('sc_registros').select('id,data').eq('data->>data', H);
      if (error) throw error;
      agCache.em = Date.now();
      const L = (data || []).map(r => ({ id: r.id, ...r.data })).filter(r => r.hora && !r.lixeira && ['Reunião', 'Compromisso', 'Visita', 'Ação'].includes(r.tipo) && r.status !== 'feita');
      const mud = JSON.stringify(L) !== JSON.stringify(agCache.L) || agCache.dia !== H;
      agCache.dia = H; agCache.L = L;
      if (mud && S.rota === 'hoje' && !document.activeElement?.matches('input,textarea,select')) desenha();
    } catch (er) { console.warn('agenda do cérebro', er); } finally { puxaAgenda.ja = false; }
  }
  setInterval(() => { if (S.fila?.length && navigator.onLine && !document.hidden && !document.activeElement?.matches('input,textarea,select,[contenteditable]') && !q('#det.on,#celFolha') && Date.now() - filaDesde > 30000 && !q('#main .corpo > .off-faixa')) try { desenha(); } catch (_) {} }, 15000);
  const DIAS = () => [['hoje', 'Hoje', hoje()], ['amanha', 'Amanhã', soma(hoje(), 1)], ['seg', 'Seg', seg()], ['sem', '+1 sem', soma(hoje(), 7)]];

  function depois() {
    const corpo = q('#main .corpo'); if (!corpo) return;
    if (S.rota === 'entrada' && !LS.get('triagemOff', false)) {
      for (const e of qq('#main .corpo .tk[data-tk]')) {
        if (e.querySelector('.tr-ac') || e.closest('.fe-bx')) continue;
        const t = tk(e.dataset.tk); if (!t || t.st) continue;
        const alvo = e.querySelector('.tx') || e.querySelector('.tt')?.parentNode || e;
        alvo.insertAdjacentHTML('beforeend', `<div class="tr-ac" role="group" aria-label="Quando fazer">${DIAS().map(([k, n, d]) => `<button type="button" data-tr="${k}" data-id="${t._id}" class="${t.d === d ? 'on' : ''}">${n}</button>`).join('')}</div>`);
      }
    }
    // captura universal: o mesmo campo guarda uma nota no Segundo cérebro
    for (const ad of qq('#main .add:has(#qadd), #celFolha .add:has(#qadd)')) {
      if (ad.querySelector('[data-tr="nota"]')) continue;
      const mic = ad.querySelector('[data-act="voz"]');
      (mic || ad.lastElementChild).insertAdjacentHTML(mic ? 'beforebegin' : 'afterend', '<button type="button" class="ico tr-nota" data-tr="nota" title="Guardar como nota no Segundo cérebro" aria-label="Guardar como nota no Segundo cérebro">📝</button>');
    }
    // sem internet: avisa que nada se perde
    if (!navigator.onLine && !q('#main .corpo > .off-faixa')) corpo.insertAdjacentHTML('afterbegin', `<div class="off-faixa" role="status">📴 Sem internet. O que você fizer fica guardado neste aparelho e sobe sozinho quando a conexão voltar${S.fila?.length ? ` (${S.fila.length} ${S.fila.length === 1 ? 'alteração esperando' : 'alterações esperando'})` : ''}.</div>`);
    // com internet, mas alterações paradas há mais de 30 s: mostra e oferece tentar de novo
    const nf = S.fila?.length || 0;
    if (!nf) filaDesde = 0; else if (!filaDesde) filaDesde = Date.now();
    if (navigator.onLine && nf && filaDesde && Date.now() - filaDesde > 30000 && !q('#main .corpo > .off-faixa'))
      corpo.insertAdjacentHTML('afterbegin', `<div class="off-faixa" role="status">⏳ ${nf} ${nf === 1 ? 'alteração ainda não subiu' : 'alterações ainda não subiram'} para o servidor. Elas estão guardadas neste aparelho. <button type="button" class="btn sm" data-act="sincAgora">Tentar de novo</button></div>`);
    // Hoje: agenda do dia em ordem de horário, juntando tarefas com hora e compromissos do Segundo cérebro
    if (S.rota === 'hoje' && !corpo.querySelector('.ag-hoje')) {
      const H = hoje(), T = abertas().filter(t => t.d === H && t.h).map(t => ({ h: t.h, t: t.t, id: t._id }));
      const C = (agCache.dia === H ? agCache.L : []).map(r => ({ h: r.hora, t: (r.icone ? r.icone + ' ' : '') + (r.titulo || 'Compromisso'), sc: r.id, fim: r.horaFim }));
      const L = [...T, ...C].sort((a, b) => a.h.localeCompare(b.h));
      if (L.length) {
        const ag = new Date().toTimeString().slice(0, 5);
        const html = `<div class="ag-hoje"><div class="grp">🕒 Agenda de hoje</div>${L.map(x => `<${x.sc ? `a href="https://pauloceq.github.io/cerebro/#n-${x.sc}" target="_blank" rel="noopener"` : `div data-agt="${x.id}"`} class="ag-l${x.h < ag ? ' foi' : ''}"><b>${x.h}${x.fim ? '–' + x.fim : ''}</b><span>${E(x.t)}</span>${x.sc ? '<small>cérebro ↗</small>' : ''}</${x.sc ? 'a' : 'div'}>`).join('')}</div>`;
        const ref = corpo.querySelector('.agora') || corpo.querySelector('.cel-dica') || corpo.querySelector('.cel-hero');
        if (ref) ref.insertAdjacentHTML('afterend', html); else corpo.insertAdjacentHTML('afterbegin', html);
      }
      if (agCache.dia !== H || Date.now() - agCache.em > 3e5) puxaAgenda();
    }
    // atrasadas: tudo para amanhã num toque
    const g = q('#main .corpo > .grp.red');
    if (g && S.rota !== 'fechar' && !g.querySelector('[data-tr="atrAmanha"]')) g.insertAdjacentHTML('beforeend', '<button type="button" data-tr="atrAmanha">Tudo para amanhã</button>');
  }

  document.addEventListener('click', e => { const a = e.target.closest('[data-agt]'); if (a) { const el = q(`#main .tk[data-tk="${a.dataset.agt}"] .tt`); if (el) el.click(); else { S.sel = a.dataset.agt; try { det(); } catch (_) { desenha(); } } } });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tr]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const k = b.dataset.tr;
    if (k === 'nota') {
      const i = q('#qadd'), tx = (i?.value || '').trim();
      if (!tx) { toast('Escreva a nota no campo e toque em 📝.'); i?.focus(); return; }
      const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const lin = tx.split('\n'), titulo = lin[0].slice(0, 120), texto = lin.slice(1).join('\n').trim() || (lin[0].length > 120 ? tx : '');
      const agora = new Date().toISOString();
      sb.from('sc_registros').insert({ id, data: { titulo, texto, tipo: 'Nota', data: hoje(), hora: '', area: '', servico: '', empresa: '', pessoas: [], tags: [], status: '', prazo: '', link: '', origem: 'captura', criadoEm: agora, atualizadoEm: agora } })
        .then(({ error }) => { if (error) { console.warn(error); toast('Não deu para guardar a nota agora.'); return; } i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); toast('Nota guardada no Segundo cérebro.', null, '', () => window.open('https://pauloceq.github.io/cerebro/#n-' + id, '_blank', 'noopener')); });
      return;
    }
    if (k === 'atrAmanha') {
      const am = soma(hoje(), 1), L = abertas().filter(t => t.d && (S.rota === 'fechar' ? t.d <= hoje() : t.d < hoje()));
      if (!L.length) return;
      const antes = L.map(t => [t._id, t.d]);
      for (const t of L) muda(t._id, { d: am });
      desenha();
      toast(`${L.length} ${L.length === 1 ? 'tarefa passou' : 'tarefas passaram'} para amanhã.`, () => { for (const [id, d] of antes) muda(id, { d }); desenha(); });
      return;
    }
    const d = DIAS().find(x => x[0] === k); const t = tk(b.dataset.id); if (!d || !t) return;
    const antes = t.d || '';
    muda(t._id, { d: d[2] });
    desenha();
    toast(`“${t.t.replace(/^\S+\s/, '').slice(0, 40)}” para ${({ hoje: 'hoje', amanha: 'amanhã', seg: 'segunda', sem: 'daqui a 1 semana' })[k]}.`, () => { muda(t._id, { d: antes }); desenha(); });
  }, true);

  const css = document.createElement('style');
  css.textContent = `
  .tr-ac{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .tr-ac button{border:1px solid var(--ln);background:var(--bg2);color:var(--tx2);border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px;min-height:32px;cursor:pointer}
  .tr-ac button.on{border-color:var(--ac);color:var(--ac)}
  .tr-ac button:active{transform:scale(.96)}
  .grp.red [data-tr="atrAmanha"]{margin-left:8px}
  .off-faixa{margin:0 0 10px;padding:10px 14px;border-radius:14px;background:color-mix(in srgb,var(--ora) 18%,var(--card));font-size:14px}
  .ag-hoje{margin:4px 0 12px}.ag-l{display:flex;gap:12px;align-items:baseline;padding:8px 12px;border-bottom:1px solid var(--ln);color:var(--tx);text-decoration:none;background:var(--card)}.ag-l:first-of-type{border-radius:12px 12px 0 0}.ag-l:last-child{border-radius:0 0 12px 12px;border-bottom:0}.ag-l b{font-variant-numeric:tabular-nums;min-width:48px;color:var(--ac)}.ag-l span{flex:1}.ag-l small{color:var(--tx3);font-size:12px}.ag-l.foi{opacity:.55}
  .tr-nota{font-size:17px;line-height:1}
  .tk .ck{position:relative}.tk .ck::after{content:'';position:absolute;inset:-10px}
  `;
  document.head.append(css);

  addEventListener('online', () => { try { desenha(); } catch (_) {} }); addEventListener('offline', () => { try { desenha(); } catch (_) {} });
  const orig = window.desenha;
  if (typeof orig === 'function') window.desenha = function () { const r = orig.apply(this, arguments); try { depois(); } catch (er) { console.warn(er); } return r; };
  try { depois(); } catch (_) {}
})();
