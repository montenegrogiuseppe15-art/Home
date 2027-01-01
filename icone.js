/* Icone dell'app, tutte nello stesso tratto. Si usano con ICO('nome') negli script o con <i data-ico="nome"></i> nell'HTML. */
window.ICO = (() => {
  const D = {
    casa: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    salotto: '<path d="M5 11V8a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 8v3"/><path d="M3 12.5a2 2 0 0 1 4 0V15h10v-2.5a2 2 0 0 1 4 0V18H3z"/><path d="M6 18v2M18 18v2"/>',
    spesa: '<path d="M3 4.5h2.5l2.2 10.5h9.8L20 8H6.3"/><circle cx="9" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',
    ricette: '<path d="M7 4v6.5M4.5 4v4a2.5 2.5 0 0 0 5 0V4M7 10.5V20"/><path d="M17 20v-7M17 13c-2 0-3-1.8-3-4.5S15.3 4 17 4s3 1.8 3 4.5S19 13 17 13z"/>',
    attrezzi: '<path d="M14.5 6.5a4 4 0 0 1 5-3.3l-2.6 2.6 1.3 2.5 2.7-.2a4 4 0 0 1-5.6 3.3L8.5 18.7a2.1 2.1 0 0 1-3-3l7-7a4 4 0 0 1 2-2.2z" transform="translate(-.8 .8)"/>',
    pulizie: '<path d="M11 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5z"/><path d="M18 15.5c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z"/>',
    note: '<path d="M6 4h12v11l-4.5 5H6z"/><path d="M18 15h-4.5v5M9 8.5h6M9 12h4"/>',
    piani: '<path d="M21 4 3.5 11l6 2.5L12 20z"/><path d="m21 4-11.5 9.5"/>',
    ricordi: '<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/>',
    date: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    auto: '<path d="M4 16.5v-4l2-5.2A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.3l2 5.2v4z"/><path d="M4.5 12.5h15M6 16.5V19M18 16.5V19M7.2 14.6h1.3M15.5 14.6h1.3"/>',
    mappa: '<path d="M4 6.5 9 4.5l6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
    euro: '<path d="M17.5 6.5A6.5 6.5 0 1 0 17.5 17.5"/><path d="M4.5 10.5h9M4.5 13.5h8"/>',
    fasi: '<path d="M4 6.5h8M8 12h9M12.5 17.5H20"/>',
    pagamenti: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="M3.5 10h17M7 15h3.5"/>',
    documenti: '<path d="M6 3.5h8l4.5 4.5v12.5H6z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
    arredo: '<path d="M8 4h8l2.5 8h-13z"/><path d="M12 12v8M8.5 20h7"/>',
    portafoglio: '<path d="M4 19.5h16"/><path d="m4.5 14.5 5-5 3.5 3.5 6.5-7"/><path d="M15.5 6h4v4"/>',
    dividendi: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    occhio: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    regola: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    persona: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c.6-4 3.6-6 7.5-6s6.9 2 7.5 6"/>',
    piu: '<path d="M12 5v14M5 12h14"/>',
    altro: '<circle cx="5.5" cy="12" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="18.5" cy="12" r="1.1" fill="currentColor"/>',
    goccia: '<path d="M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/><path d="M9.5 15a2.6 2.6 0 0 0 2.5 2.5"/>',
    scudo: '<path d="M12 3.5 19 6v5.5c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6z"/><path d="m9 11.8 2.2 2.2 4-4.2"/>',
    zucchero: '<path d="m12 4 7.5 4v8L12 20l-7.5-4V8z"/><path d="M4.5 8 12 12l7.5-4M12 12v8"/>',
    provetta: '<path d="M8.5 3.5h7M9.5 3.5V17a2.5 2.5 0 0 0 5 0V3.5M9.5 11h5"/>',
    ferro: '<path d="M6.5 4v7.5a5.5 5.5 0 0 0 11 0V4h-4v7.5a1.5 1.5 0 0 1-3 0V4zM6.5 7.5h4M13.5 7.5h4"/>',
    fegato: '<path d="M3.5 10.5C4.5 6.5 9 5.5 13 6c3.5.4 7 .6 7.5 3 .5 2.6-3 4-6 5.5S9.5 19 7 18.5s-4.3-4.2-3.5-8z"/><path d="M12.5 6.2c.2 2.3 0 4.3-1.5 6.3"/>',
    rene: '<path d="M14.5 4C9 3.5 5.5 7.5 5.5 12s3.5 8.5 9 8c3-.3 4.5-3 3-5.3-1.2-1.8-1.2-3.6 0-5.4 1.5-2.3 0-5-3-5.3z"/>',
    tiroide: '<path d="M12 10.5C10 5.5 5.5 5 5.5 10c0 4 1.5 8.5 4 8.5 1.5 0 1.5-2 2.5-2s1 2 2.5 2c2.5 0 4-4.5 4-8.5 0-5-4.5-4.5-6.5.5z"/>',
    sole: '<circle cx="12" cy="12" r="4"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/>',
    battito: '<path d="M3 12.5h4l2-5.5 4 11 2.5-5.5H21"/>',
    dente: '<path d="M12 6c-1.5-1.5-6.5-2.5-6.5 3 0 3 1.3 4 1.7 7 .3 2.3.6 4.5 1.8 4.5 1.7 0 1.3-5.5 3-5.5s1.3 5.5 3 5.5c1.2 0 1.5-2.2 1.8-4.5.4-3 1.7-4 1.7-7 0-5.5-5-4.5-6.5-3z"/>',
    pelle: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1"/><circle cx="14.5" cy="9" r="1.5"/><circle cx="13" cy="15" r="1"/>',
    siringa: '<path d="m14.5 3.5 6 6M17.5 6.5l-3 3M11 6.5l6.5 6.5-7 7H4v-6.5zM4 20l-1 1M9.5 11l2 2"/>',
    medico: '<path d="M6 4v5a4 4 0 0 0 8 0V4M10 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle cx="19" cy="11" r="1.8"/>',
    chiudi: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    avanti: '<path d="m9 5.5 6.5 6.5L9 18.5"/>'
  };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[n] || ''}</svg>`;
  const metti = () => document.querySelectorAll('i[data-ico]').forEach(e => { e.outerHTML = ico(e.dataset.ico) });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', metti) : metti();
  return ico;
})();
