/* Dove stanno i dati della Casita.
   I dati cifrati vivono nel repository PRIVATO "Casita": si leggono solo con il token di GitHub
   (che resta su questo telefono) e poi si aprono con la password.
   Finché un file non è stato spostato lì, si usa ancora la vecchia copia nel repository pubblico. */
window.DATI = (() => {
  const PRIV = 'Casita';
  const ls = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  function pub() {
    const m = location.hostname.match(/^(.+)\.github\.io$/), r = location.pathname.split('/')[1];
    if (m && r) return { owner: m[1], repo: r };
    try { const s = JSON.parse(ls('gh_repo') || 'null'); if (s && s.owner) return s } catch (e) {}
    return { owner: '', repo: '' };
  }
  const tok = () => ls('gh_token');
  const api = (repo, path, opt) => fetch(`https://api.github.com/repos/${pub().owner}/${repo}${path}`, Object.assign({ cache: 'no-store',
    headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } }, opt));
  const b64u = s => btoa(unescape(encodeURIComponent(s)));
  const deb64u = s => decodeURIComponent(escape(atob(s.replace(/\s/g, ''))));
  const errore = (m, x) => { const e = new Error(m); Object.assign(e, x || {}); return e };
  /* percorso relativo alla radice, es. "casa.json" o "portafoglio/dati.json"; base = prefisso per il fetch dal sito */
  async function leggi(percorso, base = '') {
    if (tok()) {
      const r = await api(PRIV, '/contents/' + percorso + '?ref=main');
      if (r.ok) { const j = await r.json(); let txt = j.content ? deb64u(j.content) : null;
        if (txt == null) txt = await (await fetch(j.download_url, { cache: 'no-store' })).text();  /* file oltre 1 MB */
        return { w: JSON.parse(txt), sha: j.sha, dove: 'privato' } }
      if (r.status === 401) throw errore('token');
      /* 404: il file non è (ancora) nel repository privato, o il token non lo vede: si prova quello pubblico */
      const p = await api(pub().repo, '/contents/' + percorso + '?ref=main');
      if (p.ok) { const j = await p.json(), w = JSON.parse(deb64u(j.content)); if (w && w.spostato) throw errore('token'); return { w, sha: j.sha, dove: 'pubblico' } }
      if (p.status === 401 || p.status === 403) throw errore('token');
      if (p.status === 404) return { w: null, sha: null, dove: 'privato' };
    }
    const r = await fetch(base + percorso + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) throw errore('serve-token');
    if (!r.ok) throw errore('rete');
    const w = await r.json();
    /* il file è stato spostato nella cassaforte privata: senza token non si apre */
    if (w && w.spostato) throw errore('serve-token');
    return { w, sha: null, dove: 'sito' };
  }
  async function scrivi(percorso, w, sha, dove, messaggio) {
    const repo = dove === 'pubblico' ? pub().repo : PRIV;
    const body = { message: messaggio || 'Aggiornamento', content: b64u(JSON.stringify(w)), branch: 'main' }; if (sha) body.sha = sha;
    const r = await api(repo, '/contents/' + percorso, { method: 'PUT', body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) throw errore('conflitto', { conflitto: true });
    if (!r.ok) throw errore(r.status === 401 || r.status === 403 || r.status === 404 ? 'token' : 'errore ' + r.status);
    return (await r.json()).content.sha;
  }
  /* immagini del repository privato (render): il nome cambia quando cambia il contenuto, quindi la copia sul telefono è sempre buona */
  const IMG = 'mappa-img', chiaveImg = p => location.origin + '/__privato/' + p;
  const copie = async () => { try { return await caches.open(IMG) } catch (e) { return null } };
  async function immagine(percorso) {
    const c = await copie(), salvata = c && await c.match(chiaveImg(percorso));
    if (salvata) return URL.createObjectURL(await salvata.blob());
    if (!tok()) throw errore('serve-token');
    const r = await api(PRIV, '/contents/' + percorso + '?ref=main', { headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github.raw+json' } });
    if (!r.ok) throw errore(r.status === 401 || r.status === 403 ? 'token' : 'rete');
    const b = new Blob([await r.arrayBuffer()], { type: 'image/jpeg' });
    if (c) try { await c.put(chiaveImg(percorso), new Response(b)) } catch (e) {}
    return URL.createObjectURL(b);
  }
  /* toglie dal telefono le immagini che non si usano più */
  async function pulisciImmagini(usate) { const c = await copie(); if (!c) return; const ok = new Set(usate.map(chiaveImg));
    for (const k of await c.keys()) if (!ok.has(k.url)) await c.delete(k) }
  /* allegati della Salute: ogni file è cifrato sul telefono con una chiave casuale sua (AES-256-GCM) prima di partire.
     Nel repository privato resta solo un codice, senza nome; la chiave sta in casa.json, che è cifrato con la password della casa. */
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) };
  const deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function caricaAllegato(dati) {
    const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, dati));
    const u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12);
    const p = 'salute/' + [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    const body = JSON.stringify({ message: 'La Casita: allegato', content: b64(u), branch: 'main' });
    for (let t = 0; ; t++) { const r = await api(PRIV, '/contents/' + p, { method: 'PUT', body });
      if (r.ok) return { p, k: b64(k) };
      if (r.status === 409 && t < 3) { await new Promise(f => setTimeout(f, 700 * (t + 1))); continue } /* un altro salvataggio in corso */
      throw errore([401, 403, 404].includes(r.status) ? 'token' : 'errore ' + r.status) }
  }
  async function leggiAllegato(p, k) {
    if (!tok()) throw errore('serve-token');
    const r = await api(PRIV, '/contents/' + p + '?ref=main', { headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github.raw+json' } });
    if (!r.ok) throw errore(r.status === 401 || r.status === 403 ? 'token' : 'rete');
    const u = new Uint8Array(await r.arrayBuffer()), key = await crypto.subtle.importKey('raw', deb64(k), 'AES-GCM', false, ['decrypt']);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12));
  }
  async function eliminaAllegato(p) {
    const cart = await api(PRIV, `/contents/${p.replace(/\/[^/]*$/, '')}?ref=main`); if (!cart.ok) throw errore('rete');
    const f = (await cart.json()).find(x => x.path === p); if (!f) return;
    const r = await api(PRIV, '/contents/' + p, { method: 'DELETE', body: JSON.stringify({ message: 'La Casita: allegato tolto', sha: f.sha, branch: 'main' }) });
    if (!r.ok) throw errore('errore ' + r.status);
  }
  /* posta della Salute: pacchi cifrati per una sola persona (ECDH P-256, HKDF-SHA256, AES-256-GCM).
     Un pacco è: chiave pubblica usa e getta (65 byte), iv (12 byte), testo cifrato. */
  const EC = { name: 'ECDH', namedCurve: 'P-256' };
  async function postaChiave() { const k = await crypto.subtle.generateKey(EC, true, ['deriveBits']), j = await crypto.subtle.exportKey('jwk', k.privateKey); return { x: j.x, y: j.y, d: j.d } }
  async function postaLeggi(chi, k) { const u64 = s => deb64(s.replace(/-/g, '+').replace(/_/g, '/')), pub = new Uint8Array(65); pub[0] = 4; pub.set(u64(k.x), 1); pub.set(u64(k.y), 33);
    const r = await api(PRIV, '/contents/salute/posta?ref=main'); if (!r.ok && r.status !== 404) throw errore('rete');
    const L = r.ok ? await r.json() : [], nome = `salute/posta/${chi}.pub`, f = L.find(x => x.path === nome);
    let uguale = false; if (f) { const q = await api(PRIV, '/contents/' + nome + '?ref=main'); if (!q.ok) throw errore('rete'); uguale = ((await q.json()).content || '').replace(/\s/g, '') === b64(pub) }
    if (!uguale) { const body = { message: 'La Casita: posta', content: b64(pub), branch: 'main' }; if (f) body.sha = f.sha; await api(PRIV, '/contents/' + nome, { method: 'PUT', body: JSON.stringify(body) }) }
    const priv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.x, y: k.y, d: k.d }, EC, false, ['deriveBits']), out = [];
    for (const x of L.filter(x => x.path.startsWith(`salute/posta/${chi}-`)).slice(0, 20)) try {
      const q = await api(PRIV, '/contents/' + x.path + '?ref=main', { headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github.raw+json' } }); if (!q.ok) continue;
      const u = new Uint8Array(await q.arrayBuffer()), e = await crypto.subtle.importKey('raw', u.slice(0, 65), EC, false, []), z = await crypto.subtle.deriveBits({ name: 'ECDH', public: e }, priv, 256);
      const a = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: u.slice(0, 65), info: new TextEncoder().encode('casita-salute') }, await crypto.subtle.importKey('raw', z, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      out.push({ p: x.path, j: JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(65, 77) }, a, u.slice(77)))) }) } catch (e) {} /* chiave vecchia o file rovinato: si salta */
    return out }
  return { postaChiave, postaLeggi, leggi, scrivi, immagine, pulisciImmagini, caricaAllegato, leggiAllegato, eliminaAllegato, PRIV, pub, tok };
})();

/* Cifratura comune: AES-256-GCM, chiave da PBKDF2-SHA256. Le copie nuove usano 600.000 iterazioni ("it"). */
window.CIFRA = (() => {
  const IT = 600000;
  const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const enB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) };
  async function chiave(pw, salt, it) { const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }
  async function decifra(w, pw) { const k = await chiave(pw, deB64(w.salt), w.it || 200000);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(w.iv) }, k, deB64(w.ct)))) }
  async function cifra(o, pw) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await chiave(pw, salt, IT);
    return { v: 1, it: IT, salt: enB64(salt), iv: enB64(iv), ct: enB64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o))))) } }
  return { decifra, cifra, IT };
})();
