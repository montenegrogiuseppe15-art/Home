/* Tiene aggiornata l'app già aperta. Su iPhone l'app installata non si chiude davvero quando si esce: torna com'era,
   con il codice vecchio. Qui, ogni volta che si riapre, si chiede al sito se c'è una versione nuova e in quel caso
   la pagina si ricarica da sola. Mai mentre si scrive, con una finestra aperta o con qualcosa ancora da salvare:
   ogni pagina può dirlo con window.OCCUPATO = pausa => true (pausa: per quanti ms l'app è rimasta chiusa). */
(() => {
  const SW = navigator.serviceWorker; if (!SW) return;
  const file = document.currentScript.dataset.sw || 'sw.js';
  let prima = SW.controller, nuova = false, reg = null, tornata = Date.now(), uscita = 0, pausa = 0, fatto = false;
  const toccati = new Set();
  const segna = e => { if (e.target.matches && e.target.matches('input,textarea,select')) toccati.add(e.target) };
  addEventListener('input', segna, true); addEventListener('change', segna, true);
  const scrive = () => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    for (const c of toccati) {
      if (!c.isConnected) { toccati.delete(c); continue }
      if (c.offsetParent && !/^(checkbox|radio)$/.test(c.type) && c.value && c.value !== c.defaultValue) return true;
    }
    return false;
  };
  window.SCRIVE = scrive;
  const libera = () => !document.querySelector('dialog[open]') && !scrive() && !(window.OCCUPATO && window.OCCUPATO(pausa));
  function prova() {
    if (!prima) prima = SW.controller; /* primissima installazione: non c'è una versione vecchia da sostituire */
    else if (SW.controller && SW.controller !== prima) nuova = true;
    /* appena riaperta o in secondo piano: non si ricarica sotto gli occhi di chi sta leggendo */
    if (!nuova || fatto || !(document.hidden || Date.now() - tornata < 20000) || !libera()) return;
    fatto = true; location.reload();
  }
  async function controlla(giri = 3) {
    try { reg = reg || await SW.register(file); await reg.update() }
    catch (e) { if (giri > 1) setTimeout(() => controlla(giri - 1), 4000) } /* appena riaperta la rete può mancare per qualche secondo */
    prova();
  }
  let ultimo = 0;
  const torna = () => { const t = Date.now(); if (document.hidden) { uscita = t; pausa = 0; return prova() }
    if (t - ultimo < 2000) return; ultimo = tornata = t; pausa = uscita ? t - uscita : 0; controlla() };
  SW.addEventListener('controllerchange', prova);
  document.addEventListener('visibilitychange', torna);
  addEventListener('pageshow', torna);
  setInterval(() => { if (!document.hidden) controlla(1) }, 15 * 60000);
  setInterval(prova, 3000);
})();
