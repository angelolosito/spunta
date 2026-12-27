# Spunta: scelte di progetto

**Scopo.** Decidere in due minuti cosa fare nella giornata, spuntarlo in un tocco, vedere la sera cosa è stato fatto. Gratis, senza limiti, senza account, dati solo sul telefono.

**Non è** un calendario, una lista della spesa o una copia dei programmi di cucina, palestra e studio: quelli si raggiungono con un collegamento.

## Strade valutate
- **PWA su GitHub Pages (scelta).** Pronta subito, offline, vale anche sul Mac. Niente widget né notifiche garantite.
- App Android nativa: widget e notifiche vere, ma niente Mac e aggiornamenti a mano.
- PWA ora e app-widget dopo: resta possibile, il formato dei dati è documentato.

## Decisioni di chi la usa
- Nome: Spunta.
- Nessun obiettivo iniziale: si aggiungono insieme dopo. I modelli ci sono, vuoti.
- Fiamma in stile Duolingo: sale a ogni giorno completato di fila.
- Tema automatico, tono simpatico.

## Decisioni di chi costruisce (modificabili)
- Dati solo sul telefono, promemoria di backup ogni 7 giorni.
- Un giorno è "completato" quando sono fatte le priorità; se non ce ne sono, tutti gli obiettivi. Si cambia nelle impostazioni.
- Un giorno protetto a settimana. I giorni senza obiettivi non contano. Gli obiettivi spostati non contano.
- Gli obiettivi "N volte a settimana" non pesano nei giorni in cui non li fai.
- Il giorno cambia alle 3 di notte.
- Un obiettivo presente sia tra i ricorrenti sia nel modello compare una volta; vale la quantità del modello.
- Oltre 10 obiettivi: una riga discreta, mai un blocco.

## Fasi
- **Fase 1 (questa):** oggi, modelli, rituale, riepilogo, settimana, storico, fiamma, backup, offline.
- **Fase 2:** mese, statistiche, forza dell'abitudine, obiettivi settimanali e mensili, scambio JSON con gli altri programmi, promemoria.
