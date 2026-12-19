# DESIGN — audience-first
Solo builders/judges live in terminals, GitHub, Vercel/Serverpod consoles. Visual language: dark ops console, mono type for evidence, one signal colour (lime = ready, amber = risk, red = blocker), dense but scannable cards, score ring hero, checklist as the spine. No marketing hero fluff — first screen is the desk itself.
Layout: header (name, honest-scope badge, countdown) → score ring + verdict + blockers → checklist (grouped) → synthetic probes → smoke script + secrets scan → rollback builder → Serverpod migration → evidence export. Mobile: single column, score first.
States: empty URL still scores checklist; invalid URL flagged; probe results always carry SYNTHETIC chip; export works with partial data and lists gaps explicitly.
