// Tutto ciò che si vede: ogni funzione riceve i dati e restituisce HTML. Nessuna funzione qui cambia i dati.
import { GIORNI, FASCE, UNITA, leggiGiornata, completamento, contate, giornoCompleto, frazione, parziale, perCategoria, fiamma, quantita, unitaTesto, regolaTesto, modelloIdDi, giornoSett, lunediDi, piuGiorni, dataLunga, fattiInSettimana, normale } from './logica.js';

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const linkSicuro = (u) => /^https?:\/\//i.test(u || '') ? u : '';
export const categoria = (S, id) => S.categorie.find((c) => c.id === id) || { id, nome: 'Senza categoria', icona: '✨', colore: '#66708a' };
const maiusc = (t) => t[0].toUpperCase() + t.slice(1);
const SPUNTA = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19.5 7"/></svg>';
const PIU = '<svg width="32" height="32" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const X = '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const FRECCIA = (sin) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sin ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;

/* La fiamma cresce di livello: 1, 7, 30 e 100 giorni. Da spenta dorme, non muore. */
export function disegnaFiamma(n, accesa, lato = 64) {
  const liv = n >= 100 ? 4 : n >= 30 ? 3 : n >= 7 ? 2 : 1, s = [0, .8, .9, 1, 1.08][liv];
  const [fuori, dentro, cuore] = accesa ? [['#ff9a1f', '#ffc53d', '#fff0b3'], ['#ff8412', '#ffb52e', '#fff0b3'], ['#f2660d', '#ffa51f', '#ffe89a'], ['#7a52e0', '#ff8412', '#ffd95c']][liv - 1] : ['#9fb0cc', '#bccae0', '#dbe4f1'];
  const occhi = accesa ? '<path d="M39 73q4-6 8 0M57 73q4-6 8 0" /><path d="M47 81q5 5 10 0"/>' : '<path d="M39 73q4 4 8 0M57 73q4 4 8 0"/><path d="M50 82h5"/>';
  const punte = liv > 1 ? `<path fill="${fuori}" d="M24 58C16 48 20 38 25 32c1 9 7 11 9 17zM80 58c8-10 4-20-1-26-1 9-7 11-9 17z"/>` : '';
  return `<svg class="fiamma ${accesa ? 'accesa' : ''}" width="${lato}" height="${lato}" viewBox="0 0 104 104" aria-hidden="true"><g transform="translate(52 100) scale(${s}) translate(-52 -100)"><g class="corpo">${punte}<path fill="${fuori}" d="M52 4c5 16 30 28 30 58 0 22-13 38-30 38S22 84 22 62c0-14 8-20 12-30 5 4 7 8 8 13C50 36 54 22 52 4z"/><path fill="${dentro}" d="M53 34c4 12 19 18 19 37 0 16-9 26-20 26S32 87 32 71c0-9 5-13 8-19 4 2 6 5 7 9 5-7 7-15 6-27z"/><ellipse fill="${cuore}" cx="52" cy="79" rx="17" ry="16"/><g fill="none" stroke="#3a1d00" stroke-width="3.2" stroke-linecap="round">${occhi}</g></g></g></svg>`;
}

const momento = (h) => h >= 5 && h < 9 ? 'alba' : h >= 9 && h < 17 ? 'giorno' : h >= 17 && h < 20 ? 'tramonto' : 'notte';
export const COLORI_CIELO = { alba: '#ffd9b8', giorno: '#bfe0ff', tramonto: '#ffc48f', notte: '#1a2960' };
export const oraCielo = (d = new Date()) => momento(d.getHours());

export function barra(attiva) {
  const v = [['oggi', 'Oggi', 'M5 13l5 5L20 7'], ['settimana', 'Settimana', 'M5 20v-7M12 20V5M19 20v-10'], ['storico', 'Storico', 'M12 7v5l3.5 2M12 3a9 9 0 100 18 9 9 0 000-18z'], ['gestisci', 'Gestisci', 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5']];
  return v.map(([id, n, d]) => `<button data-az="vai:${id}" ${attiva === id ? 'aria-current="page"' : ''}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join('');
}

/* ---------- Giornata ---------- */
function dettagli(S, v, data) {
  const p = [];
  if (v.obiettivo) p.push(`${String(v.fatto).replace('.', ',')} di ${quantita(v.obiettivo, v.unita)}`);
  if (v.ora) p.push('alle ' + v.ora);
  if (v.stato === 'riprogrammato') p.push(`spostato a ${dataLunga(v.riprogrammato_a)}`);
  if (v.stato === 'lasciato') p.push('lasciato andare');
  if (v.flessibile) { const r = S.ricorrenti.find((x) => x.id === v.ric); if (r) p.push(`${fattiInSettimana(S, r.id, data)} su ${r.regola.n} questa settimana`); }
  if (v.note) p.push(v.note);
  return esc(p.join(', '));
}
export function voce(S, v, data) {
  const c = categoria(S, v.categoria), fatto = v.stato === 'fatto', q = v.obiettivo && !fatto;
  const etichetta = fatto ? `Togli la spunta a ${v.titolo}` : q ? `Aggiungi ${quantita(v.passo, v.unita)} a ${v.titolo}` : `Spunta ${v.titolo}`;
  const az = fatto || !v.obiettivo ? 'spunta' : 'avanza', sosp = ['riprogrammato', 'lasciato'].includes(v.stato);
  return `<li class="voce ${fatto ? 'fatta' : ''}" data-id="${esc(v.id)}" style="--c:${esc(c.colore)}">
    <button class="voce-apri" data-az="apri:${esc(v.id)}"><span class="disco" aria-hidden="true">${esc(c.icona)}</span><span class="voce-testo"><strong>${esc(v.titolo)}</strong><small>${dettagli(S, v, data)}</small>${v.obiettivo ? `<span class="mini"><i style="width:${frazione(v) * 100}%"></i></span>` : ''}</span></button>
    ${sosp ? '' : `<button class="tasto ${fatto ? 'fatto' : ''}" data-az="${az}:${esc(v.id)}" aria-label="${esc(etichetta)}" ${fatto ? 'aria-pressed="true"' : ''}>${fatto ? SPUNTA : q ? '+' + String(v.passo).replace('.', ',') : ''}</button>`}</li>`;
}
export function gruppi(S, voci) {
  const perOra = (a, b) => (a.ora || '99') < (b.ora || '99') ? -1 : (a.ora || '99') > (b.ora || '99') ? 1 : 0;
  const out = [], pri = voci.filter((v) => v.priorita), resto = voci.filter((v) => !v.priorita);
  if (pri.length) out.push(['Le tue priorità', pri, 'priorita']);
  if (S.impostazioni.raggruppa === 'categoria') for (const c of S.categorie) { const x = resto.filter((v) => v.categoria === c.id); if (x.length) out.push([c.nome, x.sort(perOra)]); }
  else {
    const fascia = (v) => v.ora ? (v.ora < '13' ? 'mattina' : v.ora < '18' ? 'pomeriggio' : 'sera') : v.fascia || 'quando';
    for (const f of ['mattina', 'pomeriggio', 'sera', 'quando']) { const x = resto.filter((v) => fascia(v) === f); if (x.length) out.push([FASCE[f] || (out.length ? 'Quando vuoi' : 'Da fare quando vuoi'), x.sort(perOra)]); }
  }
  const orfane = resto.filter((v) => !out.some((g) => g[1].includes(v))); if (orfane.length) out.push(['Altro', orfane]);
  return out;
}
export function vistaGiorno(S, data, oggi, avvisi) {
  const g = leggiGiornata(S, data), c = completamento(g), f = fiamma(S, oggi), m = S.modelli.find((x) => x.id === modelloIdDi(S, data));
  const dist = data === oggi ? '' : data === piuGiorni(oggi, 1) ? 'Domani, ' : data === piuGiorni(oggi, -1) ? 'Ieri, ' : '';
  const frase = !c.totale ? (data < oggi ? 'Nessun obiettivo' : 'Nessun obiettivo, per ora') : c.fatti === c.totale ? (c.totale === 1 ? 'Fatto!' : `Tutti e ${c.totale} fatti!`) : `${c.fatti} di ${c.totale} ${c.totale === 1 ? 'fatto' : 'fatti'}`;
  return `<header class="cielo" data-ora="${oraCielo()}">
    <div class="giorni-nav"><button data-az="giorno:${piuGiorni(data, -1)}" aria-label="Giorno prima">${FRECCIA(1)}</button>${data !== oggi ? '<button class="oggi" data-az="vai:oggi">Torna a oggi</button>' : ''}<button data-az="giorno:${piuGiorni(data, 1)}" aria-label="Giorno dopo">${FRECCIA(0)}</button></div>
    <div class="cielo-riga"><div class="cielo-testo"><h1>${dist}${dataLunga(data)}</h1><button class="chip-modello" data-az="organizza">${m ? `${esc(m.icona)} ${esc(m.nome)}` : 'Organizza la giornata'}</button></div>
    <button class="fiamma-tasto" data-az="fiamma" aria-label="Fiamma: ${f.attuale} giorni di fila">${disegnaFiamma(f.attuale, f.oggi, 70)}<b>${f.attuale}</b><small>${f.attuale === 1 ? 'giorno' : 'giorni'}</small></button></div>
    <div class="avanzamento"><p>${frase}</p><div class="binario" role="progressbar" aria-label="Avanzamento della giornata" aria-valuenow="${Math.round(c.quota * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${c.quota * 100}%"></i></div></div>
  </header><div class="corpo-vista">${avvisi}
    ${g.nota ? `<button class="citazione" data-az="organizza"><b>Nota del giorno</b>${esc(g.nota)}</button>` : ''}
    ${g.voci.length ? gruppi(S, g.voci).map(([t, v, k]) => `<section class="gruppo ${k || ''}"><h2>${esc(t)}</h2><ul class="lista">${v.map((x) => voce(S, x, data)).join('')}</ul></section>`).join('')
      : `<div class="vuoto">${disegnaFiamma(f.attuale, false, 110)}<h2>${data < oggi ? 'Qui non c\'è niente' : 'Cosa vuoi fare?'}</h2><p>${data < oggi ? 'Se hai fatto qualcosa, puoi ancora segnarlo.' : 'Scrivi un obiettivo: studio, un film, una partita. Vale tutto.'}</p><button class="btn" data-az="nuovo">Aggiungi un obiettivo</button></div>`}
    ${g.diario ? `<button class="citazione" data-az="chiudi-giornata:${data}"><b>Com'è andata</b>${esc(g.diario)}</button>` : ''}
    ${data <= oggi && g.voci.length ? `<button class="btn piano largo" data-az="chiudi-giornata:${data}">${g.chiusa_il ? 'Rivedi il riepilogo' : 'Cosa ho fatto'}</button>` : ''}
  </div><button id="piu" class="btn" data-az="nuovo" aria-label="Aggiungi un obiettivo">${PIU}</button>`;
}

/* ---------- Settimana ---------- */
export function vistaSettimana(S, lun, oggi) {
  const giorni = GIORNI.map((_, i) => piuGiorni(lun, i)), gg = giorni.map((d) => leggiGiornata(S, d));
  const cats = S.categorie.filter((c) => gg.some((g) => contate(g).some((v) => v.categoria === c.id)));
  return `<div class="pagina"><h1>Settimana</h1>
    <div class="nav-sett"><button class="tondo" data-az="sett:${piuGiorni(lun, -7)}" aria-label="Settimana prima">${FRECCIA(1)}</button><strong>${lun === lunediDi(oggi) ? 'Questa settimana' : `Dal ${dataLunga(lun).split(' ').slice(1).join(' ')}`}</strong><button class="tondo" data-az="sett:${piuGiorni(lun, 7)}" aria-label="Settimana dopo">${FRECCIA(0)}</button></div>
    <div class="colonne">${giorni.map((d, i) => { const c = completamento(gg[i]); return `<button class="colonna ${d === oggi ? 'qui' : ''}" data-az="giorno:${d}" aria-label="${dataLunga(d)}: ${c.fatti} fatti su ${c.totale}"><span>${GIORNI[i].slice(0, 3)}</span><span class="tubo ${giornoCompleto(gg[i], S.impostazioni.regola_fiamma) ? 'pieno' : ''}"><i style="height:${c.quota * 100}%"></i></span><b>${c.totale ? `${c.fatti}/${c.totale}` : '–'}</b></button>`; }).join('')}</div>
    ${cats.length ? `<section class="zona"><h2>Per categoria</h2><table class="griglia"><colgroup><col class="nome"><col span="7"></colgroup><thead><tr><th><span class="sr">Categoria</span></th>${GIORNI.map((g) => `<th scope="col">${g[0].toUpperCase()}<span class="sr">${g.slice(1)}</span></th>`).join('')}</tr></thead><tbody>${cats.map((c) => `<tr style="--c:${esc(c.colore)}"><th scope="row">${esc(c.icona)} ${esc(c.nome)}</th>${gg.map((g) => { const v = contate(g).filter((x) => x.categoria === c.id); if (!v.length) return '<td></td>'; const q = v.reduce((s, x) => s + frazione(x), 0) / v.length, n = v.filter((x) => x.stato === 'fatto').length; return `<td class="ha ${q > .7 ? 'pieno' : ''}" style="--q:${q * 100}">${n}/${v.length}</td>`; }).join('')}</tr>`).join('')}</tbody></table></section>` : ''}
    <section class="zona"><h2>Che giornate sono?</h2><p class="aiuto">Scegli il modello giorno per giorno: vale solo per quella data.</p><div class="riquadro">${giorni.map((d) => `<label class="riga-op"><span class="cresce">${maiusc(dataLunga(d).split(' ').slice(0, 2).join(' '))}</span><select data-cambia="modello:${d}" aria-label="Modello per ${dataLunga(d)}"><option value="">Nessuno</option>${S.modelli.map((m) => `<option value="${esc(m.id)}" ${modelloIdDi(S, d) === m.id ? 'selected' : ''}>${esc(m.icona)} ${esc(m.nome)}</option>`).join('')}</select></label>`).join('')}</div></section></div>`;
}

/* ---------- Storico ---------- */
export function elencoStorico(S, oggi, filtro) {
  const q = normale(filtro.testo), date = Object.keys(S.giornate).filter((d) => d <= oggi).sort().reverse();
  const trovate = date.map((d) => {
    const g = S.giornate[d], v = g.voci.filter((x) => (!filtro.cat || x.categoria === filtro.cat) && (!q || normale(x.titolo + ' ' + x.note).includes(q)));
    return { d, g, v, ok: filtro.cat ? v.length : !q ? g.voci.length || g.diario || g.nota : v.length || normale(g.diario + ' ' + g.nota).includes(q) };
  }).filter((x) => x.ok);
  if (!trovate.length) return `<p class="aiuto">${date.length > 1 || q || filtro.cat ? 'Nessuna giornata trovata. Prova con un\'altra parola.' : 'Le giornate che registri compariranno qui, per sempre.'}</p>`;
  return `<div class="riquadro">${trovate.slice(0, filtro.quante).map(({ d, g, v }) => {
    const c = completamento(g), filtrato = q || filtro.cat, t = filtrato && v.length ? v.map((x) => (x.stato === 'fatto' ? '✓ ' : '') + x.titolo).join(', ') : g.diario || g.voci.filter((x) => x.stato === 'fatto').map((x) => x.titolo).join(', ');
    return `<button class="riga-op" data-az="giorno:${d}"><span class="disco" style="--c:${giornoCompleto(g, S.impostazioni.regola_fiamma) ? '#ff9a1f' : '#66708a'}">${giornoCompleto(g, S.impostazioni.regola_fiamma) ? '🔥' : '📅'}</span><span>${maiusc(dataLunga(d))} ${d.slice(0, 4)}<small>${c.fatti} di ${c.totale} ${c.totale === 1 ? 'fatto' : 'fatti'}${t ? '<br>' + esc(t.length > 90 ? t.slice(0, 90) + '…' : t) : ''}</small></span></button>`; }).join('')}</div>${trovate.length > filtro.quante ? '<button class="btn piano largo" style="margin-top:12px" data-az="altri-giorni">Mostra altri giorni</button>' : ''}`;
}
export const vistaStorico = (S, oggi, filtro) => `<div class="pagina"><h1>Storico</h1><div class="spazio"><input type="search" id="cerca" data-scrivi="cerca" placeholder="Cerca un obiettivo o una nota" aria-label="Cerca nello storico" value="${esc(filtro.testo)}"><div class="pezzi fila" style="margin:0 -16px;padding-inline:16px">${S.categorie.map((c) => `<button class="pezzo" style="--c:${esc(c.colore)}" data-az="filtra:${esc(c.id)}" aria-pressed="${filtro.cat === c.id}">${esc(c.icona)} ${esc(c.nome)}</button>`).join('')}</div><label class="riga-op riquadro"><span class="cresce">Vai a una data</span><input type="date" data-cambia="vai-data" max="${oggi}" style="width:auto" aria-label="Vai a una data"></label><div id="elenco">${elencoStorico(S, oggi, filtro)}</div></div></div>`;

/* ---------- Gestisci ---------- */
export function vistaGestisci(S, extra) {
  const i = S.impostazioni, op = (k, v, coppie) => `<select data-cambia="imp:${k}">${coppie.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  const riga = (t, d, campo) => `<label class="riga-op"><span class="cresce">${t}${d ? `<small>${d}</small>` : ''}</span>${campo}</label>`;
  const attivi = S.ricorrenti.filter((r) => !r.archiviato), arch = S.ricorrenti.filter((r) => r.archiviato);
  const rigaRic = (r) => { const c = categoria(S, r.categoria); return `<button class="riga-op" data-az="ricorrente:${esc(r.id)}" style="--c:${esc(c.colore)}"><span class="disco">${esc(c.icona)}</span><span>${esc(r.titolo)}<small>${esc(regolaTesto(r))}${r.obiettivo ? ', ' + esc(quantita(r.obiettivo, r.unita)) : ''}${r.pausa ? ', in pausa' : ''}${r.archiviato ? ', archiviato' : ''}</small></span></button>`; };
  return `<div class="pagina"><h1>Gestisci</h1>
    <section class="zona"><h2>Obiettivi che si ripetono</h2><p class="aiuto">Compaiono da soli nei giorni che scegli.</p><div class="riquadro spazio-dopo">${attivi.map(rigaRic).join('')}${arch.map(rigaRic).join('')}</div><button class="btn largo" style="margin-top:12px" data-az="nuovo-ricorrente">Nuovo obiettivo che si ripete</button></section>
    <section class="zona"><h2>Modelli di giornata</h2><p class="aiuto">Liste pronte da applicare a un giorno.</p><div class="riquadro">${S.modelli.map((m) => `<button class="riga-op" data-az="modello:${esc(m.id)}"><span class="disco" style="--c:#2f6bff">${esc(m.icona)}</span><span>${esc(m.nome)}<small>${m.voci.length ? (m.voci.length === 1 ? '1 obiettivo' : m.voci.length + ' obiettivi') : 'ancora vuoto'}${m.giorni.length ? ', ' + m.giorni.slice().sort().map((g) => GIORNI[g - 1].slice(0, 3)).join(' ') : ''}</small></span></button>`).join('')}</div><button class="btn piano largo" style="margin-top:12px" data-az="nuovo-modello">Nuovo modello</button></section>
    <section class="zona"><h2>Categorie</h2><div class="riquadro">${S.categorie.map((c) => `<button class="riga-op" data-az="categoria:${esc(c.id)}" style="--c:${esc(c.colore)}"><span class="disco">${esc(c.icona)}</span><span>${esc(c.nome)}${c.archiviata ? '<small>archiviata</small>' : ''}</span></button>`).join('')}</div><button class="btn piano largo" style="margin-top:12px" data-az="nuova-categoria">Nuova categoria</button></section>
    <section class="zona"><h2>Backup</h2><p class="aiuto">I dati stanno solo su questo telefono. ${i.ultimo_backup ? `Ultimo backup: ${dataLunga(i.ultimo_backup)}.` : 'Non hai ancora fatto un backup.'}</p><div class="spazio poco"><button class="btn largo" data-az="esporta">Salva un backup</button><div class="due"><button class="btn piano" data-az="scegli-backup">Ripristina</button><button class="btn piano" data-az="csv">Esporta CSV</button></div></div></section>
    <section class="zona"><h2>Impostazioni</h2><div class="riquadro">
      ${riga('Tema', '', op('tema', i.tema, [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']]))}
      ${riga('Raggruppa la lista', '', op('raggruppa', i.raggruppa, [['fascia', 'Per momento'], ['categoria', 'Per categoria']]))}
      ${riga('Rituale della sera', 'Da quest\'ora ti propone il riepilogo', `<input type="time" style="width:auto" data-cambia="imp:ora_rituale" value="${esc(i.ora_rituale)}">`)}
      ${riga('La fiamma sale con', '', op('regola_fiamma', i.regola_fiamma, [['priorita', 'Le priorità'], ['tutti', 'Tutti gli obiettivi'], ['uno', 'Almeno uno']]))}
      ${riga('Giorni protetti', 'Salvano la fiamma, ogni settimana', op('giorni_protetti', i.giorni_protetti, [0, 1, 2, 3].map((n) => [n, n])))}
      ${riga('Il giorno cambia', 'Così l\'episodio di mezzanotte vale per oggi', op('cambio_giorno', i.cambio_giorno, [0, 1, 2, 3, 4, 5].map((n) => [n, n ? `alle ${n}` : 'a mezzanotte'])))}
    </div></section>${extra}
    <section class="zona"><button class="btn piano largo" data-az="cancella-tutto">Cancella tutti i dati</button></section></div>`;
}

/* ---------- Fogli ---------- */
export const testa = (t, extra = '') => `<div class="testa"><h2>${t}</h2>${extra}<button class="tondo" data-az="chiudi" aria-label="Chiudi">${X}</button></div>`;
const premuto = (az, on, testo, stile = '', cls = '') => `<button type="button" class="pezzo ${cls}" ${stile ? `style="${stile}"` : ''} data-az="${az}" aria-pressed="${!!on}">${testo}</button>`;

export function rapidoCapito(S, b, oggi) {
  if (!b?.titolo && !b?.obiettivo) return '<p class="aiuto">Prova “studio 30 min”, “palestra 18:30” o “sabato: film”.</p>';
  const c = categoria(S, b.categoria), p = [premuto('b-cat', true, `${esc(c.icona)} ${esc(c.nome)}`, `--c:${esc(c.colore)}`)];
  if (b.obiettivo) p.push(premuto('b-togli:obiettivo', true, `${esc(quantita(b.obiettivo, b.unita))} ${X}`));
  if (b.ora) p.push(premuto('b-togli:ora', true, `alle ${b.ora} ${X}`));
  if (b.fascia) p.push(premuto('b-togli:fascia', true, `${FASCE[b.fascia].toLowerCase()} ${X}`));
  if (b.data && b.data !== oggi) p.push(premuto('b-togli:data', true, `${dataLunga(b.data)} ${X}`));
  return `<div class="pezzi">${p.join('')}</div>${b.dubbio ? `<p class="aiuto">${b.dubbio} cosa?</p><div class="pezzi">${['minuti', 'pagine', 'episodi', 'volte'].map((u) => premuto('b-unita:' + u, false, unitaTesto(b.dubbio, u))).join('')}${premuto('b-unita:', false, 'fa parte del nome')}</div>` : ''}`;
}
export const rapido = (S, testo, b, oggi) => `<div class="rapido spazio poco"><input type="text" id="rapido" data-scrivi="rapido" enterkeyhint="done" autocomplete="off" maxlength="200" placeholder="Cosa vuoi fare?" aria-label="Nuovo obiettivo" value="${esc(testo)}"><div id="capito" class="spazio poco">${rapidoCapito(S, b, oggi)}</div><div class="due"><button class="btn piano" data-az="b-dettagli">Altri dettagli</button><button class="btn" data-az="b-aggiungi">Aggiungi</button></div></div>`;

export function foglioVoce(S, v, data) {
  const c = categoria(S, v.categoria), r = S.ricorrenti.find((x) => x.id === v.ric), link = linkSicuro(v.link), id = esc(v.id);
  return `${testa(esc(v.titolo), `<button class="tondo ${v.priorita ? 'attivo' : ''}" data-az="stella:${id}" aria-pressed="${v.priorita}" aria-label="Priorità del giorno">★</button>`)}<div class="spazio" style="--c:${esc(c.colore)}">
    <p class="aiuto">${esc(c.icona)} ${esc(c.nome)}${dettagli(S, v, data) ? ', ' + dettagli(S, v, data) : ''}</p>
    ${link ? `<a class="btn piano" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Apri il collegamento</a>` : ''}
    ${v.obiettivo ? `<div class="due"><button class="btn piano" data-az="q:${id}:${-v.passo}">−${String(v.passo).replace('.', ',')}</button><button class="btn piano" data-az="q:${id}:${v.passo}">+${String(v.passo).replace('.', ',')}</button></div><label class="campo">Fatto finora (${esc(unitaTesto(2, v.unita))})<input type="number" inputmode="decimal" min="0" step="any" data-cambia="quanto:${id}" value="${v.fatto}"></label>` : ''}
    <button class="btn largo" data-az="spunta-foglio:${id}">${v.stato === 'fatto' ? 'Togli la spunta' : v.obiettivo ? 'Segna tutto fatto' : 'Fatto'}</button>
    ${v.stato !== 'fatto' ? `<button class="btn piano largo" data-az="sposta:${id}">${data < S.oggi ? 'Sposta a oggi' : data === S.oggi ? 'Sposta a domani' : 'Sposta al giorno dopo'}</button><label class="riga-op riquadro"><span class="cresce">Sposta a un'altra data</span><input type="date" style="width:auto" data-cambia="sposta-data:${id}"></label>` : ''}
    <div class="due"><button class="btn piano" data-az="modifica:${id}">Modifica${r ? ' solo qui' : ''}</button>${r ? `<button class="btn piano" data-az="ricorrente:${esc(r.id)}">Modifica sempre</button>` : ''}<button class="btn piano" data-az="togli:${id}">Togli da questo giorno</button></div></div>`;
}

export function editor(S, e) { // e = {titolo, dati, ripeti: null|'chiedi'|'sempre', elimina, archivia}
  const d = e.dati, r = d.regola, cat = S.categorie.filter((c) => !c.archiviata || c.id === d.categoria), tipi = [['sempre', 'Ogni giorno'], ['giorni', 'Giorni scelti'], ['volte', 'Volte a settimana'], ['ogni', 'Ogni tot giorni']];
  return `${testa(e.titolo)}<div class="spazio">
    <label class="campo">Nome<input type="text" maxlength="200" data-campo="titolo" value="${esc(d.titolo)}"></label>
    <fieldset><legend>Categoria</legend><div class="pezzi fila">${cat.map((c) => premuto('e-cat:' + esc(c.id), c.id === d.categoria, `${esc(c.icona)} ${esc(c.nome)}`, `--c:${esc(c.colore)}`)).join('')}</div></fieldset>
    <fieldset><legend>Come lo misuri?</legend><div class="pezzi">${premuto('e-mis:0', !d.misura, 'Fatto o non fatto')}${premuto('e-mis:1', d.misura, 'Una quantità')}</div>
    ${d.misura ? `<div class="tre"><label class="campo">Quanto<input type="number" inputmode="decimal" min="0" step="any" data-campo="obiettivo" value="${d.obiettivo ?? ''}"></label><label class="campo">Di cosa<input type="text" list="unita" maxlength="30" data-campo="unita" value="${esc(d.unita || 'minuti')}"></label><datalist id="unita">${UNITA.map((u) => `<option value="${u}">`).join('')}</datalist></div><label class="campo">Ogni tocco aggiunge<input type="number" inputmode="decimal" min="0" step="any" data-campo="passo" value="${d.passo ?? ''}" placeholder="scelgo io"></label>` : ''}</fieldset>
    ${e.ripeti ? `<fieldset><legend>Quando?</legend><div class="pezzi">${e.ripeti === 'chiedi' ? premuto('e-reg:', !r, 'Solo questo giorno') : ''}${tipi.map(([k, t]) => premuto('e-reg:' + k, r?.tipo === k, t)).join('')}</div>
      ${r?.tipo === 'giorni' ? `<div class="pezzi">${GIORNI.map((g, i) => premuto('e-gg:' + (i + 1), r.giorni.includes(i + 1), g.slice(0, 2), '', 'giorno')).join('')}</div>` : ''}
      ${r?.tipo === 'volte' || r?.tipo === 'ogni' ? `<label class="campo">${r.tipo === 'volte' ? 'Quante volte a settimana' : 'Ogni quanti giorni'}<input type="number" inputmode="numeric" min="1" max="${r.tipo === 'volte' ? 7 : 365}" data-campo="n" value="${r.n}"></label>` : ''}
      ${r ? `<div class="due"><label class="campo" style="flex:1">Dal<input type="date" data-campo="inizio" value="${esc(d.inizio)}"></label><label class="campo" style="flex:1">Fino al (facoltativo)<input type="date" data-campo="fine" value="${esc(d.fine || '')}"></label></div>` : ''}</fieldset>` : ''}
    <fieldset><legend>Momento (facoltativo)</legend><div class="pezzi">${Object.entries(FASCE).map(([k, t]) => premuto('e-fascia:' + k, d.fascia === k, t)).join('')}</div><label class="campo">Oppure un'ora precisa<input type="time" data-campo="ora" value="${esc(d.ora || '')}"></label></fieldset>
    <label class="campo">Note<textarea data-campo="note" maxlength="2000">${esc(d.note)}</textarea></label>
    <label class="campo">Collegamento a un altro programma<input type="url" data-campo="link" placeholder="https://" value="${esc(d.link)}"></label>
    ${e.errore ? `<p class="errore" role="alert">${esc(e.errore)}</p>` : ''}
    <button class="btn largo" data-az="e-salva">Salva</button>
    ${e.pausa ? `<div class="due"><button class="btn piano" data-az="r-pausa">${d.pausa ? 'Riprendi' : 'Metti in pausa'}</button><button class="btn piano" data-az="r-archivia">${d.archiviato ? 'Riattiva' : 'Archivia'}</button><button class="btn piano" data-az="r-elimina">Elimina</button></div><p class="aiuto">Pausa, archivio ed eliminazione non toccano lo storico.</p>` : ''}${e.elimina ? '<button class="btn piano largo" data-az="e-elimina">Togli dal modello</button>' : ''}</div>`;
}

const scelteModello = (S, data) => `<div class="pezzi">${S.modelli.map((m) => premuto('applica:' + esc(m.id), modelloIdDi(S, data) === m.id, `${esc(m.icona)} ${esc(m.nome)}`)).join('')}${premuto('applica:', !modelloIdDi(S, data), 'Nessun modello')}</div>`;
export const foglioOrganizza = (S, data) => `${testa('Organizza la giornata')}<div class="spazio"><fieldset><legend>Modello</legend>${scelteModello(S, data)}</fieldset>
  <div class="due"><button class="btn piano" data-az="copia:${piuGiorni(data, -1)}">Come il giorno prima</button><button class="btn piano" data-az="copia:${piuGiorni(data, -7)}">Come ${GIORNI[giornoSett(data) - 1]} scorso</button></div>
  <button class="btn piano largo" data-az="salva-modello">Salva questa lista come modello</button><label class="campo">Nota del giorno<textarea data-cambia="nota" maxlength="2000">${esc(leggiGiornata(S, data).nota)}</textarea></label><button class="btn largo" data-az="prepara:${data}">Prepara questa giornata</button></div>`;

const settimanaFiamma = (f, oggi) => `<div class="sette">${f.settimana.map((x, i) => `<div class="${x.stato} ${x.data === oggi ? 'qui' : ''}"><i aria-label="${x.stato}">${{ acceso: '🔥', protetto: '🛡️' }[x.stato] || ''}</i>${GIORNI[i].slice(0, 2)}</div>`).join('')}</div>`;
export function foglioFiamma(S, oggi, festa) {
  const f = fiamma(S, oggi), regola = { priorita: 'completi le tue priorità. Se non ne hai scelte, contano tutti gli obiettivi', tutti: 'completi tutti gli obiettivi', uno: 'completi almeno un obiettivo' }[S.impostazioni.regola_fiamma];
  const livello = [7, 30, 100].find((n) => n > f.attuale);
  return `${testa(festa ? 'Giornata completata!' : 'La tua fiamma')}<div class="festa">${disegnaFiamma(f.attuale, f.oggi || festa, 150)}<p class="numerone">${f.attuale}</p><h3>${f.attuale === 1 ? 'giorno di fila' : 'giorni di fila'}</h3>${settimanaFiamma(f, oggi)}</div>
    <div class="spazio" style="margin-top:14px"><p>${festa ? (livello ? `La fiamma cresce ancora a ${livello} giorni.` : 'La fiamma è al massimo.') : f.oggi ? 'Per oggi è accesa. Domani si continua.' : f.attuale ? 'Completa la giornata per farla salire ancora.' : 'Completa la giornata per accenderla.'}</p>
    ${festa ? '' : `<p class="aiuto">Sale ogni giorno in cui ${regola}. La serie migliore è di ${f.migliore} ${f.migliore === 1 ? 'giorno' : 'giorni'}.</p><p class="aiuto">${f.protettiRimasti ? `Hai ${f.protettiRimasti === 1 ? 'un giorno protetto' : f.protettiRimasti + ' giorni protetti'} questa settimana: se salti, la fiamma resta.` : 'Per questa settimana hai finito i giorni protetti.'}</p>`}<button class="btn largo" data-az="chiudi">${festa ? 'Avanti così' : 'Chiudi'}</button></div>`;
}

/* ---------- Rituale: riepilogo, poi domani ---------- */
export function ritualeRiepilogo(S, data, oggi) {
  const g = leggiGiornata(S, data), fatti = g.voci.filter((v) => v.stato === 'fatto'), aperti = g.voci.filter((v) => v.stato === 'aperto' && !(v.flessibile && !v.fatto && !v.priorita)), spostati = g.voci.filter((v) => ['riprogrammato', 'lasciato'].includes(v.stato)), pc = perCategoria(g.voci);
  const riga = (v, bott = '') => { const c = categoria(S, v.categoria); return `<li class="voce" style="--c:${esc(c.colore)}"><span class="disco">${esc(c.icona)}</span><span class="voce-testo"><strong>${esc(v.titolo)}</strong><small>${dettagli(S, v, data)}</small>${bott}</span></li>`; };
  return `${testa(data === oggi ? 'Cosa ho fatto oggi' : 'Cosa ho fatto ' + dataLunga(data))}<div class="spazio">
    ${fatti.length ? `<h3>${fatti.length === 1 ? 'Un obiettivo fatto' : fatti.length + ' obiettivi fatti'}</h3><ul class="lista">${fatti.map((v) => riga(v)).join('')}</ul>` : '<p>Oggi niente spunte. Capita: domani scegli tu da dove ripartire.</p>'.replace('Oggi niente', data === oggi ? 'Oggi niente' : 'Niente')}
    ${pc.length ? `<h3>Dove è andato il tempo</h3><div class="pezzi">${pc.map((r) => { const c = categoria(S, r.categoria), q = Object.entries(r.quantita).map(([u, n]) => quantita(n, u)).join(', '); return `<span class="pezzo" style="--c:${esc(c.colore)}">${esc(c.icona)} ${esc(c.nome)}: ${esc(q || (r.fatti === 1 ? '1 fatto' : r.fatti + ' fatti'))}</span>`; }).join('')}</div>` : ''}
    ${aperti.length ? `<h3>${aperti.some(parziale) ? 'A metà o da decidere' : 'Da decidere'}</h3><ul class="lista">${aperti.map((v) => riga(v, `<span class="due" style="margin-top:8px"><button class="btn piano basso" data-az="rit-sposta:${esc(v.id)}">${data === oggi ? 'A domani' : 'A oggi'}</button><button class="btn piano basso" data-az="rit-lascia:${esc(v.id)}">Lascia andare</button></span>`)).join('')}</ul>${aperti.length > 1 ? `<button class="btn piano largo" data-az="rit-tutti">Sposta tutti a ${data === oggi ? 'domani' : 'oggi'}</button>` : ''}` : ''}
    ${spostati.length ? `<h3>Spostati o lasciati</h3><ul class="lista">${spostati.map((v) => riga(v)).join('')}</ul>` : ''}
    <label class="campo">Com'è andata? (facoltativo)<textarea id="diario" data-scrivi="diario" maxlength="5000" placeholder="Oggi è andata così…">${esc(g.diario)}</textarea></label>
    ${data === oggi ? '<button class="btn largo" data-az="rit-avanti">Chiudi oggi e prepara domani</button><button class="btn piano largo" data-az="rit-solo">Chiudi oggi e basta</button>' : '<button class="btn largo" data-az="rit-solo">Salva</button>'}</div>`;
}
export function ritualePrepara(S, data, oggi, testo, b) {
  const g = leggiGiornata(S, data), voci = g.voci.filter((v) => v.stato !== 'riprogrammato'), n = voci.filter((v) => v.priorita).length;
  return `${testa(data === oggi ? 'Prepara oggi' : data === piuGiorni(oggi, 1) ? 'Prepara domani' : 'Prepara ' + dataLunga(data))}<div class="spazio">
    <fieldset><legend>Che giornata è?</legend>${scelteModello(S, data)}</fieldset>${rapido(S, testo, b, oggi)}
    ${voci.length ? `<h3>${voci.length === 1 ? 'Un obiettivo' : voci.length + ' obiettivi'}</h3><p class="aiuto">${n < 3 ? `Tocca la stella per scegliere fino a 3 priorità.${n ? ` Ne hai ${n}.` : ''}` : 'Tre priorità scelte.'}${voci.length > 10 ? ' Sono già tanti e la giornata ha 24 ore, ma decidi tu.' : ''}</p><ul class="lista">${voci.map((v) => { const c = categoria(S, v.categoria); return `<li class="voce" style="--c:${esc(c.colore)}"><button class="tondo ${v.priorita ? 'attivo' : ''}" data-az="p-stella:${esc(v.id)}" aria-pressed="${v.priorita}" aria-label="Priorità: ${esc(v.titolo)}">★</button><span class="voce-testo"><strong>${esc(c.icona)} ${esc(v.titolo)}</strong><small>${dettagli(S, { ...v, fatto: v.fatto }, data).replace(/^0 di /, '')}</small></span><button class="tondo" data-az="p-togli:${esc(v.id)}" aria-label="Togli ${esc(v.titolo)}">${X}</button></li>`; }).join('')}</ul>` : `<div class="due"><button class="btn piano" data-az="p-copia:${piuGiorni(data, -1)}">Come il giorno prima</button><button class="btn piano" data-az="p-copia:${piuGiorni(data, -7)}">Come ${GIORNI[giornoSett(data) - 1]} scorso</button></div>`}
    <button class="btn largo" data-az="p-fatto">${data === oggi ? 'Si parte' : 'Pronto'}</button></div>`;
}
export function foglioModello(S, m, testo, b, oggi) {
  return `${testa(m.nuovo ? 'Nuovo modello' : esc(m.nome))}<div class="spazio"><div class="tre" style="grid-template-columns:84px 1fr"><label class="campo">Icona<input type="text" data-cambia="m-icona" value="${esc(m.icona)}" maxlength="8"></label><label class="campo">Nome<input type="text" data-cambia="m-nome" value="${esc(m.nome)}" maxlength="60"></label></div>
    <fieldset><legend>Si applica da solo il</legend><div class="pezzi">${GIORNI.map((g, i) => premuto('m-giorno:' + (i + 1), m.giorni.includes(i + 1), g.slice(0, 2), '', 'giorno')).join('')}</div></fieldset>
    <h3>Obiettivi</h3>${m.voci.length ? `<div class="riquadro">${m.voci.map((v) => { const c = categoria(S, v.categoria); return `<button class="riga-op" data-az="m-voce:${esc(v.id)}" style="--c:${esc(c.colore)}"><span class="disco">${esc(c.icona)}</span><span>${esc(v.titolo)}<small>${esc([v.obiettivo && quantita(v.obiettivo, v.unita), v.ora && 'alle ' + v.ora, v.fascia].filter(Boolean).join(', '))}</small></span></button>`; }).join('')}</div>` : ''}${rapido(S, testo, b, oggi)}
    <button class="btn piano largo" data-az="m-elimina">Elimina il modello</button></div>`;
}
export function foglioCategoria(c, primo, ultimo) {
  const colori = ['#2f6bff', '#0b8a78', '#c26500', '#7a52e0', '#b83a88', '#3f51b5', '#86652f', '#4b6382', '#2b8745', '#66708a', '#00809e', '#9a5b00'];
  return `${testa(c.nuova ? 'Nuova categoria' : esc(c.nome))}<div class="spazio"><div class="tre" style="grid-template-columns:84px 1fr"><label class="campo">Icona<input type="text" id="c-icona" value="${esc(c.icona)}" maxlength="8"></label><label class="campo">Nome<input type="text" id="c-nome" value="${esc(c.nome)}" maxlength="40"></label></div>
    <fieldset><legend>Colore</legend><div class="pezzi">${colori.map((x) => `<button class="tondo" style="background:${x};color:#fff" data-az="c-colore:${x}" aria-pressed="${x === c.colore}" aria-label="Colore ${x}">${x === c.colore ? SPUNTA : ''}</button>`).join('')}</div></fieldset>
    <button class="btn largo" data-az="c-salva">Salva</button>${c.nuova ? '' : `<div class="due"><button class="btn piano" data-az="c-muovi:-1" ${primo ? 'disabled' : ''}>Sposta su</button><button class="btn piano" data-az="c-muovi:1" ${ultimo ? 'disabled' : ''}>Sposta giù</button><button class="btn piano" data-az="c-archivia">${c.archiviata ? 'Riattiva' : 'Archivia'}</button></div>`}</div>`;
}
export const foglioConferma = (titolo, testo, bottone, az) => `${testa(titolo)}<div class="spazio"><p>${esc(testo)}</p><button class="btn largo" data-az="${az}">${bottone}</button><button class="btn piano largo" data-az="chiudi">Annulla</button></div>`;
export const striscia = (t, d, b, az) => `<div class="striscia"><p><strong>${t}</strong>${d}</p><button class="btn basso" data-az="${az}">${b}</button></div>`;
