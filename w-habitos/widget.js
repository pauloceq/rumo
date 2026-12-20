// Rumo · Hábitos. Mapa de calor de cada hábito nas últimas semanas e a sequência atual.
// Os dados chegam em data.json (o mesmo resumo do widget Rumo Hoje), que o Duet atualiza.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), empty: P("#DDE3EE", "#2A3040"), box: P("#E8EEFF", "#1B2133"),
};
const APP = "https://pauloceq.github.io/rumo/";
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const text = v => (typeof v === "string" ? v.trim() : "");
const dias = n => n + (n === 1 ? " dia" : " dias");
// A day: 1 done, 0 due and not done (today: still open), null not due.
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const cells = (l, n) => [...l.slice(-n).padStart(n, "-")].map(c => (c === "x" ? 1 : 0));

widget = {
  initialState: { at: 0, hist: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    s.at = isNaN(at) ? 0 : at;
    s.hist = (d && Array.isArray(d.hist) ? d.hist : []).filter(h => h && text(h.t)).slice(0, 12).map(h => ({ t: text(h.t), s: Math.max(0, Math.round(+h.s) || 0), l: (typeof h.l === "string" ? h.l : "").replace(/[^xo.\-]/g, "-").slice(-84) }));
  },
  timeline(ctx) { return midnights(ctx.now, 3); },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), n = s.hist.length;
    const best = s.hist.reduce((b, h) => (h.s > (b?.s ?? -1) ? h : b), null);
    const hero = !s.at ? "Em breve" : !n ? "Sem hábitos" : best.s ? dias(best.s) : "Começa hoje";
    const label = best?.s ? "Maior sequência" : "Hábitos";
    const old = s.at && ctx.now - s.at > 2 * DAY + HOUR;
    const sub = !n ? "" : old ? "há " + Math.floor((ctx.now - s.at) / DAY) + " dias" : best?.s ? best.t : n + " hábitos";
    // Each habit: its name, its streak, and its last days as dots.
    const side = f === "wide", listW = side ? (W - 2 * E) * 0.6 - 8 : W - 2 * E, inline = listW >= 220;
    const cell = inline ? (W >= 300 ? 14 : 12) : Math.max(6, Math.min(12, (listW - 40) / 7)), days = 7, cols = 7, dotsH = cell;
    const fs = Math.min(ctx.fontScale, 1.3), nameW = inline ? listW - cell * 7 - 56 : listW;
    const lines = t => Math.min(3, Math.max(1, Math.ceil([...t].reduce((w, c) => w + (/[A-ZÀ-Ý]/.test(c) ? 0.72 : c > '\u2E7F' ? 1.1 : 0.58), 0) * 13 * fs / (nameW * 0.9))));
    const hOf = h => inline ? 12 + Math.max(lines(h.t) * 17 * fs, cell) : 12 + lines(h.t) * 17 * fs + 6 + Math.max(cell, 17 * fs);
    const head = Column(M.fillMaxWidth().heightIn({ min: 40 }).clickable(openUrl(APP + "#habitos")).padding({ bottom: 12 }), { verticalArrangement: Arrangement.spacedBy(4) },
      say(label, 15, Normal, K.soft), say(hero, W < 250 || H < 200 || side ? 20 : 28, Bold, K.ink, M, { maxLines: 2 }), sub && (f !== "small" || H >= 260) ? say(sub, 15, Normal, K.soft, M, { maxLines: 2 }) : null);
    const headH = side ? 0 : 15 * 1.2 + 4 + (W < 250 || H < 200 ? 20 * 2 : 28) * 1.25 + (f !== "small" || H >= 260 ? 4 + 15 * 1.3 * 2 : 0) + 12;
    const big = false;
    // Large: all habits together, day by day, for 12 weeks.
    const sum = Array.from({ length: 84 }, (_, i) => { const due = s.hist.filter(h => "xo.".includes(h.l[h.l.length - 84 + i] ?? "-")), done = due.filter(h => h.l[h.l.length - 84 + i] === "x"); return due.length ? done.length / due.length : 0; });
    const bigCell = Math.min(16, (W - 2 * E) / 12), bigH = big ? bigCell * 7 + 30 : 0;
    const room = (side ? H - 2 * E : H - E - headH - bigH - 8);
    const hs = s.hist.map(hOf); let k = 1; while (k < hs.length && hs.slice(0, k + 1).reduce((a, b) => a + b, 0) <= room) k++;
    const share = Math.max(1, hs.slice(0, k).reduce((a, b) => a + b, 0)) / fs;
    const dots = h => Dots(M.size(cell * 7, cell).semantics({ contentDescription: h.t + ": " + [...h.l.slice(-7)].filter(c => c === "x").length + " de " + [...h.l.slice(-7)].filter(c => "xo.".includes(c)).length + " dias feitos na semana" }), { data: cells(h.l, 7), columns: 7, gap: 0.3, shape: "rounded", color: K.accent, empty: K.empty, today: 6 });
    const streak = h => say(h.s ? "🔥 " + h.s : "0 d", 13, SemiBold, h.s ? K.accent : K.soft, M.width(32), { fontFeatureSettings: "tnum", textAlign: TextAlign.End });
    const row = (i, h) => inline
      ? Row(M.fillMaxWidth().fillParentMaxHeight(hOf(h) / share).clickable(openUrl(APP + "#habitos")), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) },
        say(h.t, 13, SemiBold, K.ink, M.weight(1), { maxLines: 3 }), dots(h), streak(h))
      : Column(M.fillMaxWidth().fillParentMaxHeight(hOf(h) / share).clickable(openUrl(APP + "#habitos")).padding({ top: 6 }), { verticalArrangement: Arrangement.spacedBy(6) },
        say(h.t, 13, SemiBold, K.ink, M, { maxLines: 3 }), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween }, dots(h), streak(h)));
    const list = m => n
      ? LazyColumn(m, itemsIndexed(s.hist, { key: (i, h) => "h" + i }, row))
      : Box(m.padding({ bottom: E }).background(K.box, RoundedCornerShape(16)).padding(14), { contentAlignment: Alignment.CenterStart }, say(s.at ? "Crie hábitos no Rumo" : "Chega na próxima atualização", 15, Normal, K.soft, M, { maxLines: 3 }));
    const tiny = (f === "small" && (W < 150 || H < 190)) || (side && H < 170);
    if (tiny && H < 130) { const c = 12; return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E }).clickable(openUrl(APP + "#habitos")), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(1), say(label, 13, Normal, K.soft), say(hero, 20, Bold, K.ink)), n ? Dots(M.size(c * 7, c * 2), { data: sum.slice(-14), columns: 7, gap: 0.3, shape: "rounded", color: K.accent, empty: K.empty, today: 13 }) : null)); }
    if (tiny) { const c = Math.min(14, (W - 2 * E) / 7); return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), head, n ? Dots(M.size(c * 7, c * 3).semantics({ contentDescription: "Todos os hábitos, últimos 21 dias" }), { data: sum.slice(-21), columns: 7, gap: 0.3, shape: "rounded", color: K.accent, empty: K.empty, today: 20 }) : null)); }
    if (side) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ start: E, end: E, top: E, bottom: 8 }), { horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(0.4), head), list(M.weight(0.6).fillMaxHeight())));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }),
      head,
      big ? Column(M.fillMaxWidth().padding({ bottom: 12 }), { verticalArrangement: Arrangement.spacedBy(6) }, say("Todos · 12 semanas", 13, SemiBold, K.soft),
        Dots(M.width(cell * cols).height(dotsH).semantics({ contentDescription: "Todos os hábitos nas últimas 12 semanas" }), { data: sum, rows: 7, gap: 0.3, shape: "rounded", color: K.accent, empty: K.empty, today: 83 })) : null,
      list(M.weight(1).fillMaxWidth())));
  },
};
