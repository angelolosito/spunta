// Avvio, azioni e navigazione. Ogni bottone ha data-az="azione:argomenti" e trova la sua funzione in AZIONI.
import { statoIniziale, creaVoce, nuovoId, clona, oggiISO, piuGiorni, lunediDi, dataLunga, giornoSett, avanza, alterna, passoPer, leggiGiornata, fissa, rigenera, rigeneraDa, allinea, riprogramma, copiaDa, giornoCompleto, distanza, analizza, esporta, importa, csv } from './logica.js';
import { apriMagazzino, caricaTutto, salvaDati, sostituisciTutto } from './magazzino.js';
import { barra, vistaGiorno, vistaSettimana, vistaStorico, elencoStorico, vistaGestisci, testa, rapido, rapidoCapito, foglioVoce, editor, foglioOrganizza, foglioFiamma, ritualeRiepilogo, ritualePrepara, foglioModello, foglioCategoria, foglioConferma, striscia, oraCielo, COLORI_CIELO } from './viste.js';

const $ = (s, da = document) => da.querySelector(s);
let S, oggi, ui = { vista: 'oggi', data: null, lun: null, filtro: { testo: '', cat: null, quante: 30 } };
let foglio = null;      // foglio aperto: { disegna(), pieno }
let bozza = null;       // inserimento rapido: { testo, b, ctx }
let ed = null;          // editor aperto
let catInCorso = null, importazione = null, workerNuovo = null, soloMemoria = false;

/* ---------- Disegno ---------- */
function disegna() {
  const i = S.impostazioni;
  document.documentElement.dataset.tema = i.tema === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro') : i.tema;
  const v = ui.vista, giornata = v === 'oggi' || v === 'giorno';
  if (giornata) fissa(S, dataVista()); // una giornata futura è un'anteprima: aprendola gli id diventano stabili, si salva solo se la cambi
  $('#vista').innerHTML = giornata ? vistaGiorno(S, dataVista(), oggi, avvisi()) : v === 'settimana' ? vistaSettimana(S, ui.lun || lunediDi(oggi), oggi)
    : v === 'storico' ? vistaStorico(S, oggi, ui.filtro) : vistaGestisci(S, soloMemoria ? '<p class="errore zona">Questo browser non permette di salvare: i dati spariranno alla chiusura.</p>' : '');
  $('#barra').innerHTML = barra(v === 'giorno' ? '' : v);
  $('meta[name=theme-color]').content = giornata ? COLORI_CIELO[oraCielo()] : getComputedStyle(document.documentElement).getPropertyValue('--sfondo').trim();
}
const dataVista = () => ui.vista === 'giorno' ? ui.data : oggi;
function avvisi() {
  if (dataVista() !== oggi) return '';
  const i = S.impostazioni, ora = new Date(), hm = ora.toTimeString().slice(0, 5), g = leggiGiornata(S, oggi);
  if (!g.chiusa_il && (hm >= (i.ora_rituale || '22:00') || ora.getHours() < i.cambio_giorno)) return striscia('Chiudiamo la giornata?', 'Due minuti: cosa hai fatto, cosa farai domani.', 'Iniziamo', 'chiudi-giornata:' + oggi);
  if (distanza(i.ultimo_backup || i.primo_uso, oggi) >= 7) return striscia('Salva un backup', 'È passata una settimana dall\'ultimo.', 'Salva', 'esporta');
  if (!g.preparata_il && ora.getHours() < 12) return striscia('Cosa scegli per oggi?', 'Decidilo ora, in due minuti.', 'Prepara', 'prepara:' + oggi);
  return '';
}

/* ---------- Salvataggio ---------- */
let coda = Promise.resolve();
const canale = 'BroadcastChannel' in self ? new BroadcastChannel('spunta') : null;
function salva(tabelle = [], date = []) {
  coda = coda.then(() => salvaDati(S, tabelle, date)).then(() => canale?.postMessage('cambiato'))
    .catch(() => avviso('Non riesco a salvare: forse la memoria è piena. Esporta subito un backup.'));
  return coda;
}
function conAnnulla(testo, tabelle, date, azione) {
  const prima = { t: Object.fromEntries(tabelle.map((k) => [k, clona(S[k])])), g: Object.fromEntries(date.map((d) => [d, S.giornate[d] && clona(S.giornate[d])])) };
  azione(); salva(tabelle, date);
  if (testo) avviso(testo, 'Annulla', () => {
    Object.assign(S, prima.t);
    for (const d of date) prima.g[d] ? S.giornate[d] = prima.g[d] : delete S.giornate[d];
    salva(tabelle, date); disegna(); ridisegnaFoglio();
  });
}
function regoleCambiate(tabelle) { salva(tabelle, rigeneraDa(S, oggi)); disegna(); }
let timerAvviso;
function avviso(testo, bottone, fn) {
  const a = $('#avviso'); a.classList.toggle('alto', !!foglio); a.innerHTML = '<div><span></span></div>'; $('span', a).textContent = testo;
  if (bottone) { const b = document.createElement('button'); b.textContent = bottone; b.onclick = () => { a.innerHTML = ''; fn(); }; a.firstChild.append(b); }
  clearTimeout(timerAvviso); timerAvviso = setTimeout(() => { a.innerHTML = ''; }, bottone ? 6000 : 4000);
}

/* ---------- Fogli e tasto Indietro di Android ---------- */
let inUscita = false, dopoUscita = null, ultimoFuoco = null;
function apri(disegnaFoglio, pieno = false, fuoco = null) {
  if (inUscita) { dopoUscita = () => apri(disegnaFoglio, pieno, fuoco); return; }
  if (!foglio) { ultimoFuoco = document.activeElement?.dataset?.az; try { history.pushState({ foglio: 1 }, ''); } catch { /* anteprima */ } }
  foglio = { disegna: disegnaFoglio, pieno }; $('#avviso').innerHTML = '';
  $('#velo').hidden = false; $('#vista').inert = $('#barra').inert = true; document.body.style.overflow = 'hidden';
  const f = $('#foglio'); f.classList.toggle('pieno', pieno); f.innerHTML = disegnaFoglio(); f.scrollTop = 0;
  ($(fuoco || '#nessuno', f) || f).focus({ preventScroll: true });
}
function ridisegnaFoglio() { if (foglio) $('#foglio').innerHTML = foglio.disegna(); }
function nascondi() {
  foglio = bozza = ed = catInCorso = null; $('#velo').hidden = true; $('#foglio').innerHTML = '';
  $('#vista').inert = $('#barra').inert = false; document.body.style.overflow = ''; disegna();
  if (ultimoFuoco) $(`[data-az="${CSS.escape(ultimoFuoco)}"]`)?.focus({ preventScroll: true });
}
function chiudi() {
  if (!foglio) return; nascondi(); inUscita = true;
  const finito = () => { if (!inUscita) return; inUscita = false; const f = dopoUscita; dopoUscita = null; f?.(); };
  chiudi.finito = finito; setTimeout(finito, 400); try { history.back(); } catch { finito(); }
}
addEventListener('popstate', () => {
  if (inUscita) return chiudi.finito();
  if (foglio) return nascondi();
  leggiIndirizzo(); disegna(); scrollTo(0, 0);
});
function leggiIndirizzo() {
  const [v, d] = location.hash.slice(1).split('/');
  if (v === 'giorno' && /^\d{4}-\d\d-\d\d$/.test(d) && d !== oggi) Object.assign(ui, { vista: 'giorno', data: d });
  else ui.vista = ['settimana', 'storico', 'gestisci'].includes(v) ? v : 'oggi';
}
function vai(vista, data) {
  if (vista === 'giorno' && data === oggi) vista = 'oggi';
  Object.assign(ui, { vista, data: data || null }); if (vista === 'settimana') ui.lun = null;
  try { history.pushState({}, '', '#' + vista + (data && vista === 'giorno' ? '/' + data : '')); } catch { /* anteprima */ }
  disegna(); scrollTo(0, 0);
}

/* ---------- Spuntare ---------- */
function tocca(id, fn, testo) {
  const data = dataVista(), g = fissa(S, data), v = g.voci.find((x) => x.id === id);
  if (!v) return;
  const fatta = v.stato === 'fatto', regola = S.impostazioni.regola_fiamma, completa = giornoCompleto(g, regola);
  conAnnulla(testo?.(v), [], [data], () => fn(v));
  disegna();
  if (!fatta && v.stato === 'fatto') festeggia(v);
  if (data === oggi && !completa && giornoCompleto(g, regola) && S.impostazioni.festa_data !== oggi) {
    S.impostazioni.festa_data = oggi; salva(['impostazioni']);
    setTimeout(() => { if (!foglio || inUscita) apri(() => foglioFiamma(S, oggi, true)); }, 750);
  }
}
function festeggia(v) {
  navigator.vibrate?.(18);
  const riga = $(`.voce[data-id="${CSS.escape(v.id)}"]`), t = riga && $('.tasto', riga); if (!t) return;
  riga.classList.add('scoppio'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = t.getBoundingClientRect(), colori = [getComputedStyle(riga).getPropertyValue('--c'), '#ff9a1f', '#ffc53d'];
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('i'), a = i / 12 * 6.283, d = 38 + (i % 3) * 16; s.className = 'scintilla';
    s.style.cssText = `left:${r.x + r.width / 2 - 4}px;top:${r.y + r.height / 2 - 4}px;background:${colori[i % 3]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px`;
    document.body.append(s); s.onanimationend = () => s.remove();
  }
}
const voceDi = (id, data = dataVista()) => fissa(S, data).voci.find((v) => v.id === id);
const destinazione = (data) => data < oggi ? oggi : piuGiorni(data, 1);

/* ---------- Inserimento rapido ---------- */
const nuovaBozza = (ctx) => { bozza = { testo: '', b: null, ctx }; };
function capisci(testo) { bozza.testo = testo; bozza.b = testo.trim() ? analizza(testo, S, oggi) : null; $('#capito').innerHTML = rapidoCapito(S, bozza.b, oggi); }
function aggiornaCapito() { $('#capito').innerHTML = rapidoCapito(S, bozza.b, oggi); }
function aggiungiRapido() {
  const { b, ctx } = bozza;
  if (!b?.titolo) { avviso('Scrivi prima il nome dell\'obiettivo.'); $('#rapido').focus(); return; }
  if (ctx.modello) {
    const m = S.modelli.find((x) => x.id === ctx.modello); m.voci.push(voceModello(b)); regoleCambiate(['modelli']);
  } else {
    const data = b.data || ctx.data;
    conAnnulla(`${b.titolo}: aggiunto${data === ctx.data ? '' : ' a ' + dataLunga(data)}`, [], [data], () => { fissa(S, data).voci.push(creaVoce(b)); });
    chiediPersistenza();
  }
  nuovaBozza(ctx); disegna(); ridisegnaFoglio(); $('#rapido')?.focus({ preventScroll: true });
}
const voceModello = (d, id = nuovoId()) => ({ id, titolo: d.titolo, categoria: d.categoria, obiettivo: d.obiettivo || null, unita: d.obiettivo ? d.unita : null, passo: d.obiettivo ? d.passo || passoPer(d.unita, d.obiettivo) : null, fascia: d.fascia || null, ora: d.ora || null, note: d.note || '', link: d.link || '' });
const foglioRapido = () => testa('Nuovo obiettivo') + rapido(S, bozza.testo, bozza.b, oggi);

/* ---------- Editor completo ---------- */
function apriEditor(titolo, base, ctx, altro = {}) {
  ed = { titolo, ctx, ...altro, dati: { titolo: '', categoria: 'altro', obiettivo: null, unita: null, passo: null, fascia: null, ora: null, note: '', link: '', inizio: ctx.data || oggi, fine: null, ...clona(base) } };
  ed.dati.misura = !!ed.dati.obiettivo;
  const e = ed; apri(() => editor(S, e));
}
function salvaEditor() {
  const d = ed.dati, { ctx } = ed, errore = (t) => { ed.errore = t; ridisegnaFoglio(); $('.errore', $('#foglio'))?.scrollIntoView({ block: 'center' }); };
  d.titolo = d.titolo.trim(); d.link = d.link.trim();
  if (!d.titolo) return errore('Manca il nome.');
  if (d.misura && !(d.obiettivo > 0)) return errore('Scrivi quanto vuoi fare, per esempio 30.');
  if (d.link && !/^https?:\/\//i.test(d.link)) return errore('Il collegamento deve iniziare con https://');
  const r = d.regola;
  if (r?.tipo === 'giorni' && !r.giorni.length) return errore('Scegli almeno un giorno.');
  if ((r?.tipo === 'volte' && !(r.n >= 1 && r.n <= 7)) || (r?.tipo === 'ogni' && !(r.n >= 1))) return errore('Controlla il numero della ripetizione.');
  if (r && !d.inizio) d.inizio = oggi;
  if (r && d.fine && d.fine < d.inizio) return errore('La data di fine viene prima dell\'inizio.');
  const m = d.misura, puliti = { titolo: d.titolo, categoria: d.categoria, obiettivo: m ? d.obiettivo : null, unita: m ? (d.unita?.trim().toLowerCase() || 'volte') : null, passo: m ? (d.passo > 0 ? d.passo : passoPer(d.unita, d.obiettivo)) : null, fascia: d.ora ? null : d.fascia, ora: d.ora || null, note: d.note.trim(), link: d.link };
  chiediPersistenza();
  if (ctx.modello) {
    const mod = S.modelli.find((x) => x.id === ctx.modello), i = mod.voci.findIndex((x) => x.id === ctx.id), n = voceModello(puliti, ctx.id || undefined);
    i < 0 ? mod.voci.push(n) : mod.voci[i] = n; regoleCambiate(['modelli']); return apriModello(mod.id);
  }
  if (r) {
    const gia = S.ricorrenti.find((x) => x.id === ctx.ric), n = { id: gia?.id || nuovoId(), archiviato: false, pausa: null, ...gia, ...puliti, regola: r, inizio: d.inizio, fine: d.fine || null };
    gia ? Object.assign(gia, n) : S.ricorrenti.push(n); regoleCambiate(['ricorrenti']);
  } else if (ctx.id) {
    const v = voceDi(ctx.id, ctx.data); Object.assign(v, puliti, { modificata: true });
    if (!v.obiettivo) v.fatto = v.stato === 'fatto' ? 1 : 0; else if (['aperto', 'fatto'].includes(v.stato)) avanza(v, 0);
    salva([], [ctx.data]);
  } else { fissa(S, ctx.data).voci.push(creaVoce(puliti)); salva([], [ctx.data]); }
  chiudi(); avviso(ctx.id || ctx.ric ? 'Modifica salvata' : `${d.titolo}: aggiunto`);
}
let chiesta = false;
function chiediPersistenza() { if (!chiesta) { chiesta = true; navigator.storage?.persist?.().catch(() => {}); } } // chiede ad Android di non cancellare i dati per fare spazio

/* ---------- Rituale, modelli, backup ---------- */
function apriPrepara(data) { fissa(S, data); salva([], [data]); nuovaBozza({ data }); apri(() => ritualePrepara(S, data, oggi, bozza.testo, bozza.b), true); }
function apriRiepilogo(data) { fissa(S, data); ui.riepilogo = data; apri(() => ritualeRiepilogo(S, data, oggi), true); }
const chiudiGiornata = () => { S.giornate[ui.riepilogo].chiusa_il ||= new Date().toISOString(); salva([], [ui.riepilogo]); };
function apriModello(id) { const m = S.modelli.find((x) => x.id === id); ui.modello = id; nuovaBozza({ modello: id }); apri(() => foglioModello(S, m, bozza.testo, bozza.b, oggi)); }
const modello = () => S.modelli.find((m) => m.id === ui.modello);
function applicaModello(data, id) { conAnnulla('Modello applicato', [], [data], () => { fissa(S, data).modello_id = id || null; S.giornate[data] = rigenera(S, data); }); disegna(); ridisegnaFoglio(); }
function scarica(nome, testo, tipo) {
  if (window.ANTEPRIMA) { avviso('I file si salvano solo nell\'app installata.'); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: tipo })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true;
}
function stella(id, data) {
  const g = fissa(S, data), v = g.voci.find((x) => x.id === id);
  if (!v.priorita && g.voci.filter((x) => x.priorita && x.stato !== 'riprogrammato').length >= 3) return avviso('Hai già 3 priorità: togline una prima.');
  v.priorita = !v.priorita; salva([], [data]); disegna(); ridisegnaFoglio();
}
function togli(id, data) {
  const g = fissa(S, data), v = g.voci.find((x) => x.id === id);
  conAnnulla(`${v.titolo}: tolto`, [], [data], () => { g.voci = g.voci.filter((x) => x !== v); if (/^(ric|mod):/.test(v.fonte)) g.rimossi.push(v.fonte); });
}
function spostaVoci(ids, data, dest) { conAnnulla(`Spostato a ${dest === piuGiorni(oggi, 1) ? 'domani' : dest === oggi ? 'oggi' : dataLunga(dest)}`, [], [data, dest], () => ids.forEach((id) => riprogramma(S, data, id, dest))); disegna(); }
const mioRic = () => S.ricorrenti.find((r) => r.id === ed.ctx.ric);

/* ---------- Azioni dei bottoni ---------- */
const AZIONI = {
  vai, giorno: (d) => vai('giorno', d), chiudi,
  sett: (l) => { ui.lun = l; disegna(); },
  spunta: (id) => tocca(id, (v) => alterna(v), (v) => v.stato === 'fatto' ? 'Spunta tolta' : null),
  avanza: (id) => tocca(id, (v) => avanza(v, v.passo), (v) => `${v.titolo}: +${String(v.passo).replace('.', ',')}`),
  q: (id, n) => { tocca(id, (v) => avanza(v, +n)); ridisegnaFoglio(); },
  'spunta-foglio': (id) => { chiudi(); tocca(id, (v) => alterna(v)); },
  apri: (id) => { const data = dataVista(); if (voceDi(id)) apri(() => { const v = voceDi(id, data); return v ? foglioVoce(S, v, data) : testa('Obiettivo tolto'); }); },
  stella: (id) => stella(id, dataVista()),
  sposta: (id) => { const d = dataVista(); chiudi(); spostaVoci([id], d, destinazione(d)); },
  togli: (id) => { const d = dataVista(); chiudi(); togli(id, d); disegna(); },
  modifica: (id) => { const data = dataVista(); apriEditor('Modifica', voceDi(id), { data, id }); },
  fiamma: () => apri(() => foglioFiamma(S, oggi)),

  nuovo: () => { nuovaBozza({ data: dataVista() }); apri(foglioRapido, false, '#rapido'); },
  'b-aggiungi': aggiungiRapido,
  'b-togli': (k) => { delete bozza.b[k]; if (k === 'obiettivo') delete bozza.b.unita; aggiornaCapito(); },
  'b-unita': (u) => { const b = bozza.b; if (u) { b.obiettivo = b.dubbio; b.unita = u; b.titolo = b.titolo.replace(/\s*\d+([.,]\d+)?$/, '') || b.titolo; } delete b.dubbio; aggiornaCapito(); },
  'b-cat': () => { const c = S.categorie.filter((x) => !x.archiviata), i = c.findIndex((x) => x.id === bozza.b.categoria); bozza.b.categoria = c[(i + 1) % c.length].id; aggiornaCapito(); },
  'b-dettagli': () => { const { b, ctx } = bozza; ctx.modello ? apriEditor('Obiettivo del modello', b || {}, { modello: ctx.modello }) : apriEditor('Nuovo obiettivo', b || {}, { data: b?.data || ctx.data }, { ripeti: 'chiedi' }); },

  'e-cat': (id, el) => { ed.dati.categoria = id; for (const x of el.parentNode.children) x.setAttribute('aria-pressed', x === el); },
  'e-mis': (n) => { ed.dati.misura = n === '1'; ed.dati.unita ||= 'minuti'; ridisegnaFoglio(); },
  'e-reg': (t) => { ed.dati.regola = !t ? null : t === 'giorni' ? { tipo: t, giorni: [giornoSett(ed.dati.inizio || oggi)] } : t === 'sempre' ? { tipo: t } : { tipo: t, n: t === 'volte' ? 3 : 2 }; ridisegnaFoglio(); },
  'e-gg': (n) => { const g = ed.dati.regola.giorni; g.includes(+n) ? g.splice(g.indexOf(+n), 1) : g.push(+n); ridisegnaFoglio(); },
  'e-fascia': (k) => { ed.dati.fascia = ed.dati.fascia === k ? null : k; ed.dati.ora = null; ridisegnaFoglio(); },
  'e-salva': salvaEditor,
  'e-elimina': () => { const m = S.modelli.find((x) => x.id === ed.ctx.modello); m.voci = m.voci.filter((x) => x.id !== ed.ctx.id); regoleCambiate(['modelli']); apriModello(m.id); },
  'nuovo-ricorrente': () => apriEditor('Nuovo obiettivo', { regola: { tipo: 'sempre' } }, { data: oggi }, { ripeti: 'sempre' }),
  ricorrente: (id) => apriEditor('Si ripete', S.ricorrenti.find((r) => r.id === id), { ric: id }, { ripeti: 'sempre', pausa: true }),
  'r-pausa': () => { const r = mioRic(); r.pausa = r.pausa ? null : { dal: oggi, al: null }; regoleCambiate(['ricorrenti']); chiudi(); avviso(r.pausa ? `${r.titolo}: in pausa` : `${r.titolo}: ripreso`); },
  'r-archivia': () => { const r = mioRic(); r.archiviato = !r.archiviato; regoleCambiate(['ricorrenti']); chiudi(); avviso(r.archiviato ? `${r.titolo}: archiviato` : `${r.titolo}: riattivato`); },
  'r-elimina': () => { const r = mioRic(); S.ricorrenti = S.ricorrenti.filter((x) => x !== r); regoleCambiate(['ricorrenti']); chiudi(); avviso(`${r.titolo}: eliminato`, 'Annulla', () => { S.ricorrenti.push(r); regoleCambiate(['ricorrenti']); }); },

  organizza: () => apri(() => foglioOrganizza(S, dataVista())),
  applica: (id) => applicaModello(bozza?.ctx.data || dataVista(), id),
  copia: (da) => { const d = dataVista(); let n = 0; chiudi(); conAnnulla('Lista copiata', [], [d], () => { n = copiaDa(S, da, d); }); if (!n) avviso('Quel giorno non ha obiettivi da copiare.'); disegna(); },
  'salva-modello': () => { const m = { id: nuovoId(), nome: 'Il mio modello', icona: '⭐', giorni: [], voci: leggiGiornata(S, dataVista()).voci.map((v) => voceModello(v)) }; S.modelli.push(m); salva(['modelli']); apriModello(m.id); },

  'chiudi-giornata': apriRiepilogo,
  'rit-sposta': (id) => { spostaVoci([id], ui.riepilogo, destinazione(ui.riepilogo)); ridisegnaFoglio(); },
  'rit-tutti': () => { spostaVoci(S.giornate[ui.riepilogo].voci.filter((v) => v.stato === 'aperto' && !(v.flessibile && !v.fatto && !v.priorita)).map((v) => v.id), ui.riepilogo, destinazione(ui.riepilogo)); ridisegnaFoglio(); },
  'rit-lascia': (id) => { conAnnulla('Lasciato andare', [], [ui.riepilogo], () => { voceDi(id, ui.riepilogo).stato = 'lasciato'; }); ridisegnaFoglio(); },
  'rit-avanti': () => { chiudiGiornata(); apriPrepara(piuGiorni(ui.riepilogo, 1)); },
  'rit-solo': () => { chiudiGiornata(); chiudi(); avviso('Giornata registrata'); },
  prepara: apriPrepara,
  'p-stella': (id) => stella(id, bozza.ctx.data),
  'p-togli': (id) => { togli(id, bozza.ctx.data); ridisegnaFoglio(); },
  'p-copia': (da) => { const d = bozza.ctx.data; let n = 0; conAnnulla('Lista copiata', [], [d], () => { n = copiaDa(S, da, d); }); if (!n) avviso('Quel giorno non ha obiettivi da copiare.'); ridisegnaFoglio(); },
  'p-fatto': () => { const d = bozza.ctx.data; if (bozza.testo.trim() && bozza.b?.titolo) aggiungiRapido(); fissa(S, d).preparata_il = new Date().toISOString(); salva([], [d]); chiudi(); avviso(d === oggi ? 'Oggi è pronto' : 'Pronto. Buonanotte!'); },

  modello: apriModello,
  'nuovo-modello': () => { const m = { id: nuovoId(), nome: 'Nuovo modello', icona: '📋', giorni: [], voci: [] }; S.modelli.push(m); salva(['modelli']); apriModello(m.id); },
  'm-giorno': (n) => { const m = modello(), ha = m.giorni.includes(+n); if (!ha) for (const x of S.modelli) x.giorni = x.giorni.filter((g) => g !== +n); m.giorni = ha ? m.giorni.filter((g) => g !== +n) : [...m.giorni, +n]; regoleCambiate(['modelli']); ridisegnaFoglio(); },
  'm-voce': (id) => apriEditor('Obiettivo del modello', modello().voci.find((v) => v.id === id), { modello: ui.modello, id }, { elimina: true }),
  'm-elimina': () => { const m = modello(), i = S.modelli.indexOf(m); S.modelli.splice(i, 1); regoleCambiate(['modelli']); chiudi(); avviso(`${m.nome}: eliminato`, 'Annulla', () => { S.modelli.splice(i, 0, m); regoleCambiate(['modelli']); }); },

  categoria: (id) => apriCategoria({ ...S.categorie.find((c) => c.id === id) }),
  'nuova-categoria': () => apriCategoria({ id: nuovoId(), nome: '', icona: '🌟', colore: '#2f6bff', archiviata: false, nuova: true }),
  'c-colore': (x) => { leggiCategoria(); catInCorso.colore = x; ridisegnaFoglio(); },
  'c-salva': () => { leggiCategoria(); const { nuova, ...c } = catInCorso; if (!c.nome) return avviso('Dai un nome alla categoria.'); const i = S.categorie.findIndex((x) => x.id === c.id); i < 0 ? S.categorie.push(c) : S.categorie[i] = c; salva(['categorie']); chiudi(); avviso(`${c.nome}: salvata`); },
  'c-muovi': (n) => { const i = S.categorie.findIndex((x) => x.id === catInCorso.id), [c] = S.categorie.splice(i, 1); S.categorie.splice(i + +n, 0, c); salva(['categorie']); disegna(); ridisegnaFoglio(); },
  'c-archivia': () => { const c = S.categorie.find((x) => x.id === catInCorso.id); c.archiviata = !c.archiviata; salva(['categorie']); chiudi(); avviso(c.archiviata ? `${c.nome}: archiviata` : `${c.nome}: riattivata`); },

  filtra: (id, el) => { ui.filtro.cat = ui.filtro.cat === id ? null : id; for (const x of el.parentNode.children) x.setAttribute('aria-pressed', x === el && !!ui.filtro.cat); $('#elenco').innerHTML = elencoStorico(S, oggi, ui.filtro); },
  'altri-giorni': () => { ui.filtro.quante += 60; $('#elenco').innerHTML = elencoStorico(S, oggi, ui.filtro); },

  esporta: () => { const prima = S.impostazioni.ultimo_backup; S.impostazioni.ultimo_backup = oggi; if (!scarica(`spunta-backup-${oggi}.json`, JSON.stringify(esporta(S), null, 1), 'application/json')) { S.impostazioni.ultimo_backup = prima; return; } salva(['impostazioni']); disegna(); avviso('Backup nei Download. Copialo anche su Drive.'); },
  csv: () => scarica(`spunta-${oggi}.csv`, csv(S), 'text/csv'),
  'scegli-backup': () => $('#scegli-file').click(),
  'importa-ok': async () => { const n = importazione; importazione = null; await sostituisci(n, 'Backup ripristinato'); },
  'cancella-tutto': () => apri(() => foglioConferma('Cancellare tutto?', 'Spariscono obiettivi, modelli e storico da questo telefono. Se non hai un backup, non si recuperano.', 'Cancella tutto', 'cancella-ok')),
  'cancella-ok': () => { const n = statoIniziale(); n.impostazioni.primo_uso = oggi; return sostituisci(n, 'Dati cancellati'); },
  aggiorna: () => workerNuovo?.postMessage('attiva'),
};
async function sostituisci(nuovo, testo) {
  const prima = S; allinea(nuovo, oggi);
  try { await coda; await sostituisciTutto(nuovo); } catch { chiudi(); return avviso('Salvataggio non riuscito: i dati di prima sono intatti.'); }
  S = nuovo; canale?.postMessage('cambiato'); chiudi(); disegna();
  avviso(testo, 'Annulla', async () => { await sostituisciTutto(prima); S = prima; canale?.postMessage('cambiato'); disegna(); });
}
function apriCategoria(c) { catInCorso = c; const cc = () => S.categorie.findIndex((x) => x.id === c.id); apri(() => foglioCategoria(catInCorso, cc() === 0, cc() === S.categorie.length - 1)); }
function leggiCategoria() { catInCorso.nome = $('#c-nome').value.trim(); catInCorso.icona = $('#c-icona').value.trim() || '✨'; }

document.addEventListener('click', (e) => {
  if (e.target.id === 'velo') return chiudi();
  const el = e.target.closest('[data-az]'); if (!el || el.disabled) return;
  const [az, ...arg] = el.dataset.az.split(':'); AZIONI[az]?.(...arg, el);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && foglio) chiudi();
  if (e.key === 'Enter' && e.target.id === 'rapido') { e.preventDefault(); aggiungiRapido(); }
});
document.addEventListener('input', (e) => {
  const { scrivi, campo } = e.target.dataset, x = e.target.value;
  if (scrivi === 'rapido') capisci(x);
  if (scrivi === 'cerca') { ui.filtro.testo = x; $('#elenco').innerHTML = elencoStorico(S, oggi, ui.filtro); }
  if (scrivi === 'diario') { S.giornate[ui.riepilogo].diario = x; salva([], [ui.riepilogo]); }
  if (campo && ed) {
    if (campo === 'n') ed.dati.regola.n = parseInt(x, 10) || 0;
    else if (campo === 'obiettivo' || campo === 'passo') ed.dati[campo] = parseFloat(x) || null;
    else ed.dati[campo] = x;
  }
});
document.addEventListener('change', (e) => {
  const [k, arg] = (e.target.dataset.cambia || '').split(':'), x = e.target.value;
  if (k === 'imp') { if (!x) return; S.impostazioni[arg] = ['giorni_protetti', 'cambio_giorno'].includes(arg) ? +x : x; salva(['impostazioni']); if (arg === 'cambio_giorno') controllaGiorno(); disegna(); }
  if (k === 'modello') applicaModello(arg, x);
  if (k === 'vai-data' && x) vai('giorno', x);
  if (k === 'nota') { const d = dataVista(); fissa(S, d).nota = x.trim(); salva([], [d]); disegna(); }
  if (k === 'quanto') { const n = Math.max(0, parseFloat(x) || 0); tocca(arg, (v) => avanza(v, n - v.fatto)); ridisegnaFoglio(); }
  if (k === 'sposta-data' && x) { const d = dataVista(); if (x === d) return avviso('È già in questo giorno.'); chiudi(); spostaVoci([arg], d, x); }
  if (k === 'm-nome' || k === 'm-icona') { modello()[k.slice(2)] = x.trim() || modello()[k.slice(2)]; salva(['modelli']); disegna(); }
  if (e.target.id === 'scegli-file' && e.target.files[0]) {
    const file = e.target.files[0]; e.target.value = '';
    file.text().then((t) => { importazione = importa(t); const n = Object.keys(importazione.giornate).length; apri(() => foglioConferma('Ripristinare questo backup?', `Contiene ${n} ${n === 1 ? 'giornata' : 'giornate'}. Prende il posto dei dati che hai adesso.`, 'Ripristina', 'importa-ok')); }).catch((err) => avviso(err.message));
  }
});

/* ---------- Cambio di giorno, altre schede, tema ---------- */
function controllaGiorno() {
  const nuovo = oggiISO(new Date(), S.impostazioni.cambio_giorno); if (nuovo === oggi) return false;
  oggi = nuovo; const date = allinea(S, oggi); salva(['impostazioni'], date); return true;
}
setInterval(() => { if (S && !document.hidden && !foglio && controllaGiorno()) disegna(); }, 30000);
document.addEventListener('visibilitychange', () => { if (S && !document.hidden && !foglio) { controllaGiorno(); disegna(); } });
if (canale) canale.onmessage = async () => { if (foglio) return; const n = await caricaTutto(); if (n) { S = n; S.oggi = oggi; disegna(); } };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S && disegna());

async function avvia() {
  try { await apriMagazzino(); S = await caricaTutto(); } catch { soloMemoria = true; }
  const nuovo = !S; S ||= statoIniziale(); S.impostazioni = { ...statoIniziale().impostazioni, ...S.impostazioni };
  oggi = oggiISO(new Date(), S.impostazioni.cambio_giorno); S.impostazioni.primo_uso ||= oggi;
  const cambiate = allinea(S, oggi); await salva(nuovo ? ['categorie', 'ricorrenti', 'modelli', 'impostazioni'] : ['impostazioni'], cambiate);
  const scorciatoia = location.hash.slice(1); leggiIndirizzo(); disegna();
  if (['nuovo', 'prepara', 'riepilogo'].includes(scorciatoia)) { // scorciatoie dell'icona: tieni premuto su Spunta
    try { history.replaceState({}, '', '#oggi'); } catch { /* anteprima */ }
    ({ nuovo: AZIONI.nuovo, prepara: () => apriPrepara(piuGiorni(oggi, 1)), riepilogo: () => apriRiepilogo(oggi) })[scorciatoia]();
  }
}
avvia();

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.ANTEPRIMA) {
  const avevaControllo = !!navigator.serviceWorker.controller;
  const pronto = (w) => { workerNuovo = w; avviso('C\'è una nuova versione di Spunta', 'Aggiorna', AZIONI.aggiorna); };
  navigator.serviceWorker.register('sw.js').then((r) => {
    if (r.waiting && avevaControllo) pronto(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) pronto(w); }); });
  }).catch(() => {});
  let ricaricata = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avevaControllo && !ricaricata) { ricaricata = true; location.reload(); } });
}
