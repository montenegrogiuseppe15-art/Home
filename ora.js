/* L'ora del giorno, per la casa e per lo sfondo. Usa l'orologio del telefono, quindi segue il fuso orario da solo.
   Alba e tramonto si spostano con le stagioni: sono calcolati dalla data, alla latitudine del nord Italia (stima, qualche minuto di scarto).
   ORA.stato(): notte 0..1 (quanto è buio), oro 0..1 (luce calda di alba e tramonto), luci 0..1 (quanto sono accese le lampade). */
window.ORA = (() => {
  const LAT = 45 * Math.PI / 180, lim = v => Math.max(0, Math.min(1, v)), passo = v => Math.round(v * 20) / 20;
  function stato(d = new Date()) {
    const anno = d.getFullYear(), fuso = m => -new Date(anno, m, 1).getTimezoneOffset(), legale = (-d.getTimezoneOffset() - Math.min(fuso(0), fuso(6))) / 60;
    const g = (d - new Date(anno, 0, 1)) / 864e5, decl = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (g + 10) / 365);
    const ora = d.getHours() + d.getMinutes() / 60, h = (ora - 12.2 - legale) * Math.PI / 12; /* 12.2: mezzogiorno del sole con l'ora solare */
    const alt = Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(h)) * 180 / Math.PI;
    const notte = passo(lim(-alt / 8)), oro = passo(lim(1 - Math.abs(alt) / 8));
    return { alt, notte, oro, luci: passo(lim((3 - alt) / 6)), chiave: passo(lim((3 - alt) / 6)) + '|' + notte + '|' + oro } }
  const CIELI = { giorno: ['#1f5688', '#2d6796', '#3c7397', '#3b6f86', '#234c5f'], oro: ['#2d5c8a', '#54718f', '#84695c', '#8a4d22', '#45260f'], notte: ['#0a1226', '#111c36', '#1a2444', '#221f38', '#100e1a'] };
  const num = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mescola = (a, b, t) => { const p = num(a), q = num(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('') };
  let ultima = '';
  /* colora lo sfondo; risponde true se la luce è cambiata dall'ultima volta */
  function aggiorna() {
    const s = stato(); if (s.chiave === ultima) return false; ultima = s.chiave;
    const c = CIELI.giorno.map((v, i) => mescola(mescola(v, CIELI.oro[i], s.oro), CIELI.notte[i], s.notte)), r = document.documentElement.style;
    c.forEach((v, i) => r.setProperty('--cielo' + (i + 1), v));
    r.setProperty('--alone', `rgba(255,${Math.round(225 - 29 * Math.max(s.oro, s.notte))},${Math.round(200 - 80 * Math.max(s.oro, s.notte))},${(.1 + .24 * s.oro * (1 - s.notte) + .03 * s.notte).toFixed(2)})`);
    /* di notte le tessere spente diventano più chiare dello sfondo, per restare leggibili */
    r.setProperty('--vetro', s.notte > .5 ? 'rgba(128,138,182,.17)' : 'rgba(38,26,22,.46)');
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.content = c[0]);
    return true }
  const giro = () => { if (!document.hidden && aggiorna()) dispatchEvent(new Event('ora')) };
  aggiorna(); setInterval(giro, 60000); document.addEventListener('visibilitychange', giro); addEventListener('pageshow', giro);
  return { stato };
})();
