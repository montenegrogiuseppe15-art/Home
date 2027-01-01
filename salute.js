/* La parte Salute degli spazi di Peppe e Jessica: referti con allegati, valori nel tempo, controlli da fare e fatti.
   Qui c'è solo il codice: referti e valori stanno nel repository privato Casita.
   - i dati (date, valori, piano dei controlli) in casa.json, cifrati con la password della casa;
   - ogni allegato in salute/<codice casuale>, cifrato con una chiave sua, scritta in casa.json. */
window.SALUTE = (() => {
  const TIPI = ['Analisi del sangue', 'Donazione di sangue', 'Visita', 'Esame strumentale', 'Screening', 'Vaccino', 'Altro'];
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
    { k: 'denti', t: 'Visita dal dentista', da: 18, a: 120, n: 1, u: 'a', p: 'Controllo e igiene', ind: 1, re: /dentist|odontoiatr|igiene orale/ },
    { k: 'occhi', t: 'Controllo della vista', da: 18, a: 120, n: 2, u: 'a', p: 'Visita oculistica', ind: 1, re: /oculist|della vista/ },
    { k: 'nei', t: 'Controllo dei nei', da: 18, a: 120, n: 2, u: 'a', p: 'Visita dermatologica', ind: 1, re: /dermatolog|\bnei\b|mappatura/ }
  ];
  const pulito = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
  const numero = v => { const t = String(v ?? '').trim().replace(/\s/g, ''); if (!/^-?\d+([.,]\d+)?$/.test(t)) return null; return parseFloat(t.replace(',', '.')) };
  const DATA = /^\d{4}-\d{2}-\d{2}$/, FILE = /^salute\/[a-f0-9]{16,64}$/, MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

  return ({ esc, fmtD, today, uid, addP, giorni, ogniTxt, stato, ridisegna, salva }) => {
    let vista = 'sit', aperto = null, valore = null, form = null, msg = '', conferma = null, lavoro = '', pianoEd = null, chi = null;
    const num = n => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 3 }).format(n);
    const dati = o => { const s = o.salute = o.salute || {}; s.esami = s.esami || []; s.piano = s.piano || []; return s };
    const leggi = o => Object.assign({ esami: [], piano: [] }, o.salute || {});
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
    const voceCat = (s, k) => { const e = eta(s); return CAT.find(c => c.k === k && (e == null || (e >= c.da && e <= c.a))) || CAT.find(c => c.k === k) };
    const consigliati = s => { const e = eta(s); if (e == null) return []; return CAT.filter(c => e >= c.da && e <= c.a && (!c.s || c.s === s.sesso || (c.s === 'D' && s.donatore)) && !(c.k === 'base' && s.donatore)) };
    /* ultima volta: la data scritta a mano oppure il referto più recente che la contiene */
    function ultima(s, p) { const c = p.k && CAT.find(x => x.k === p.k), nome = pulito(p.t); let u = p.ult || '';
      for (const e of s.esami) { if (e.d > today() || e.d <= u) continue;
        const tit = pulito(e.titolo), T = [tit, ...(e.val || []).map(v => pulito(v.n))].filter(x => !/urin/.test(x));
        if (c ? T.some(x => c.re.test(x)) : tit.includes(nome)) u = e.d }
      return u }
    function statoP(s, p) { const u = ultima(s, p), t = today(); if (p.pren && p.pren >= t) return { st: 'pren', ord: p.pren, u, txt: 'Prenotato per il ' + fmtD(p.pren) };
      if (!u) return { st: 'mai', ord: '0', u, txt: 'Nessuna data registrata' };
      const n = addP(u, p.ogni, p.u), g = giorni(t, n);
      return g < 0 ? { st: 'late', ord: n, u, txt: 'Era da fare entro il ' + fmtD(n) } : g <= 60 ? { st: 'soon', ord: n, u, txt: 'Da fare entro il ' + fmtD(n) } : { st: 'ok', ord: n, u, txt: 'Prossimo: ' + fmtD(n) } }
    /* donazione di sangue intero: 90 giorni dalla precedente, per le donne in età fertile al massimo 2 in un anno */
    function donazione(s) { if (!s.donatore) return ''; const D = ordinati(s).filter(e => e.tipo === 'Donazione di sangue').map(e => e.d), e = eta(s);
      if (!D.length) return ''; let n = addP(D[0], 90, 'g'); if (s.sesso === 'F' && e != null && e < 50 && D[1]) { const y = addP(D[1], 1, 'a'); if (y > n) n = y }
      const puo = n <= today();
      return `<div class="gbox ${puo ? 'ok' : ''}"><small>Donazione di sangue intero</small><b>${puo ? 'Puoi donare di nuovo' : 'Puoi donare dal ' + esc(fmtD(n))}</b><span>Ultima: ${esc(fmtD(D[0]))} · ${D.length === 1 ? '1 donazione registrata' : D.length + ' donazioni registrate'}</span></div>` }
    function rigaP(s, p, ed) { const x = statoP(s, p), c = p.k && voceCat(s, p.k);
      if (pianoEd === p.id && ed) return `<li class="mrow"><form class="add madd" data-kind="salpiano" data-id="${p.id}" style="width:100%"><b style="flex:1 1 100%">${esc(p.t)}</b>
        <label class="minl sal-c">Fatto l'ultima volta<input class="fld" type="date" name="ult" max="${today()}" value="${esc(x.u)}"></label><label class="minl sal-c">Prenotato per il<input class="fld" type="date" name="pren" value="${esc(p.pren || '')}"></label>
        <label class="minl sal-c">Ogni<input class="fld" type="number" name="n" min="1" max="99" value="${esc(p.ogni)}" required></label><label class="minl sal-c">Periodo<select class="fld" name="u"><option value="m" ${p.u === 'm' ? 'selected' : ''}>mesi</option><option value="a" ${p.u === 'a' ? 'selected' : ''}>anni</option></select></label>
        <input class="fld" name="nota" placeholder="Note, es. medico o indirizzo" value="${esc(p.nota || '')}" style="flex:1 1 100%"><button class="btn">Salva</button>${btn('salpedit', 'Annulla', 'sec', 'data-id=""')}${btn('salpdel', conferma === p.id ? 'Tocca di nuovo per togliere' : 'Togli', conferma === p.id ? 'danger' : 'sec', `data-id="${p.id}"`)}</form></li>`;
      return `<li class="mrow ${x.st === 'late' ? 'late' : x.st === 'soon' ? 'soon' : ''}"><div class="tap" data-act="salpedit" data-id="${p.id}" style="flex:1"><b>${esc(p.t)}</b><small><span class="mst">${esc(x.txt)}</span> · ${ogniTxt(p.ogni, p.u)}${c && c.ind ? ' (indicativo)' : ''}</small>${x.u && x.st !== 'ok' ? `<small>Ultima volta: ${esc(fmtD(x.u))}</small>` : ''}${p.nota ? `<small class="mnota">${esc(p.nota)}</small>` : ''}</div>
        ${ed && x.st !== 'ok' ? `<div class="mbtn">${btn('salfatto', 'Fatto', '', `data-id="${p.id}"`)}</div>` : ''}</li>` }

    /* ---------- viste ---------- */
    const formChi = s => `<form class="add madd" data-kind="salchi"><b style="flex:1 1 100%">Per consigliarti i controlli giusti</b><label class="minl sal-c">Data di nascita<input class="fld" type="date" name="nascita" max="${today()}" value="${esc(s.nascita || '')}" required></label>
      <label class="minl sal-c">Sesso<select class="fld" name="sesso" required><option value="">Scegli</option><option value="M" ${s.sesso === 'M' ? 'selected' : ''}>Uomo</option><option value="F" ${s.sesso === 'F' ? 'selected' : ''}>Donna</option></select></label>
      <label class="sal-d"><input type="checkbox" name="donatore" ${s.donatore ? 'checked' : ''}> Dono il sangue</label><button class="btn">Salva</button>${s.nascita ? btn('salform', 'Annulla', 'sec', 'data-v=""') : ''}</form>`;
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
        ${ok.length ? `<h3>In regola</h3>${lista(ok)}` : ''}
        ${ed ? form === 'piano' ? `<form class="add madd" data-kind="salpadd" style="margin-top:14px"><input class="fld" name="t" placeholder="Es. Visita cardiologica" required style="flex:1 1 100%"><label class="minl sal-c">Ogni<input class="fld" type="number" name="n" min="1" max="99" value="1" required></label><label class="minl sal-c">Periodo<select class="fld" name="u"><option value="a">anni</option><option value="m">mesi</option></select></label><button class="btn">Aggiungi</button>${btn('salform', 'Annulla', 'sec', 'data-v=""')}</form>` : `<p style="margin-top:14px" class="sbtns">${btn('salform', '+ Altro controllo', 'sec', 'data-v="piano"')}${s.nascita && s.sesso && form !== 'chi' ? btn('salform', 'I miei dati', 'sec', 'data-v="chi"') : ''}</p>` : ''}
        <p class="meta" style="margin-top:14px">Indicazioni generali, basate sugli screening del Veneto, sul calendario dei vaccini e sulle regole per i donatori. Dove c'è scritto "indicativo" l'intervallo si può cambiare. Decide sempre il tuo medico.</p>` }

    const formEsame = e => `<form class="add madd" data-kind="salesame" data-id="${e ? e.id : ''}"><b style="flex:1 1 100%">${e ? 'Modifica referto' : 'Nuovo referto'}</b><input class="fld" name="titolo" placeholder="Es. Analisi del sangue" value="${esc(e ? e.titolo : '')}" required maxlength="80" style="flex:1 1 100%">
      <label class="minl sal-c">Tipo<select class="fld" name="tipo" required>${e ? '' : '<option value="">Scegli</option>'}${TIPI.map(t => `<option ${e && e.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="minl sal-c">Data<input class="fld" type="date" name="d" max="${today()}" value="${esc(e ? e.d : today())}" required></label>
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
      return `<div class="seg2" role="tablist">${[['sit', 'Controlli'], ['ref', 'Referti'], ['val', 'Valori']].map(([k, l]) => `<button type="button" role="tab" data-sal="vista" data-v="${k}" aria-selected="${vista === k}">${l}</button>`).join('')}</div>${capo}` + (vista === 'ref' ? referti(s, ed) : vista === 'val' ? valori(s) : situazione(s, ed)) }
    function reset() { vista = 'sit'; aperto = valore = form = conferma = pianoEd = null; msg = '' }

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
    function importa(o, j, id) { const s = dati(o); let ne = 0, nv = 0, ult = null; if (j && j.donatore) s.donatore = true;
      for (const x of (Array.isArray(j && j.esami) ? j.esami : []).slice(0, 100)) { if (!x || (!id && !DATA.test(x.d || ''))) continue;
        const titolo = txt(x.titolo, 80) || 'Referto', file = (Array.isArray(x.file) ? x.file : []).filter(f => f && FILE.test(f.p || '') && f.k).map(f => ({ n: txt(f.n, 120) || 'Referto', t: MIME.includes(f.t) ? f.t : 'application/pdf', p: f.p, k: txt(f.k, 60) }));
        let e = id ? s.esami.find(y => y.id === id) : s.esami.find(y => y.d === x.d && pulito(y.titolo) === pulito(titolo));
        if (!e) { e = { id: uid(), d: x.d, titolo, tipo: TIPI.includes(x.tipo) ? x.tipo : 'Altro', lab: txt(x.lab, 80), nota: txt(x.nota, 1000), val: [], file: [] }; s.esami.push(e); ne++ }
        e.file = e.file || []; for (const f of file) if (!e.file.some(g => g.p === f.p)) e.file.push(f);
        nv += uniscivalori(e, pulVal(x.val)); ult = e.id }
      if (!ult) return null; aperto = ult; valore = form = null; vista = 'ref';
      msg = `${ne ? (ne === 1 ? 'Referto aggiunto' : ne + ' referti aggiunti') : 'Referto aggiornato'} con ${nv === 1 ? '1 valore' : nv + ' valori'}. Controllali con l'originale.`; return true }
    function dalTesto(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0) return null;
      for (const fine of [b, t.indexOf('```', a)]) { if (fine < a) continue; try { return JSON.parse(t.slice(a, fine === b ? b + 1 : fine)) } catch (e) {} } return null }

    /* ---------- tocchi e moduli ---------- */
    /* navigare si può sempre; modificare solo nel proprio spazio */
    function naviga(b, o) { const a = b.dataset.sal, v = b.dataset.v; conferma = null;
      if (a === 'apri') { const e = leggi(o).esami.find(x => x.id === aperto); if (e && e.file[+v]) apri(e.file[+v]); return }
      msg = ''; form = null; pianoEd = null;
      if (a === 'vista') { vista = v; aperto = valore = null } else if (a === 'esame') { aperto = v; valore = null; vista = 'ref' } else if (a === 'valore') valore = v; else if (a === 'indietro') valore = null;
      ridisegna(true) }
    function agisci(a, b, o) { const s = dati(o), id = b.dataset.id, p = s.piano.find(x => x.id === id); msg = '';
      const due = k => { if (conferma === k) { conferma = null; return true } conferma = k; return false };
      if (!['saledel', 'salfdel', 'salvdel', 'salpdel'].includes(a)) conferma = null;
      const nuovo = c => s.piano.push({ id: uid(), k: c.k, t: c.t, ogni: c.n, u: c.u, ult: '', pren: '', nota: '' });
      if (a === 'salform') { form = b.dataset.v || null; return 'ui' }
      if (a === 'salpedit') { pianoEd = id || null; return 'ui' }
      if (a === 'salsug') { const c = consigliati(s).find(x => x.k === b.dataset.k); if (!c) return 'ui'; nuovo(c); return 'save' }
      if (a === 'salsugall') { for (const c of consigliati(s)) if (!s.piano.some(x => x.k === c.k)) nuovo(c); return 'save' }
      if (a === 'salfatto' && p) { p.ult = today(); p.pren = ''; msg = `${p.t}: segnato come fatto oggi. Se era un altro giorno, tocca la voce e cambia la data.`; return 'save' }
      if (a === 'salpdel') { if (!due(id)) return 'ui'; s.piano = s.piano.filter(x => x.id !== id); pianoEd = null; return 'save' }
      if (a === 'saledel') { if (!due(id)) return 'ui'; const e = s.esami.find(x => x.id === id); s.esami = s.esami.filter(x => x.id !== id); butta(e && e.file); aperto = null; msg = 'Referto eliminato.'; return 'save' }
      if (a === 'salfdel') { const i = +b.dataset.v, e = s.esami.find(x => x.id === aperto); if (!due('f' + i) || !e) return 'ui'; butta(e.file.splice(i, 1)); msg = 'Allegato eliminato.'; return 'save' }
      if (a === 'salvdel') { if (!due('v' + id)) return 'ui'; const e = s.esami.find(x => x.id === id); if (e) e.val = e.val.filter(v => pulito(v.n) + '|' + pulito(v.u) !== b.dataset.k); if (!serie(s).some(x => x.k === valore)) valore = null; return 'save' }
      return null }
    function invia(f, o) { const s = dati(o), k = f.dataset.kind, v = n => f[n] ? f[n].value.trim() : ''; msg = '';
      if (k === 'salchi') { s.nascita = v('nascita'); s.sesso = v('sesso'); s.donatore = f.donatore.checked; form = null; return 'save' }
      if (k === 'salpadd') { s.piano.push({ id: uid(), t: v('t'), ogni: Math.max(1, +v('n') || 1), u: v('u'), ult: '', pren: '', nota: '' }); form = null; return 'save' }
      if (k === 'salpiano') { const p = s.piano.find(x => x.id === f.dataset.id); if (!p) return 'ui'; if (v('ult') !== ultima(s, p)) p.ult = v('ult'); p.pren = v('pren'); p.ogni = Math.max(1, +v('n') || 1); p.u = v('u'); p.nota = v('nota'); pianoEd = null; return 'save' }
      if (k === 'salesame') { let e = s.esami.find(x => x.id === f.dataset.id); const files = f.file ? [...f.file.files] : [];
        if (!e) { e = { id: uid(), val: [], file: [] }; s.esami.push(e) } Object.assign(e, { titolo: v('titolo'), tipo: v('tipo'), d: v('d'), lab: v('lab'), nota: v('nota') });
        form = null; aperto = e.id; vista = 'ref'; if (files.length) setTimeout(() => allega(o, e.id, files)); return 'save' }
      if (k === 'salval') { const e = s.esami.find(x => x.id === f.dataset.id); if (!e) return 'ui'; uniscivalori(e, pulVal([{ n: v('n'), v: v('v'), u: v('u'), min: v('min'), max: v('max') }])); msg = v('n') + ' salvato.'; return 'save' }
      if (k === 'salinc') { const j = dalTesto(f.t.value); if (j && importa(o, j, f.dataset.id)) return 'save'; msg = 'Non riesco a leggerlo: incolla tutta la risposta di Claude, comprese le parentesi graffe.'; return 'msg' }
      return null }
    return { vedi, naviga, agisci, invia, importa, reset, allega: (o, files) => allega(o, aperto, files), sposta: id => { chi = id } } };
})();
