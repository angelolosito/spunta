// Regole dell'app, senza interfaccia né salvataggio: tutto qui è verificabile con `npm test`.
// S (lo "stato") contiene: categorie, ricorrenti, modelli, impostazioni, giornate{data: giornata}.

export const SCHEMA = 1;
export const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const FASCE = { mattina: 'Mattina', pomeriggio: 'Pomeriggio', sera: 'Sera' };

let contatore = 0;
export const nuovoId = () => Date.now().toString(36) + (contatore++).toString(36) + Math.random().toString(36).slice(2, 7);
export const clona = (x) => JSON.parse(JSON.stringify(x));
export const normale = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

/* ---------- Date: sempre stringhe AAAA-MM-GG, calcolate in UTC per non inciampare nell'ora legale ---------- */
const iso = (d) => d.toISOString().slice(0, 10);
const utc = (data) => new Date(data + 'T12:00:00Z');
export function oggiISO(adesso = new Date(), cambioGiorno = 0) {
  const d = new Date(adesso.getTime() - cambioGiorno * 3600e3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function piuGiorni(data, n) { const d = utc(data); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
export const giornoSett = (data) => utc(data).getUTCDay() || 7; // 1 = lunedì … 7 = domenica
export const lunediDi = (data) => piuGiorni(data, 1 - giornoSett(data));
export const distanza = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export function dataLunga(data) { const d = utc(data); return `${GIORNI[giornoSett(data) - 1]} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]}`; }

/* ---------- Dati iniziali ---------- */
export function statoIniziale() {
  const cat = (id, nome, icona, colore) => ({ id, nome, icona, colore, archiviata: false });
  const mod = (id, nome, icona, giorni) => ({ id, nome, icona, giorni, voci: [] });
  return {
    categorie: [
      cat('studio', 'Studio', '📘', '#2f6bff'), cat('palestra', 'Palestra', '💪', '#0b8a78'),
      cat('cucina', 'Cucina', '🍳', '#c26500'), cat('lettura', 'Lettura', '📖', '#7a52e0'),
      cat('serie', 'Serie/Film', '🍿', '#b83a88'), cat('playstation', 'PlayStation', '🎮', '#3f51b5'),
      cat('casa', 'Casa', '🏠', '#86652f'), cat('lavoro', 'Lavoro', '🛠️', '#4b6382'),
      cat('salute', 'Salute', '🍏', '#2b8745'), cat('altro', 'Altro', '✨', '#66708a'),
    ],
    ricorrenti: [],
    modelli: [
      mod('lavorativo', 'Giorno lavorativo', '🧰', [1, 2, 3, 4]), mod('venerdi', 'Venerdì', '🌤️', [5]),
      mod('weekend', 'Weekend', '🛋️', [6, 7]), mod('ferie', 'Ferie', '🌊', []), mod('libera', 'Giornata libera', '🎈', []),
    ],
    impostazioni: {
      schema_version: SCHEMA, tema: 'auto', raggruppa: 'fascia', ora_rituale: '22:00', cambio_giorno: 3,
      regola_fiamma: 'priorita', giorni_protetti: 1, ultimo_backup: null, primo_uso: null, festa_data: null, allineato_al: null,
    },
    giornate: {},
  };
}

/* ---------- Voci (gli obiettivi dentro una giornata) ---------- */
export function creaVoce(b = {}) {
  return {
    id: nuovoId(), titolo: (b.titolo || '').trim(), categoria: b.categoria || 'altro',
    obiettivo: b.obiettivo > 0 ? b.obiettivo : null, unita: b.obiettivo > 0 ? (b.unita || 'volte') : null,
    passo: b.obiettivo > 0 ? (b.passo > 0 ? b.passo : passoPer(b.unita, b.obiettivo)) : null,
    fatto: 0, stato: 'aperto', priorita: !!b.priorita, fascia: b.fascia || null, ora: b.ora || null,
    note: b.note || '', link: b.link || '', fonte: b.fonte || 'manuale', ric: b.ric || null,
    flessibile: !!b.flessibile, modificata: false, completato_il: null, riprogrammato_a: null, riprogrammato_da: b.riprogrammato_da || null,
  };
}
export function passoPer(unita, obiettivo) {
  const p = { minuti: 10, pagine: 5, grammi: 50, euro: 5 }[unita] || 1;
  return Math.min(p, obiettivo || p);
}
const intatta = (v) => v.fatto === 0 && v.stato === 'aperto' && !v.modificata;

export function avanza(v, delta, adesso = new Date()) {
  v.fatto = Math.max(0, Math.round((v.fatto + delta) * 100) / 100);
  if (v.fatto >= v.obiettivo) { if (v.stato !== 'fatto') { v.stato = 'fatto'; v.completato_il = adesso.toISOString(); } }
  else { v.stato = 'aperto'; v.completato_il = null; }
  v.riprogrammato_a = null;
}
export function alterna(v, adesso = new Date()) {
  if (v.obiettivo) return avanza(v, v.stato === 'fatto' ? -v.fatto : v.obiettivo - v.fatto, adesso);
  const f = v.stato !== 'fatto';
  v.stato = f ? 'fatto' : 'aperto'; v.fatto = f ? 1 : 0; v.completato_il = f ? adesso.toISOString() : null; v.riprogrammato_a = null;
}
export const frazione = (v) => v.stato === 'fatto' ? 1 : v.obiettivo ? Math.min(1, v.fatto / v.obiettivo) : 0;
export const parziale = (v) => v.stato !== 'fatto' && v.fatto > 0;

/* ---------- Ricorrenze e modelli ---------- */
export function fattiInSettimana(S, ricId, data, escludi) {
  let n = 0; const lun = lunediDi(data);
  for (let i = 0; i < 7; i++) {
    const d = piuGiorni(lun, i); if (d === escludi) continue;
    if (S.giornate[d]?.voci.some((v) => v.ric === ricId && v.stato === 'fatto')) n++;
  }
  return n;
}
export function ricDovuto(S, r, data) {
  if (r.archiviato || data < r.inizio || (r.fine && data > r.fine)) return false;
  if (r.pausa && data >= r.pausa.dal && (!r.pausa.al || data <= r.pausa.al)) return false;
  const g = r.regola;
  if (g.tipo === 'giorni') return g.giorni.includes(giornoSett(data));
  if (g.tipo === 'volte') return fattiInSettimana(S, r.id, data, data) < g.n;
  if (g.tipo === 'ogni') return distanza(r.inizio, data) % g.n === 0;
  return true;
}
export function regolaTesto(r) {
  const g = r.regola;
  if (g.tipo === 'giorni') return g.giorni.length === 7 ? 'ogni giorno' : g.giorni.slice().sort().map((x) => GIORNI[x - 1].slice(0, 3)).join(', ');
  if (g.tipo === 'volte') return g.n === 1 ? '1 volta a settimana' : `${g.n} volte a settimana`;
  if (g.tipo === 'ogni') return g.n === 1 ? 'ogni giorno' : `ogni ${g.n} giorni`;
  return 'ogni giorno';
}
// S.oggi lo imposta l'app: un giorno passato mai registrato resta vuoto, non si riempie con le regole di adesso.
const nelPassato = (S, data) => !!S.oggi && data < S.oggi;
export function modelloIdDi(S, data) {
  const g = S.giornate[data];
  if (g && g.modello_id !== undefined) return g.modello_id;
  if (!g && nelPassato(S, data)) return null;
  return S.modelli.find((m) => m.giorni.includes(giornoSett(data)))?.id ?? null;
}
// Cosa dovrebbe esserci in una data. Se un obiettivo è sia ricorrente sia nel modello compare una volta sola.
function previste(S, data) {
  const out = S.ricorrenti.filter((r) => ricDovuto(S, r, data))
    .map((r) => creaVoce({ ...r, fonte: 'ric:' + r.id, ric: r.id, flessibile: r.regola.tipo === 'volte' }));
  const m = S.modelli.find((x) => x.id === modelloIdDi(S, data));
  for (const mv of m?.voci || []) {
    const doppia = out.find((v) => normale(v.titolo) === normale(mv.titolo));
    if (!doppia) out.push(creaVoce({ ...mv, fonte: `mod:${m.id}:${mv.id}` }));
    else if (mv.obiettivo) Object.assign(doppia, { obiettivo: mv.obiettivo, unita: mv.unita, passo: mv.passo });
  }
  return out;
}
const vuota = (data) => ({ data, voci: [], rimossi: [], nota: '', diario: '', chiusa_il: null, preparata_il: null });

// Riallinea una giornata a ricorrenze e modello, senza mai toccare ciò che è stato fatto o modificato a mano.
export function rigenera(S, data) {
  const g = clona(S.giornate[data] || vuota(data));
  const attese = previste(S, data).filter((v) => !g.rimossi.includes(v.fonte));
  const automatica = (v) => /^(ric|mod):/.test(v.fonte);
  g.voci = g.voci.filter((v) => !automatica(v) || !intatta(v) || attese.some((a) => a.fonte === v.fonte));
  for (const a of attese) {
    const gia = g.voci.find((v) => v.fonte === a.fonte);
    if (gia) { if (intatta(gia)) Object.assign(gia, a, { id: gia.id, priorita: gia.priorita }); }
    else if (!g.voci.some((v) => normale(v.titolo) === normale(a.titolo))) g.voci.push(a);
  }
  return g;
}
export const leggiGiornata = (S, data) => S.giornate[data] || { ...(nelPassato(S, data) ? vuota(data) : rigenera(S, data)), virtuale: true };
export function fissa(S, data) { return S.giornate[data] ||= nelPassato(S, data) ? { ...vuota(data), modello_id: null } : rigenera(S, data); }

// All'avvio: registra i giorni passati senza aprire l'app e prepara oggi. Restituisce le date cambiate.
export function allinea(S, oggi) {
  const cambiate = [], passate = Object.keys(S.giornate).filter((d) => d < oggi).sort();
  S.oggi = null;
  for (const d of passate) if (S.giornate[d].modello_id === undefined) { S.giornate[d].modello_id = modelloIdDi(S, d); cambiate.push(d); } // il passato non cambia se poi cambi i modelli
  const ultimo = S.impostazioni.allineato_al; // ultimo giorno in cui l'app è stata aperta
  if (ultimo) for (let d = piuGiorni(ultimo, 1); d < oggi; d = piuGiorni(d, 1)) {
    if (S.giornate[d]) continue;
    const g = rigenera(S, d); if (g.voci.length) { g.modello_id = modelloIdDi(S, d); S.giornate[d] = g; cambiate.push(d); }
  }
  S.oggi = oggi; S.impostazioni.allineato_al = oggi;
  return cambiate.concat(rigeneraDa(S, oggi, true));
}
export function rigeneraDa(S, oggi, ancheOggi = true) {
  const date = new Set(Object.keys(S.giornate).filter((d) => d >= oggi)); if (ancheOggi) date.add(oggi);
  const out = [];
  for (const d of [...date].sort()) {
    const g = rigenera(S, d);
    if (JSON.stringify(g) !== JSON.stringify(S.giornate[d])) { S.giornate[d] = g; out.push(d); }
  }
  return out;
}

export function riprogramma(S, data, id, dest) {
  const v = fissa(S, data).voci.find((x) => x.id === id), g = fissa(S, dest);
  const resto = v.obiettivo ? Math.round((v.obiettivo - v.fatto) * 100) / 100 : null;
  v.stato = 'riprogrammato'; v.riprogrammato_a = dest;
  if (!g.voci.some((x) => normale(x.titolo) === normale(v.titolo) && x.stato !== 'riprogrammato'))
    g.voci.push(creaVoce({ ...v, obiettivo: resto, passo: null, priorita: false, flessibile: false, fonte: 'spostata', riprogrammato_da: data }));
}
export function copiaDa(S, da, a) {
  const g = fissa(S, a); let n = 0;
  for (const v of leggiGiornata(S, da).voci) {
    if (v.fonte === 'spostata' || g.voci.some((x) => normale(x.titolo) === normale(v.titolo))) continue;
    g.voci.push(creaVoce({ ...v, priorita: false, flessibile: false, fonte: 'manuale' })); n++;
  }
  return n;
}

/* ---------- Conti della giornata ---------- */
// Non contano le voci spostate, né quelle "N volte a settimana" non fatte oggi: c'è ancora tempo.
export const contate = (g) => g.voci.filter((v) => v.stato !== 'riprogrammato' && !(v.flessibile && v.stato !== 'fatto' && !v.priorita));
export function completamento(g) {
  const c = contate(g), fatti = c.filter((v) => v.stato === 'fatto').length;
  return { fatti, totale: c.length, quota: c.length ? c.reduce((s, v) => s + frazione(v), 0) / c.length : 0 };
}
export function giornoCompleto(g, regola) { // true, false, oppure null = giornata senza obiettivi
  const c = contate(g); if (!c.length) return null;
  if (regola === 'uno') return c.some((v) => v.stato === 'fatto');
  const p = regola === 'priorita' ? c.filter((v) => v.priorita) : [];
  return (p.length ? p : c).every((v) => v.stato === 'fatto');
}
export function perCategoria(voci) {
  const out = new Map();
  for (const v of voci) {
    if (!(v.fatto > 0)) continue;
    const r = out.get(v.categoria) || { categoria: v.categoria, fatti: 0, quantita: {} };
    if (v.stato === 'fatto') r.fatti++;
    if (v.obiettivo) r.quantita[v.unita] = Math.round(((r.quantita[v.unita] || 0) + v.fatto) * 100) / 100;
    out.set(v.categoria, r);
  }
  return [...out.values()];
}

/* ---------- La fiamma: giorni completati di fila ---------- */
// I giorni senza obiettivi non contano né a favore né contro. I "giorni protetti" salvano la serie quando ne salti uno.
export function fiamma(S, oggi) {
  const { regola_fiamma: regola, giorni_protetti: max } = S.impostazioni;
  const date = Object.keys(S.giornate).filter((d) => d <= oggi).sort();
  let attuale = 0, migliore = 0, sett = null, usati = 0; const stati = {};
  for (const d of date) {
    const lun = lunediDi(d); if (lun !== sett) { sett = lun; usati = 0; }
    const c = giornoCompleto(S.giornate[d], regola);
    if (c === null) stati[d] = 'neutro';
    else if (c) { attuale++; stati[d] = 'acceso'; }
    else if (d === oggi) stati[d] = 'attesa';
    else if (attuale > 0 && usati < max) { usati++; stati[d] = 'protetto'; }
    else { attuale = 0; stati[d] = 'saltato'; }
    migliore = Math.max(migliore, attuale);
  }
  if (sett !== lunediDi(oggi)) usati = 0;
  const lun = lunediDi(oggi);
  const settimana = GIORNI.map((_, i) => { const d = piuGiorni(lun, i); return { data: d, stato: d > oggi ? 'futuro' : stati[d] || 'neutro' }; });
  return { attuale, migliore, oggi: stati[oggi] === 'acceso', protettiRimasti: Math.max(0, max - usati), settimana };
}

/* ---------- Inserimento rapido: "studio 30 min", "palestra 18:30", "domani leggere 20 pagine" ---------- */
const UNITA_PAROLE = [
  ['minuti', 'min|minuti|minuto'], ['ore', 'h|ore|ora'], ['pagine', 'pag|pagg|pagine|pagina'], ['episodi', 'episodi|episodio|ep|puntate|puntata'],
  ['allenamenti', 'allenamenti|allenamento'], ['chilometri', 'km|chilometri|chilometro'], ['volte', 'volte|volta'],
  ['grammi', 'g|gr|grammi'], ['euro', 'euro|€'], ['film', 'film'], ['capitoli', 'capitoli|capitolo'], ['lezioni', 'lezioni|lezione'],
];
export const UNITA = ['minuti', 'pagine', 'episodi', 'allenamenti', 'chilometri', 'volte', 'grammi', 'euro', 'film', 'capitoli', 'lezioni'];
const PAROLE_CAT = {
  studio: /stud|concors|ripass|quiz|lezion|circuit|ingles/, palestra: /palestr|allen|pesi|cors[ae]|correre|nuot|cardio/,
  cucina: /cucin|cena|pranzo|ricett|spuntin/, lettura: /legg|lettur|libr|pagin/, serie: /serie|film|episod|puntat|netflix|cinema/,
  playstation: /play ?station|ps5|gioc|videogioc/, casa: /casa|puli|lavatric|bollett|sistem|bucato/, lavoro: /lavor|ufficio|turno/,
  salute: /salut|dormi|acqua|medic|dentist|camminat|passi/,
};
export function unitaTesto(n, unita) {
  const s = { minuti: 'min', pagine: ['pagina', 'pagine'], episodi: ['episodio', 'episodi'], allenamenti: ['allenamento', 'allenamenti'], chilometri: 'km', volte: ['volta', 'volte'], grammi: 'g', euro: '€', film: 'film', capitoli: ['capitolo', 'capitoli'], lezioni: ['lezione', 'lezioni'] }[unita] ?? unita;
  return Array.isArray(s) ? s[n === 1 ? 0 : 1] : s;
}
export const quantita = (n, unita) => `${String(n).replace('.', ',')} ${unitaTesto(n, unita)}`;

export function analizza(testo, S, oggi) {
  let t = ' ' + testo + ' '; const r = {}, num = (x) => parseFloat(x.replace(',', '.'));
  const togli = (re, fn) => { const m = t.match(re); if (m) { t = t.replace(m[0], ' '); fn(m); } return !!m; };
  togli(/\s(dopodomani|domani|oggi)(?=[\s,:])[,:]?/i, (m) => { r.data = piuGiorni(oggi, { oggi: 0, domani: 1, dopodomani: 2 }[m[1].toLowerCase()]); });
  if (!r.data) togli(/^\s*(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?=[\s,:])[,:]?/i, (m) => {
    const k = GIORNI.findIndex((g) => normale(g) === normale(m[1])) + 1; r.data = piuGiorni(oggi, ((k - giornoSett(oggi) + 7) % 7) || 7);
  });
  togli(/\smezz['’ ]?ora(?=\s)/i, () => { r.obiettivo = 30; r.unita = 'minuti'; })
    || togli(/\sun['’ ]?ora e mezza(?=\s)/i, () => { r.obiettivo = 90; r.unita = 'minuti'; })
    || togli(/\sun['’ ]?ora(?=\s)/i, () => { r.obiettivo = 60; r.unita = 'minuti'; })
    || togli(/\s(\d{1,2})\s?h\s?([0-5]\d)(?=\s)/i, (m) => { r.obiettivo = +m[1] * 60 + +m[2]; r.unita = 'minuti'; });
  togli(/\s(?:alle|ore|h)?\s*([01]?\d|2[0-3])[:.]([0-5]\d)(?=[\s,])/i, (m) => { r.ora = m[1].padStart(2, '0') + ':' + m[2]; })
    || togli(/\s(?:alle|ore)\s+([01]?\d|2[0-3])(?=[\s,])/i, (m) => { r.ora = m[1].padStart(2, '0') + ':00'; });
  if (!r.obiettivo) for (const [u, p] of UNITA_PAROLE) {
    if (togli(new RegExp(`\\s(\\d+(?:[.,]\\d+)?)\\s?(?:${p})(?=[\\s,])`, 'i'), (m) => { r.obiettivo = num(m[1]); r.unita = u; if (u === 'film') r.film = true; })) break;
  }
  if (r.unita === 'ore') { r.obiettivo = Math.round(r.obiettivo * 60); r.unita = 'minuti'; }
  if (r.obiettivo === 0) { delete r.obiettivo; delete r.unita; }
  togli(/\s(?:di |la |stamattina|questa )?(mattina|stamattina|pomeriggio|sera|stasera)(?=[\s,])/i, (m) => { const x = normale(m[1]); r.fascia = x.includes('mattina') ? 'mattina' : x.includes('sera') ? 'sera' : 'pomeriggio'; })
    || togli(/\s(stamattina|stasera)(?=[\s,])/i, (m) => { r.fascia = normale(m[1]) === 'stasera' ? 'sera' : 'mattina'; });
  let titolo = t.replace(/\s+/g, ' ').replace(/^[\s,:-]+|[\s,:-]+$/g, '').replace(/\s(di|per|da)$/i, '');
  if (!r.obiettivo) { const m = titolo.match(/(?:^|\s)(\d+(?:[.,]\d+)?)$/); if (m && num(m[1]) > 0) r.dubbio = num(m[1]); } // numero senza unità: si chiede
  if (r.film && !titolo) titolo = 'Film';
  r.titolo = titolo ? titolo[0].toUpperCase() + titolo.slice(1) : '';
  const n = normale(testo), attive = S.categorie.filter((c) => !c.archiviata);
  r.categoria = (attive.find((c) => n.includes(normale(c.nome))) || attive.find((c) => PAROLE_CAT[c.id]?.test(n)) || attive.find((c) => c.id === 'altro') || attive[0])?.id;
  return r;
}

/* ---------- Backup ---------- */
export function esporta(S, adesso = new Date()) {
  return { app: 'spunta', schema_version: SCHEMA, esportato_il: adesso.toISOString(), categorie: S.categorie, ricorrenti: S.ricorrenti, modelli: S.modelli, impostazioni: S.impostazioni, giornate: Object.values(S.giornate).sort((a, b) => a.data < b.data ? -1 : 1) };
}
// Qui si aggiungeranno le migrazioni: ogni passo porta i dati dalla versione n alla n+1.
const MIGRAZIONI = {};
export function migra(b) {
  let v = b.schema_version;
  while (v < SCHEMA) { b = MIGRAZIONI[v](b); v++; }
  return b;
}
export function importa(testo) {
  let b; try { b = typeof testo === 'string' ? JSON.parse(testo) : clona(testo); } catch { throw new Error('Il file non è un JSON leggibile. Scegli un backup esportato da Spunta.'); }
  if (b?.app !== 'spunta' || !Number.isInteger(b.schema_version)) throw new Error('Questo file non è un backup di Spunta.');
  if (b.schema_version > SCHEMA) throw new Error('Il backup viene da una versione più nuova. Aggiorna l\'app e riprova.');
  b = migra(b);
  const ok = ['categorie', 'ricorrenti', 'modelli', 'giornate'].every((k) => Array.isArray(b[k])) && b.impostazioni && typeof b.impostazioni === 'object'
    && b.giornate.every((g) => /^\d{4}-\d\d-\d\d$/.test(g?.data) && Array.isArray(g.voci) && Array.isArray(g.rimossi))
    && b.modelli.every((m) => Array.isArray(m?.voci) && Array.isArray(m.giorni)) && b.ricorrenti.every((r) => r?.regola?.tipo && r.inizio)
    && b.categorie.every((c) => c?.id && /^#[0-9a-f]{6}$/i.test(c.colore));
  if (!ok) throw new Error('Il backup è incompleto o rovinato. I dati attuali non sono stati toccati.');
  return { categorie: b.categorie, ricorrenti: b.ricorrenti, modelli: b.modelli, impostazioni: { ...statoIniziale().impostazioni, ...b.impostazioni }, giornate: Object.fromEntries(b.giornate.map((g) => [g.data, g])) };
}
export function csv(S) {
  const c = (x) => { let s = String(x ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const nome = (id) => S.categorie.find((x) => x.id === id)?.nome || id;
  const righe = [['data', 'obiettivo', 'categoria', 'stato', 'fatto', 'previsto', 'unita', 'priorita', 'ora', 'completato_il', 'note']];
  for (const g of Object.values(S.giornate).sort((a, b) => a.data < b.data ? -1 : 1)) for (const v of g.voci)
    righe.push([g.data, v.titolo, nome(v.categoria), parziale(v) && v.stato === 'aperto' ? 'parziale' : v.stato, String(v.fatto).replace('.', ','), v.obiettivo ?? '', v.unita ?? '', v.priorita ? 'sì' : '', v.ora, v.completato_il, v.note]);
  return '\ufeff' + righe.map((r) => r.map(c).join(';')).join('\r\n');
}
