// Salvataggio sul telefono con IndexedDB. Una scheda per giornata, più una tabella per categorie, ricorrenti, modelli e impostazioni.
const NOME_DB = 'spunta', TABELLE = ['categorie', 'ricorrenti', 'modelli', 'impostazioni'];
let db = null;

const attesa = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const fine = (tx) => new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });

export async function apriMagazzino() {
  const r = indexedDB.open(NOME_DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('giornate', { keyPath: 'data' }); r.result.createObjectStore('tabelle'); };
  db = await attesa(r);
}
export async function caricaTutto() {
  const tx = db.transaction(['giornate', 'tabelle']), t = tx.objectStore('tabelle');
  const [giornate, ...tab] = await Promise.all([attesa(tx.objectStore('giornate').getAll()), ...TABELLE.map((k) => attesa(t.get(k)))]);
  if (!tab[0]) return null;
  return { ...Object.fromEntries(TABELLE.map((k, i) => [k, tab[i]])), giornate: Object.fromEntries(giornate.map((g) => [g.data, g])) };
}
export async function salvaDati(S, tabelle, date) {
  if (!db) return;
  const tx = db.transaction(['giornate', 'tabelle'], 'readwrite');
  for (const k of tabelle) tx.objectStore('tabelle').put(S[k], k);
  for (const d of date) S.giornate[d] ? tx.objectStore('giornate').put(S.giornate[d]) : tx.objectStore('giornate').delete(d);
  await fine(tx);
}
export async function sostituisciTutto(S) { // tutto o niente: se fallisce, restano i dati di prima
  if (!db) return;
  const tx = db.transaction(['giornate', 'tabelle'], 'readwrite');
  tx.objectStore('giornate').clear();
  for (const k of TABELLE) tx.objectStore('tabelle').put(S[k], k);
  for (const g of Object.values(S.giornate)) tx.objectStore('giornate').put(g);
  await fine(tx);
}
