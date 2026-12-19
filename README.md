# Rumo

O "TickTick do Paulo": tarefas, listas, calendário, hábitos e caixa de entrada, com aviso no celular. Funciona no navegador e pode ser instalado no celular e no computador como aplicativo.

- **Site:** https://pauloceq.github.io/rumo/
- **Dados:** ficam no Supabase (o mesmo projeto do painel da loja e do Finanças), nas tabelas `rumo_*`. Cada conta só enxerga os próprios dados (RLS). Nada pessoal fica neste repositório.
- **Login:** o mesmo e-mail e senha do painel da loja e do Finanças.

## O que tem
- **Caixa de entrada, Hoje, Próximos 7 dias**, listas em pastas (Trabalho, Negócios, Pessoal) e etiquetas.
- **Adicionar falando ou escrevendo do jeito normal:** "Ligar pro Renan amanhã 10h #rp ~FIEMG !!". `#` etiqueta, `~` lista, `!` a `!!!` prioridade, "todo dia", "dias úteis", "toda segunda e quarta", "dia 10", "15/01", "daqui a 3 dias".
- **Calendário** do mês, com as repetições futuras.
- **Hábitos** com sequência e % dos últimos 30 dias.
- **Matriz** (urgente × importante) e **Foco** (pomodoro).
- Subtarefas, notas, repetição, avisos, desfazer.
- **Avisos no celular** com os botões **Feito** e **Adiar 30 min** direto na notificação.
- **Resumo da manhã** (7h30) e **pergunta do fim do dia** (21h) sobre os hábitos, horários ajustáveis.
- Importa o backup .csv do TickTick (listas, pastas, subtarefas, repetições, prioridades e avisos).

## Configuração (uma vez só)
1. **GitHub Pages:** *Settings → Pages* → *Deploy from a branch* → `main` e `/ (root)` → *Save*.
2. **Tabelas:** no Supabase, *SQL Editor → New query*, cole [`schema.sql`](schema.sql) e clique em *Run*. O script também liga o relógio que verifica os avisos a cada minuto.
3. **Envio de avisos:** no Supabase, *Edge Functions → Deploy a new function → Via Editor*, nome `rumo-push`, cole [`supabase/rumo-push-colar.ts`](supabase/rumo-push-colar.ts) e clique em *Deploy*. Depois, em *Details* da função, desligue **Verify JWT** (o relógio chama a função sem login; os botões da notificação usam uma senha própria de cada aviso).
4. **No app:** *Configurações → Ativar avisos neste aparelho* (em cada celular ou computador) e *Mandar aviso de teste*.

## Instalar
- **Android (Chrome):** menu ⋮ → *Instalar app*.
- **iPhone (Safari):** Compartilhar → *Adicionar à Tela de Início*. Os avisos no iPhone só funcionam com o app instalado (iOS 16.4 ou mais novo).
- **Computador (Chrome ou Edge):** ícone de instalar na barra de endereço.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro |
| `sw.js` | Abre rápido sem internet e mostra os avisos |
| `manifest.webmanifest`, `icon*` | Nome e ícone do app instalado |
| `schema.sql` | Tabelas e relógio no Supabase |
| `supabase/rumo-push-colar.ts` | Função que envia os avisos (arquivo único para colar no Supabase) |
| `supabase/functions/rumo-push/` | A mesma função em duas partes, para quem usar a linha de comando do Supabase |
