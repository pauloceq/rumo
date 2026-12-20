// Rumo: visualizações do calendário como no TickTick — Lista, Ano, Mês, Semana, 3 Dias e Dia.
(() => {
  'use strict';
  const q = s => document.querySelector(s), qq = s => [...document.querySelectorAll(s)];
  const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const VIS = [
    ['lista', 'Lista', ic('<rect x="4" y="4" width="16" height="6" rx="2"/><path d="M4 14h16M4 18h16"/>')],
    ['ano', 'Ano', ic('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>')],
    ['mes', 'Mês', ic('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 12h17M12 3.5v17"/>')],
    ['semana', 'Semana', ic('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 3.5v17M12 3.5v17M16 3.5v17"/>')],
    ['3dias', '3 Dias', ic('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.2 3.5v17M14.8 3.5v17"/>')],
    ['dia', 'Dia', ic('<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 3h16M4 21h16"/>')],
  ];
  const css = document.createElement('style');
  css.textContent = `
  .cv-bt{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 10px;border-radius:12px;border:0;background:var(--bg2);color:var(--tx);font:inherit;font-size:14px;font-weight:500}
  .cv-bt svg{color:var(--ac)}
  .cv-nav{display:inline-flex;gap:2px}
  #cvM{position:fixed;z-index:81;top:calc(56px + env(safe-area-inset-top));right:12px;width:min(300px,calc(100vw - 24px));background:var(--card,var(--bg));color:var(--tx);border:1px solid var(--ln);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.3);padding:8px 0}
  #cvV{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.25)}
  #cvM button{display:flex;align-items:center;gap:16px;width:100%;min-height:52px;padding:8px 20px;border:0;background:none;color:inherit;font:inherit;font-size:16px;text-align:left}
  #cvM button:hover{background:var(--bg2)}#cvM button.on{color:var(--ac)}#cvM button span{flex:1}#cvM svg{color:var(--tx2)}#cvM button.on svg{color:var(--ac)}
  .cv-strip{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;margin:4px 0 14px;user-select:none}
  .cv-strip .w{font-size:13px;color:var(--tx3);margin-bottom:6px}
  .cv-strip button{border:0;background:none;color:var(--tx);font:inherit;font-size:18px;font-weight:600;width:44px;height:44px;border-radius:50%;margin:0 auto;display:grid;place-items:center;position:relative;font-variant-numeric:tabular-nums}
  .cv-strip button.hj{color:var(--ac)}
  .cv-strip button.on{background:var(--ac);color:#fff}
  .cv-strip button i{position:absolute;bottom:2px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--ac)}
  .cv-strip button.on i{background:#fff}
  .cv-tl{display:grid;grid-template-columns:54px 22px 1fr;column-gap:8px}
  .cv-tl .hr{font-size:13.5px;color:var(--tx2);padding-top:15px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .cv-tl .ln{position:relative;display:flex;justify-content:center}
  .cv-tl .ln::after{content:'';position:absolute;top:36px;bottom:-12px;width:1.5px;background:var(--ln)}
  .cv-tl .ln:nth-last-child(2)::after{display:none}
  .cv-tl .pt{margin-top:13px;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--tx3);display:grid;place-items:center;font-size:12px;background:var(--bg);z-index:1;padding:0}
  .cv-tl .pt.hb{border:0;background:var(--ac2);font-size:13px}
  .cv-tl .pt.f{background:var(--tx3);border-color:var(--tx3)}
  .cv-tl .cd{margin:4px 0 8px;padding:12px 14px;border-radius:14px;background:var(--bg2);font-size:15.5px;line-height:1.3;cursor:pointer;display:flex;gap:8px;align-items:center}
  .cv-tl .cd span{flex:1}.cv-tl .cd.f span{text-decoration:line-through;color:var(--tx3)}
  .cv-tl .cd small{color:var(--tx3);font-size:12px}
  .cv-ano{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px 12px}
  .cv-ano .m h4{margin:0 0 6px;font-size:14px;text-transform:capitalize}
  .cv-ano .m.at h4{color:var(--ac)}
  .cv-ano .g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;font-size:10.5px;text-align:center}
  .cv-ano .g span{aspect-ratio:1;display:grid;place-items:center;border-radius:6px;color:var(--tx2);cursor:pointer;font-variant-numeric:tabular-nums}
  .cv-ano .g span.t1{background:color-mix(in srgb,var(--ac) 18%,transparent);color:var(--tx)}
  .cv-ano .g span.t2{background:color-mix(in srgb,var(--ac) 38%,transparent);color:var(--tx)}
  .cv-ano .g span.t3{background:var(--ac);color:#fff}
  .cv-ano .g span.hj{outline:2px solid var(--ac);outline-offset:-2px;font-weight:700}
  .cv-ano .g b{font-weight:500;color:var(--tx3)}
  .cv-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .cv-3 .col{border:1px solid var(--ln);border-radius:14px;padding:8px;min-height:300px}
  .cv-3 .col.hj{border-color:var(--ac)}
  .cv-3 h4{margin:0 0 6px;font-size:13px;text-align:center}.cv-3 h4 b{display:block;font-size:20px}
  .cv-3 .col.hj h4 b{color:var(--ac)}
  .cv-3 .ev{white-space:normal;font-size:12.5px;padding:6px 7px;border-radius:8px;margin-top:5px;cursor:pointer}
  .cv-3 .ev b{display:block;font-size:11px;opacity:.75}`;
  document.head.appendChild(css);

  const modo = () => LS.get('calModo', 'mes');
  const ponto = () => `<button class="cv-bt" data-cv="menu" aria-label="Trocar visualização">${(VIS.find(v => v[0] === modo()) || VIS[2])[2]}<span>${(VIS.find(v => v[0] === modo()) || VIS[2])[1]}</span></button>`;
  const navB = (n, rot) => `<span class="cv-nav"><button class="ico" data-cv="nav" data-n="-${n}" aria-label="Anterior">${I('esq')}</button><button class="btn sm" data-cv="nav" data-n="0">Hoje</button><button class="ico" data-cv="nav" data-n="${n}" aria-label="Próximo">${I('dir')}</button></span>`;

  // tudo o que cai em cada dia (tarefas, repetições previstas e concluídas)
  function porDia(ini, fim) {
    const P = {}, add = (d, t, prev) => (P[d] = P[d] || []).push({ t, prev });
    for (const t of tarefas().filter(t => t && t.d)) {
      if (t.d >= ini && t.d <= fim) add(t.d, t, false);
      if (t.rep && !t.st) { let n = t.d, k = 0; while (k++ < 400) { n = proxD(n, t.rep); if (n > fim) break; if (n >= ini) add(n, t, true); } }
      for (const f of t.feitos || []) if (f >= ini && f <= fim) add(f, { ...t, st: 1 }, false);
    }
    return P;
  }

  function vListaCal() {
    const sel = S.calD || hoje(), h0 = hoje(), ini = soma(sel, -dt(sel).getDay()), dias = [...Array(7)].map((_, i) => soma(ini, i));
    const P = porDia(dias[0], dias[6]);
    const habs = d => habitos().filter(h => !h.arq && habVale(h, d));
    const tem = d => (P[d] || []).length || habs(d).some(h => h.hora);
    const strip = `<div class="cv-strip">${dias.map(d => `<div><div class="w">${DSc[dt(d).getDay()]}.</div><button data-cv="dia" data-d="${d}" class="${d === sel ? 'on' : ''}${d === h0 ? ' hj' : ''}" aria-label="${longa(d)}">${+d.slice(8)}${tem(d) ? '<i></i>' : ''}</button></div>`).join('')}</div>`;
    const L = (P[sel] || []).map(x => ({ k: 't', h: x.t.h || '', t: x.t, prev: x.prev }));
    habs(sel).forEach(h => L.push({ k: 'h', h: h.hora || '', hb: h, f: (h.log || []).includes(sel) }));
    L.sort((a, b) => (a.h || '').localeCompare(b.h || '') || (a.k === 't' && b.k === 't' ? ordT(a.t, b.t) : 0));
    const rot = `${+sel.slice(8)}/${sel.slice(5, 7)}`;
    const linha = x => {
      if (x.k === 'h') return `<div class="hr">${x.h || rot}</div><div class="ln"><button class="pt hb" data-act="habTog" data-id="${x.hb._id}" data-d="${sel}" aria-label="${x.f ? 'Desmarcar' : 'Marcar'} ${E(x.hb.nome)}">${x.f ? '✓' : (x.hb.emoji || '✅')}</button></div><div class="cd${x.f ? ' f' : ''}" data-go="habitos"><span>${E(x.hb.nome)}</span><small>hábito</small></div>`;
      const t = x.t, f = !!t.st;
      return `<div class="hr">${x.h || rot}</div><div class="ln">${x.prev ? '<span class="pt"></span>' : `<button class="pt${f ? ' f' : ''}" data-act="ck" data-id="${t._id}" aria-label="${f ? 'Reabrir' : 'Concluir'} ${E(t.t)}"></button>`}</div><div class="cd${f ? ' f' : ''}" ${x.prev ? '' : `data-tk="${t._id}"`}><span>${E(t.t)}</span>${x.prev ? '<small>repete</small>' : ''}${t.d && t.h && !f && lembsTk(t).length ? `<small>${I('sino')}</small>` : ''}</div>`;
    };
    const tit = `${MES[dt(sel).getMonth()][0].toUpperCase() + MES[dt(sel).getMonth()].slice(1)}`;
    return topo(tit, ponto() + navB(7)) + `<div class="corpo">${strip}${L.length ? `<div class="cv-tl">${L.map(linha).join('')}</div>` : vazio('🗓️', 'Nada marcado neste dia.')}</div>`;
  }

  function vAno() {
    const a = +(S.calD || hoje()).slice(0, 4), h0 = hoje();
    const P = porDia(`${a}-01-01`, `${a}-12-31`);
    const meses = [...Array(12)].map((_, m) => {
      const ini = new Date(a, m, 1), n = new Date(a, m + 1, 0).getDate(), vaz = ini.getDay();
      const cel = [...Array(vaz)].map(() => '<i></i>').concat([...Array(n)].map((_, i) => {
        const d = `${a}-${pad(m + 1)}-${pad(i + 1)}`, c = (P[d] || []).length;
        return `<span class="${c >= 4 ? 't3' : c >= 2 ? 't2' : c ? 't1' : ''}${d === h0 ? ' hj' : ''}" data-cv="anoDia" data-d="${d}" title="${c} tarefa(s)">${i + 1}</span>`;
      }));
      return `<div class="m${h0.slice(0, 7) === `${a}-${pad(m + 1)}` ? ' at' : ''}"><h4>${MES[m]}</h4><div class="g">${DSc.map(w => `<b>${w[0].toUpperCase()}</b>`).join('')}${cel.join('')}</div></div>`;
    }).join('');
    return topo(String(a), ponto() + navB('ano')) + `<div class="corpo"><div class="cv-ano">${meses}</div><p style="color:var(--tx3);font-size:12px;margin-top:14px">Quanto mais forte a cor, mais tarefas no dia. Toque num dia para abrir.</p></div>`;
  }

  function v3() {
    const sel = S.calD || hoje(), h0 = hoje(), dias = [sel, soma(sel, 1), soma(sel, 2)];
    const P = porDia(dias[0], dias[2]);
    const col = d => {
      const L = (P[d] || []).sort((x, y) => (x.t.h || '').localeCompare(y.t.h || '') || ordT(x.t, y.t));
      const H = habitos().filter(h => !h.arq && habVale(h, d) && h.hora);
      return `<div class="col${d === h0 ? ' hj' : ''}"><h4>${DSc[dt(d).getDay()]}<b>${+d.slice(8)}</b></h4>${L.map(x => `<div class="ev p${+x.t.pri || 0}${x.t.st ? ' f' : ''}${x.prev ? ' prev' : ''}" ${x.prev ? '' : `data-tk="${x.t._id}"`}>${x.t.h ? `<b>${x.t.h}</b>` : ''}${E(x.t.t)}</div>`).join('')}${H.map(h => `<div class="ev" data-go="habitos" style="background:var(--bg2)"><b>${h.hora}</b>${h.emoji || '✅'} ${E(h.nome)}</div>`).join('')}${!L.length && !H.length ? '<p style="color:var(--tx3);font-size:12px;text-align:center">—</p>' : ''}</div>`;
    };
    const tit = `${+dias[0].slice(8)} – ${+dias[2].slice(8)} ${MES[dt(dias[2]).getMonth()].slice(0, 3)}`;
    return topo(tit, ponto() + navB(3)) + `<div class="corpo"><div class="cv-3">${dias.map(col).join('')}</div></div>`;
  }

  const orig = window.vCal;
  window.vCal = function () {
    const m = modo();
    if (m === 'lista') return vListaCal();
    if (m === 'ano') return vAno();
    if (m === '3dias') return v3();
    return orig.apply(this, arguments);
  };

  // nas vistas antigas (Mês, Semana, Dia) troca os botões pelo seletor
  const od = window.desenha;
  window.desenha = function () {
    const r = od.apply(this, arguments);
    try { const sg = q('#main .topo .seg'); if (S.rota === 'calendario' && sg) sg.outerHTML = ponto(); } catch (_) {}
    return r;
  };

  const fechaM = () => { q('#cvM')?.remove(); q('#cvV')?.remove(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cv]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.cv;
    if (a === 'menu') {
      fechaM();
      const v = document.createElement('div'); v.id = 'cvV'; v.addEventListener('click', fechaM);
      const m = document.createElement('div'); m.id = 'cvM'; m.setAttribute('role', 'menu');
      m.innerHTML = VIS.map(([k, n, i]) => `<button data-cv="set" data-k="${k}" class="${modo() === k ? 'on' : ''}">${i}<span>${n}</span>${modo() === k ? ic('<path d="m5 12 4.5 4.5L19 7"/>') : ''}</button>`).join('');
      document.body.append(v, m); return;
    }
    if (a === 'set') { LS.set('calModo', b.dataset.k); fechaM(); desenha(); return; }
    if (a === 'dia') { S.calD = b.dataset.d; desenha(); return; }
    if (a === 'anoDia') { S.calD = b.dataset.d; LS.set('calModo', 'lista'); desenha(); return; }
    if (a === 'nav') {
      const n = b.dataset.n, base = S.calD || hoje();
      if (n === '0') S.calD = hoje();
      else if (/ano/.test(n)) { const y = +base.slice(0, 4) + (n.startsWith('-') ? -1 : 1); S.calD = `${y}${base.slice(4)}`; }
      else S.calD = soma(base, +n);
      desenha(); return;
    }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fechaM(); });

  // arrastar de lado na faixa da semana (Lista) e na de 3 dias
  let sx = null;
  document.addEventListener('touchstart', e => { sx = S.rota === 'calendario' && ['lista', '3dias'].includes(modo()) && e.target.closest('.cv-strip,.cv-3') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) < 60) return; const n = modo() === 'lista' ? 7 : 3; S.calD = soma(S.calD || hoje(), dx < 0 ? n : -n); desenha(); }, { passive: true });
})();
