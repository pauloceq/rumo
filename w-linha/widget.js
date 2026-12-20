// Rumo · Linha do dia. Tarefas e hábitos de hoje com horário, em ordem, com o que já passou apagado e o próximo aceso.
// Os dados chegam em data.json (o mesmo resumo do widget Rumo Hoje), que o Duet atualiza.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR;
const K = {
  ground: P("#F8FAFC", "#0F1117"), ink: P("#111827", "#F3F4F6"), soft: P("#4B5563", "#B4BAC6"),
  accent: P("#3B66F5", "#8EA8FF"), track: P("#C9D1DE", "#3A4152"), box: P("#E8EEFF", "#1B2133"),
};
const APP = "https://pauloceq.github.io/rumo/";
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const text = v => (typeof v === "string" ? v.trim() : "");
const hora = v => (/^\d{2}:\d{2}$/.test(text(v)) ? text(v) : "");
const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? text(v) : "");
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const localMs = (day, hm, zone) => {
  const guess = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), +hm.slice(0, 2), +hm.slice(3, 5)), p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(guess))) p[type] = +value;
  return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - guess);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

widget = {
  initialState: { at: 0, dia: "", itens: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    const list = v => (d && Array.isArray(v) ? v : []).filter(x => x && text(x.t) && hora(x.h));
    s.at = isNaN(at) ? 0 : at;
    s.dia = iso(d?.dia);
    s.itens = [...list(d?.hoje).filter(x => !(+x.atr > 0)).map(x => ({ t: text(x.t), h: hora(x.h), k: "t" })), ...list(d?.hab).map(x => ({ t: text(x.t), h: hora(x.h), k: "h" }))]
      .sort((a, b) => a.h.localeCompare(b.h)).slice(0, 40);
  },
  timeline(ctx) {
    const s = ctx.state, mid = midnights(ctx.now, 2); if (!s.dia) return mid;
    return [...mid, ...s.itens.map(x => localMs(s.dia, x.h, ctx.timeZone) + 1000).filter(at => at > ctx.now && at - ctx.now < DAY).map(at => ({ at, state: {} }))].sort((a, b) => a.at - b.at).slice(0, 50);
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), fs = Math.min(ctx.fontScale, 1.3);
    const today = s.dia && formatOf("en-CA", { timeZone: ctx.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ctx.now)) === s.dia;
    const itens = today ? s.itens.map(x => ({ ...x, at: localMs(s.dia, x.h, ctx.timeZone) })) : [];
    const ahead = itens.filter(x => x.at > ctx.now), next = ahead[0];
    const side = f === "wide" && W >= 290, label = (side ? (W - 2 * E) * 0.4 : W - 2 * E) >= 160 ? "Linha do dia" : "Hoje";
    const hero = !s.at ? "Em breve" : !today ? "Sem dados" : ahead.length ? ahead.length + (ahead.length === 1 ? " horário" : " horários") : W < 250 ? "Fim" : "Dia cumprido";
    const sub = next ? "Livre até " + next.h : today && itens.length ? "Nada mais com hora" : "";
    // Rows: the time, a dot on the line, the title. Past ones are soft, the next one is lit.
    const narrow = W < 250 || (f === "wide" && !side), listW = side ? (W - 2 * E) * 0.6 : W - 2 * E;
    const lines = t => Math.min(4, Math.max(1, Math.ceil([...t].reduce((w, c) => w + (/[A-ZÀ-Ý]/.test(c) ? 0.72 : c > '\u2E7F' ? 1.1 : 0.58), 0) * 13 * fs / ((listW - (narrow ? 20 : 74)) * 0.88))));
    const hOf = x => Math.max(34, 12 + (narrow ? 17 * fs + 4 : 0) + lines(x.t) * 17 * fs);
    const headH = side ? 0 : 15 * 1.2 + 4 + (W < 250 ? 20 * 2 : 28) * 1.25 + (sub ? 4 + 15 * 1.3 * 2 : 0) + 12;
    const room = side ? H - 2 * E : H - E - headH - 8;
    const order = [...(f === "small" ? [] : itens.filter(x => x.at <= ctx.now).slice(-1)), ...ahead];
    const hs = order.map(hOf); let k = 1; while (k < hs.length && hs.slice(0, k + 1).reduce((a, b) => a + b, 0) <= room) k++;
    const share = Math.max(1, hs.slice(0, k).reduce((a, b) => a + b, 0)) / fs;
    const row = (i, x) => { const past = x.at <= ctx.now, lit = x === next, ink = past ? K.soft : K.ink;
      const dot = Box((past ? M.size(10).border(2, K.track, CircleShape) : M.size(10).background(lit ? K.accent : K.ink, CircleShape)).semantics({ contentDescription: past ? "passou" : lit ? "próximo" : "depois" }));
      return narrow
        ? Column(M.fillMaxWidth().fillParentMaxHeight(hOf(x) / share).clickable(openUrl(APP + (x.k === "h" ? "#habitos" : "#hoje"))).padding({ top: 6 }), { verticalArrangement: Arrangement.spacedBy(4) },
          Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, dot, say(x.h, 13, SemiBold, lit ? K.accent : K.soft, M, { fontFeatureSettings: "tnum" })),
          say(x.t, 13, lit ? SemiBold : Normal, ink, M.padding({ start: 18 }), { maxLines: 4 }))
        : Row(M.fillMaxWidth().fillParentMaxHeight(hOf(x) / share).clickable(openUrl(APP + (x.k === "h" ? "#habitos" : "#hoje"))), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) },
          say(x.h, 13, SemiBold, lit ? K.accent : K.soft, M.width(44), { fontFeatureSettings: "tnum" }), dot,
          say(x.t, 13, lit ? SemiBold : Normal, ink, M.weight(1), { maxLines: 4 })); };
    const list = m => order.length ? LazyColumn(m, itemsIndexed(order, { key: (i, x) => x.k + x.h + x.t }, row))
      : Box(m.padding({ bottom: E }).background(K.box, RoundedCornerShape(16)).padding(14), { contentAlignment: Alignment.CenterStart }, say(s.at ? "Nada com horário hoje" : "Chega na próxima atualização", 15, Normal, K.soft, M, { maxLines: 3 }));
    const head = Column(M.fillMaxWidth().clickable(openUrl(APP + "#calendario")), { verticalArrangement: Arrangement.spacedBy(4) },
      say(label, 15, Normal, K.soft), say(hero, W < 250 || side || H < 200 ? 20 : 28, Bold, K.ink, M, { maxLines: 2 }), sub && H >= 130 ? say(sub, W < 250 ? 13 : 15, Normal, K.soft, M, { maxLines: 2 }) : null);
    const tiny = W < 150 || (f === "small" && H < 190) || (f === "wide" && H < 200 && !side);
    if (tiny) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E).clickable(openUrl(APP + "#calendario")), { verticalArrangement: Arrangement.spacedBy(6) },
      say(label, 13, Normal, K.soft), H >= 400 && today && ahead.length ? [say(String(ahead.length), 48, Bold, K.ink, M, { fontFeatureSettings: "tnum" }), say(ahead.length === 1 ? "horário" : "horários", 15, SemiBold, K.ink)] : say(hero, 20, Bold, K.ink, M, { maxLines: 2 }), H >= 400 && sub ? say(sub, 15, Normal, K.soft, M, { maxLines: 2 }) : null,
      Row({ horizontalArrangement: Arrangement.spacedBy(8) }, ...ahead.slice(0, Math.max(1, Math.floor((W - 2 * E) / 52))).map(x => say(x.h, 13, x === next ? SemiBold : Normal, x === next ? K.accent : K.soft, M, { fontFeatureSettings: "tnum" }))),
      H >= 280 ? Column(M.padding({ top: 8 }), { verticalArrangement: Arrangement.spacedBy(12) }, order.slice(0, Math.max(1, Math.floor((H - (H >= 400 ? 240 : 170)) / 50))).map(x => Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) },
        Box((x.at <= ctx.now ? M.size(12).border(2, K.track, CircleShape) : M.size(12).background(x === next ? K.accent : K.ink, CircleShape))),
        Column({ verticalArrangement: Arrangement.spacedBy(2) }, say(x.h, 15, SemiBold, x === next ? K.accent : x.at <= ctx.now ? K.soft : K.ink, M, { fontFeatureSettings: "tnum" }), say(x.k === "h" ? "hábito" : "tarefa", 13, Normal, K.soft))))) : null));
    if (side) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ start: E, end: E, top: E, bottom: 8 }), { horizontalArrangement: Arrangement.spacedBy(16) },
      Column(M.weight(0.4), head), list(M.weight(0.6).fillMaxHeight())));
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }), head, Spacer(M.height(12)), list(M.weight(1).fillMaxWidth())));
  },
};
