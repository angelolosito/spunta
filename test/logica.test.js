import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logica.js';

const OGGI = '2027-01-12'; // martedì
const ric = (o) => ({ id: L.nuovoId(), titolo: 'Studio', categoria: 'studio', regola: { tipo: 'sempre' }, inizio: '2026-12-01', ...o });
const con = (S, data, ...voci) => { S.giornate[data] = { data, voci: voci.map((v) => Object.assign(L.creaVoce(v), v)), rimossi: [], nota: '', diario: '' }; return S.giornate[data]; };
const fatta = { titolo: 'A', stato: 'fatto', fatto: 1 }, aperta = { titolo: 'B' };

test('date: settimana, cambio di giorno alle 3', () => {
  assert.equal(L.giornoSett('2027-01-11'), 1); assert.equal(L.lunediDi('2027-01-17'), '2027-01-11');
  assert.equal(L.piuGiorni('2027-03-27', 2), '2027-03-29');
  assert.equal(L.oggiISO(new Date(2027, 0, 13, 1, 30), 3), OGGI);
});
test('ricorrenze: giorni, ogni N, volte a settimana, pausa, inizio e fine', () => {
  const S = L.statoIniziale();
  assert.ok(L.ricDovuto(S, ric({ regola: { tipo: 'giorni', giorni: [2] } }), OGGI));
  assert.ok(!L.ricDovuto(S, ric({ regola: { tipo: 'giorni', giorni: [1] } }), OGGI));
  assert.ok(L.ricDovuto(S, ric({ inizio: '2027-01-09', regola: { tipo: 'ogni', n: 3 } }), OGGI));
  assert.ok(!L.ricDovuto(S, ric({ pausa: { dal: '2027-01-01', al: null } }), OGGI));
  assert.ok(!L.ricDovuto(S, ric({ fine: '2027-01-11' }), OGGI));
  const r = ric({ regola: { tipo: 'volte', n: 1 } });
  assert.ok(L.ricDovuto(S, r, OGGI)); con(S, '2027-01-11', { ...fatta, ric: r.id }); assert.ok(!L.ricDovuto(S, r, OGGI));
});
test('modello + ricorrente: compare una volta sola; modificare il giorno non cambia il modello', () => {
  const S = L.statoIniziale(); S.ricorrenti = [ric()];
  S.modelli[0].voci = [{ id: 'x', titolo: 'studio', obiettivo: 45, unita: 'minuti' }, { id: 'y', titolo: 'Cena' }];
  S.modelli[2].voci = [{ id: 'z', titolo: 'Film' }];
  const g = L.fissa(S, OGGI); assert.equal(g.voci.length, 2); assert.equal(g.voci[0].obiettivo, 45);
  g.voci[1].titolo = 'Pizza'; assert.equal(S.modelli[0].voci[1].titolo, 'Cena');
  assert.deepEqual(L.leggiGiornata(S, '2027-01-16').voci.map((v) => v.titolo), ['Studio', 'Film']);
});
test('rigenera conserva il fatto, rispetta i rimossi e toglie ciò che non serve più', () => {
  const S = L.statoIniziale(), a = ric(), b = ric({ titolo: 'Lettura' }); S.ricorrenti = [a, b];
  const g = L.fissa(S, OGGI); L.alterna(g.voci[0]); g.rimossi.push('ric:' + b.id); g.voci.splice(1, 1);
  S.ricorrenti = [b]; L.rigeneraDa(S, OGGI);
  assert.deepEqual(S.giornate[OGGI].voci.map((v) => [v.titolo, v.stato]), [['Studio', 'fatto']]);
});
test('allinea registra i giorni in cui l\'app non è stata aperta', () => {
  const S = L.statoIniziale(); S.ricorrenti = [ric()]; con(S, '2027-01-09', fatta); con(S, '2026-12-20', fatta);
  S.impostazioni.allineato_al = '2027-01-09'; L.allinea(S, OGGI); assert.deepEqual(Object.keys(S.giornate).sort(), ['2026-12-20', '2027-01-09', '2027-01-10', '2027-01-11', OGGI]);
});
test('quantità: parziale, completata, annullata', () => {
  const v = L.creaVoce({ titolo: 'Studio', obiettivo: 30, unita: 'minuti' });
  L.avanza(v, 10); assert.ok(L.parziale(v)); L.avanza(v, 20); assert.equal(v.stato, 'fatto'); L.alterna(v); assert.equal(v.fatto, 0); assert.equal(v.stato, 'aperto');
});
test('riprogramma: il resto va a domani, lo storico dice "riprogrammato", nessun doppione', () => {
  const S = L.statoIniziale(), g = con(S, OGGI, { titolo: 'Studio', obiettivo: 30, unita: 'minuti', passo: 10, fatto: 20 });
  L.riprogramma(S, OGGI, g.voci[0].id, '2027-01-13');
  assert.equal(g.voci[0].stato, 'riprogrammato'); assert.equal(S.giornate['2027-01-13'].voci[0].obiettivo, 10);
  const h = con(S, OGGI, { titolo: 'studio' }); L.riprogramma(S, OGGI, h.voci[0].id, '2027-01-13'); assert.equal(S.giornate['2027-01-13'].voci.length, 1);
});
test('fiamma: sale ogni giorno completato, giorno protetto, poi riparte', () => {
  const S = L.statoIniziale(); // lun 4 … mar 12 gennaio
  for (const d of ['04', '05', '06']) con(S, '2027-01-' + d, fatta);
  con(S, '2027-01-07', aperta); con(S, '2027-01-08', fatta); con(S, '2027-01-09');
  assert.equal(L.fiamma(S, '2027-01-08').attuale, 4); // il 7 è protetto
  con(S, '2027-01-10', aperta); // secondo salto nella stessa settimana
  con(S, '2027-01-11', fatta); con(S, OGGI, aperta);
  const f = L.fiamma(S, OGGI); assert.equal(f.attuale, 1); assert.equal(f.migliore, 4); assert.equal(f.oggi, false);
  assert.deepEqual(f.settimana.slice(0, 3).map((x) => x.stato), ['acceso', 'attesa', 'futuro']);
  L.alterna(S.giornate[OGGI].voci[0]); assert.equal(L.fiamma(S, OGGI).attuale, 2);
  S.impostazioni.giorni_protetti = 0; assert.equal(L.fiamma(S, '2027-01-08').attuale, 1);
});
test('fiamma: con le priorità bastano quelle; le voci flessibili non pesano', () => {
  const S = L.statoIniziale(), g = con(S, OGGI, { ...fatta, priorita: true }, aperta);
  assert.equal(L.giornoCompleto(g, 'priorita'), true); assert.equal(L.giornoCompleto(g, 'tutti'), false);
  assert.equal(L.giornoCompleto(con(S, OGGI, { ...aperta, flessibile: true }), 'tutti'), null);
});
test('inserimento rapido', () => {
  const S = L.statoIniziale(), a = (t) => { const { titolo, obiettivo, unita, ora, fascia, data, categoria, dubbio } = L.analizza(t, S, OGGI); return [titolo, obiettivo, unita, ora || fascia, data, categoria, dubbio]; };
  const u = undefined;
  assert.deepEqual(a('studio 30 min'), ['Studio', 30, 'minuti', u, u, 'studio', u]);
  assert.deepEqual(a('leggere 20 pagine'), ['Leggere', 20, 'pagine', u, u, 'lettura', u]);
  assert.deepEqual(a('palestra 18:30'), ['Palestra', u, u, '18:30', u, 'palestra', u]);
  assert.deepEqual(a('domani palestra alle 15'), ['Palestra', u, u, '15:00', '2027-01-13', 'palestra', u]);
  assert.deepEqual(a('sabato: film con gli amici'), ['Film con gli amici', u, u, u, '2027-01-16', 'serie', u]);
  assert.deepEqual(a('giocare 1h30 stasera'), ['Giocare', 90, 'minuti', 'sera', u, 'playstation', u]);
  assert.deepEqual(a('studio mezz\'ora'), ['Studio', 30, 'minuti', u, u, 'studio', u]);
  assert.deepEqual(a('studio 30'), ['Studio 30', u, u, u, u, 'studio', 30]);
  assert.deepEqual(a('1 film'), ['Film', 1, 'film', u, u, 'serie', u]);
  assert.deepEqual(a('studio 2 ore'), ['Studio', 120, 'minuti', u, u, 'studio', u]);
});
test('backup: identico dopo export e import; file sbagliati rifiutati', () => {
  const S = L.statoIniziale(); S.ricorrenti = [ric()]; L.fissa(S, OGGI); S.giornate[OGGI].diario = 'è andata "bene"';
  assert.deepEqual(L.importa(JSON.stringify(L.esporta(S))), L.clona(S));
  for (const x of ['ciao', '{}', '{"app":"spunta","schema_version":1}', '{"app":"spunta","schema_version":99}']) assert.throws(() => L.importa(x));
  assert.match(L.csv(S), /2027-01-12;Studio;Studio;aperto/);
});
