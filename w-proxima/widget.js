// Rumo · Próxima. A próxima tarefa com horário de hoje, quanto falta, e as seguintes.
// Os dados chegam em data.json (o mesmo resumo do widget Rumo Hoje), que o Duet atualiza.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), onAccent: P("#FFFFFF", "#0F1117"), box: P("#D9E2FB", "#262E45"), late: P("#C62828", "#FF8A80"),
};
const APP = "https://pauloceq.github.io/rumo/";
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const text = v => (typeof v === "string" ? v.trim() : "");
const hora = v => (/^\d{2}:\d{2}$/.test(text(v)) ? text(v) : "");
const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? text(v) : "");
// The moment of a local date and time in the phone's zone.
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const localMs = (day, hm, zone) => {
  const guess = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), +hm.slice(0, 2), +hm.slice(3, 5)), p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(guess))) p[type] = +value;
  return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - guess);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const sayLeft = ms => { const m = Math.max(1, Math.round(ms / MIN)); return m < 60 ? "em " + m + " min" : "em " + Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) : ""); };

widget = {
  initialState: { at: 0, dia: "", itens: [], agora: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    const list = v => (d && Array.isArray(v) ? v : []).filter(x => x && text(x.t));
    s.at = isNaN(at) ? 0 : at;
    s.dia = iso(d?.dia);
    // Today's tasks and habits with a time, in order; then the untimed tasks of today.
    s.itens = [...list(d?.hoje).filter(x => !(+x.atr > 0)).map(x => ({ t: text(x.t), h: hora(x.h), k: "t" })), ...list(d?.hab).map(x => ({ t: text(x.t), h: hora(x.h), k: "h" }))]
      .filter(x => x.h).sort((a, b) => a.h.localeCompare(b.h)).slice(0, 30);
    s.agora = list(d?.hoje).filter(x => !hora(x.h) || +x.atr > 0).slice(0, 10).map(x => ({ t: text(x.t), atr: Math.max(0, Math.round(+x.atr) || 0) }));
  },
  timeline(ctx) {
    const s = ctx.state, mid = midnights(ctx.now, 2); if (!s.dia) return mid;
    return [...mid, ...s.itens.map(x => localMs(s.dia, x.h, ctx.timeZone) + 1000).filter(at => at > ctx.now && at - ctx.now < DAY).slice(0, 40).map(at => ({ at, state: {} }))].sort((a, b) => a.at - b.at);
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx);
    const today = s.dia && formatOf("en-CA", { timeZone: ctx.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ctx.now)) === s.dia;
    const timed = today ? s.itens.map(x => ({ ...x, at: localMs(s.dia, x.h, ctx.timeZone) })).filter(x => x.at > ctx.now) : [];
    const next = timed[0], rest = timed.slice(1), loose = today ? s.agora : [];
    const flat = H < 160 && W >= 250 && false, small = W < 250;
    const label = !s.at ? "Rumo" : !today ? "Dados antigos" : next ? (W < 200 ? (next.k === "h" ? "Hábito" : "Próxima") : next.k === "h" ? "Próximo hábito" : "Próxima tarefa") : loose.length ? "Faça agora" : "Hoje";
    const title = next ? next.t : loose.length ? loose[0].t : !s.at ? "Chega na próxima atualização" : !today ? "Abra o Rumo para ver o dia" : "Nada mais com horário hoje";
    const late0 = !next && loose.length && loose[0].atr;
    const meta = next ? null : late0 ? (late0 === 1 ? "desde ontem" : "há " + late0 + " dias") : loose.length ? "sem horário" : "";
    // The tag: the hour of the next one, large, and the time left ticking under it.
    const tag = m => next
      ? Column(m.background(K.accent, RoundedCornerShape(16)).padding({ horizontal: W < 150 || H < 170 ? 10 : 14, vertical: H < 170 ? 6 : 10 }),
        say(next.h, W < 150 || H < 170 || (f === "wide" && W < 320) ? 20 : 28, Bold, K.onAccent, M, { fontFeatureSettings: "tnum" }),
        Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4) }, say("em", 13, Normal, K.onAccent), Chronometer({ base: next.at, countDown: true, color: K.onAccent, fontSize: 13, fontWeight: SemiBold })))
      : Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 10 }), say(late0 ? meta : loose.length ? "Sem hora" : "Livre", 20, Bold, late0 ? K.late : K.ink, M, { maxLines: 2 }), say(late0 ? "atrasada" : loose.length ? "quando der" : "por hoje", 13, Normal, K.soft, M, { maxLines: 2 }));
    const after = [...rest.map(x => ({ key: "r" + x.h + x.t, a: x.h, t: x.t })), ...(next ? loose : loose.slice(1)).map((x, i) => ({ key: "l" + i, a: x.atr ? "atrasada" : "sem horário", t: x.t, late: x.atr > 0 }))];
    const narrow = W < 250, lw = narrow ? W - 2 * E : (f === "wide" || W >= 480) ? (W - 2 * E) * 0.5 : W - 2 * E;
    const est = t => Math.min(5, Math.max(1, Math.ceil([...t].length * 0.6 * 13 * Math.min(ctx.fontScale, 1.3) / (lw * 0.9))));
    const hOf = r => 14 + (17 + est(r.t) * 17) * Math.min(ctx.fontScale, 1.3);
    const head = Column(M.fillMaxWidth().clickable(openUrl(APP + "#hoje")), { verticalArrangement: Arrangement.spacedBy(8) },
      say(label, 15, Normal, K.soft), tag(M.fillMaxWidth()), say(title, 17, SemiBold, K.ink, M, { maxLines: 4 }));
    const headH = 15 * 1.2 + 6 + 17 * 1.3 * Math.min(3, Math.ceil([...title].length * 0.6 * 17 / ((f === "wide" ? (W - 2 * E) * 0.5 : W - 2 * E) * 0.9))) + 8 + 80;
    const listRoom = (f === "wide" || (f === "large" && W >= 480)) ? H - 2 * E : H - E - headH - 16;
    const hs = after.map(hOf); let k = 1; while (k < hs.length && hs.slice(0, k + 1).reduce((a, b) => a + b, 0) <= listRoom) k++;
    const share = Math.max(1, hs.slice(0, k).reduce((a, b) => a + b, 0)) / Math.min(ctx.fontScale, 1.3);
    const row = (i, r) => Column(M.fillMaxWidth().fillParentMaxHeight(hOf(r) / share).clickable(openUrl(APP + "#hoje")).padding({ top: 6 }), { verticalArrangement: Arrangement.spacedBy(4) },
      say(r.a, 13, SemiBold, r.late ? K.late : K.soft, M, { fontFeatureSettings: "tnum" }), say(r.t, 13, Normal, K.ink, M, { maxLines: 5 }));
    const list = m => after.length ? LazyColumn(m, itemsIndexed(after, { key: (i, r) => r.key }, row)) : Spacer(m);
    const tiny = W < 150 || (W < 250 && H < 170);
    if (tiny) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E).clickable(openUrl(APP + "#hoje")), { verticalArrangement: Arrangement.spacedBy(8) },
      say(label, 15, Normal, K.soft), tag(M.fillMaxWidth()), H >= 280 ? Column(M.padding({ top: 4 }), { verticalArrangement: Arrangement.spacedBy(8) }, say("Depois", 13, SemiBold, K.soft), rest.slice(0, Math.max(1, Math.floor((H - 230) / 52))).map(x => Column({ verticalArrangement: Arrangement.spacedBy(2) }, say(x.h, 15, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }), say(x.k === "h" ? "hábito" : "tarefa", 13, Normal, K.soft)))) : H >= 190 && after.length ? say("+" + after.length + " depois", 13, Normal, K.soft) : null));
    if (f === "small") return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }),
      LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "head" }, Box(M.fillParentMaxHeight(1).fillMaxWidth(), head)), itemsIndexed(after, { key: (i, r) => r.key }, (i, r) => Column(M.fillMaxWidth().fillParentMaxHeight(0.5).clickable(openUrl(APP + "#hoje")).padding({ top: 6 }), { verticalArrangement: Arrangement.spacedBy(4) },
        say(r.a, 13, SemiBold, r.late ? K.late : K.soft, M, { fontFeatureSettings: "tnum" }), say(r.t, 13, Normal, K.ink, M, { maxLines: 4 }))))));
    if (flat) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(1).clickable(openUrl(APP + "#hoje")), say(label, 13, Normal, K.soft), say(title, 17, SemiBold, K.ink, M, { maxLines: 2 })), tag(M)));
    const two = (f === "wide" && W >= 320) || (f === "large" && W >= 480);
    if (f === "wide" && !two) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, vertical: H < 170 ? 12 : E }).clickable(openUrl(APP + "#hoje")), { verticalArrangement: Arrangement.spacedBy(6) },
      say(label, 13, Normal, K.soft), H >= 130 ? say(title, 15, SemiBold, K.ink, M, { maxLines: 2 }) : null, tag(M)));
    if (two) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding(E), { horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(1), head),
      Column(M.weight(1).fillMaxHeight(), list(M.weight(1).fillMaxWidth()))));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }),
      head, Spacer(M.height(12)), W >= 170 && H >= 220 ? list(M.weight(1).fillMaxWidth()) : Spacer(M.weight(1))));
  },
};
