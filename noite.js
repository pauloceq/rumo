// Rumo: "Fechar o dia" — o que foi feito, o que ficou, hábitos, uma nota para o Segundo cérebro e o que vem amanhã.
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const dataBR = d => new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  function vFechar() {
    const H = hoje(), A = soma(H, 1), T = tarefas().filter(Boolean);
    const feitas = T.filter(t => t.st === 1 && t.fe === H), pend = T.filter(t => !t.st && t.d && t.d <= H), amanha = T.filter(t => !t.st && t.d === A).sort(ordT);
    const hb = habitos().filter(h => !h.arq && habVale(h, H)), hbF = hb.filter(h => (h.log || []).includes(H));
    return topo('Fechar o dia') + `<div class="corpo fe-dia" style="max-width:720px">
      <p class="fe-sub">${E(dataBR(H).replace(/^./, c => c.toUpperCase()))}</p>
      <div class="fe-res"><div><b>${feitas.length}</b><span>${feitas.length === 1 ? 'tarefa feita' : 'tarefas feitas'}</span></div><div><b>${hbF.length}/${hb.length}</b><span>hábitos</span></div><div class="${pend.length ? 'r' : ''}"><b>${pend.length}</b><span>${pend.length === 1 ? 'pendente' : 'pendentes'}</span></div></div>
      ${hb.length ? `<div class="grp">Hábitos de hoje · quais você fez?</div><div class="fe-hab">${hb.map(h => { const on = (h.log || []).includes(H); return `<button class="${on ? 'on' : ''}" data-act="habTog" data-id="${h._id}" data-d="${H}" aria-pressed="${on}" aria-label="${E(h.nome)}: ${on ? 'feito' : 'não feito'}"><span class="fe-ck" aria-hidden="true">${on ? '✓' : ''}</span>${E(h.emoji || '')} ${E(h.nome)}</button>`; }).join('')}</div>` : ''}
      ${pend.length ? `<div class="grp red">Pendentes <button data-tr="atrAmanha">Adiar ${pend.length === 1 ? 'para amanhã' : 'as ' + pend.length + ' para amanhã'}</button></div>${pend.sort(ordT).map(t => linhaTk(t)).join('')}` : `<p class="fe-ok">✅ Nenhuma tarefa pendente hoje.</p>`}
      <div class="grp">Anotar no Segundo cérebro</div>
      <div class="fe-nota"><textarea id="feNota" rows="3" oninput="LS.set('feRasc-'+hoje(),this.value)" placeholder="O que aconteceu hoje, decisões, aprendizados…" aria-label="Nota do dia">${E(LS.get('feRasc-' + H, '') || '')}</textarea><span class="fe-st">${LS.get('feNotaOk', '') === H ? '✓ Nota de hoje já está no diário. Pode guardar outra.' : 'O rascunho fica salvo neste aparelho até você guardar.'}</span><button class="btn pri" data-fe="nota">Guardar no diário</button></div>
      <div class="grp">Amanhã · ${E(dataBR(A))}</div>${amanha.length ? amanha.slice(0, 8).map(t => linhaTk(t)).join('') + (amanha.length > 8 ? `<p class="fe-sub">+${amanha.length - 8} tarefas</p>` : '') : '<p class="fe-sub">Nada marcado ainda. Use os botões de triagem na Caixa de entrada para trazer algo para amanhã.</p>'}
      ${feitas.length ? `<details class="fe-feitas"><summary>Feitas hoje (${feitas.length})</summary>${feitas.map(t => linhaTk(t)).join('')}</details>` : ''}
    </div>`;
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-fe="nota"]'); if (!b) return;
    e.stopPropagation();
    const tx = (q('#feNota')?.value || '').trim(); if (!tx) { toast('Escreva algo antes de guardar.'); return; }
    b.disabled = true;
    const H = hoje(), id = 'diario-' + H + '-' + Math.random().toString(36).slice(2, 6), agora = new Date().toISOString();
    const { error } = await sb.from('sc_registros').insert({ id, data: { titulo: 'Diário · ' + new Date(H + 'T12:00').toLocaleDateString('pt-BR'), texto: tx, tipo: 'Diário', data: H, hora: new Date().toTimeString().slice(0, 5), area: 'Pessoal', servico: '', empresa: '', pessoas: [], tags: [], status: '', prazo: '', link: '', origem: 'fechar-dia', criadoEm: agora, atualizadoEm: agora } });
    b.disabled = false;
    if (error) { console.warn(error); toast('Não deu para guardar agora. O texto continua aqui; tente de novo.'); return; }
    q('#feNota').value = ''; LS.set('feRasc-' + H, ''); LS.set('feNotaOk', H); const st = q('.fe-st'); if (st) st.textContent = '✓ Guardado no diário de hoje. Pode guardar outra.';
    toast('Guardado no diário do Segundo cérebro.', null, '', () => window.open('https://pauloceq.github.io/cerebro/#n-' + id, '_blank', 'noopener'));
  }, true);

  // A partir das 18h, o Hoje mostra um atalho para fechar o dia
  function atalho() {
    const c = q('#main .corpo'); if (!c || S.rota !== 'hoje' || c.querySelector('.fe-atalho') || new Date().getHours() < 18) return;
    const ok = LS.get('feVisto', '') === hoje(); const ref = c.querySelector('.cel-hero') || c.querySelector('.add'); const html = ok ? '<a class="fe-atalho ok" href="#fechar">✓ <b>Dia fechado</b><span>abrir de novo</span><i>›</i></a>' : '<a class="fe-atalho" href="#fechar">🌙 <b>Fechar o dia</b><span>feito, pendente, hábitos e amanhã</span><i>›</i></a>';
    if (ref) ref.insertAdjacentHTML('afterend', html); else c.insertAdjacentHTML('afterbegin', html);
  }

  const css = document.createElement('style');
  css.textContent = `
  .fe-sub{color:var(--tx3);font-size:13.5px;margin:2px 0 12px}
  .fe-res{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 14px}.fe-res div{background:var(--card);border:1px solid var(--ln);border-radius:14px;padding:12px;text-align:center}.fe-res b{display:block;font-size:22px}.fe-res span{font-size:12.5px;color:var(--tx3)}.fe-res .r b{color:var(--red)}
  .fe-hab{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.fe-hab button{border:1px solid var(--ln);background:var(--card);color:var(--tx);border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;min-height:40px;cursor:pointer}.fe-hab button{display:inline-flex;align-items:center;gap:8px}.fe-ck{width:18px;height:18px;border-radius:50%;border:2px solid var(--tx3);display:inline-grid;place-items:center;font-size:12px;font-weight:800;line-height:1}.fe-hab button.on .fe-ck{background:var(--gre);border-color:var(--gre);color:#fff}.fe-dia{padding-bottom:140px!important}
  .fe-hab button.on{background:color-mix(in srgb,var(--gre) 16%,var(--card));border-color:var(--gre)}
  .fe-ok{background:color-mix(in srgb,var(--gre) 12%,var(--card));border-radius:12px;padding:10px 14px;font-size:14px}
  .fe-nota{display:grid;gap:8px;margin-bottom:6px}.fe-nota textarea{width:100%;border:1px solid var(--ln);border-radius:12px;background:var(--card);color:var(--tx);font:inherit;padding:10px 12px;resize:vertical}.fe-nota .btn{justify-self:start}.fe-st{font-size:12.5px;color:var(--tx3)}.fe-atalho.ok{background:var(--card);border-color:var(--ln)}
  .fe-feitas{margin-top:14px}.fe-feitas summary{cursor:pointer;color:var(--tx2);font-weight:600;padding:8px 0}
  .fe-atalho{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--ac) 10%,var(--card));border:1px solid color-mix(in srgb,var(--ac) 30%,var(--ln));color:var(--tx);text-decoration:none}.fe-atalho span{flex:1;font-size:13px;color:var(--tx3)}.fe-atalho i{font-style:normal;color:var(--tx3);font-size:18px}
  `;
  document.head.append(css);

  const od = window.desenha;
  window.desenha = function () {
    if (S.rota === 'fechar') {
      const m = q('#main'), sc = m.scrollTop;
      m.innerHTML = vFechar(); LS.set('feVisto', hoje()); nav(); tab(); det(); m.scrollTop = sc;
      try { window.RUMO_depoisFechar?.(); } catch (_) {}
      return;
    }
    const r = od.apply(this, arguments);
    try { atalho(); } catch (_) {}
    return r;
  };
})();
