// Rumo · Hoje. Mostra as tarefas de hoje (e atrasadas), os hábitos do dia e os próximos 7 dias.
// Os dados chegam em data.json, escrito por uma tarefa agendada que lê o Rumo no Chrome do Paulo.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), track: P("#C9D1DE", "#3A4152"), late: P("#C62828", "#FF8A80"), box: P("#E8EEFF", "#1B2133"),
};
const APP = "https://pauloceq.github.io/rumo/";

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const text = v => (typeof v === "string" ? v.trim() : "");
const hora = v => (/^\d{2}:\d{2}$/.test(text(v)) ? text(v) : "");
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;

// DATES (start.js)
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const wk = (day, locale) => sayDay(day, locale, { weekday: "short" }).replace(".", "");

widget = {
  initialState: { at: 0, dia: "", hoje: [], hab: [], prox: [], sem: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    const list = (v, f) => (d && Array.isArray(v) ? v : []).filter(x => x && text(x.t)).slice(0, 30).map(f);
    s.at = isNaN(at) ? 0 : at;
    s.dia = d && /^\d{4}-\d{2}-\d{2}$/.test(text(d.dia)) ? d.dia : "";
    s.hoje = list(d?.hoje, x => ({ t: text(x.t), h: hora(x.h), atr: Math.max(0, Math.round(+x.atr) || 0) }));
    s.hab = list(d?.hab, x => ({ t: text(x.t), h: hora(x.h) }));
    s.prox = list(d?.prox, x => ({ t: text(x.t), d: /^\d{4}-\d{2}-\d{2}$/.test(text(x.d)) ? x.d : "", h: hora(x.h) }));
    s.sem = (d && Array.isArray(d.sem) ? d.sem : []).slice(0, 7).map(n => Math.max(0, Math.round(+n) || 0));
  },
  timeline(ctx) { return midnights(ctx.now, 2); },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), loc = ctx.locale;
    const today = dayOf(ctx.now, ctx.timeZone), dataDay = s.dia ? dayOf(s.dia, ctx.timeZone) : NaN, fresh = dataDay === today;
    const narrow = W < 250, stack = W < 300, flat = H < 160 && !narrow, n = s.hoje.length, late = s.hoje.filter(x => x.atr > 0).length;
    // The head: the day, and the count of tasks of the day.
    const age = s.at ? ctx.now - s.at : 0, old = age > 2 * DAY + HOUR, ageW = old ? (W >= 200 ? "há " : "Há ") + Math.floor(age / DAY) + " dias" : "";
    const label = !s.at ? "Rumo" : old ? (W >= 200 ? "Atualizado " : "") + ageW : fresh ? (W >= 200 ? "Hoje · " + sayDay(today, loc, { weekday: "short", day: "numeric" }).replace(".", "") : "Hoje") : (W >= 200 ? "Dados de " : "De ") + sayDay(dataDay, loc, { weekday: "short", day: "numeric" }).replace(".", "");
    const count = !s.at ? "Em breve" : n ? n + (n === 1 ? " tarefa" : " tarefas") : "Dia livre";
    // The rows: tasks of the day, then habits, then the next days.
    const rows = [];
    s.hoje.forEach((x, i) => rows.push({ key: "t" + i, t: x.t, meta: x.atr ? (x.atr === 1 ? "ontem" : x.atr + " dias") : x.h, bar: x.atr ? K.late : x.h ? K.accent : K.track, warn: x.atr > 0, url: APP + "#hoje" }));
    if (s.at && !n) rows.push({ key: "t-none", t: "Nada pendente hoje", meta: "", bar: K.track, quiet: true, url: APP + "#hoje" });
    if (s.hab.length) { rows.push({ key: "s-hab", sec: "Hábitos · " + s.hab.length }); s.hab.forEach((x, i) => rows.push({ key: "h" + i, t: x.t, meta: x.h, bar: K.track, url: APP + "#habitos" })); }
    if (s.prox.length) { rows.push({ key: "s-prox", sec: "Próximos dias" }); s.prox.forEach((x, i) => rows.push({ key: "p" + i, t: x.t, meta: (x.d ? wk(dayOf(x.d, ctx.timeZone), loc) : "") + (x.h ? " " + x.h : ""), bar: K.track, url: APP + "#sete" })); }
    const z = W < 300 || f === "wide" ? 13 : 15, lh = Math.round(z * 1.34), fs = Math.min(ctx.fontScale, 1.3);
    const listW = W - 2 * E;
    const wid = t => [...String(t)].reduce((w, c) => w + (/[A-ZÀ-Ý]/.test(c) ? 0.72 : /[0-9]/.test(c) ? 0.6 : c > '\u2E7F' ? 1.1 : 0.56), 0) * z * fs;
    const rwOf = r => listW - 16 - (stack || !r.meta ? 0 : wid(r.meta) + 8);
    const lines = r => Math.min(12, Math.max(1, Math.ceil(wid(r.t) / (rwOf(r) * 0.9))));
    const hOf = r => r.sec ? 30 : 12 + (lines(r) * lh + (stack && r.meta ? 4 + lh : 0)) * fs;
    const row = (i, r) => r.sec
      ? Box(M.fillMaxWidth().fillParentMaxHeight(hOf(r) / share), { contentAlignment: Alignment.BottomStart }, say(r.sec, 13, SemiBold, K.soft, M.padding({ bottom: 6 })))
      : Row(M.fillMaxWidth().fillParentMaxHeight(hOf(r) / share).clickable(openUrl(r.url)).padding({ top: 6 }), { verticalAlignment: Alignment.Top },
        Box(M.size(6, 18).background(r.bar, CircleShape)), Spacer(M.width(10)),
        stack
          ? Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(r.t, z, r.quiet ? Normal : SemiBold, r.quiet ? K.soft : K.ink, M, { maxLines: 12 }), r.meta ? say(r.meta, z, Normal, r.warn ? K.late : K.soft, M, { fontFeatureSettings: "tnum" }) : null)
          : Row(M.weight(1), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, say(r.t, z, Normal, r.quiet ? K.soft : K.ink, M.weight(1), { maxLines: 12 }), r.meta ? say(r.meta, z, r.warn ? SemiBold : Normal, r.warn ? K.late : K.soft, M, { fontFeatureSettings: "tnum" }) : null));
    // Large: the load of the next 7 days, today lit.
    const week = s.sem.length === 7 && f === "large" && H >= 330;
    const weekH = 84, strip = () => Row(M.fillMaxWidth().height(weekH).padding({ bottom: 16 }), { horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.Bottom },
      s.sem.map((v, i) => { const top = Math.max(1, ...s.sem); return Column(M.width(28), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
        say(String(v), 13, i === 0 ? SemiBold : Normal, i === 0 ? K.ink : K.soft, M, { fontFeatureSettings: "tnum" }),
        Box(M.size(8, Math.max(8, Math.round(v / top * 20))).background(i === 0 ? K.accent : K.track, CircleShape)),
        say(wk(dataDay + i, loc).slice(0, 3), 13, i === 0 ? SemiBold : Normal, i === 0 ? K.ink : K.soft, M.semantics({ contentDescription: wk(dataDay + i, loc) + ", " + v + (v === 1 ? " tarefa" : " tarefas") }))); }));
    const headH = narrow ? 15 * 1.2 + 6 + 17 * 1.2 + 12 : f === "wide" ? 17 * 1.3 + 8 : 15 * 1.2 + 4 + 28 * 1.25 + 12;
    const listRoom = H - E - headH - 8 - (week ? weekH : 0);
    const hs = rows.map(hOf); let k = 1; while (k < hs.length && hs.slice(0, k + 1).reduce((a, b) => a + b, 0) <= listRoom) k++;
    const share = Math.max(1, hs.slice(0, k).reduce((a, b) => a + b, 0)) / fs;
    const tiny = W < 170, nextH = s.hoje.find(x => !x.atr && x.h)?.h;
    const list = m => tiny
      ? Column(m.padding({ bottom: E }), { verticalArrangement: Arrangement.Top }, late ? say(late + (late === 1 ? " atrasada" : " atrasadas"), 13, SemiBold, K.late) : null, nextH ? say("Próxima " + nextH, 13, Normal, K.soft, M, { fontFeatureSettings: "tnum" }) : null, s.hab.length ? say(s.hab.length + " hábitos", 13, Normal, K.soft) : null,
        H >= 360 && s.sem.length === 7 ? Column(M.padding({ top: 16 }), { verticalArrangement: Arrangement.spacedBy(10) }, s.sem.map((v, i) => Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
          say(wk(dataDay + i, loc).slice(0, 3), 13, i ? Normal : SemiBold, i ? K.soft : K.ink, M.width(32)), Box(M.weight(1).height(8), { contentAlignment: Alignment.CenterStart }, Box(M.fillMaxWidth(Math.max(0.08, v / Math.max(1, ...s.sem))).height(8).background(i ? K.track : K.accent, CircleShape))), say(String(v), 13, Normal, K.soft, M, { fontFeatureSettings: "tnum" })))) : null,
        H >= 460 && s.hab.length ? Column(M.padding({ top: 16 }), { verticalArrangement: Arrangement.spacedBy(8) }, s.hab.slice(0, Math.max(1, Math.floor((H - 400) / 40))).map(x => say(x.t, 13, Normal, K.ink, M, { maxLines: 3 }))) : null)
      : rows.length
      ? LazyColumn(m, itemsIndexed(rows, { key: (i, r) => r.key }, row))
      : Box(m.padding({ bottom: E }).background(K.box, RoundedCornerShape(16)).padding(14), { contentAlignment: Alignment.CenterStart }, say(s.at ? "Nada nos próximos dias" : "Chega na próxima atualização", 15, Normal, K.soft, M, { maxLines: 3 }));
    const late1 = late && !narrow ? say(late + (late === 1 ? " atrasada" : " atrasadas"), 15, SemiBold, K.late, M.padding({ top: 4 })) : null;
    if (flat) {
      // Wide on its side: the count and the first task, in 1 row.
      const first = rows.find(r => !r.sec);
      return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E }).clickable(openUrl(APP + "#hoje")), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
        say(count, 20, Bold, K.ink, M.widthIn({ max: W * 0.4 }), { maxLines: 2 }),
        first ? say(first.t + (first.meta ? " · " + first.meta : ""), 15, Normal, first.warn ? K.late : K.soft, M.weight(1), { maxLines: 2 }) : Spacer(M.weight(1))));
    }
    if (f === "wide") {
      const top = label + " · " + count;
      return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E - 4 }),
        Row(M.fillMaxWidth().heightIn({ min: 40 }).clickable(openUrl(APP + "#hoje")).padding({ bottom: 8 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) },
          say(top, 17, SemiBold, K.ink, M.weight(1)), late ? say(late + (late === 1 ? " atrasada" : " atrasadas"), 15, SemiBold, K.late) : null),
        list(M.weight(1).fillMaxWidth().padding({ bottom: 8 }))));
    }
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E }),
      Column(M.fillMaxWidth().padding({ bottom: 12 }).clickable(openUrl(APP + "#hoje")),
        say(label, 15, Normal, K.soft), Spacer(M.height(narrow ? 6 : 4)),
        narrow ? say(count, 17, SemiBold, K.ink) : Row({ verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(12) }, say(count, 28, Bold, K.ink), late1 ? say(late + (late === 1 ? " atrasada" : " atrasadas"), 15, SemiBold, K.late, M.padding({ bottom: 4 })) : null)),
      list(M.weight(1).fillMaxWidth().padding({ bottom: week ? 12 : 8 })),
      week ? strip() : null));
  },
};
