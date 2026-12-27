# Schema dei dati (versione 1)

Il backup è un file JSON con `app: "spunta"`, `schema_version`, `esportato_il` e i blocchi qui sotto. Sul telefono gli stessi dati stanno in IndexedDB, database `spunta`: archivio `giornate` (chiave `data`) e archivio `tabelle` (chiavi `categorie`, `ricorrenti`, `modelli`, `impostazioni`).

| Blocco | Campi |
|---|---|
| `categorie[]` | `id`, `nome`, `icona`, `colore` (#rrggbb), `archiviata` |
| `ricorrenti[]` | campi comuni, `regola`, `inizio`, `fine`, `pausa` ({`dal`, `al`} o null), `archiviato` |
| `modelli[]` | `id`, `nome`, `icona`, `giorni` (1 = lunedì … 7 = domenica), `voci[]` con i campi comuni |
| `giornate[]` | `data`, `modello_id` (assente = segue i giorni del modello), `voci[]`, `rimossi[]`, `nota`, `diario`, `chiusa_il`, `preparata_il` |
| `impostazioni` | tema, raggruppamento, orari, regola della fiamma, date dell'ultimo backup e dell'ultima apertura |

**Campi comuni:** `id`, `titolo`, `categoria`, `obiettivo` (numero, null = sì/no), `unita`, `passo` (quanto aggiunge un tocco), `fascia` (`mattina`, `pomeriggio`, `sera`), `ora` (HH:MM), `note`, `link`.

**`regola`:** `{tipo:"sempre"}`, `{tipo:"giorni", giorni:[1,3,5]}`, `{tipo:"volte", n:3}` (a settimana), `{tipo:"ogni", n:2}` (giorni).

**Voce di una giornata:** campi comuni più `fatto` (quantità), `stato` (`aperto`, `fatto`, `riprogrammato`, `lasciato`), `priorita`, `fonte` (`manuale`, `spostata`, `ric:<id>`, `mod:<modello>:<voce>`), `ric`, `flessibile`, `modificata`, `completato_il`, `riprogrammato_a`, `riprogrammato_da`.

## Cambiare lo schema
Alzare `SCHEMA` in `js/logica.js` e aggiungere in `MIGRAZIONI` il passo dalla versione precedente, con un test. Un backup più nuovo dell'app viene rifiutato senza toccare i dati. I dati già sul telefono vanno migrati nello stesso modo in `avvia()` prima del primo disegno.
