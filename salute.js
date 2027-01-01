/* La parte Salute degli spazi di Peppe e Jessica: referti con allegati, valori nel tempo, controlli da fare e fatti, farmaci con orari e scorte.
   Qui c'è solo il codice: referti e valori stanno nel repository privato Casita.
   - i dati (date, valori, piano dei controlli) in casa.json, cifrati con la password della casa;
   - ogni allegato in salute/<codice casuale>, cifrato con una chiave sua, scritta in casa.json. */
window.SALUTE = (() => {
  const TIPI = ['Analisi del sangue', 'Donazione di sangue', 'Donazione di plasma', 'Visita', 'Dentista', 'Esame strumentale', 'Screening', 'Vaccino', 'Altro'];
  /* Controlli consigliati: k = chiave, s = per chi (M, F, D = donatori), da/a = età, n+u = ogni quanto, re = lo riconosce nei referti.
     Gli screening seguono i programmi del Veneto e i vaccini il calendario nazionale; dove "ind" è 1 l'intervallo è solo indicativo. */
  const CAT = [
    { k: 'donatore', t: 'Esami annuali del donatore', s: 'D', da: 18, a: 70, n: 1, u: 'a', p: 'Ferritina, glicemia, creatinina, colesterolo, trigliceridi e proteine: li fa il centro trasfusionale', re: /ferritin/ },
    { k: 'base', t: 'Glicemia e colesterolo', da: 18, a: 39, n: 5, u: 'a', p: 'Analisi del sangue di base', ind: 1, re: /colesterol/ },
    { k: 'base', t: 'Glicemia e colesterolo', da: 40, a: 120, n: 2, u: 'a', p: 'Analisi del sangue di base', ind: 1, re: /colesterol/ },
    { k: 'pressione', t: 'Pressione arteriosa', da: 18, a: 39, n: 3, u: 'a', p: 'Si misura anche in farmacia o quando doni il sangue', ind: 1, re: /pressione/ },
    { k: 'pressione', t: 'Pressione arteriosa', da: 40, a: 120, n: 1, u: 'a', p: 'Si misura anche in farmacia o quando doni il sangue', ind: 1, re: /pressione/ },
    { k: 'pap', t: 'Pap test', s: 'F', da: 25, a: 29, n: 3, u: 'a', p: 'Screening gratuito, arriva l\'invito dell\'ULSS. Chi è vaccinata contro l\'HPV comincia a 30 anni', re: /pap.?test|citolog/ },
    { k: 'hpv', t: 'Test HPV', s: 'F', da: 30, a: 64, n: 5, u: 'a', p: 'Screening gratuito, arriva l\'invito dell\'ULSS', re: /test hpv|hpv.?(dna|test)|papilloma/ },
    { k: 'mammo', t: 'Mammografia', s: 'F', da: 50, a: 74, n: 2, u: 'a', p: 'Screening gratuito, arriva l\'invito dell\'ULSS', re: /mammograf/ },
    { k: 'colon', t: 'Sangue occulto nelle feci', da: 50, a: 74, n: 2, u: 'a', p: 'Screening gratuito del colon retto, arriva l\'invito dell\'ULSS', re: /sangue occulto|\bsof\b|colonscop/ },
    { k: 'prostata', t: 'Visita urologica', s: 'M', da: 50, a: 120, n: 2, u: 'a', p: 'Dopo i 50 anni, prima se ci sono casi in famiglia', ind: 1, re: /urolog|prostat/ },
    { k: 'gine', t: 'Visita ginecologica', s: 'F', da: 18, a: 120, n: 1, u: 'a', p: 'Controllo periodico', ind: 1, re: /ginecolog/ },
    { k: 'tetano', t: 'Richiamo difterite, tetano, pertosse', da: 18, a: 120, n: 10, u: 'a', p: 'Vaccino, un richiamo ogni 10 anni', re: /tetan|dtpa|difterit/ },
    { k: 'influenza', t: 'Vaccino antinfluenzale', da: 60, a: 120, n: 1, u: 'a', p: 'Ogni autunno', re: /influenz/ },
    { k: 'denti', t: 'Visita dal dentista', da: 18, a: 120, n: 1, u: 'a', p: 'Controllo e igiene', ind: 1, re: /dentist|odontoiatr/ },
    { k: 'occhi', t: 'Controllo della vista', da: 18, a: 120, n: 2, u: 'a', p: 'Visita oculistica', ind: 1, re: /oculist|della vista/ },
    { k: 'nei', t: 'Controllo dei nei', da: 18, a: 120, n: 2, u: 'a', p: 'Visita dermatologica', ind: 1, re: /dermatolog|\bnei\b|mappatura/ }
  ];
  /* Accorgimenti e idee: si aggiungono uno per uno, l'intervallo è sempre indicativo */
  const IDEE = [
    { g: 'Denti', L: [{ k: 'igiene', t: 'Igiene dentale', n: 6, u: 'm', p: 'Pulizia dal dentista o dall\'igienista', re: /igiene (dent|oral)|pulizia dei denti|ablazione/ }, { k: 'spazzolino', t: 'Cambiare lo spazzolino', n: 3, u: 'm', p: 'O la testina di quello elettrico' }, { k: 'bite', t: 'Controllo del bite', n: 1, u: 'a', p: 'Se ne usi uno' }] },
    { g: 'Vista e udito', L: [{ k: 'lenti', t: 'Cambiare le lenti a contatto', n: 1, u: 'm', p: 'Per le mensili' }, { k: 'udito', t: 'Controllo dell\'udito', n: 3, u: 'a', p: 'Esame audiometrico', re: /audiometr|udito/ }] },
    { g: 'Prevenzione a casa', L: [{ k: 'testicoli', s: 'M', t: 'Autoesame dei testicoli', n: 1, u: 'm', p: 'Bastano due minuti dopo la doccia' }, { k: 'seno', s: 'F', t: 'Autoesame del seno', n: 1, u: 'm', p: 'Una settimana dopo il ciclo' }, { k: 'peso', t: 'Peso e girovita', n: 1, u: 'm', p: 'Sempre alla stessa ora' }, { k: 'armadietto', t: 'Scadenze dei farmaci in casa', n: 6, u: 'm', p: 'Controlla l\'armadietto e la cassetta di pronto soccorso' }] },
    { g: 'Sport e visite', L: [{ k: 'sportiva', t: 'Visita medico sportiva', n: 1, u: 'a', p: 'Serve per il certificato e con l\'elettrocardiogramma controlla anche il cuore', re: /medico sportiv|certificato sportiv|idoneita/ }, { k: 'medico', t: 'Visita dal medico di base', n: 1, u: 'a', p: 'Per fare il punto insieme', re: /medico di (base|famiglia)|medico curante/ }, { k: 'postura', t: 'Fisioterapista o postura', n: 1, u: 'a', p: 'Se hai dolori o ti alleni spesso', re: /fisioterap|postur/ }] }
  ];
  const TUTTE = CAT.concat(IDEE.flatMap(x => x.L.map(y => Object.assign({ ind: 1, da: 0, a: 120 }, y))));
  const GG = [['LU', 'L', 'lunedì'], ['MA', 'M', 'martedì'], ['ME', 'M', 'mercoledì'], ['GI', 'G', 'giovedì'], ['VE', 'V', 'venerdì'], ['SA', 'S', 'sabato'], ['DO', 'D', 'domenica']], ICSG = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const pulito = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
  const numero = v => { const t = String(v ?? '').trim().replace(/\s/g, ''); if (!/^-?\d+([.,]\d+)?$/.test(t)) return null; return parseFloat(t.replace(',', '.')) };
  const DATA = /^\d{4}-\d{2}-\d{2}$/, FILE = /^salute\/[a-f0-9]{16,64}$/, MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

  return ({ esc, fmtD, today, uid, addP, giorni, ogniTxt, stato, ridisegna, salva }) => {
    let vista = 'sit', aperto = null, valore = null, form = null, msg = '', conferma = null, lavoro = '', pianoEd = null, chi = null, farEd = null;
    const num = n => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 3 }).format(n);
    const dati = o => { const s = o.salute = o.salute || {}; s.esami = s.esami || []; s.piano = s.piano || []; s.farmaci = s.farmaci || []; return s };
    const leggi = o => Object.assign({ esami: [], piano: [], farmaci: [] }, o.salute || {});
    /* dona il sangue solo Peppe: nello spazio di Jessica le donazioni non compaiono */
    const dona = s => chi === 'io' && s.donatore !== false;
    const eta = s => { if (!s.nascita) return null; const t = today(); return +t.slice(0, 4) - +s.nascita.slice(0, 4) - (t.slice(5) < s.nascita.slice(5) ? 1 : 0) };
    const ordinati = s => s.esami.slice().sort((a, b) => b.d.localeCompare(a.d));
    const btn = (act, lab, cls = '', x = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${x}>${lab}</button>`;

    /* ---------- valori ---------- */
    /* in norma rispetto all'intervallo scritto dal laboratorio su quel referto */
    function esito(v) { const x = numero(v.v), mi = numero(v.min), ma = numero(v.max);
      if (v.f) return 'fuori'; if (x == null || (mi == null && ma == null)) return '';
      return mi != null && x < mi ? 'basso' : ma != null && x > ma ? 'alto' : 'ok' }
    const ETI = { ok: 'Nella norma', alto: 'Sopra', basso: 'Sotto', fuori: 'Fuori norma' };
    const rif = v => { const a = numero(v.min), b = numero(v.max); return a != null && b != null ? `${num(a)}–${num(b)}` : a != null ? `da ${num(a)}` : b != null ? `fino a ${num(b)}` : '' };
    const segno = v => { const e = esito(v); return e ? `<span class="sal-e ${e === 'ok' ? 'ok' : 'no'}">${e === 'alto' ? '▲ ' : e === 'basso' ? '▼ ' : ''}${ETI[e]}</span>` : '' };
    const mostra = v => { const x = numero(v.v); return esc(x == null ? v.v : num(x)) };
    function serie(s) { const m = new Map();
      for (const e of ordinati(s)) for (const v of e.val || []) { const k = pulito(v.n) + '|' + pulito(v.u); if (!m.has(k)) m.set(k, { k, n: v.n, u: v.u, L: [] }); m.get(k).L.push(Object.assign({ d: e.d, e: e.id }, v)) }
      return [...m.values()] }
    const rigaVal = (v, k) => `<li class="mrow tap" data-sal="valore" data-v="${esc(k)}"><div><b>${esc(v.n)}</b><small>${rif(v) ? 'Riferimento ' + rif(v) + (v.u ? ' ' + esc(v.u) : '') : 'Senza intervallo di riferimento'}</small></div><div class="sal-v"><b>${mostra(v)} <i>${esc(v.u || '')}</i></b>${segno(v)}</div></li>`;

    function grafico(x) { const P = x.L.map(v => ({ v, y: numero(v.v), t: +new Date(v.d + 'T12:00') })).filter(p => p.y != null).reverse();
      if (P.length < 2) return '<p class="empty">Con almeno due analisi qui vedrai il grafico dell\'andamento.</p>';
      const W = 400, H = 190, l = 44, r = 52, t = 14, b = 26, ult = P[P.length - 1], mi = numero(ult.v.min), ma = numero(ult.v.max);
      let lo = Math.min(...P.map(p => p.y), mi ?? Infinity, ma ?? Infinity), hi = Math.max(...P.map(p => p.y), ma ?? -Infinity, mi ?? -Infinity); const pad = (hi - lo || Math.abs(hi) || 1) * .12; lo -= pad; hi += pad;
      const t0 = P[0].t, t1 = ult.t, X = z => l + (W - l - r) * (t1 > t0 ? (z - t0) / (t1 - t0) : .5), Y = y => t + (H - t - b) * (hi - y) / (hi - lo);
      const banda = mi != null || ma != null ? `<rect x="${l}" y="${Y(ma ?? hi).toFixed(1)}" width="${W - l - r}" height="${(Y(mi ?? lo) - Y(ma ?? hi)).toFixed(1)}" fill="var(--gain)" opacity=".13"/>` : '';
      const asse = [mi, ma].filter(y => y != null).map(y => `<line x1="${l}" x2="${W - r}" y1="${Y(y).toFixed(1)}" y2="${Y(y).toFixed(1)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${l - 6}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end">${num(y)}</text>`).join('');
      const an = d => new Date(d + 'T12:00').toLocaleDateString('it-IT', { month: 'short', year: '2-digit' });
      return `<svg class="sal-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="Andamento di ${esc(x.n)}: ${P.map(p => `${num(p.y)} il ${esc(fmtD(p.v.d))}`).join(', ')}">
        ${banda}${asse}<line x1="${l}" x2="${W - r}" y1="${H - b}" y2="${H - b}" stroke="var(--axis)"/>
        <path d="M${P.map(p => X(p.t).toFixed(1) + ',' + Y(p.y).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${P.map(p => `<g class="sal-p"><circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="16" fill="transparent"/><circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="5" fill="var(--teal)" stroke="var(--pieno)" stroke-width="2"/><title>${esc(fmtD(p.v.d))}: ${num(p.y)} ${esc(x.u || '')}</title></g>`).join('')}
        <text x="${(X(ult.t) + 9).toFixed(1)}" y="${(Y(ult.y) + 4).toFixed(1)}" class="sal-u">${num(ult.y)}</text>
        <text x="${l}" y="${H - 8}">${esc(an(P[0].v.d))}</text><text x="${W - r}" y="${H - 8}" text-anchor="end">${esc(an(ult.v.d))}</text></svg>
        ${banda ? '<p class="meta">La fascia verde è l\'intervallo di riferimento dell\'ultimo referto.</p>' : ''}` }

    /* ---------- controlli ---------- */
    const voceCat = (s, k) => { const e = eta(s); return TUTTE.find(c => c.k === k && (e == null || (e >= c.da && e <= c.a))) || TUTTE.find(c => c.k === k) };
    const consigliati = s => { const e = eta(s); if (e == null) return []; return CAT.filter(c => e >= c.da && e <= c.a && (!c.s || c.s === s.sesso || (c.s === 'D' && dona(s))) && !(c.k === 'base' && dona(s))) };
    /* ultima volta: la data scritta a mano oppure il referto più recente che la contiene */
    function ultima(s, p) { const c = p.k && TUTTE.find(x => x.k === p.k && x.re), nome = pulito(p.t); let u = p.ult || '';
      for (const e of s.esami) { if (e.d > today() || e.d <= u) continue;
        const tit = pulito(e.titolo), T = [tit, ...(e.val || []).map(v => pulito(v.n))].filter(x => !/urin/.test(x));
        if (c ? T.some(x => c.re.test(x)) : tit.includes(nome)) u = e.d }
      return u }
    function statoP(s, p) { const u = ultima(s, p), t = today(); if (p.pren && p.pren >= t) return { st: 'pren', ord: p.pren, u, txt: 'Prenotato per il ' + fmtD(p.pren) + (p.ora ? ' alle ' + p.ora : '') };
      if (!u) return { st: 'mai', ord: '0', u, txt: 'Nessuna data registrata' };
      const n = addP(u, p.ogni, p.u), g = giorni(t, n);
      return g < 0 ? { st: 'late', ord: n, u, txt: 'Era da fare entro il ' + fmtD(n) } : g <= Math.min(60, { g: 1, s: 7, m: 30, a: 365 }[p.u] * p.ogni / 6) ? { st: 'soon', ord: n, u, txt: 'Da fare entro il ' + fmtD(n) } : { st: 'ok', ord: n, u, txt: 'Prossimo: ' + fmtD(n) } }
    /* si può ridare sangue intero dopo 90 giorni dal sangue intero e 14 dal plasma; le donne in età fertile al massimo 2 volte in un anno.
       Due donazioni di "sangue" a meno di 90 giorni: una delle due non era sangue intero, quindi la data è da confermare. */
    function donazione(s) { if (!dona(s)) return ''; const E = ordinati(s), di = t => E.filter(e => e.tipo === t).map(e => e.d), D = di('Donazione di sangue'), P = di('Donazione di plasma'), e = eta(s), tot = D.length + P.length;
      if (!tot) return ''; const date = [D[0] && addP(D[0], 90, 'g'), P[0] && addP(P[0], 14, 'g'), s.sesso === 'F' && e != null && e < 50 && D[1] && addP(D[1], 1, 'a')].filter(Boolean).sort(), n = date[date.length - 1], puo = n <= today(), ult = [D[0], P[0]].filter(Boolean).sort().pop();
      const dubbio = D[1] && giorni(D[1], D[0]) < 90;
      return `<div class="gbox ${dubbio ? 'soon' : puo ? 'ok' : ''}"><small>Prossima donazione di sangue intero</small><b>${dubbio ? 'Data da confermare' : puo ? 'Puoi donare di nuovo' : 'Puoi donare dal ' + esc(fmtD(n))}</b><span>${dubbio ? `Tra le ultime due donazioni passano ${giorni(D[1], D[0])} giorni, meno dei 90 previsti per il sangue intero. Se una era plasma, apri il suo referto, tocca Modifica e cambia il tipo.` : `Ultima: ${esc(fmtD(ult))} · ${tot === 1 ? '1 donazione registrata' : tot + ' donazioni registrate'}`}</span></div>` }
    const periodo = u => `<select class="fld" name="u">${[['g', 'giorni'], ['s', 'settimane'], ['m', 'mesi'], ['a', 'anni']].map(([k, l]) => `<option value="${k}" ${u === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    function rigaP(s, p, ed) { const x = statoP(s, p), c = p.k && voceCat(s, p.k);
      if (pianoEd === p.id && ed) return `<li class="mrow"><form class="add madd" data-kind="salpiano" data-id="${p.id}" style="width:100%"><b style="flex:1 1 100%">${esc(p.t)}</b>
        <label class="minl sal-c">Fatto l'ultima volta<input class="fld" type="date" name="ult" max="${today()}" value="${esc(x.u)}"></label><label class="minl sal-c">Prenotato per il<input class="fld" type="date" name="pren" value="${esc(p.pren || '')}"></label><label class="minl sal-c">Alle ore<input class="fld" type="time" name="ora" value="${esc(p.ora || '')}"></label>
        <label class="minl sal-c">Ogni<input class="fld" type="number" name="n" min="1" max="99" value="${esc(p.ogni)}" required></label><label class="minl sal-c">Periodo${periodo(p.u)}</label>
        <input class="fld" name="nota" placeholder="Note, es. medico o indirizzo" value="${esc(p.nota || '')}" style="flex:1 1 100%"><button class="btn">Salva</button>${btn('salpedit', 'Annulla', 'sec', 'data-id=""')}${btn('salpdel', conferma === p.id ? 'Tocca di nuovo per togliere' : 'Togli', conferma === p.id ? 'danger' : 'sec', `data-id="${p.id}"`)}</form></li>`;
      return `<li class="mrow ${x.st === 'late' ? 'late' : x.st === 'soon' ? 'soon' : ''}"><div class="tap" data-act="salpedit" data-id="${p.id}" style="flex:1"><b>${esc(p.t)}</b><small><span class="mst">${esc(x.txt)}</span> · ${ogniTxt(p.ogni, p.u)}${c && c.ind ? ' (indicativo)' : ''}</small>${x.u && x.st !== 'ok' ? `<small>Ultima volta: ${esc(fmtD(x.u))}</small>` : ''}${p.nota ? `<small class="mnota">${esc(p.nota)}</small>` : ''}</div>
        ${ed && x.st === 'pren' ? `<div class="mbtn">${btn('salcalp', 'Calendario', 'sec', `data-id="${p.id}"`)}</div>` : ''}${ed && !['ok', 'pren'].includes(x.st) ? `<div class="mbtn">${btn('salfatto', 'Fatto', '', `data-id="${p.id}"`)}</div>` : ''}</li>` }

    /* ---------- viste ---------- */
    const formChi = s => `<form class="add madd" data-kind="salchi"><b style="flex:1 1 100%">Per consigliarti i controlli giusti</b><label class="minl sal-c">Data di nascita<input class="fld" type="date" name="nascita" max="${today()}" value="${esc(s.nascita || '')}" required></label>
      <label class="minl sal-c">Sesso<select class="fld" name="sesso" required><option value="">Scegli</option><option value="M" ${s.sesso === 'M' ? 'selected' : ''}>Uomo</option><option value="F" ${s.sesso === 'F' ? 'selected' : ''}>Donna</option></select></label>
      ${chi === 'io' ? `<label class="sal-d"><input type="checkbox" name="donatore" ${dona(s) ? 'checked' : ''}> Dono il sangue</label>` : ''}<button class="btn">Salva</button>${s.nascita ? btn('salform', 'Annulla', 'sec', 'data-v=""') : ''}</form>`;
    function idee(s) { const G = IDEE.map(g => [g.g, g.L.filter(c => (!c.s || c.s === s.sesso) && !s.piano.some(p => p.k === c.k))]).filter(x => x[1].length); if (!G.length) return '';
      return `<details class="scons" data-k="salidee" ${ideeOpen ? 'open' : ''}><summary>Altri accorgimenti e controlli</summary><div class="scbody">${G.map(([g, L]) => `<p class="gl">${g}</p><ul class="mlist">${L.map(c => `<li class="mrow"><div><b>${esc(c.t)}</b><small>${ogniTxt(c.n, c.u)} (indicativo) · ${esc(c.p)}</small></div><div class="mbtn">${btn('salsug', 'Aggiungi', 'sec', `data-k="${c.k}"`)}</div></li>`).join('')}</ul>`).join('')}</div></details>` }
    let ideeOpen = false;

    /* ---------- farmaci ---------- */
    const oraAdesso = () => { const t = new Date(); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') };
    const gset = d => (new Date(d + 'T12:00').getDay() + 6) % 7;
    const attivo = (f, d) => !f.pausa && (!f.da || d >= f.da) && (!f.a || d <= f.a) && (!f.gg || !f.gg.length || f.gg.includes(gset(d)));
    const presa = (f, d, o) => ((f.log || {})[d] || []).includes(o);
    const dosiOggi = s => { const d = today(), h = oraAdesso(); return s.farmaci.filter(f => attivo(f, d)).flatMap(f => (f.ore || []).map(o => ({ f, o, fatta: presa(f, d, o), ora: o <= h }))).sort((a, b) => a.o.localeCompare(b.o)) };
    const quando = f => `${(f.ore || []).length ? 'alle ' + f.ore.join(', ') : 'al bisogno'}${f.gg && f.gg.length && f.gg.length < 7 ? ' · ' + f.gg.map(i => GG[i][2]).join(', ') : (f.ore || []).length ? ' · ogni giorno' : ''}`;
    /* giorni coperti dalla scorta, al ritmo medio della settimana */
    function copre(f) { const q = numero(f.scorta), x = numero(f.qta) || 1, sett = (f.ore || []).length * (f.gg && f.gg.length ? f.gg.length : 7) * x; return q == null || !sett ? null : Math.floor(q / sett * 7) }
    const finita = f => f.a && f.a < today();
    function formFar(f) { const x = f || { ore: ['08:00'], gg: [], da: today() };
      return `<form class="add madd" data-kind="salfar" data-id="${f ? f.id : ''}"><b style="flex:1 1 100%">${f ? 'Modifica farmaco' : 'Nuovo farmaco o integratore'}</b><input class="fld" name="n" placeholder="Nome, es. Vitamina D" value="${esc(x.n || '')}" required maxlength="80" style="flex:1 1 100%"><input class="fld" name="dose" placeholder="Dose, es. 1 compressa dopo colazione" value="${esc(x.dose || '')}" maxlength="100" style="flex:1 1 100%">
        <p class="minl" style="flex:1 1 100%;margin:4px 0 0">Orari. Lasciali vuoti se lo prendi solo al bisogno</p><div class="sal-o">${[0, 1, 2, 3].map(i => `<input class="fld" type="time" name="o${i}" aria-label="Orario ${i + 1}" value="${esc(x.ore[i] || '')}">`).join('')}</div>
        <p class="minl" style="flex:1 1 100%;margin:4px 0 0">Giorni</p><div class="sal-gg">${GG.map((g, i) => `<label><input type="checkbox" name="g${i}" aria-label="${g[2]}" ${!x.gg || !x.gg.length || x.gg.includes(i) ? 'checked' : ''}><span>${g[1]}</span></label>`).join('')}</div>
        <label class="minl sal-c">Dal<input class="fld" type="date" name="da" value="${esc(x.da || '')}"></label><label class="minl sal-c">Fino al (facoltativo)<input class="fld" type="date" name="a" value="${esc(x.a || '')}"></label>
        <label class="minl sal-c">Pezzi rimasti<input class="fld" name="scorta" inputmode="decimal" placeholder="es. 30" value="${esc(x.scorta ?? '')}"></label><label class="minl sal-c">Pezzi per volta<input class="fld" name="qta" inputmode="decimal" value="${esc(x.qta || 1)}"></label>
        <input class="fld" name="nota" placeholder="Note, es. chi lo ha prescritto" value="${esc(x.nota || '')}" style="flex:1 1 100%"><button class="btn">Salva</button>${btn('salfared', 'Annulla', 'sec', 'data-id=""')}${f ? btn('salfarp', f.pausa ? 'Riprendi' : 'Metti in pausa', 'sec', `data-id="${f.id}"`) + btn('salfardel', conferma === 'x' + f.id ? 'Tocca di nuovo per eliminare' : 'Elimina', conferma === 'x' + f.id ? 'danger' : 'sec', `data-id="${f.id}"`) : ''}</form>` }
    /* apre l'app Salute dell'iPhone. L'indirizzo non è documentato da Apple e porta all'app, non dritto a Farmaci: se un aggiornamento lo cambia, si corregge qui */
    const iPhone = /iPhone/.test(navigator.userAgent), APRI = '<a class="btn sec" href="x-apple-health://">Apri Salute dell\'iPhone</a>';
    function farmaci(s, ed) { const D = dosiOggi(s), F = s.farmaci, vivi = F.filter(f => !finita(f)), fin = F.filter(finita), g7 = [...Array(7)].map((_, i) => addP(today(), i - 6, 'g'));
      const riga = f => { if (farEd === f.id && ed) return `<li class="mrow">${formFar(f)}</li>`; const c = copre(f), poca = c != null && c <= 7;
        return `<li class="mrow ${poca && !f.pausa ? 'late' : ''}"><div class="tap" data-act="salfared" data-id="${f.id}" style="flex:1"><b>${esc(f.n)}</b><small>${f.dose ? esc(f.dose) + ' · ' : ''}${esc(quando(f))}${f.a ? ' · fino al ' + esc(fmtD(f.a)) : ''}</small>${f.pausa ? '<small>In pausa</small>' : ''}${f.scorta !== '' && f.scorta != null ? `<small><span class="mst">${num(f.scorta)} rimasti${c != null ? `, per circa ${c === 1 ? '1 giorno' : c + ' giorni'}` : ''}${poca ? ': è ora di ricomprarlo' : ''}</span></small>` : ''}${f.nota ? `<small class="mnota">${esc(f.nota)}</small>` : ''}</div>${ed && !(f.ore || []).length && !f.pausa && !finita(f) ? `<div class="mbtn">${btn('salpre', 'Presa ora', 'sec', `data-id="${f.id}" data-o="adesso"`)}</div>` : '<span class="chev" aria-hidden="true">›</span>'}</li>` };
      const sett = g7.map(d => { const A = F.flatMap(f => attivo(f, d) ? (f.ore || []).map(o => presa(f, d, o)) : []); return { d, n: A.length, k: A.filter(Boolean).length } });
      return `${D.length ? `<h3>Oggi</h3><ul class="ck">${D.map(x => `<li class="${x.fatta ? 'done' : ''}${!x.fatta && x.ora ? ' late' : ''}"><label><input type="checkbox" data-act="salpre" data-id="${x.f.id}" data-o="${x.o}" ${x.fatta ? 'checked' : ''}><span>${x.o} · ${esc(x.f.n)}${x.f.dose ? `<small class="when">${esc(x.f.dose)}</small>` : ''}${!x.fatta && x.ora ? '<small class="when">Da prendere</small>' : ''}</span></label></li>`).join('')}</ul>` : vivi.length ? '<p class="empty">Oggi niente da prendere a orario.</p>' : farEd === 'nuovo' ? '' : '<p class="empty">Nessun farmaco o integratore.</p>'}
        ${sett.some(x => x.n) ? `<p class="gl">Ultimi 7 giorni</p><div class="sal-7">${sett.map(x => `<div class="${x.n && x.k === x.n ? 'ok' : ''}"><small>${GG[gset(x.d)][1]}</small><b>${x.n ? x.k + '/' + x.n : '–'}</b></div>`).join('')}</div>` : ''}
        ${vivi.length ? `<h3>I ${ed ? 'miei ' : ''}farmaci</h3><ul class="mlist">${vivi.map(riga).join('')}</ul>` : ''}
        ${ed ? farEd === 'nuovo' ? formFar() : `<p style="margin-top:14px">${btn('salfared', '+ Farmaco o integratore', '', 'data-id="nuovo"')}</p>${iPhone ? `<p style="margin:10px 0 0">${APRI}</p><p class="meta" style="margin-top:6px">Poi tocca Sfoglia e Farmaci. Le spunte messe lì non arrivano nella Casita.</p>` : ''}` : ''}
        ${ed && vivi.some(f => (f.ore || []).length && !f.pausa) ? `<details class="scons" data-k="salavvisi"><summary>Farsi avvisare sul telefono</summary><div class="scbody"><p>La Casita mostra cosa c'è da prendere quando la apri, ma da chiusa non può suonare. Per l'avviso all'orario giusto:</p><ul><li><b>App Salute dell'iPhone</b> (consigliata): Sfoglia, Farmaci, Aggiungi un farmaco. Avvisa anche sull'Apple Watch, dove puoi segnare la dose.</li><li><b>Calendario</b>: aggiunge tutti gli orari con l'avviso. Se poi cambi un orario, va cambiato anche lì.</li></ul>${btn('salcal', 'Aggiungi al calendario', 'sec')}</div></details>` : ''}
        ${fin.length ? `<h3>Terminati</h3><ul class="mlist">${fin.map(riga).join('')}</ul>` : ''}
        <p class="meta" style="margin-top:14px">Dosi e orari sono quelli che scrivi tu: segui sempre quello che ti ha detto il medico o il farmacista.</p>` }
    /* cosa serve adesso, per la tessera nella pagina della casa: medicine da prendere, appuntamenti vicini, controlli scaduti */
    function adesso(o, id) { const prima = chi; chi = id; try { const s = leggi(o), n = dosiOggi(s).filter(x => x.ora && !x.fatta).length, t = today();
        if (n) return n === 1 ? '1 medicina da prendere' : n + ' medicine da prendere';
        const A = s.piano.filter(p => p.pren === t || p.pren === addP(t, 1, 'g')).sort((a, b) => a.pren.localeCompare(b.pren))[0]; if (A) return `${A.pren === t ? 'Oggi' : 'Domani'}: ${A.t}`;
        const poca = s.farmaci.find(f => !f.pausa && !finita(f) && copre(f) != null && copre(f) <= 3); if (poca) return 'Sta finendo: ' + poca.n;
        const k = s.piano.filter(p => statoP(s, p).st === 'late').length; return k ? k === 1 ? '1 controllo da fare' : k + ' controlli da fare' : '' } finally { chi = prima } }

    /* ---------- calendario (.ics) ---------- */
    const ics = (E) => { const q = x => String(x).replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, '\\n'), piega = r => r.replace(/(.{60})(?=.)/gu, '$1\r\n '), z = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
      return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//La Casita//Salute//IT', 'CALSCALE:GREGORIAN', ...E.flatMap(e => ['BEGIN:VEVENT', 'UID:' + e.id + '@lacasita', 'DTSTAMP:' + z, ...e.quando, 'SUMMARY:' + q(e.t), ...(e.nota ? ['DESCRIPTION:' + q(e.nota)] : []), ...e.avvisi.flatMap(a => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(e.t), 'TRIGGER:' + a, 'END:VALARM']), 'END:VEVENT']), 'END:VCALENDAR'].map(piega).join('\r\n') + '\r\n' };
    const dt = (d, o) => d.replace(/-/g, '') + (o ? 'T' + o.replace(':', '') + '00' : '');
    function eventiFar(s) { const E = []; for (const f of s.farmaci) { if (f.pausa || finita(f)) continue; let d = f.da && f.da > today() ? f.da : today(); for (let i = 0; i < 7 && !attivo(f, d); i++) d = addP(d, 1, 'g'); if (!attivo(f, d)) continue;
        const gg = f.gg && f.gg.length ? f.gg : [0, 1, 2, 3, 4, 5, 6];
        for (const o of f.ore || []) E.push({ id: f.id + '-' + o.replace(':', ''), t: f.n + (f.dose ? ' · ' + f.dose : ''), nota: f.nota, quando: ['DTSTART:' + dt(d, o), 'DURATION:PT5M', `RRULE:FREQ=WEEKLY;BYDAY=${gg.map(i => ICSG[i]).join(',')}${f.a ? ';UNTIL=' + dt(f.a, '23:59') : ''}`], avvisi: ['PT0M'] }) } return E }
    const eventoP = p => ({ id: p.id + '-' + p.pren, t: p.t, nota: p.nota, quando: p.ora ? ['DTSTART:' + dt(p.pren, p.ora), 'DURATION:PT1H'] : ['DTSTART;VALUE=DATE:' + dt(p.pren), 'DTEND;VALUE=DATE:' + dt(addP(p.pren, 1, 'g'))], avvisi: p.ora ? ['-P1D', '-PT2H'] : ['-PT15H'] });
    /* nell'app installata su iPhone un file scaricato non si apre: lì si passa dal foglio di condivisione */
    function alCalendario(E, nome) { if (!E.length) return; const file = new File([ics(E)], nome + '.ics', { type: 'text/calendar' });
      if (navigator.standalone && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return }
      const a = document.createElement('a'), iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); a.href = URL.createObjectURL(file); if (!iOS) a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) }

    function situazione(s, ed) {
      const P = s.piano.map(p => [p, statoP(s, p)]).sort((a, b) => a[1].ord.localeCompare(b[1].ord)), di = (...k) => P.filter(x => k.includes(x[1].st));
      const fare = di('late', 'mai', 'soon'), ok = di('ok'), pren = di('pren'), E = ordinati(s), ana = E.find(e => (e.val || []).length), fuori = ana ? ana.val.filter(v => ['alto', 'basso', 'fuori'].includes(esito(v))) : [];
      const sug = consigliati(s).filter(c => !s.piano.some(p => p.k === c.k)), lista = L => `<ul class="mlist">${L.map(x => rigaP(s, x[0], ed)).join('')}</ul>`;
      return `${s.piano.length ? `<div class="sgrid"><div class="sbox"><small>Da fare</small><b>${fare.length}</b><span>${pren.length ? pren.length + (pren.length === 1 ? ' prenotato' : ' prenotati') : 'controlli'}</span></div><div class="sbox"><small>In regola</small><b>${ok.length}</b><span>su ${s.piano.length}</span></div><div class="sbox"><small>Referti</small><b>${E.length}</b><span>salvati</span></div></div>` : ''}
        ${ana ? `<button type="button" class="gbox sal-b ${fuori.length ? 'soon' : 'ok'}" data-sal="esame" data-v="${ana.id}"><small>Ultime analisi · ${esc(fmtD(ana.d))}</small><b>${fuori.length ? (fuori.length === 1 ? '1 valore' : fuori.length + ' valori') + ' fuori dal riferimento' : 'Nessun valore fuori dal riferimento'}</b><span>${fuori.length ? esc(fuori.slice(0, 4).map(v => v.n).join(', ')) + (fuori.length > 4 ? '…' : '') : ana.val.length + ' valori registrati'}</span></button>` : ''}
        ${donazione(s)}
        ${ed && (!s.nascita || !s.sesso || form === 'chi') ? formChi(s) : ''}
        ${pren.length ? `<h3>Prenotati</h3>${lista(pren)}` : ''}${fare.length ? `<h3>Da fare</h3>${lista(fare)}` : s.piano.length ? '<p class="empty" style="margin-top:12px">Niente da fare adesso.</p>' : ''}
        ${sug.length && ed ? `<h3>Consigliati per te</h3><p class="meta">Per la tua età${eta(s) != null ? `, ${eta(s)} anni` : ''}. Aggiungi quelli che vuoi seguire.</p><ul class="mlist">${sug.map(c => `<li class="mrow"><div><b>${esc(c.t)}</b><small>${ogniTxt(c.n, c.u)}${c.ind ? ' (indicativo)' : ''} · ${esc(c.p)}</small></div><div class="mbtn">${btn('salsug', 'Aggiungi', 'sec', `data-k="${c.k}"`)}</div></li>`).join('')}</ul>${sug.length > 1 ? `<p style="margin-top:10px">${btn('salsugall', `Aggiungili tutti (${sug.length})`)}</p>` : ''}` : ''}
        ${ed ? idee(s) : ''}
        ${ok.length ? `<h3>In regola</h3>${lista(ok)}` : ''}
        ${ed ? form === 'piano' ? `<form class="add madd" data-kind="salpadd" style="margin-top:14px"><input class="fld" name="t" placeholder="Es. Visita cardiologica" required style="flex:1 1 100%"><label class="minl sal-c">Ogni<input class="fld" type="number" name="n" min="1" max="99" value="1" required></label><label class="minl sal-c">Periodo${periodo('a')}</label><button class="btn">Aggiungi</button>${btn('salform', 'Annulla', 'sec', 'data-v=""')}</form>` : `<p style="margin-top:14px" class="sbtns">${btn('salform', '+ Altro controllo', 'sec', 'data-v="piano"')}${s.nascita && s.sesso && form !== 'chi' ? btn('salform', 'I miei dati', 'sec', 'data-v="chi"') : ''}</p>` : ''}
        <p class="meta" style="margin-top:14px">Indicazioni generali, basate sugli screening del Veneto, sul calendario dei vaccini e sulle regole per i donatori. Dove c'è scritto "indicativo" l'intervallo si può cambiare. Decide sempre il tuo medico.</p>` }

    const formEsame = e => `<form class="add madd" data-kind="salesame" data-id="${e ? e.id : ''}"><b style="flex:1 1 100%">${e ? 'Modifica referto' : 'Nuovo referto'}</b><input class="fld" name="titolo" placeholder="Es. Analisi del sangue" value="${esc(e ? e.titolo : '')}" required maxlength="80" style="flex:1 1 100%">
      <label class="minl sal-c">Tipo<select class="fld" name="tipo" required>${e ? '' : '<option value="">Scegli</option>'}${TIPI.filter(t => !t.startsWith('Donazione') || chi === 'io').map(t => `<option ${e && e.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="minl sal-c">Data<input class="fld" type="date" name="d" max="${today()}" value="${esc(e ? e.d : today())}" required></label>
      <input class="fld" name="lab" placeholder="Dove, es. ospedale o laboratorio" value="${esc(e ? e.lab || '' : '')}" style="flex:1 1 100%"><textarea class="fld" name="nota" placeholder="Note" style="flex:1 1 100%">${esc(e ? e.nota || '' : '')}</textarea>
      ${e ? '' : '<label class="minl" style="flex:1 1 100%">PDF o foto<input class="fld" type="file" name="file" accept="application/pdf,image/*" multiple></label>'}<button class="btn">Salva</button>${btn('salform', 'Annulla', 'sec', 'data-v=""')}</form>`;
    function referti(s, ed) { const E = ordinati(s); let anno = '';
      return `${ed ? form === 'nuovo' ? formEsame() : form === 'incolla' ? incolla('') : `<p class="sbtns" style="margin:0 0 12px">${btn('salform', '+ Nuovo referto', '', 'data-v="nuovo"')}${btn('salform', 'Leggi con Claude', 'sec', 'data-v="incolla"')}</p>` : ''}
        ${E.length ? `<ul class="mlist">${E.map(e => { const y = e.d.slice(0, 4), h = y !== anno ? `<li class="smese">${y}</li>` : ''; anno = y; const n = (e.val || []).length, f = (e.file || []).length, no = (e.val || []).filter(v => esito(v) && esito(v) !== 'ok').length;
          return h + `<li class="mrow tap" data-sal="esame" data-v="${e.id}"><div><b>${esc(e.titolo)}</b><small>${esc(fmtD(e.d))}${e.lab ? ' · ' + esc(e.lab) : ''}</small><small>${[e.tipo !== e.titolo ? esc(e.tipo) : '', n ? n + (n === 1 ? ' valore' : ' valori') + (no ? `, ${no} fuori dal riferimento` : '') : '', f ? f + (f === 1 ? ' allegato' : ' allegati') : ''].filter(Boolean).join(' · ')}</small></div><span class="chev" aria-hidden="true">›</span></li>` }).join('')}</ul>` : '<p class="empty">Ancora nessun referto.</p>'}` }
    const RICHIESTA = 'Ti allego un referto medico. Trascrivi i dati senza interpretarli e rispondi SOLO con un blocco JSON così: {"esami":[{"d":"AAAA-MM-GG","titolo":"Analisi del sangue","tipo":"' + TIPI.join('|') + '","lab":"","val":[{"n":"Emoglobina","v":"14.2","u":"g/dL","min":"13","max":"17"}]}]}. "d" è la data del prelievo o della visita, "n" il nome esteso dell\'esame in italiano, "min" e "max" l\'intervallo di riferimento scritto sul referto (vuoti se manca). Se l\'esame è sulle urine scrivi "(urine)" nel nome. Se il laboratorio segna un risultato non numerico come anomalo aggiungi "f":1. Non mettere nome, codice fiscale o altri dati personali. Se un valore non si legge bene, lascialo fuori e dimmelo dopo il blocco.';
    const incolla = id => `<form class="add madd" data-kind="salinc" data-id="${id}"><b style="flex:1 1 100%">Leggi il referto con Claude</b><p class="meta" style="flex:1 1 100%;margin:0">1. Apri Claude e allega il PDF o la foto. 2. Copia la risposta. 3. Incollala qui e controlla i valori.</p>
      <a class="btn sec" href="https://claude.ai/new?q=${encodeURIComponent(RICHIESTA)}" target="_blank" rel="noopener">Apri Claude</a><textarea class="fld" name="t" required placeholder="Incolla qui la risposta" style="flex:1 1 100%"></textarea><button class="btn">Importa</button>${btn('salform', 'Annulla', 'sec', 'data-v=""')}</form>`;
    function esame(s, e, ed) { const S_ = new Set((e.val || []).map(v => pulito(v.n) + '|' + pulito(v.u)));
      if (ed && form === 'modifica') return formEsame(e);
      const no = (e.val || []).filter(v => esito(v) && esito(v) !== 'ok'), resto = (e.val || []).filter(v => !no.includes(v)), riga = v => rigaVal(v, pulito(v.n) + '|' + pulito(v.u));
      return `<button type="button" class="rback" data-sal="vista" data-v="ref">← Referti</button><h3 class="rtit">${esc(e.titolo)}</h3><p class="meta">${[esc(e.tipo), esc(fmtD(e.d)), e.lab ? esc(e.lab) : ''].filter(Boolean).join(' · ')}</p>${e.nota ? `<p style="white-space:pre-wrap">${esc(e.nota)}</p>` : ''}
        ${(e.file || []).length ? `<h3>Allegati</h3><ul class="mlist">${e.file.map((f, i) => `<li class="mrow"><div><b>${esc(f.n)}</b><small>${f.t === 'application/pdf' ? 'PDF' : 'Foto'}</small></div><div class="mbtn"><button type="button" class="btn sec" data-sal="apri" data-v="${i}">Apri</button>${ed ? `<button type="button" class="del" data-act="salfdel" data-v="${i}" aria-label="${conferma === 'f' + i ? 'Conferma: elimina' : 'Elimina'} ${esc(f.n)}">${conferma === 'f' + i ? '✓' : '×'}</button>` : ''}</div></li>`).join('')}</ul>${/^f/.test(conferma || '') ? '<p class="meta">Tocca ✓ per eliminare l\'allegato.</p>' : ''}` : ''}
        ${ed ? `<label class="btn sec sal-f">+ Allega PDF o foto<input type="file" data-salfile accept="application/pdf,image/*" multiple></label>` : ''}
        ${no.length ? `<h3>Fuori dal riferimento</h3><p class="meta">Rispetto all'intervallo scritto dal laboratorio. Parlane con il tuo medico.</p><ul class="mlist">${no.map(riga).join('')}</ul>` : ''}
        ${resto.length ? `<h3>${no.length ? 'Gli altri valori' : 'Valori'}</h3><ul class="mlist">${resto.map(riga).join('')}</ul>` : ''}
        ${ed ? form === 'incolla' ? incolla(e.id) : form === 'valore' ? `<form class="add madd" data-kind="salval" data-id="${e.id}"><input class="fld" name="n" list="salnomi" placeholder="Nome, es. Emoglobina" required style="flex:1 1 100%"><datalist id="salnomi">${[...new Set(s.esami.flatMap(x => (x.val || []).map(v => v.n)))].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
          <label class="minl sal-c">Risultato<input class="fld" name="v" required></label><label class="minl sal-c">Unità<input class="fld" name="u" placeholder="g/dL"></label><label class="minl sal-c">Riferimento da<input class="fld" name="min" inputmode="decimal"></label><label class="minl sal-c">a<input class="fld" name="max" inputmode="decimal"></label><button class="btn">Salva</button>${btn('salform', 'Chiudi', 'sec', 'data-v=""')}</form>`
          : `<p class="sbtns" style="margin-top:14px">${btn('salform', '+ Valore', 'sec', 'data-v="valore"')}${btn('salform', 'Leggi con Claude', 'sec', 'data-v="incolla"')}</p>` : ''}
        ${ed ? `<div class="delzone">${btn('salform', 'Modifica', 'sec', 'data-v="modifica"')}${btn('saledel', conferma === e.id ? 'Conferma: elimina referto e allegati' : 'Elimina', conferma === e.id ? 'danger' : 'sec', `data-id="${e.id}"`)}</div>` : ''}` }
    function valori(s) { const V = serie(s).sort((a, b) => a.n.localeCompare(b.n, 'it'));
      if (!V.length) return '<p class="empty">I valori compaiono qui quando aggiungi delle analisi.</p>';
      const no = V.filter(x => esito(x.L[0]) && esito(x.L[0]) !== 'ok'), L = (t, A) => A.length ? `<h3>${t}</h3><ul class="mlist">${A.map(x => rigaVal(Object.assign({}, x.L[0]), x.k)).join('')}</ul>` : '';
      return `<p class="meta">L'ultimo risultato di ogni esame. Tocca un valore per vedere lo storico.</p>${L('Fuori dal riferimento', no)}${L(no.length ? 'Gli altri' : 'Tutti', V.filter(x => !no.includes(x)))}` }
    function unValore(s, x, ed) { const u = x.L[0];
      return `<button type="button" class="rback" data-sal="indietro">← Indietro</button><div class="kmbig"><small>${esc(x.n)} · ${esc(fmtD(u.d))}</small><b>${mostra(u)} ${esc(x.u || '')}</b></div>${segno(u)}<p class="meta" style="margin-top:6px">${rif(u) ? 'Riferimento del laboratorio: ' + rif(u) + ' ' + esc(x.u || '') : ''}</p>${grafico(x)}
        <h3>Storico</h3><ul class="mlist">${x.L.map(v => `<li class="mrow"><div class="tap" data-sal="esame" data-v="${v.e}" style="flex:1"><b>${mostra(v)} ${esc(v.u || '')}</b><small>${esc(fmtD(v.d))}${rif(v) ? ' · riferimento ' + rif(v) : ''}</small></div><div class="mbtn">${segno(v)}${ed ? `<button type="button" class="del" data-act="salvdel" data-id="${v.e}" data-k="${esc(x.k)}" aria-label="${conferma === 'v' + v.e ? 'Conferma: elimina' : 'Elimina'} questo valore">${conferma === 'v' + v.e ? '✓' : '×'}</button>` : ''}</div></li>`).join('')}</ul>` }

    function vedi(o, ed, id) { if (chi !== id) { reset(); chi = id }
      const s = leggi(o), e = aperto && s.esami.find(x => x.id === aperto), x = valore && serie(s).find(y => y.k === valore);
      const capo = `${lavoro ? `<p class="okmsg" role="status">${esc(lavoro)}</p>` : msg ? `<p class="okmsg" role="status">${esc(msg)}</p>` : ''}`;
      if (x) return capo + unValore(s, x, ed); if (e) return capo + esame(s, e, ed);
      return `<div class="seg2" role="tablist">${[['sit', 'Controlli'], ['far', 'Farmaci'], ['ref', 'Referti'], ['val', 'Valori']].map(([k, l]) => `<button type="button" role="tab" data-sal="vista" data-v="${k}" aria-selected="${vista === k}">${l}</button>`).join('')}</div>${capo}` + (vista === 'far' ? farmaci(s, ed) : vista === 'ref' ? referti(s, ed) : vista === 'val' ? valori(s) : situazione(s, ed)) }
    function reset() { vista = 'sit'; aperto = valore = form = conferma = pianoEd = farEd = null; msg = '' }

    /* ---------- allegati ---------- */
    /* le foto si rimpiccioliscono: un referto fotografato resta leggibile e pesa poco */
    async function prepara(f) { if (f.type === 'application/pdf') return f;
      if (!/^image\//.test(f.type)) throw new Error('si possono allegare solo PDF e foto');
      let b; try { b = await createImageBitmap(f) } catch (e) { if (MIME.includes(f.type)) return f; throw new Error('questo formato di foto non si apre') }
      const q = Math.min(1, 2400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * q); c.height = Math.round(b.height * q);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(z => z ? ok(z) : no(new Error('foto non leggibile')), 'image/jpeg', .85)) }
    async function allega(o, id, files) { let n = 0; const mio = chi, e = dati(o).esami.find(x => x.id === id); if (!e || !files.length) return;
      if (!DATI.tok()) { msg = 'Per allegare serve il collegamento a GitHub su questo telefono.'; ridisegna(); return }
      msg = '';
      for (const f of files) { lavoro = `Carico ${f.name}…`; ridisegna();
        try { const b = await prepara(f); if (b.size > 20 * 1048576) throw new Error('supera i 20 MB');
          const r = await DATI.caricaAllegato(await b.arrayBuffer()); /* l'oggetto può essere cambiato durante il salvataggio: si riprende da capo */
          salva(mio, z => { const y = dati(z).esami.find(w => w.id === id); if (y) (y.file = y.file || []).push({ n: f.name.slice(0, 120), t: b.type, p: r.p, k: r.k }) }); n++ }
        catch (x) { msg += `${f.name}: non caricato (${x.message === 'token' ? 'il collegamento a GitHub non permette di scrivere' : x.message}). ` } }
      lavoro = ''; if (n) msg += n === 1 ? 'Allegato caricato.' : n + ' allegati caricati.'; ridisegna() }
    async function apri(f) { lavoro = 'Apro ' + f.n + '…'; ridisegna(); let d;
      try { d = await DATI.leggiAllegato(f.p, f.k) } catch (e) { msg = 'Non riesco ad aprire l\'allegato: controlla la connessione e il collegamento a GitHub.'; lavoro = ''; ridisegna(); return }
      lavoro = ''; ridisegna();
      const t = MIME.includes(f.t) ? f.t : 'application/pdf', file = new File([d], f.n, { type: t }), url = URL.createObjectURL(file), v = document.createElement('div'), cond = navigator.canShare && navigator.canShare({ files: [file] });
      v.className = 'sal-vis'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', f.n);
      v.innerHTML = `<div class="sal-vt"><b>${esc(f.n)}</b>${cond ? '<button class="btn sec" data-x="c">Apri o salva</button>' : `<a class="btn sec" href="${url}" download="${esc(f.n)}">Scarica</a>`}<button class="btn" data-x="x">Chiudi</button></div>${t === 'application/pdf' ? `<iframe src="${url}" title="${esc(f.n)}"></iframe>` : `<div class="sal-vi"><img src="${url}" alt="${esc(f.n)}"></div>`}`;
      const via = () => { v.remove(); URL.revokeObjectURL(url); removeEventListener('keydown', esci, true) }, esci = k => { if (k.key === 'Escape') { k.stopPropagation(); via() } };
      v.onclick = k => { const a = k.target.closest('[data-x]'); if (!a) return; a.dataset.x === 'x' ? via() : navigator.share({ files: [file] }).catch(() => {}) };
      addEventListener('keydown', esci, true); document.body.appendChild(v); v.querySelector('[data-x=x]').focus() }
    const butta = L => { for (const f of L || []) DATI.eliminaAllegato(f.p).catch(() => {}) };

    /* ---------- importazione (link #salute= o risposta di Claude) ---------- */
    const txt = (v, n) => String(v ?? '').slice(0, n).trim();
    const pulVal = L => (Array.isArray(L) ? L : []).filter(v => v && v.n && v.v != null && v.v !== '').slice(0, 200).map(v => Object.assign({ n: txt(v.n, 80), v: txt(v.v, 60), u: txt(v.u, 20), min: txt(v.min, 20), max: txt(v.max, 20) }, v.f ? { f: 1 } : {}));
    const uniscivalori = (e, L) => { e.val = e.val || []; let n = 0; for (const v of L) { const k = pulito(v.n) + '|' + pulito(v.u), i = e.val.findIndex(w => pulito(w.n) + '|' + pulito(w.u) === k); if (i >= 0) e.val[i] = v; else e.val.push(v); n++ } return n };
    function importa(o, j, id) { const s = dati(o); let ne = 0, nv = 0, ult = null; if (j && j.donatore && chi === 'io') s.donatore = true;
      for (const x of (Array.isArray(j && j.esami) ? j.esami : []).slice(0, 100)) { if (!x || (!id && !DATA.test(x.d || ''))) continue;
        const titolo = txt(x.titolo, 80) || 'Referto', file = (Array.isArray(x.file) ? x.file : []).filter(f => f && FILE.test(f.p || '') && f.k).map(f => ({ n: txt(f.n, 120) || 'Referto', t: MIME.includes(f.t) ? f.t : 'application/pdf', p: f.p, k: txt(f.k, 60) }));
        let e = id ? s.esami.find(y => y.id === id) : s.esami.find(y => y.d === x.d && pulito(y.titolo) === pulito(titolo));
        if (!e) { e = { id: uid(), d: x.d, titolo, tipo: TIPI.includes(x.tipo) ? x.tipo : 'Altro', lab: txt(x.lab, 80), nota: txt(x.nota, 1000), val: [], file: [] }; s.esami.push(e); ne++ }
        e.file = e.file || []; for (const f of file) if (!e.file.some(g => g.p === f.p)) e.file.push(f);
        nv += uniscivalori(e, pulVal(x.val)); ult = e.id }
      if (!ult) return null; aperto = ult; valore = form = null; vista = 'ref';
      msg = `${ne ? (ne === 1 ? 'Referto aggiunto' : ne + ' referti aggiunti') : 'Referto aggiornato'} con ${nv === 1 ? '1 valore' : nv + ' valori'}. Controllali con l'originale.`; return true }
    /* codice corto preparato da Claude, {"pacco":{"p","k"}}: i referti stanno già, cifrati, nello spazio privato */
    async function pacco(j) { const x = j && j.pacco; if (!x || !FILE.test(x.p || '') || !x.k) return j;
      const r = JSON.parse(new TextDecoder().decode(await DATI.leggiAllegato(x.p, x.k))); return r }
    function dalTesto(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0) return null;
      for (const fine of [b, t.indexOf('```', a)]) { if (fine < a) continue; try { return JSON.parse(t.slice(a, fine === b ? b + 1 : fine)) } catch (e) {} } return null }

    /* ---------- tocchi e moduli ---------- */
    /* navigare si può sempre; modificare solo nel proprio spazio */
    function naviga(b, o) { const a = b.dataset.sal, v = b.dataset.v; conferma = null;
      if (a === 'apri') { const e = leggi(o).esami.find(x => x.id === aperto); if (e && e.file[+v]) apri(e.file[+v]); return }
      msg = ''; form = null; pianoEd = farEd = null;
      if (a === 'vista') { vista = v; aperto = valore = null } else if (a === 'esame') { aperto = v; valore = null; vista = 'ref' } else if (a === 'valore') valore = v; else if (a === 'indietro') valore = null;
      ridisegna(true) }
    function agisci(a, b, o) { const s = dati(o), id = b.dataset.id, p = s.piano.find(x => x.id === id); msg = '';
      const due = k => { if (conferma === k) { conferma = null; return true } conferma = k; return false };
      if (!['saledel', 'salfdel', 'salvdel', 'salpdel', 'salfardel'].includes(a)) conferma = null;
      const nuovo = c => s.piano.push({ id: uid(), k: c.k, t: c.t, ogni: c.n, u: c.u, ult: '', pren: '', nota: '' });
      if (a === 'salform') { form = b.dataset.v || null; return 'ui' }
      if (a === 'salpedit') { pianoEd = id || null; return 'ui' }
      if (a === 'salsug') { const idea = IDEE.some(g => g.L.some(x => x.k === b.dataset.k)), c = idea ? voceCat(s, b.dataset.k) : consigliati(s).find(x => x.k === b.dataset.k); if (!c) return 'ui'; if (idea) ideeOpen = true; nuovo(c); return 'save' }
      if (a === 'salsugall') { for (const c of consigliati(s)) if (!s.piano.some(x => x.k === c.k)) nuovo(c); return 'save' }
      if (a === 'salfatto' && p) { p.ult = today(); p.pren = ''; p.ora = ''; msg = `${p.t}: segnato come fatto oggi. Se era un altro giorno, tocca la voce e cambia la data.`; return 'save' }
      if (a === 'salpdel') { if (!due(id)) return 'ui'; s.piano = s.piano.filter(x => x.id !== id); pianoEd = null; return 'save' }
      if (a === 'salcalp' && p) { alCalendario([eventoP(p)], 'appuntamento'); return null }
      if (a === 'salcal') { alCalendario(eventiFar(s), 'farmaci'); return null }
      const fa = s.farmaci.find(x => x.id === id);
      if (a === 'salfared') { farEd = id || null; return 'ui' }
      if (a === 'salpre' && fa) { const d = today(), o = b.dataset.o === 'adesso' ? oraAdesso() : b.dataset.o, L = fa.log = fa.log || {}, q = (numero(fa.qta) || 1), su = presa(fa, d, o); if (su && b.dataset.o === 'adesso') return 'ui';
        L[d] = su ? L[d].filter(x => x !== o) : [...(L[d] || []), o]; if (!L[d].length) delete L[d]; const vecchio = addP(d, -400, 'g'); for (const k of Object.keys(L)) if (k < vecchio) delete L[k];
        if (fa.scorta !== '' && fa.scorta != null) fa.scorta = Math.max(0, Math.round((+fa.scorta + (su ? q : -q)) * 100) / 100); if (b.dataset.o === 'adesso') msg = `${fa.n}: segnata alle ${o}.`; return 'save' }
      if (a === 'salfarp' && fa) { fa.pausa = !fa.pausa; farEd = null; return 'save' }
      if (a === 'salfardel') { if (!due('x' + id)) return 'ui'; s.farmaci = s.farmaci.filter(x => x.id !== id); farEd = null; msg = 'Farmaco eliminato.'; return 'save' }
      if (a === 'saledel') { if (!due(id)) return 'ui'; const e = s.esami.find(x => x.id === id); s.esami = s.esami.filter(x => x.id !== id); butta(e && e.file); aperto = null; msg = 'Referto eliminato.'; return 'save' }
      if (a === 'salfdel') { const i = +b.dataset.v, e = s.esami.find(x => x.id === aperto); if (!due('f' + i) || !e) return 'ui'; butta(e.file.splice(i, 1)); msg = 'Allegato eliminato.'; return 'save' }
      if (a === 'salvdel') { if (!due('v' + id)) return 'ui'; const e = s.esami.find(x => x.id === id); if (e) e.val = e.val.filter(v => pulito(v.n) + '|' + pulito(v.u) !== b.dataset.k); if (!serie(s).some(x => x.k === valore)) valore = null; return 'save' }
      return null }
    function invia(f, o) { const s = dati(o), k = f.dataset.kind, v = n => f[n] ? f[n].value.trim() : ''; msg = '';
      if (k === 'salchi') { s.nascita = v('nascita'); s.sesso = v('sesso'); if (f.donatore) s.donatore = f.donatore.checked; form = null; return 'save' }
      if (k === 'salpadd') { s.piano.push({ id: uid(), t: v('t'), ogni: Math.max(1, +v('n') || 1), u: v('u'), ult: '', pren: '', nota: '' }); form = null; return 'save' }
      if (k === 'salpiano') { const p = s.piano.find(x => x.id === f.dataset.id); if (!p) return 'ui'; if (v('ult') !== ultima(s, p)) p.ult = v('ult'); p.pren = v('pren'); p.ora = v('ora'); p.ogni = Math.max(1, +v('n') || 1); p.u = v('u'); p.nota = v('nota'); pianoEd = null; return 'save' }
      if (k === 'salfar') { let x = s.farmaci.find(y => y.id === f.dataset.id); if (!x) { x = { id: uid(), log: {} }; s.farmaci.push(x) }
        const gg = GG.map((_, i) => i).filter(i => f['g' + i].checked), q = numero(v('scorta')), n = numero(v('qta'));
        Object.assign(x, { n: v('n'), dose: v('dose'), ore: [...new Set([0, 1, 2, 3].map(i => v('o' + i)).filter(Boolean))].sort(), gg: gg.length === 7 ? [] : gg, da: v('da'), a: v('a'), scorta: q == null ? '' : Math.max(0, q), qta: n > 0 ? n : 1, nota: v('nota') }); farEd = null; msg = x.n + ' salvato.'; return 'save' }
      if (k === 'salesame') { let e = s.esami.find(x => x.id === f.dataset.id); const files = f.file ? [...f.file.files] : [];
        if (!e) { e = { id: uid(), val: [], file: [] }; s.esami.push(e) } Object.assign(e, { titolo: v('titolo'), tipo: v('tipo'), d: v('d'), lab: v('lab'), nota: v('nota') });
        form = null; aperto = e.id; vista = 'ref'; if (files.length) setTimeout(() => allega(o, e.id, files)); return 'save' }
      if (k === 'salval') { const e = s.esami.find(x => x.id === f.dataset.id); if (!e) return 'ui'; uniscivalori(e, pulVal([{ n: v('n'), v: v('v'), u: v('u'), min: v('min'), max: v('max') }])); msg = v('n') + ' salvato.'; return 'save' }
      if (k === 'salinc') { const j = dalTesto(f.t.value), mio = chi, id = f.dataset.id;
        if (j && j.pacco) { lavoro = 'Prendo i referti…'; pacco(j).then(r => { lavoro = ''; let ok = null; salva(mio, z => { ok = importa(z, r, id) }); if (!ok) throw 0; f.dataset.fatto = 1; butta([j.pacco]) }).catch(() => { lavoro = ''; msg = 'Non riesco a prendere i referti: controlla la connessione, oppure il codice è già stato usato.' }).then(() => ridisegna(true)); return 'msg' }
        if (j && importa(o, j, f.dataset.id)) return 'save'; msg = 'Non riesco a leggerlo: incolla tutta la risposta di Claude, comprese le parentesi graffe.'; return 'msg' }
      return null }
    return { occupato: () => !!lavoro, /* un allegato si sta caricando o aprendo: non ricaricare la pagina */
      adesso, apriIdee: v => { ideeOpen = v }, vedi, naviga, agisci, invia, importa, reset, allega: (o, files) => allega(o, aperto, files), sposta: id => { chi = id } } };
})();
