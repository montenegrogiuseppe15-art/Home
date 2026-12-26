/* Calcoli del Progetto Casita, usati sia dalla dashboard (progetto-casa/) sia dalla porta d'ingresso della casa. */
window.PC = (() => {
  const oggi = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` };
  const somma = (l, f) => l.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const ARREDO = 'f10';
  /* le voci di arredo "proposta" sono suggerimenti da valutare: non entrano nei totali finché non le accettate */
  const arredo = S => S.arredo.filter(a => a.stato !== 'proposta');
  /* il budget dell'Excel è senza IVA: qui si aggiunge l'IVA della fase */
  const budgetIva = f => (Number(f.budget) || 0) * (1 + (f.ivaBudget == null ? 0.04 : Number(f.ivaBudget)));
  /* costo e pagato di una fase; l'arredamento si calcola dalla sua lista */
  function fase(S, f) {
    if (f.id === ARREDO) { const A = arredo(S); return { tot: somma(A, a => a.importo), pag: somma(A, a => a.pagato), n: A.length } }
    const r = S.rate.filter(x => x.fase === f.id);
    return { tot: somma(r, x => x.importo), pag: somma(r.filter(x => x.pagato), x => x.importo), n: r.length };
  }
  function totali(S) {
    const t = oggi();
    const A = arredo(S);
    const tot = somma(S.rate, x => x.importo) + somma(A, a => a.importo);
    const pag = somma(S.rate.filter(x => x.pagato), x => x.importo) + somma(A, a => a.pagato);
    /* pagato "a parte": quando nella spesa c'è scritto chi l'ha pagata di tasca sua, invece dei fondi della casa */
    const perChi = {};
    for (const a of A) if (a.chi && a.pagato) perChi[a.chi] = (perChi[a.chi] || 0) + Number(a.pagato);
    for (const r of S.rate) if (r.chi && r.pagato) perChi[r.chi] = (perChi[r.chi] || 0) + Number(r.importo);
    const peppe = Object.values(perChi).reduce((x, y) => x + y, 0);
    const entrate = somma(S.entrate, e => e.importo);
    const aperte = S.rate.filter(x => !x.pagato).sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999'));
    const nomeFase = id => (S.fasi.find(f => f.id === id) || {}).nome || '';
    return {
      tot, pag, daPagare: tot - pag, entrate, peppe, perChi,
      /* fondi ricevuti meno quanto pagato con quei fondi (escluso quello pagato di tasca propria) */
      disponibili: entrate - (pag - peppe),
      passate: aperte.filter(x => x.data && x.data < t),
      prossime: aperte.filter(x => x.data && x.data >= t),
      senzaData: aperte.filter(x => !x.data),
      arredoDaPagare: somma(A, a => a.importo - a.pagato),
      fatte: S.fasi.filter(f => f.stato === 'fatta').length,
      inCorso: S.fasi.filter(f => f.stato === 'in corso').length,
      docOk: S.documenti.filter(d => d.ok).length,
      nomeFase
    };
  }
  return { oggi, somma, fase, totali, arredo, budgetIva, ARREDO };
})();
