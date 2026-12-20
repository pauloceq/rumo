// Rumo · Semana. Os 7 dias a partir de hoje: a carga de cada dia e o que tem nele.
// Os dados chegam em data.json (o mesmo resumo do widget Rumo Hoje), que o Duet atualiza.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), track: P("#C9D1DE", "#3A4152"), box: P("#E8EEFF", "#1B2133"), late: P("#C62828", "#FF8A80"),
};
const APP = "https://pauloceq.github.io/rumo/";
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const text = v => (typeof v === "string" ? v.trim() : "");
const hora = v => (/^\d{2}:\d{2}$/.test(text(v)) ? text(v) : "");
const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? text(v) : "");
const dayAt = (y, m, d) => Date.UTC(y, m - 1, d) / DAY, dayOfIso = v => dayAt(+v.slice(0, 4), +v.slice(5, 7), +v.slice(8, 10));
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const sayDay = (day, locale, options) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY)).replace(".", "");
const todayOf = (now, zone) => dayOfIso(formatOf("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now)));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  initialState: { at: 0, dia: "", dias: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    s.at = isNaN(at) ? 0 : at;
    s.dia = iso(d?.dia);
    const list = v => (d && Array.isArray(v) ? v : []).filter(x => x && text(x.t));
    const sem = (d && Array.isArray(d.sem) ? d.sem : []).slice(0, 7).map(n => Math.max(0, Math.round(+n) || 0));
    // 7 days from the data's day: its count and its tasks, timed first.
    s.dias = !s.dia ? [] : Array.from({ length: 7 }, (_, i) => {
      const day = dayOfIso(s.dia) + i;
      const itens = i === 0 ? list(d?.hoje).map(x => ({ t: text(x.t), h: hora(x.h), late: +x.atr > 0 })) : list(d?.prox).filter(x => iso(x.d) && dayOfIso(x.d) === day).map(x => ({ t: text(x.t), h: hora(x.h) }));
      itens.sort((a, b) => (b.late ? 1 : 0) - (a.late ? 1 : 0) || (a.h || "99").localeCompare(b.h || "99"));
      return { day, n: sem[i] ?? itens.length, itens: itens.slice(0, 8) };
    });
  },
  timeline(ctx) { return midnights(ctx.now, 3); },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), loc = ctx.locale, fs = Math.min(ctx.fontScale, 1.3);
    const today = todayOf(ctx.now, ctx.timeZone), dias = s.dias.filter(d => d.day >= today);
    const total = dias.reduce((a, d) => a + d.n, 0), top = Math.max(1, ...dias.map(d => d.n)), heavy = dias.reduce((b, d) => (d.n > (b?.n ?? 0) ? d : b), null);
    const headW = f === "wide" ? (W - 2 * E) * 0.4 - 16 : W - 2 * E, label = headW >= 170 ? "Próximos 7 dias" : "Semana";
    const hero = !s.at ? "Em breve" : !dias.length ? "Sem dados" : total + (total === 1 ? " tarefa" : " tarefas");
    const sub = heavy && heavy.n ? "Mais cheio: " + sayDay(heavy.day, loc, { weekday: "short" }) + " (" + heavy.n + ")" : "";
    const wk = d => (d.day === today ? "Hoje" : sayDay(d.day, loc, { weekday: "short", day: "numeric" }));
    // The bars: 1 per day, today lit, the fullest day in ink.
    const barsH = f === "large" && H >= 330 ? 84 : 0;
    const bars = h => Row(M.fillMaxWidth().height(h), { horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.Bottom },
      dias.map(d => Column(M.weight(1).clickable(openUrl(APP + "#sete")), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
        say(String(d.n), 13, SemiBold, d.day === today ? K.ink : K.soft, M, { fontFeatureSettings: "tnum" }),
        Box(M.size(10, Math.max(10, Math.round(d.n / top * (h - 44)))).background(d.day === today ? K.accent : K.track, CircleShape)),
        say(sayDay(d.day, loc, { weekday: "short" }).slice(0, 3), 13, d.day === today ? SemiBold : Normal, d.day === today ? K.ink : K.soft))));
    // The days as rows: day, a bar of its load and its count; in large also its first tasks.
    const titles = f === "large" && W >= 300, most = H >= 480 ? 2 : 1, listW = (f === "wide" ? (W - 2 * E) * 0.6 : W - 2 * E);
    const lines = t => Math.min(2, Math.max(1, Math.ceil([...t].reduce((w, c) => w + (/[A-ZÀ-Ý]/.test(c) ? 0.72 : c > '\u2E7F' ? 1.1 : 0.58), 0) * 13 * fs / ((listW - 16) * 0.88))));
    const shown = d => [];
    const lines2 = t => Math.min(3, Math.max(1, Math.ceil([...t].reduce((w, c) => w + (/[A-ZÀ-Ý]/.test(c) ? 0.72 : c > '\u2E7F' ? 1.1 : 0.58), 0) * 13 * fs / ((listW - 50) * 0.88))));
    const line = x => x.t;
    const hOf = d => 12 + 17 * fs + shown(d).reduce((a, x) => a + 6 + lines(line(x)) * 17 * fs, 0) + (titles && d.itens.length > most ? 6 + 17 * fs : 0);
    const headH = f === "wide" ? 0 : 15 * 1.2 + 4 + (W < 250 ? 20 * 2 : 28) * 1.25 + (sub ? 4 + 15 * 1.3 * 2 : 0) + 12;
    const room = f === "wide" ? H - 2 * E : H - E - headH - barsH - 8;
    const hs = dias.map(hOf); let k = 1; while (k < hs.length && hs.slice(0, k + 1).reduce((a, b) => a + b, 0) <= room) k++;
    const share = Math.max(1, hs.slice(0, k).reduce((a, b) => a + b, 0)) / fs;
    const dayW = W < 200 ? 44 : 64;
    const row = (i, d) => Column(M.fillMaxWidth().fillParentMaxHeight(hOf(d) / share).clickable(openUrl(APP + (d.day === today ? "#hoje" : "#sete"))), { verticalArrangement: Arrangement.Center },
      Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
        say(d.day === today ? "Hoje" : sayDay(d.day, loc, { weekday: "short" }), 13, SemiBold, K.ink, M.width(dayW)),
        titles ? Spacer(M.weight(1)) : Box(M.weight(1).height(10), { contentAlignment: Alignment.CenterStart }, Box(M.fillMaxWidth(Math.max(0.06, d.n / top)).height(10).background(d.day === today ? K.accent : d === heavy && d.n ? K.ink : K.track, CircleShape))),
        say(String(d.n), 13, SemiBold, d.day === today ? K.accent : K.soft, M.width(22), { fontFeatureSettings: "tnum", textAlign: TextAlign.End })),
      shown(d).map(x => say(line(x), 13, Normal, x.late ? K.late : K.soft, M.padding({ top: 6, start: dayW + 8 }), { maxLines: 2 })),
      titles && d.itens.length > most ? say("+" + (d.itens.length - most) + " mais", 13, Normal, K.soft, M.padding({ top: 6, start: dayW + 8 })) : null);
    const flat = titles ? dias.flatMap(d => [{ sec: true, d }, ...(d.itens.length ? d.itens : [{ t: "Livre", h: "", free: true }]).map(x => ({ x, d }))]) : [];
    const fh = r => r.sec ? 34 * fs : Math.max(34, 10 + Math.min(3, lines2(line(r.x))) * 17 * fs);
    const fhs = flat.map(fh); let fk = 1; while (fk < fhs.length && fhs.slice(0, fk + 1).reduce((a, b) => a + b, 0) <= room) fk++;
    const fshare = Math.max(1, fhs.slice(0, fk).reduce((a, b) => a + b, 0)) / fs;
    const frow = (i, r) => r.sec
      ? Row(M.fillMaxWidth().fillParentMaxHeight(fh(r) / fshare).clickable(openUrl(APP + "#sete")), { verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(10) },
        say(String(r.d.n), 13, SemiBold, r.d.day === today ? K.accent : K.soft, M.width(40).padding({ bottom: 4 }), { fontFeatureSettings: "tnum" }), say(wk(r.d), 13, SemiBold, r.d.day === today ? K.accent : K.ink, M.weight(1).padding({ bottom: 4 })))
      : Row(M.fillMaxWidth().fillParentMaxHeight(fh(r) / fshare).clickable(openUrl(APP + "#sete")), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) },
        say(r.x.h || "", 13, Normal, K.soft, M.width(40), { fontFeatureSettings: "tnum" }), say(r.x.t, 13, Normal, r.x.late ? K.late : r.x.free ? K.soft : K.ink, M.weight(1), { maxLines: 3 }));
    const list = m => titles && flat.length ? LazyColumn(m, itemsIndexed(flat, { key: (i, r) => "f" + i }, frow)) : dias.length ? LazyColumn(m, itemsIndexed(dias, { key: (i, d) => "d" + d.day }, row))
      : Box(m.padding({ bottom: E }).background(K.box, RoundedCornerShape(16)).padding(14), { contentAlignment: Alignment.CenterStart }, say("Chega na próxima atualização", 15, Normal, K.soft, M, { maxLines: 3 }));
    const head = Column(M.fillMaxWidth().clickable(openUrl(APP + "#sete")), { verticalArrangement: Arrangement.spacedBy(4) },
      say(label, 15, Normal, K.soft), say(hero, headW < 200 ? 20 : 28, Bold, K.ink, M, { maxLines: 2 }), sub && H >= 130 ? say(sub, headW < 200 ? 13 : 15, Normal, K.soft, M, { maxLines: 3 }) : null);
    if (f === "wide") return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ start: E, end: E, top: E, bottom: 8 }), { horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(0.4), head), list(M.weight(0.6).fillMaxHeight())));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }),
      head, Spacer(M.height(12)), barsH ? Box(M.padding({ bottom: 12 }), bars(barsH)) : null, list(M.weight(1).fillMaxWidth())));
  },
};
