// Segundo cérebro fora do Claude: troca o banco do artifact pelo Supabase (o mesmo do Rumo e do mesmo login).
// Imita a parte da API que o app usa: db.doc(...).set/update/delete e db.collection(...).where/orderBy/limit/get/onSnapshot.
(function () {
  const URL_SB = 'https://oggbfkdmbuwadoafnncd.supabase.co', CHAVE = 'sb_publishable_CYMr6j-ZMmqsOwMjWA4BIQ_sDL7lBGQ', T = 'sc_registros';
  const sb = window.supabase.createClient(URL_SB, CHAVE, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'rumo-auth' } });
  const cache = new Map(); // id -> data
  const subs = new Set();
  let user = null;

  const snap = list => ({ docs: list.map(([id, d]) => ({ id, data: () => ({ ...d }) })) });
  const ordem = (lista, campo, dir) => lista.sort((a, b) => { const x = a[1]?.[campo] ?? '', y = b[1]?.[campo] ?? ''; return (x < y ? -1 : x > y ? 1 : 0) * (dir === 'desc' ? -1 : 1); });

  async function puxaTudo() {
    const fora = new Map();
    for (let de = 0; ; de += 1000) {
      const { data, error } = await sb.from(T).select('id,data').range(de, de + 999);
      if (error) throw error;
      for (const r of data) fora.set(r.id, r.data || {});
      if (data.length < 1000) break;
    }
    cache.clear(); for (const [k, v] of fora) cache.set(k, v);
  }
  function avisa() { for (const q of subs) try { q.cb(q.run()); } catch (e) { console.warn(e); } }

  class Consulta {
    constructor(f = [], o = null, l = 1000) { this.f = f; this.o = o; this.l = l; }
    where(c, op, v) { return new Consulta([...this.f, [c, op, v]], this.o, this.l); }
    orderBy(c, d = 'asc') { return new Consulta(this.f, [c, d], this.l); }
    limit(n) { return new Consulta(this.f, this.o, n); }
    run() {
      let l = [...cache.entries()].filter(([, d]) => this.f.every(([c, op, v]) => { const x = d?.[c]; return op === '<=' ? x <= v : op === '>=' ? x >= v : op === '<' ? x < v : op === '>' ? x > v : op === '==' ? x === v : true; }));
      if (this.o) ordem(l, this.o[0], this.o[1]);
      return snap(l.slice(0, this.l));
    }
    async get() { if (!cache.size) await puxaTudo(); return this.run(); }
    onSnapshot(cb, erro) {
      const q = { cb, run: () => this.run() }; subs.add(q);
      puxaTudo().then(() => cb(this.run())).catch(e => erro && erro(e));
      return () => subs.delete(q);
    }
  }
  const doc = path => {
    const id = path.split('/')[1];
    return {
      async set(obj) { const { error } = await sb.from(T).upsert({ id, data: obj }); if (error) throw error; cache.set(id, obj); avisa(); },
      async update(p) { const d = { ...(cache.get(id) || {}), ...p }; const { error } = await sb.from(T).upsert({ id, data: d }); if (error) throw error; cache.set(id, d); avisa(); },
      async delete() { const { error } = await sb.from(T).delete().eq('id', id); if (error) throw error; cache.delete(id); avisa(); },
    };
  };
  const db = { doc, collection: () => new Consulta() };

  // Novidades de outros aparelhos e do Duet: puxa de novo ao voltar para o app e a cada minuto.
  const atualiza = () => { if (user && document.visibilityState === 'visible') puxaTudo().then(avisa).catch(() => {}); };
  document.addEventListener('visibilitychange', atualiza);
  setInterval(atualiza, 60000);

  // Login: o mesmo do Rumo e do Finanças. Quem digita a senha é o Paulo.
  async function entra() {
    const { data } = await sb.auth.getSession();
    if (data.session) { user = data.session.user; return; }
    await new Promise(ok => {
      const d = document.createElement('div');
      d.id = 'sc-login';
      d.innerHTML = `<form style="position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#f8fafc;font:16px Inter,system-ui,sans-serif">
        <div style="width:min(340px,90vw);display:grid;gap:12px">
          <h1 style="margin:0;font-size:24px">🧠 Segundo cérebro</h1>
          <p style="margin:0;color:#4b5563">Entre com o mesmo e-mail e senha do Rumo.</p>
          <input id="sc-e" type="email" autocomplete="username" placeholder="E-mail" required style="padding:12px;border:1px solid #c9d1de;border-radius:10px;font:inherit">
          <input id="sc-s" type="password" autocomplete="current-password" placeholder="Senha" required style="padding:12px;border:1px solid #c9d1de;border-radius:10px;font:inherit">
          <button style="padding:12px;border:0;border-radius:10px;background:#3b66f5;color:#fff;font:inherit;font-weight:600">Entrar</button>
          <p id="sc-m" style="margin:0;color:#c62828;min-height:1.2em"></p>
        </div></form>`;
      document.body.appendChild(d);
      d.querySelector('form').onsubmit = async ev => {
        ev.preventDefault();
        const { data, error } = await sb.auth.signInWithPassword({ email: d.querySelector('#sc-e').value.trim(), password: d.querySelector('#sc-s').value });
        if (error) { d.querySelector('#sc-m').textContent = 'Não deu para entrar. Confira e-mail e senha.'; return; }
        user = data.user; d.remove(); ok();
      };
    });
  }
  const pronto = new Promise(ok => { if (document.body) entra().then(ok); else document.addEventListener('DOMContentLoaded', () => entra().then(ok)); });

  window.claude = { use: async nome => (nome === 'db' ? (await pronto, db) : null) };
  // Para o Duet e para importar: SC.grava(id, dados) e SC.lista().
  window.SC = {
    pronto,
    grava: async (id, dados) => { await pronto; await doc('registros/' + id).set(dados); return 'gravado ' + id; },
    junta: async (id, parte) => { await pronto; await doc('registros/' + id).update(parte); return 'atualizado ' + id; },
    le: async id => { await pronto; if (!cache.size) await puxaTudo(); return cache.get(id) || null; },
    todos: async (filtro = () => true) => { await pronto; await puxaTudo(); return [...cache.entries()].map(([id, d]) => ({ id, ...d })).filter(filtro); },
    lista: async () => { await pronto; await puxaTudo(); return [...cache.keys()]; },
    importa: async linhas => { await pronto; let n = 0; for (let i = 0; i < linhas.length; i += 50) { const { error } = await sb.from(T).upsert(linhas.slice(i, i + 50).map(r => ({ id: r.id, data: r.data }))); if (error) throw error; n += Math.min(50, linhas.length - i); } await puxaTudo(); avisa(); return n; },
    sai: () => sb.auth.signOut().then(() => location.reload()),
  };
})();
