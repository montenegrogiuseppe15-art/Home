/* Storico degli allenamenti della scheda Sport. Qui c'è solo il codice: gli allenamenti stanno in casa.json, cifrati, nel repository privato Casita.
   Arrivano dall'Apple Watch attraverso l'app Health Auto Export (azione "Export Workouts" di Comandi Rapidi, oppure un file JSON), o scritti a mano.
   Un allenamento: {id, d, h, s, min, km, kcal, w, fa, no}; w = inizio registrato dall'orologio, serve a non importarlo due volte. */
window.ALLENAMENTI = (() => {
  const SPORT = [[/stretch|flexib|cool.?down|allungament|defatic/i, 'Stretching'], [/yoga/i, 'Yoga'], [/pilates/i, 'Pilates'], [/swim|nuot/i, 'Nuoto'],
    [/strength|core train|interval|cross.?train|gym|forza|palestra|pesi|addominal/i, 'Palestra'], [/hik|escursion|trekking/i, 'Escursione'], [/walk|camminat/i, 'Camminata'],
    [/\brun|running|cors[ao]/i, 'Corsa'], [/cycl|bik|cicl|bici/i, 'Bici'], [/padel/i, 'Padel'], [/table tennis|ping|da tavolo/i, 'Ping pong'], [/tennis/i, 'Tennis'],
    [/soccer|calcio/i, 'Calcio'], [/danc|danza|ballo/i, 'Ballo'], [/\bski|\bsci\b|snowboard/i, 'Sci']];
  const sport = n => { n = String(n || '').trim(); const x = SPORT.find(([r]) => r.test(n)); return x ? x[1] : (n.slice(0, 30) || 'Altro') };
  const due = n => String(n).padStart(2, '0'), iso = t => `${t.getFullYear()}-${due(t.getMonth() + 1)}-${due(t.getDate())}`;
  const num = v => { const x = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) && x > 0 ? x : 0 };
  /* "2027-01-03 09:10:00 +0100": giorno e ora restano quelli scritti, cioè quelli dell'orologio */
  function data(v) {
    const m = String(v || '').match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(:\d\d)?(?:\.\d+)?\s*(Z|[+-]\d\d:?\d\d)?/); if (!m) return null;
    const z = m[4] ? (m[4] === 'Z' ? 'Z' : m[4].replace(/^(.\d\d):?/, '$1:')) : '', t = new Date(m[1] + 'T' + m[2] + (m[3] || ':00') + z);
    if (isNaN(t)) return null;
    return m[4] === 'Z' ? { t, d: iso(t), h: due(t.getHours()) + ':' + due(t.getMinutes()) } : { t, d: m[1], h: m[2] };
  }
  const misura = (x, tab) => { if (x == null || Array.isArray(x)) return 0; const o = typeof x === 'object', f = tab[String(o ? x.units || x.unit || '' : '').toLowerCase()]; return num(o ? x.qty ?? x.value : x) * (f || 1) };
  const KM = { km: 1, m: .001, mi: 1.609344, yd: .0009144, ft: .0003048 }, KCAL = { kcal: 1, cal: 1, kj: 1 / 4.184 };
  function uno(x) {
    const a = data(x && x.start), b = data(x && x.end); if (!a) return null;
    const arco = b ? (b.t - a.t) / 60000 : 0, q = num(x.duration && typeof x.duration === 'object' ? x.duration.qty : x.duration);
    /* la durata è in secondi; se però sta nell'arco fra inizio e fine contato in minuti, allora era già in minuti */
    const min = Math.round(q ? (arco && q <= arco + 1 ? q : q / 60) : arco); if (!(min > 0 && min <= 1440)) return null;
    const km = Math.round(misura(x.distance, KM) * 100) / 100, kcal = Math.round(misura(x.activeEnergyBurned ?? x.activeEnergy, KCAL));
    return { d: a.d, h: a.h, s: sport(x.name), min, km: km || '', kcal: kcal || '', w: a.t.toISOString().slice(0, 16) };
  }
  /* testo esportato → elenco di allenamenti, oppure null se non si riconosce */
  function leggi(testo) {
    let j; try { j = JSON.parse(String(testo).replace(/^\uFEFF/, '').trim()) } catch (e) { return null }
    const W = []; let visto = false;
    const giro = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(giro);
      if (Array.isArray(x.workouts)) { visto = true; W.push(...x.workouts) } else if (x.data) giro(x.data); else if (x.start && x.name) { visto = true; W.push(x) } };
    giro(j); return visto ? W.map(uno).filter(Boolean) : null;
  }
  /* aggiunge a o.sport quello che manca; un allenamento scritto a mano lo stesso giorno viene completato, non raddoppiato */
  function unisci(o, L, uid) {
    o.sport = o.sport || []; const via = new Set(o.sportVia || []), r = { nuovi: 0, aggiornati: 0, corti: 0 };
    for (const x of L) {
      if (via.has(x.w)) continue;
      let y = o.sport.find(z => z.w === x.w); if (y) { for (const k of ['km', 'kcal']) if (x[k] && !y[k]) { y[k] = x[k]; r.aggiornati++ } continue }
      if (x.min < 5) { r.corti++; continue }
      y = o.sport.find(z => !z.w && z.d === x.d && z.s === x.s && Math.abs((+z.min || x.min) - x.min) <= 15);
      if (y) { Object.assign(y, x); r.aggiornati++ } else { o.sport.push(Object.assign({ id: uid(), fa: '', no: '' }, x)); r.nuovi++ }
    }
    return r;
  }
  const ordina = L => (L || []).slice().sort((a, b) => (b.d + (b.h || '')).localeCompare(a.d + (a.h || '')));
  const piu = (d, n) => { const t = new Date(d + 'T12:00'); t.setDate(t.getDate() + n); return iso(t) };
  const lunedi = d => piu(d, -((new Date(d + 'T12:00').getDay() + 6) % 7));
  /* livello ricavato dalle ultime sei settimane: corsa più lunga e minuti per nuotare 1,5 km */
  function livello(L, oggi) {
    const da = piu(oggi, -42), R = (L || []).filter(x => x.d >= da && x.d <= oggi), out = {};
    const c = R.filter(x => x.s === 'Corsa' && +x.km >= 1).map(x => +x.km); if (c.length) out.km = Math.max(1, Math.floor(Math.max(...c) * 2) / 2);
    const n = R.filter(x => x.s === 'Nuoto' && +x.km >= .4 && +x.min > 0).map(x => x.min / x.km * 1.5).sort((a, b) => a - b);
    if (n.length) { const m = Math.round(n[n.length >> 1]); if (m >= 20 && m <= 120) out.nuoto = m }
    return out;
  }
  /* cosa fare oggi: {t: testo, s: sport da proporre}. meta = quante volte a settimana, {Corsa: 1, …} */
  function consiglio(L, oggi, meta) {
    const R = (L || []).filter(x => x.d <= oggi), sett = R.filter(x => x.d >= lunedi(oggi)), leg = ['Stretching', 'Camminata', 'Yoga'];
    if (!R.some(x => x.d >= piu(oggi, -21))) return null;
    const duro = d => R.filter(x => x.d === d && !leg.includes(x.s)), ieri = piu(oggi, -1);
    if (duro(oggi).length) return { t: 'Oggi ti sei già allenato: se vuoi, chiudi con un po\' di stretching.', s: 'Stretching' };
    if (duro(ieri).length && duro(piu(oggi, -2)).length && duro(piu(oggi, -3)).length) return { t: 'Ti alleni da tre giorni di fila: oggi meglio riposo o stretching.', s: 'Stretching' };
    const manca = Object.entries(meta).map(([s, n]) => [s, n - sett.filter(x => x.s === s).length]).filter(x => x[1] > 0);
    if (!Object.keys(meta).length) return null;
    if (!manca.length) return { t: 'Questa settimana hai fatto tutto quello che ti eri dato. Se hai voglia, qualcosa di leggero.', s: 'Stretching' };
    const ult = s => (ordina(R).find(x => x.s === s) || { d: '' }).d, F = manca.filter(([s]) => !duro(ieri).some(x => x.s === s));
    const s = (F.length ? F : manca).slice().sort((a, b) => ult(a[0]).localeCompare(ult(b[0])))[0][0], forte = duro(ieri).find(x => x.s === 'Corsa' && +x.km >= 7);
    return { t: `Questa settimana ti manca: ${manca.map(([a, n]) => a.toLowerCase() + (n > 1 ? ` (${n} volte)` : '')).join(', ')}. Oggi farei ${s.toLowerCase()}${forte && s === 'Palestra' ? ', senza gambe: ieri hai corso a lungo' : ''}.`, s };
  }
  return { leggi, unisci, ordina, lunedi, piu, livello, consiglio };
})();
