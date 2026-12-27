# Spunta

Gli obiettivi della giornata, da spuntare in un tocco. PWA in HTML, CSS e JavaScript, senza dipendenze, senza account e senza servizi esterni. I dati restano sul dispositivo: in questo repository c'è solo il codice.

## Installarla sul Samsung
1. Apri l'indirizzo dell'app con Chrome.
2. Menu ⋮, poi **Aggiungi a schermata Home** e **Installa**.
3. Tieni premuta l'icona per le scorciatoie: aggiungi, prepara domani, riepilogo.

## Aggiornarla
Quando c'è una versione nuova compare un avviso: tocca **Aggiorna**. I dati restano.

## Backup
**Gestisci**, poi **Salva un backup**: il file va nei Download. Copialo anche su Drive. Per recuperarlo: **Ripristina**.
Attenzione: cancellare i "dati dei siti" di Chrome cancella anche lo storico.

## Pubblicare
Settings, Pages, *Deploy from a branch*, `main`, cartella `/ (root)`. A ogni modifica alza `VERSIONE` in `sw.js`.

## Sviluppo
`npm test` prova le regole. `python3 -m http.server` avvia l'app in locale.

- `js/logica.js`: regole (ricorrenze, modelli, fiamma, inserimento rapido, backup)
- `js/magazzino.js`: salvataggio in IndexedDB
- `js/viste.js`: schermate
- `js/app.js`: azioni e navigazione
- [Scelte di progetto](docs/PROGETTO.md), [schema dei dati](docs/SCHEMA.md)

Font Baloo 2 e Rubik, licenza OFL (in `font/`).
