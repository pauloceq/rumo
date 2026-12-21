// Rumo: envia os avisos no celular (Web Push) e recebe os botões "Feito" e "Adiar" da notificação.
// Roda a cada minuto pelo agendamento do banco (pg_cron). Não precisa de chave: só envia o que já está na hora.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Web Push (RFC 8291, aes128gcm) e VAPID (RFC 8292) só com WebCrypto, sem bibliotecas.
const te = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s: string) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const junta = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hmac = async (k: Uint8Array, d: Uint8Array) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d));

async function cifra(p256dh: string, auth: string, texto: Uint8Array) {
  const ua = deB64u(p256dh), seg = deB64u(auth);
  const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, kp.privateKey, 256));
  const prkKey = await hmac(seg, ecdh);
  const ikm = await hmac(prkKey, junta(te.encode("WebPush: info\0"), ua, asPub, new Uint8Array([1])));
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(sal, ikm);
  const cek = (await hmac(prk, junta(te.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, junta(te.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, junta(texto, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return junta(sal, rs, new Uint8Array([asPub.length]), asPub, ct);
}

async function jwtVapid(aud: string, sub: string, jwk: JsonWebKey) {
  const k = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const corpo = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(cab + "." + corpo)));
  return cab + "." + corpo + "." + b64u(sig);
}

// sub: {endpoint, keys:{p256dh, auth}}; chaves: {pub (base64url), priv (JWK em texto)}
async function enviaPush(sub: any, payload: string, chaves: { pub: string; priv: string }, contato: string) {
  const corpo = await cifra(sub.keys.p256dh, sub.keys.auth, te.encode(payload));
  const jwt = await jwtVapid(new URL(sub.endpoint).origin, contato, JSON.parse(chaves.priv));
  return fetch(sub.endpoint, { method: "POST", headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", Authorization: `vapid t=${jwt}, k=${chaves.pub}` }, body: corpo });
}


// chave de serviço: a antiga (SERVICE_ROLE) ou a nova (SECRET_KEYS), conforme o projeto
const CHAVE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => { try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return j.default || Object.values(j)[0] as string; } catch { return ""; } })();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, CHAVE, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const CONTATO = "https://pauloceq.github.io/rumo/";

// ---- datas no fuso do Paulo
const partes = (tz: string, d = new Date()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}`, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
};
const dt = (s: string) => new Date(s + "T12:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const proxD = (d: string, rep: string): string => {
  const x = dt(d);
  if (rep === "dia") x.setUTCDate(x.getUTCDate() + 1);
  else if (rep === "uteis") { do x.setUTCDate(x.getUTCDate() + 1); while (x.getUTCDay() === 0 || x.getUTCDay() === 6); }
  else if (rep === "semana") x.setUTCDate(x.getUTCDate() + 7);
  else if (rep === "quinzena") x.setUTCDate(x.getUTCDate() + 14);
  else if (rep === "mes") x.setUTCMonth(x.getUTCMonth() + 1);
  else if (rep === "ano") x.setUTCFullYear(x.getUTCFullYear() + 1);
  else if (rep.startsWith("semana:")) { const ds = rep.slice(7).split(",").map(Number); do x.setUTCDate(x.getUTCDate() + 1); while (!ds.includes(x.getUTCDay())); }
  else x.setUTCDate(x.getUTCDate() + 1);
  return iso(x);
};
const habVale = (h: any, dia: string) => { const f = h.freq || "dia", w = dt(dia).getUTCDay(); if (f.startsWith("cada:")) { const n = Math.max(1, +f.slice(5) || 1), i = h.ini || String(h.cr || "").slice(0, 10) || dia; return dia >= i && Math.round((dt(dia).getTime() - dt(i).getTime()) / 864e5) % n === 0; } return f === "dia" || (f === "uteis" && w > 0 && w < 6) || (f.startsWith("semana:") && f.slice(7).split(",").map(Number).includes(w)); };

async function enviaUsuario(uid: string, payload: Record<string, unknown>, chaves: any) {
  const { data: subs } = await sb.from("rumo_push").select("endpoint, sub").eq("user_id", uid);
  let ok = 0;
  for (const s of subs || []) {
    try {
      const r = await enviaPush(s.sub, JSON.stringify(payload), chaves, CONTATO);
      if (r.status === 404 || r.status === 410) {
        const txt = await r.text().catch(() => "");
        console.log("push recusado", r.status, txt.slice(0, 200));
        await sb.from("rumo_push").delete().eq("endpoint", s.endpoint);
        const cfg = { ...(chaves?.cfg || {}), pushErro: { st: r.status, em: new Date().toISOString(), ep: String(s.endpoint).slice(0, 60), tx: txt.slice(0, 120) } };
        if (chaves) chaves.cfg = cfg;
        await sb.from("rumo_vapid").update({ cfg }).eq("user_id", uid);
      }
      else if (r.ok) ok++;
      else console.log("push", r.status, await r.text());
    } catch (e) { console.log("push erro", String(e)); }
  }
  return ok;
}

async function roda() {
  const agora = new Date();
  const { data: cfgs } = await sb.from("rumo_vapid").select("user_id, pub, priv, cfg");
  const porUser = new Map((cfgs || []).map((c: any) => [c.user_id, c]));
  // 1) avisos marcados (tarefas e hábitos)
  const { data: av } = await sb.from("rumo_avisos").select("*").eq("enviado", false).lte("quando", agora.toISOString()).gte("quando", new Date(agora.getTime() - 864e5).toISOString()).limit(200);
  let n = 0;
  for (const a of av || []) {
    const c: any = porUser.get(a.user_id);
    const cfg = c?.cfg || {}, tz = cfg.tz || "America/Sao_Paulo", p = partes(tz, agora);
    // como no TickTick: só avisa o que ainda está aberto
    let it: any = null;
    if (a.id.startsWith("t-") || a.id.startsWith("h-")) {
      const { data } = await sb.from("rumo_itens").select("data, apagado").eq("user_id", a.user_id).eq("id", a.id.slice(2).split("@")[0]).maybeSingle();
      it = data;
      const fim = !it || it.apagado || (a.id.startsWith("t-") ? !!it.data.st : (it.data.log || []).includes(p.dia) || !!it.data.arq);
      if (fim) { await sb.from("rumo_avisos").update({ enviado: true }).eq("user_id", a.user_id).eq("id", a.id); continue; }
    }
    if (!c) continue;
    // guardado há mais de 12 horas sem nenhum aparelho para receber: não manda mais (evita uma enxurrada quando o celular voltar)
    if (agora.getTime() - new Date(a.quando).getTime() > 12 * 36e5) { await sb.from("rumo_avisos").update({ enviado: true }).eq("user_id", a.user_id).eq("id", a.id); continue; }
    const tarefa = a.id.startsWith("t-"), habito = a.id.startsWith("h-");
    const recebeu = await enviaUsuario(a.user_id, {
      title: a.titulo, body: a.corpo || "", url: (a.url || "./").replace(/[?&]ini=\d+/, ""), tag: a.id, id: a.id, token: a.token,
      acoes: tarefa || habito, fixo: tarefa || habito, ts: agora.getTime(), tipo: tarefa ? "tarefa" : habito ? "habito" : "aviso",
    }, c);
    // nenhum aparelho recebeu: o aviso fica guardado e sai assim que o celular voltar a ser cadastrado
    if (!recebeu) continue;
    n += recebeu;
    // lembrete insistente: volta a avisar a cada N minutos, por até 2 horas
    const ins = +cfg.insistir || 0, ini = a.url && /[?&]ini=(\d+)/.exec(a.url)?.[1];
    const comeco = ini ? +ini : agora.getTime();
    if (ins > 0 && a.id.startsWith("t-") && !a.id.includes("@") && agora.getTime() - comeco < 2 * 36e5) {
      const url = (a.url || "./").replace(/[?&]ini=\d+/, "");
      await sb.from("rumo_avisos").update({ quando: new Date(agora.getTime() + ins * 6e4).toISOString(), url: url + (url.includes("?") ? "&" : "?") + "ini=" + comeco }).eq("user_id", a.user_id).eq("id", a.id);
    } else {
      await sb.from("rumo_avisos").update({ enviado: true }).eq("user_id", a.user_id).eq("id", a.id);
    }
  }
  // 2) resumo da manhã e pergunta do fim do dia
  for (const c of cfgs || []) {
    const cfg = c.cfg || {}, tz = cfg.tz || "America/Sao_Paulo", p = partes(tz, agora);
    for (const tipo of ["manha", "noite"]) {
      if (!cfg[tipo] || cfg[tipo] !== p.hm) continue;
      const id = `${tipo}-${p.dia}`;
      const { error } = await sb.from("rumo_avisos").insert({ user_id: c.user_id, id, quando: agora.toISOString(), titulo: tipo, enviado: true, token: crypto.randomUUID() });
      if (error) continue; // já enviado hoje
      const { data: its } = await sb.from("rumo_itens").select("id, k, data").eq("user_id", c.user_id).eq("apagado", false).in("k", ["tarefa", "habito"]);
      const T = (its || []).filter((i: any) => i.k === "tarefa" && !i.data.st && i.data.d && i.data.d <= p.dia);
      const hoje = T.filter((i: any) => i.data.d === p.dia), atras = T.filter((i: any) => i.data.d < p.dia);
      const H = (its || []).filter((i: any) => i.k === "habito" && !i.data.arq && habVale(i.data, p.dia));
      let title = "", body = "", url = "./#hoje";
      if (tipo === "manha") {
        title = hoje.length ? `Hoje: ${hoje.length} ${hoje.length === 1 ? "tarefa" : "tarefas"}` + (atras.length ? `, ${atras.length} ${atras.length === 1 ? "atrasada" : "atrasadas"}` : "") : "Nada marcado para hoje";
        const ord = [...hoje].sort((a: any, b: any) => (a.data.h || "99").localeCompare(b.data.h || "99"));
        body = ord.slice(0, 5).map((i: any) => (i.data.h ? i.data.h + "  " : "•  ") + i.data.t).join("\n") + (ord.length > 5 ? `\n+${ord.length - 5} mais` : "") + (!hoje.length && atras.length ? `${atras.length} ${atras.length === 1 ? "tarefa atrasada" : "tarefas atrasadas"}` : "");
      } else {
        const falta = H.filter((h: any) => !(h.data.log || []).includes(p.dia));
        title = "Fim do dia: quais atividades você fez hoje?";
        body = (falta.length ? "Falta marcar: " + falta.map((h: any) => h.data.nome).join(", ") : "Todos os hábitos de hoje marcados. 👏") + (hoje.length ? `\n${hoje.length} tarefa(s) de hoje ainda abertas` : "");
        url = "./#habitos";
      }
      n += await enviaUsuario(c.user_id, { title, body, url, tag: id }, c);
    }
  }
  return { enviados: n };
}

// botões da notificação: "feito" e "adiar"
async function acao(b: any) {
  if (b?.acao === "troca") {
    const velho = String(b.velho || ""), novo = b.sub;
    if (!velho.startsWith("https://") || !novo?.endpoint || !String(novo.endpoint).startsWith("https://")) return resp({ erro: "pedido inválido" }, 400);
    const { data: v } = await sb.from("rumo_push").select("user_id, aparelho").eq("endpoint", velho).maybeSingle();
    if (!v) return resp({ erro: "aparelho não encontrado" }, 404);
    await sb.from("rumo_push").delete().eq("endpoint", velho);
    await sb.from("rumo_push").upsert({ user_id: v.user_id, endpoint: novo.endpoint, sub: novo, aparelho: v.aparelho }, { onConflict: "endpoint" });
    return resp({ ok: true });
  }
  if (!b?.id || !b?.token || !["feito", "adiar"].includes(b.acao)) return resp({ erro: "pedido inválido" }, 400);
  const { data: a } = await sb.from("rumo_avisos").select("*").eq("id", b.id).eq("token", b.token).maybeSingle();
  if (!a) return resp({ erro: "aviso não encontrado" }, 404);
  if (b.acao === "adiar") {
    const min = Math.min(Math.max(+b.min || 15, 1), 60 * 24 * 7);
    await sb.from("rumo_avisos").update({ quando: new Date(Date.now() + min * 6e4).toISOString(), enviado: false, url: (a.url || "./").replace(/[?&]ini=\d+/, "") }).eq("user_id", a.user_id).eq("id", a.id);
    return resp({ ok: true });
  }
  const iid = a.id.slice(2).split("@")[0];
  const { data: it } = await sb.from("rumo_itens").select("*").eq("user_id", a.user_id).eq("id", iid).maybeSingle();
  if (!it) return resp({ erro: "tarefa não encontrada" }, 404);
  const d = { ...it.data }, cfg: any = (await sb.from("rumo_vapid").select("cfg").eq("user_id", a.user_id).maybeSingle()).data?.cfg || {};
  const hoje = partes(cfg.tz || "America/Sao_Paulo").dia;
  await sb.from("rumo_avisos").update({ enviado: true }).eq("user_id", a.user_id).or(`id.eq.${a.id.split("@")[0]},id.like.${a.id.split("@")[0]}@*`);
  if (a.id.startsWith("h-")) {
    d.log = [...new Set([...(d.log || []), hoje])].slice(-800);
  } else if (d.rep && d.d) {
    let n = proxD(d.d, d.rep);
    while (n <= hoje) n = proxD(n, d.rep);
    d.feitos = [...(d.feitos || []), hoje].slice(-400);
    d.d = n;
    d.sub = (d.sub || []).map((s: any) => ({ ...s, f: false }));
  } else { d.st = 1; d.fe = hoje; }
  await sb.from("rumo_itens").update({ data: d, updated_at: new Date().toISOString() }).eq("user_id", a.user_id).eq("id", iid);
  return resp({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      if (b && b.acao) return await acao(b);
    }
    return resp(await roda());
  } catch (e) { console.log(String(e)); return resp({ erro: String(e) }, 500); }
});
