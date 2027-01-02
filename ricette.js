/* Legge una ricetta scritta come testo libero (una o più insieme) e la porta nel formato dell'app.
   Riconosce: titolo, ingredienti (a elenco o uno per riga, dose prima o dopo il nome), preparazione (anche assente), persone, minuti.
   Quello che nell'app non ha un posto suo (dosi "da 170 a 200 g", alternative, consigli tra parentesi) finisce nelle note; la descrizione sotto il titolo si lascia fuori.
   RICTESTO.leggi(testo) → elenco di ricette {t,porz,min,tag,ingr,passi,note}, vuoto se non ne trova. */
window.RICTESTO = (() => {
  const PUNTO = /^\s*(?:[•●▪◦‣·*–—-]|\[[ x]?\])\s*(?=\S)/, NUMERO = /^\s*\d{1,2}\s*[.)]\s+(?=\S)/;
  const ING = /^(?:gli\s+)?ingredienti\b/i, PREP = /^(?:la\s+|il\s+)?(?:preparazione|procedimento|istruzioni|esecuzione|passaggi|metodo|come\s+(?:si\s+)?(?:fare|fa|prepara(?:re|rlo|rla)?))\s*(?=[:(]|$)/i, NOTE = /^(?:note|nota|consigli|consiglio|varianti|suggerimenti)\s*(?=:|$)/i;
  const VAR = /^(?:variante|versione|ricetta)\s*(?:n[.°]?\s*)?\d*\s*[:.)–-]\s*/i;
  const UNI = { g: 'g', gr: 'g', grammi: 'g', grammo: 'g', kg: 'kg', chilo: 'kg', chili: 'kg', hg: 'etto', etto: 'etto', etti: 'etto', ml: 'ml', cl: 'cl', dl: 'dl', l: 'l', lt: 'l', litro: 'l', litri: 'l',
    cucchiaio: 0, cucchiai: 'cucchiaio', cucchiaino: 0, cucchiaini: 'cucchiaino', spicchio: 0, spicchi: 'spicchio', rametto: 0, rametti: 'rametto', foglia: 0, foglie: 'foglia', fetta: 0, fette: 'fetta', bicchiere: 0, bicchieri: 'bicchiere', bicchierino: 0, bicchierini: 'bicchierino',
    tazza: 0, tazze: 'tazza', tazzina: 0, tazzine: 'tazzina', pizzico: 0, pizzichi: 'pizzico', confezione: 0, confezioni: 'confezione', barattolo: 0, barattoli: 'barattolo', scatoletta: 0, scatolette: 'scatoletta', mazzetto: 0, mazzetti: 'mazzetto', bustina: 0, bustine: 'bustina', mestolo: 0, mestoli: 'mestolo', vasetto: 0, vasetti: 'vasetto', panetto: 0, panetti: 'panetto', manciata: 0, manciate: 'manciata', costa: 0, coste: 'costa' };
  const PAR = { un: 1, uno: 1, una: 1, "un'": 1, mezzo: .5, mezza: .5, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, dodici: 12, '½': .5, '¼': .25, '¾': .75 };
  const N = "\\d+\\s*[½¼¾]|\\d+\\s*\\/\\s*\\d+|\\d+(?:[.,]\\d+)?|[½¼¾]|un'|(?:uno|una|un|mezzo|mezza|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|dodici)(?![a-zà-ÿ'])";
  const SEP = "\\s*[-–—]\\s*|\\s+(?:o|a)\\s+", U = '(?:' + Object.keys(UNI).sort((a, b) => b.length - a.length).join('|') + ")(?![a-zà-ÿ'])\\.?";
  const PRIMA = new RegExp(`^(?:circa\\s+|da\\s+)?(${N})(?:(?:${SEP})(${N}))?\\s*(?:(${U})\\s*)?(?:((?:ras|colm|abbondant|scars)[oaie])\\s+)?`, 'i');
  const DOPO = new RegExp(`^(.+?)\\s*[:,–—-]?\\s+(?:circa\\s+|da\\s+)?(${N})(?:(?:${SEP})(${N}))?\\s*(${U})?$`, 'i');
  const num = s => { s = s.toLowerCase().replace(/\s/g, ''); if (s in PAR) return PAR[s]; let m = s.match(/^(\d+)\/(\d+)$/); if (m) return +m[2] ? m[1] / m[2] : null;
    m = s.match(/^(\d+)([½¼¾])$/); if (m) return +m[1] + PAR[m[2]]; if (/^[1-9]\d{0,2}\.\d{3}$/.test(s)) return +s.replace('.', ''); return +s.replace(',', '.') };
  const su = s => s ? s[0].toUpperCase() + s.slice(1) : s, it = x => String(Math.round(x * 100) / 100).replace('.', ',');
  const uni = u => { if (!u) return ''; u = u.toLowerCase().replace(/\.$/, ''); return UNI[u] || u };
  /* frasi dette a Claude rimaste in fondo al testo: "aggiungi anche queste", "queste due ricette di…" */
  const pulisci = s => s.replace(/\s+(?:aggiungi(?:le|la|mi)?\s+(?:(?:anche|pure)\s+)?quest[aeoi]|quest[aeoi]\s+(?:\S+\s+)?ricett[ae])\b.*$/i, '').trim();
  const nudo = s => s.replace(/[*_#`]{1,3}(?=\S)|(?<=\S)[*_`]{1,3}/g, '').trim();

  function ingrediente(s) {
    const note = []; let quale;
    s = s.replace(/\s*[;.]\s*$/, '').replace(/\s*\(([^()]*)\)/g, (_, p) => { if (p.trim()) note.push(p.trim()); return '' }).trim();
    let n = s, q = null, n2 = null, u = '', m;
    if (/\bq\.?\s?b\.?$/i.test(s) || /\bquanto basta$/i.test(s)) { n = s.replace(/[\s:,–-]*(?:q\.?\s?b\.?|quanto basta)$/i, ''); u = 'q.b.' }
    else if ((m = s.match(PRIMA)) && m[0].length < s.length) { q = num(m[1]); n2 = m[2] && num(m[2]); u = uni(m[3]); if (m[4]) note.unshift(`${u || 'dose'} ${m[4].toLowerCase()}`); n = s.slice(m[0].length) }
    else if ((m = s.match(DOPO))) { n = m[1]; q = num(m[2]); n2 = m[3] && num(m[3]); u = uni(m[4]) }
    else u = 'q.b.';
    n = n.replace(/^(?:di\s+|d'\s*|del\s+|della\s+|dello\s+|dell'\s*|dei\s+|degli\s+|delle\s+)/i, '').replace(/[\s:,]+$/, '').trim();
    /* dose variabile: nell'app va quella a metà strada, per i pezzi interi la più alta; l'intervallo resta nelle note */
    if (n2 && n2 > q) { note.unshift(`da ${it(q)} a ${it(n2)}${/^(g|kg|ml|cl|dl|l)$/.test(u) ? ' ' + u : ''}`); q = /^(g|ml)$/.test(u) ? Math.round((q + n2) / 2) : n2 }
    quale = su(n).slice(0, 80);
    return quale && /[a-zà-ÿ]{2}/i.test(quale) ? { n: quale, q: q || null, u, note } : null;
  }
  /* minuti di attesa di un passo, per il timer: "20 minuti", "30-40 min"; i secondi non contano */
  const minuti = s => { const m = s.replace(/ogni\s+(?:tanto|\d+\s*(?:minut\w*|min\b))/gi, '').match(/(?:(\d+)\s*(?:[-–]|\s[ao]\s)\s*)?(\d+)\s*(?:minut[io]|min\b|['′](?!\d))/i); if (m) return +m[2]; const o = s.match(/(\d+)\s*or[ae]\b/i); return o ? o[1] * 60 : 0 };
  const passi = L => { const punti = L.length > 1;
    return L.flatMap(x => punti ? [x] : x.split(/(?<=[a-zà-ÿ0-9)]{2}[.!])\s+(?=[A-ZÀ-Ý])/)).map(x => x.trim()).filter(x => /[a-zà-ÿ]{3}/i.test(x)).map(x => ({ t: su(x).slice(0, 600), min: minuti(x) })) };
  const pareIng = s => s.length < 90 && (new RegExp(`^(?:${N})(?![.)]\\s)`, 'i').test(s) && PRIMA.test(s) && !/[.!?]$/.test(s) || /\bq\.?\s?b\.?$/i.test(s) || new RegExp(`\\s\\d[\\d.,/]*\\s*${U}$`, 'i').test(s));

  function leggi(testo) {
    const R = String(testo || '').replace(/\r/g, '').replace(/[’‘`´]/g, "'").replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[\u200b\ufeff]/g, '').split('\n').map(r => {
      const t = nudo(r), p = PUNTO.test(t), k = p ? t.replace(PUNTO, '') : t, s = pulisci(nudo(k)); return { p: p || NUMERO.test(k), s, tipo: !s ? 'vuota' : ING.test(s) ? 'ing' : PREP.test(s) ? 'prep' : NOTE.test(s) ? 'note' : '' } });
    const inizi = R.map((r, i) => r.tipo === 'ing' ? i : -1).filter(i => i >= 0), titoli = [];
    const titolabile = r => !r.p && !r.tipo && r.s.length <= 110 && !/[.!?;]$/.test(r.s);
    for (const i of inizi) { /* il titolo sta sopra "Ingredienti", a volte con una descrizione in mezzo */
      const min = titoli.length ? inizi[titoli.length - 1] + 1 : 0; let su1 = i - 1, scelto = -1;
      for (; su1 >= min; su1--) { const r = R[su1]; if (r.p || r.tipo === 'prep' || r.tipo === 'note' || (min && pareIng(r.s))) break; if (!titolabile(r)) continue; if (scelto < 0 || VAR.test(r.s) || !min) scelto = su1; if (VAR.test(r.s)) break }
      titoli.push(scelto);
    }
    if (!inizi.length) { /* nessun "Ingredienti": titolo e poi almeno due righe con le dosi */
      const k = R.findIndex(r => r.s && !r.tipo && pareIng(r.s)); if (k < 1 || R.filter(r => pareIng(r.s)).length < 2) return [];
      const t = R.findIndex(r => titolabile(r)); if (t < 0 || t >= k) return []; titoli.push(t); inizi.push(k - .5);
    }
    return inizi.map((i, k) => { const t = titoli[k]; if (t < 0) return null;
      const fine = k + 1 < inizi.length ? (titoli[k + 1] >= 0 ? titoli[k + 1] : inizi[k + 1]) : R.length, pezzo = R.slice(t, fine);
      const ingr = [], P = [], note = []; let sez = 'testa', tit = R[t].s.replace(/^aggiungi\s+(?:anche\s+)?(?=\S)/i, '').replace(VAR, '').replace(/[:\s]+$/, '');
      tit = tit.replace(/\s*\(([^()]*)\)/g, (_, p) => { note.push(su(p.trim()) + '.'); return '' }).trim() || tit;
      const ing = s => { const x = ingrediente(s); if (!x) return; if (x.note.length) note.push(`${x.n}: ${x.note.join(', ')}.`); ingr.push({ n: x.n, q: x.q, u: x.u }) };
      for (let j = t + 1; j < fine; j++) { const r = R[j]; let s = r.s; if (j > i && sez === 'testa') sez = 'ing'; if (!s) continue;
        if (r.tipo) { sez = r.tipo; s = s.replace(ING, '').replace(PREP, '').replace(NOTE, '').replace(/^\s*\([^)]*\)/, '').replace(/^[^:]*:\s*/, m => r.tipo === 'ing' ? '' : m.replace(/^\s*:\s*/, '')).trim();
          if (!s || /^(per|x)\s+\S+(\s+person\w*|\s+porzion\w*)?$/i.test(s)) continue;
          if (sez === 'ing') { s.split(/\s*[;,]\s+(?![^(]*\))/).forEach(ing); continue } }
        if (sez === 'ing') { /* senza la scritta "Preparazione", una frase lunga è già un passo */
          if (!r.p && s.length > 60 && /[.!]$/.test(s) && !pareIng(s) && ingr.length) { sez = 'prep'; P.push(s) } else ing(s) }
        else if (sez === 'prep') P.push(s.replace(NUMERO, '')); else if (sez === 'note') note.push(s);
      }
      if (ingr.length < 2 || !tit) return null;
      const tutto = pezzo.map(r => r.s).join('\n'), intero = R.map(r => r.s).join('\n'), frulla = /frulla(?:t|re|\b)|nutribullet|smoothie|milkshake/i.test(tutto) || (/nutribullet/i.test(testo) && !P.length);
      const pz = tutto.match(/(?:\b(?:per|x|dosi per)\s+(\d{1,2}|una|due|tre|quattro|cinque|sei|otto)\s*(?:person|porzion))|(?:porzioni|persone|dosi)\s*:?\s*(?:per\s+)?(\d{1,2})/i), ps = passi(P);
      const tm = tutto.match(/(?:tempo(?:\s+totale)?|pronto in|durata)[^\d\n]{0,20}(\d+)\s*(min|or)/i), cot = ps.reduce((a, x) => a + x.min, 0);
      return { t: tit.slice(0, 120), porz: pz ? num(pz[1] || pz[2]) : frulla ? 1 : 2, min: tm ? tm[1] * (/or/i.test(tm[2]) ? 60 : 1) : frulla && !cot ? 5 : cot, tag: frulla ? 'Frullato' : '', cat: frulla ? 'Altro' : '', ingr, passi: ps, note: note.join(' ') };
    }).filter(Boolean);
  }
  return { leggi };
})();
