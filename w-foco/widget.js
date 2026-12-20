// Rumo · Foco. Minutos de foco e tarefas concluídas em cada um dos últimos 7 dias.
// Os dados chegam em data.json (o mesmo resumo do widget Rumo Hoje), que o Duet atualiza.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), ink25: P("#B8C0CE", "#4A5163"), box: P("#E8EEFF", "#1B2133"),
};
const APP = "https://pauloceq.github.io/rumo/";
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const text = v => (typeof v === "string" ? v.trim() : "");
const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? text(v) : "");
const dayOfIso = v => Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const wk = (day, loc) => formatOf(loc, { weekday: "short", timeZone: "UTC" }).format(new Date(day * DAY)).replace(".", "").slice(0, 3);
const sayMin = m => (m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) : ""));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const seven = v => { const a = (Array.isArray(v) ? v : []).slice(-7).map(n => Math.max(0, Math.round(+n) || 0)); while (a.length < 7) a.unshift(0); return a; };

widget = {
  initialState: { at: 0, dia: "", foco: [0, 0, 0, 0, 0, 0, 0], feitas: [0, 0, 0, 0, 0, 0, 0] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    s.at = isNaN(at) ? 0 : at;
    s.dia = iso(d?.dia);
    s.foco = seven(d?.foco);
    s.feitas = seven(d?.feitas);
  },
  timeline(ctx) { return midnights(ctx.now, 3); },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), loc = ctx.locale;
    const last = s.dia ? dayOfIso(s.dia) : 0, focoT = s.foco.reduce((a, b) => a + b, 0), feitasT = s.feitas.reduce((a, b) => a + b, 0);
    const old = s.at && ctx.now - s.at > 2 * DAY + HOUR;
    const headW = f === "wide" ? (W - 2 * E - 16) * 0.4 : W - 2 * E;
    const label = old ? "Há " + Math.floor((ctx.now - s.at) / DAY) + " dias" : headW >= 140 ? "Foco · 7 dias" : "Foco";
    const hero = !s.at ? "Em breve" : focoT ? sayMin(focoT) : "Sem foco";
    const sub = s.at ? feitasT + (feitasT === 1 ? " concluída" : " concluídas") : "";
    // A strip of 7 days: each day a dot on the base line, a bar that grows out of it; the last day lit.
    const strip = (vals, h, says, room = W - 2 * E) => { const top = Math.max(1, ...vals), colW = room / 7, w = Math.min(14, colW * 0.4);
      return Row(M.fillMaxWidth().height(h + 22).semantics({ contentDescription: says }), { horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.Bottom },
        vals.map((v, i) => Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
          Box(M.size(w, Math.max(w, v / top * h)).background(i === 6 ? K.accent : v > 0 ? K.ink : K.ink25, CircleShape)),
          s.dia ? say(colW < 34 ? wk(last - 6 + i, loc).slice(0, 1).toUpperCase() : wk(last - 6 + i, loc), 13, i === 6 ? SemiBold : Normal, i === 6 ? K.ink : K.soft) : null))); };
    const head = Column(M.fillMaxWidth().clickable(openUrl(APP + "#foco")), { verticalArrangement: Arrangement.spacedBy(4) },
      say(label, 15, Normal, K.soft), say(hero, headW < 200 || H < 200 ? 20 : 28, Bold, K.ink, M, { maxLines: 2 }), sub && H >= 170 ? say(sub, W < 250 ? 13 : 15, Normal, K.soft) : null);
    const part = (title, vals, h, says, room) => Column(M.fillMaxWidth().clickable(openUrl(APP + "#stats")), { verticalArrangement: Arrangement.spacedBy(6) }, say(title, 13, SemiBold, K.soft), strip(vals, h, says, room));
    const focoSays = "Foco por dia: " + s.foco.join(", ") + " minutos", feitasSays = "Concluídas por dia: " + s.feitas.join(", ");
    if (f === "wide" && H < 170) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(0.4), say(label, 13, Normal, K.soft), say(hero, 20, Bold, K.ink, M, { maxLines: 2 })), Box(M.weight(0.6), strip(s.foco, Math.max(16, H - 70), focoSays, (W - 2 * E - 16) * 0.6))));
    if (f === "wide") return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding(E), { horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(0.4), head), Column(M.weight(0.6).fillMaxHeight(), { verticalArrangement: Arrangement.spacedBy(12, Alignment.Bottom) },
        part("Minutos de foco", s.foco, Math.max(16, (H - 2 * E - 2 * 45 - 12) / 2), focoSays, (W - 2 * E - 16) * 0.6),
        part("Concluídas", s.feitas, Math.max(16, (H - 2 * E - 2 * 45 - 12) / 2), feitasSays, (W - 2 * E - 16) * 0.6))));
    const tiny = H < 190;
    if (tiny) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(8) }, head, Spacer(M.weight(1)), strip(s.foco, Math.max(16, Math.min(80, H - 2 * E - 130)), focoSays)));
    const both = H >= 330, days = H >= 520;
    const headH = 15 * 1.2 + 4 + (headW < 200 || H < 200 ? 20 * 2 : 28 * 1.25) + (sub && H >= 170 ? 4 + 17 : 0);
    const avail = H - 2 * E - headH - 16 - (days ? 7 * 24 + 40 : 0), nParts = both ? 2 : 1;
    const each = Math.max(16, Math.min(80, (avail - nParts * (17 + 6 + 22) - (nParts - 1) * 16) / nParts));
    const rows = days ? Column(M.fillMaxWidth().clickable(openUrl(APP + "#stats")), { verticalArrangement: Arrangement.spacedBy(6) },
      say(W < 200 ? "Min · ✓" : "Por dia", 13, SemiBold, K.soft),
      s.foco.map((v, i) => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8) },
        say(s.dia ? (W < 200 ? wk(last - 6 + i, loc).slice(0, 1).toUpperCase() : wk(last - 6 + i, loc)) : "", 13, i === 6 ? SemiBold : Normal, K.ink, M.weight(1)),
        say(W < 200 ? String(v) : sayMin(v), 13, Normal, K.soft, M, { fontFeatureSettings: "tnum" }), say(s.feitas[i] + " ✓", 13, Normal, K.soft, M.width(W < 200 ? 30 : 40), { fontFeatureSettings: "tnum", textAlign: TextAlign.End })))) : null;
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(16) },
      head, part("Minutos de foco", s.foco, each, focoSays), both ? part("Concluídas", s.feitas, each, feitasSays) : null, rows));
  },
};
