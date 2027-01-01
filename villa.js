/* La casa vista dall'alto, dove camminano Peppe e Jessica.
   Qui c'è solo il modo di disegnarla: muri, stanze e arredi arrivano da mappa.json nel repository PRIVATO (campo "disegno").
   La pianta viene "alzata": ogni pezzo ha un'altezza secondo la sua classe, e si disegna a fasce da nord a sud,
   così chi sta davanti copre chi sta dietro. */
window.VILLA = (() => {
  const K = 40, SY = .8, SZ = .62, F = .5;              /* unità per metro, schiacciamento, altezza, fascia in metri */
  const P = (x, y, z = 0) => [x * K, (y * SY - z * SZ) * K];
  const n1 = v => v.toFixed(1), pt = (x, y, z) => P(x, y, z).map(n1).join(',');
  const scuri = (h, a) => { const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)));
    return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1) };
  /* un percorso SVG diventa una lista di poligoni (o linee); i cerchi restano cerchi */
  function leggi(d) {
    return (d.match(/M[^M]*/g) || []).map(s => {
      const c = s.match(/^M\s*(-?[\d.]+),(-?[\d.]+)\s*a(-?[\d.]+),(-?[\d.]+) 0 1 0 (-?[\d.]+),0a[^a]*Z\s*$/);
      if (c) { const rx = +c[3], ry = +c[4], cx = +c[1] + rx, cy = +c[2];
        return { tondo: true, chiuso: true, p: Array.from({ length: 16 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 8), cy + ry * Math.sin(i * Math.PI / 8)]) } }
      const p = []; let x = 0, y = 0;
      for (const m of s.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
        const k = m[1], v = (m[2].match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), r = k === k.toLowerCase(), q = { M: 2, L: 2, H: 1, V: 1, A: 7, C: 6 }[k.toUpperCase()];
        if (!q) continue;
        for (let i = 0; i + q <= v.length; i += q) { const w = v.slice(i, i + q);
          if (q === 1) k.toUpperCase() === 'H' ? x = (r ? x : 0) + w[0] : y = (r ? y : 0) + w[0];
          else { x = (r ? x : 0) + w[q - 2]; y = (r ? y : 0) + w[q - 1] }
          p.push([x, y]) } }
      const chiuso = /z\s*$/i.test(s); const a = p[0], b = p[p.length - 1];
      if (chiuso && p.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) p.pop();
      return { p, chiuso } }).filter(s => s.p.length > 1) }
  const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2;
  const centro = p => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
  const dentro = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [e, f] = p[j]; if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) c = !c } return c };
  /* taglia un poligono tra due quote y */
  function taglia(p, y0, y1) { for (const [q, s] of [[y0, 1], [y1, -1]]) { const o = [];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], ia = (a[1] - q) * s >= 0, ib = (b[1] - q) * s >= 0; if (ia) o.push(a);
        if (ia !== ib) { const t = (q - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * t, q]) } });
      p = o; if (p.length < 3) return [] } return p }
  const poli = (p, z, f, x = '') => `<polygon points="${p.map(a => pt(a[0], a[1], z)).join(' ')}" fill="${f}" ${x}/>`;
  /* lati che guardano verso chi osserva (sud) */
  const facce = (p, z0, z1, f) => { const s = area(p) > 0 ? 1 : -1; let o = '';
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[0] - b[0]) * s > 1e-3) o += `<polygon points="${pt(a[0], a[1], z0)} ${pt(b[0], b[1], z0)} ${pt(b[0], b[1], z1)} ${pt(a[0], a[1], z1)}" fill="${f}"/>` }); return o };
  const solido = (p, z0, z1, c) => facce(p, z0, z1, scuri(c, -.2)) + poli(p, z1, c);
  const palla = (x, y, z, r, c) => { const [a, b] = P(x, y, z); return `<circle cx="${n1(a)}" cy="${n1(b)}" r="${n1(r * K)}" fill="${c}"/>` };

  const MURO = 1.25;
  const H = { bianco: .8, legno: .95, letto: .45, cuscino: .1, doccia: .06, pietra: .8, sedia: .42, divano: .5, vaso: .4, scuro: .9, lamelle: MURO };
  const C = { bianco: '#f6f3ee', legno: '#c0925f', letto: '#dde5ec', cuscino: '#ffffff', doccia: '#b7dcec', pietra: '#cfc5b6', sedia: '#e9dfd0', divano: '#7f8d57', vaso: '#dcc9a6', scuro: '#3c4145', lamelle: '#a5764f' };
  const PIANI = { prato: '#86a96a', lastre: '#e2dacd', ghiaia: '#e6dbc7', vialetto: '#d8d0c3', tappeto: '#00000014', ombra: '#00000022', soglia: '#efe6d8' };
  const VERDI = { pianta: '#6a9a54', fiori: '#e0859c', fiori2: '#9486cf', lavanda: '#9486cf', muschio: '#8aa85a', acero: '#b5483c', olivo: '#7d9868' };

  /* auto parcheggiata: muso verso l'uscita (nord) */
  function auto(p, c) { const xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const r = (a, b, e, f, k = .22) => [[a + k, b], [e - k, b], [e, b + k], [e, f - k], [e - k, f], [a + k, f], [a, f - k], [a, b + k]];
    let o = poli(r(x0 - .08, y0, x1 + .08, y1 + .15), 0, '#00000033') + solido(r(x0, y0, x1, y1), .15, .72, c);
    o += facce(r(x0 + .15, y0 + 1.25, x1 - .15, y1 - .35), .72, 1.18, '#26323b') + poli(r(x0 + .15, y0 + 1.25, x1 - .15, y1 - .35), 1.18, '#33424d') + poli(r(x0 + .28, y0 + 1.75, x1 - .28, y1 - .75), 1.19, scuri(c, .1));
    for (const x of [x0 + .28, x1 - .28]) { const [a, b] = P(x, y1, .5); o += `<rect x="${n1(a - 7)}" y="${n1(b - 3)}" width="14" height="5" rx="2" fill="#e0523f"/>` }
    return o }

  /* la luce: ogni colore viene moltiplicato per la luce che c'è in quel punto. Fuori conta il cielo, dentro anche le lampade */
  const tra = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tinta = (s, l) => l.every(v => v === 1) ? s : s.replace(/#[0-9a-f]{6}(?![0-9a-f])/gi, h => '#' + [1, 3, 5].map((k, i) => Math.min(255, Math.round(parseInt(h.slice(k, k + 2), 16) * l[i])).toString(16).padStart(2, '0')).join(''));

  /* D = disegno della mappa, zone = zone della mappa, colori = [auto a sinistra, auto a destra], ora = ORA.stato() */
  function disegna(D, zone, colori, ora = { notte: 0, oro: 0, luci: 0 }) {
    const fasce = [], metti = (y, s) => { const i = Math.max(0, Math.floor(y / F)); fasce[i] = (fasce[i] || '') + s };
    const Z = zone.filter(z => D.zone[z.id]).map(z => ({ id: z.id, nome: z.nome, fuori: z.tipo === 'fuori', s: leggi(D.zone[z.id].d) }));
    const fuori = (x, y) => !Z.some(z => !z.fuori && z.s.some(s => dentro(s.p, x, y)));
    const cielo = tra(tra([1, 1, 1], [1.03, .88, .72], ora.oro), [.2, .26, .42], ora.notte), L1 = ora.luci;
    const inCasa = tra(cielo, [1, .93, .81], L1);
    /* lampade esterne: la luce che esce dalle vetrate e quella sotto i portici */
    const fari = [];
    if (L1) { for (const [c, d] of D.sopra) if (c === 'vetro') for (const s of leggi(d)) { const [x, y] = centro(s.p), [a, b] = s.p, lungo = Math.hypot(a[0] - b[0], a[1] - b[1]); fari.push([x, y, Math.min(3.2, 1.1 + lungo * .5)]) }
      for (const z of Z) if (z.fuori) for (const s of z.s) { const xs = s.p.map(a => a[0]), ys = s.p.map(a => a[1]);
        for (let x = Math.min(...xs) + 1.6; x < Math.max(...xs); x += 3.4) for (let y = Math.min(...ys) + 1.4; y < Math.max(...ys); y += 3.4) if (dentro(s.p, x, y)) fari.push([x, y, 2.6]) } }
    const luce = (x, y) => { if (!fuori(x, y)) return inCasa; if (!L1) return cielo;
      const q = fari.reduce((m, [a, b, r]) => Math.max(m, 1 - Math.hypot(x - a, y - b) / (r * 1.25)), 0); return tra(cielo, [1, .86, .66], Math.max(0, q) * L1 * .8) };
    const in_ = (y, s, cx, cy) => metti(y, tinta(s, cx === undefined ? inCasa : luce(cx, cy)));
    let terra = '', nAuto = 0; const pieni = [], muri = [], soglie = [], macchine = [];
    for (const [c, d] of D.sotto) for (const s of leggi(d)) terra += tinta(poli(s.p, 0, PIANI[c] || '#ddd4c6'), cielo);
    for (const z of Z) terra += tinta(`<a class="stanza" href="progetto-casa/#/z/${encodeURIComponent(z.id)}" aria-label="${z.nome.replace(/[<>&"]/g, '')}">${z.s.map(s => poli(s.p, 0, z.fuori ? '#d9cfc0' : /^bagno|lavand/.test(z.id) ? '#dbe3e3' : /^garage|^vano/.test(z.id) ? '#d3d0cb' : '#ecdfcb')).join('')}</a>`, z.fuori ? cielo : inCasa);
    /* su cosa è appoggiato un pezzo: il lavabo sul mobile, il cuscino sul letto */
    const sotto = (x, y) => pieni.reduce((z, o) => dentro(o.p, x, y) ? Math.max(z, o.z) : z, 0);
    for (const [c, d] of D.sopra) { const S = leggi(d);
      if (c === 'muri') { muri.push(...S.map(s => s.p)); continue }
      for (const s of S) { const p = s.p, [x, y] = centro(p), ymax = Math.max(...p.map(a => a[1])), r = (Math.max(...p.map(a => a[0])) - Math.min(...p.map(a => a[0]))) / 2;
        if (c === 'auto') { const col = colori[nAuto % colori.length]; in_(ymax, auto(p, col), x, y); macchine.push({ x, y }); pieni.push({ p, z: 9 }); nAuto++; continue }
        if (c === 'soglia') soglie.push(p);
        if (PIANI[c]) { terra += tinta(poli(p, 0, PIANI[c]), luce(x, y)); continue }
        if (c === 'onda') { terra += tinta(`<polyline points="${p.map(a => pt(a[0], a[1], 0)).join(' ')}" fill="none" stroke="#d3c6ae" stroke-width="1.6"/>`, cielo); continue }
        if (c === 'vetro') { const [a, b] = p, acceso = L1 > .3; metti(Math.max(a[1], b[1]), Math.abs(a[0] - b[0]) > .1 ? `<polygon points="${pt(a[0], a[1], 0)} ${pt(b[0], b[1], 0)} ${pt(b[0], b[1], MURO)} ${pt(a[0], a[1], MURO)}" fill="${acceso ? '#ffd58a' : '#a9dcf5'}" fill-opacity="${acceso ? .62 : .45}" stroke="#4b5257" stroke-width="2.4"/>` : `<line x1="${pt(a[0], a[1], MURO).replace(',', '" y1="')}" x2="${pt(b[0], b[1], MURO).replace(',', '" y2="')}" stroke="${acceso ? '#ffd58a' : '#7cc3e6'}" stroke-width="5"/>`); continue }
        if (c === 'tratto') { const z = sotto(x, y); if (z && z < 2) in_(ymax + .3, `<polyline points="${p.concat(s.chiuso ? [p[0]] : []).map(a => pt(a[0], a[1], z)).join(' ')}" fill="none" stroke="#00000038" stroke-width="1.6"/>`, x, y); continue }
        if (c === 'olivo2' || c === 'porta' || c === 'basculante' || c === 'tettoia' || c === 'spira') continue;
        if (VERDI[c]) { const v = VERDI[c], z = sotto(x, y), h = c === 'olivo' ? 2 : c === 'acero' && r > .35 ? 1.3 : c === 'muschio' ? .05 : .35;
          let o = h > 1 ? `<line x1="${pt(x, y, 0).replace(',', '" y1="')}" x2="${pt(x, y, h).replace(',', '" y2="')}" stroke="#7a5f48" stroke-width="${h > 1.5 ? 16 : 7}" stroke-linecap="round"/>` : '';
          const g = c === 'olivo' ? r * .72 : r; for (const [dx, dz, q, t] of [[0, 0, 1, -.12], [-.35, .25, .66, 0], [.35, .15, .6, .08], [.05, .55, .6, .18]]) o += palla(x + dx * g, y, z + h + dz * g, g * q, scuri(v, t));
          in_(ymax, o, x, y); continue }
        const fu = fuori(x, y), base = sotto(x, y); if (base > 2) continue;
        let h = H[c] || .3; if (c === 'legno' && fu) h = r < .7 && !s.tondo ? .45 : .68; if (c === 'legno' && s.tondo) h = .4; if (c === 'pietra' && r < .3) h = .25; if (c === 'bianco' && s.tondo && r < .28) h = .45;
        if (c === 'scuro' && s.tondo) h = MURO + .4; if (base) h = c === 'pianta' ? .3 : .08;
        in_(ymax + (base ? .3 : 0), solido(p, base, base + h, C[c] || '#cccccc'), x, y); pieni.push({ p, z: base + h }) } }
    /* muri tagliati a fasce, così si intrecciano bene con arredi e persone */
    for (const p of muri) { const ys = p.map(a => a[1]), s = area(p) > 0 ? 1 : -1;
      for (let i = Math.floor(Math.min(...ys) / F); i <= Math.floor(Math.max(...ys) / F); i++) { const q = taglia(p, i * F, (i + 1) * F); if (q.length) metti(i * F, tinta(poli(q, MURO, '#fffdf9', 'stroke="#fffdf9" stroke-width=".8"'), tra(cielo, inCasa, .55))) }
      p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[0] - b[0]) * s > 1e-3) in_(Math.max(a[1], b[1]) - 1e-6, `<polygon points="${pt(a[0], a[1], 0)} ${pt(b[0], b[1], 0)} ${pt(b[0], b[1], MURO)} ${pt(a[0], a[1], MURO)}" fill="#cfc3b4"/>`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .2) }) }
    /* aloni caldi sul terreno, sotto a muri e arredi */
    if (L1) terra += `<defs><radialGradient id="lume"><stop offset="0" stop-color="#ffcf86" stop-opacity=".5"/><stop offset=".5" stop-color="#ffc070" stop-opacity=".18"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient></defs><g pointer-events="none" opacity="${L1}">${fari.map(([x, y, r]) => { const [a, b] = P(x, y); return `<ellipse cx="${n1(a)}" cy="${n1(b)}" rx="${n1(r * K * 1.25)}" ry="${n1(r * K * 1.25 * SY)}" fill="url(#lume)"/>` }).join('')}</g>`;
    for (let i = 0; i < fasce.length; i++) fasce[i] = fasce[i] || '';
    const [bx, by, bw, bh] = D.box, a = P(bx + .2, by, MURO + .2), b = P(bx + bw - .2, by + bh - .8);
    /* dove si può camminare: dentro casa, lontano da muri e mobili */
    const L = .3, W = Math.ceil((bx + bw) / L), A = Math.ceil((by + bh) / L), ok = new Uint8Array(W * A), M_ = .16;
    const interni = Z.filter(z => !z.fuori && !/garage|vano/.test(z.id)), ostacoli = pieni.map(o => o.p).concat(muri);
    for (let j = 0; j < A; j++) for (let i = 0; i < W; i++) { const x = (i + .5) * L, y = (j + .5) * L;
      if (interni.some(z => z.s.some(s => dentro(s.p, x, y))) && ![[0, 0], [M_, 0], [-M_, 0], [0, M_], [0, -M_]].some(([u, v]) => ostacoli.some(p => dentro(p, x + u, y + v)))) ok[j * W + i] = 1 }
    /* si tiene solo la parte di casa collegata più grande */
    const gr = new Int32Array(W * A); let meglio = [], g = 0;
    for (let s = 0; s < ok.length; s++) if (ok[s] && !gr[s]) { g++; const q = [s]; gr[s] = g; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) { const t = q[k] + d; if (ok[t] && !gr[t]) { gr[t] = g; q.push(t) } } if (q.length > meglio.length) meglio = q }
    const libere = new Set(meglio), xy = c => [(c % W + .5) * L, (Math.floor(c / W) + .5) * L];
    const caso = () => meglio[Math.floor(Math.random() * meglio.length)];
    const inZona = id => { const z = Z.find(q => q.id === id), l = z ? meglio.filter(c => z.s.some(s => dentro(s.p, ...xy(c)))) : []; return l.length ? l[Math.floor(l.length / 2)] : meglio[0] };
    /* strada più corta tra due caselle */
    function strada(da, a) { const pre = new Map([[da, -1]]), q = [da];
      for (let k = 0; k < q.length && !pre.has(a); k++) for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const t = q[k] + d; if (!libere.has(t) || pre.has(t)) continue;
        const dx = (t % W) - (q[k] % W); if (dx && Math.abs(d) > 1 && !(libere.has(q[k] + dx) && libere.has(t - dx))) continue; pre.set(t, q[k]); q.push(t) }
      const o = []; for (let c = a; c !== undefined && c !== -1; c = pre.get(c)) o.unshift(c); return o.map(xy) }
    return { prato: tinta(PIANI.prato, cielo), terra, fasce, macchine, box: [a[0], a[1], b[0] - a[0], b[1] - a[1]], caso, inZona, xy, strada, caselle: meglio.length } }
  return { disegna, P, F, K };
})();
