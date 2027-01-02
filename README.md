# Home

La casa virtuale di Peppe e Jessica, con dentro i progetti di casa.

| Cartella | Cosa c'è | Indirizzo |
|---|---|---|
| `/` | La Casita: le stanze di Peppe e Jessica e Mariposa, il salotto in comune | https://montenegrogiuseppe15-art.github.io/Home/ |
| `progetto-casa/` | Progetto Casita, il cantiere della villa: mappa della casa con i render, budget, fasi, pagamenti, documenti, arredo | https://montenegrogiuseppe15-art.github.io/Home/progetto-casa/ |
| `portafoglio/` | Il portafoglio titoli di Peppe (dati cifrati, aggiornati ogni 6 ore) | https://montenegrogiuseppe15-art.github.io/Home/portafoglio/ |

I dati non stanno qui: sono cifrati nel repository **privato** `Casita`, e l'app li legge con il token GitHub salvato sul telefono (che deve vedere sia Home sia Casita). Qui restano solo l'app e i file "spostato".

La mappa, i render e le stime per zona stanno in `mappa/` nel repository **privato** `Casita`: qui non vanno mai messi, perché questo repository e il sito sono pubblici.

Lo stile è uno solo per tutte le pagine: colori, tessere, barra in basso e sfondo stanno in `stile.css`, le icone in `icone.js`. Una tessera è scura a riposo e bianca quando c'è qualcosa da fare.

La parte Salute (referti, valori per area, controlli per zona) è in `salute.js`. I referti letti da Claude arrivano nella "posta" (`salute/posta/` in `Casita`): pacchi cifrati che si aprono solo con la chiave privata della persona, salvata in casa.json. Gli allegati stanno in `salute/` nel repository **privato** `Casita`, ognuno cifrato con una chiave sua: qui non vanno mai messi, nemmeno come esempio.

Le ricette: `ricette.js` riconosce una ricetta scritta o incollata come testo libero. Quelle preparate da Claude arrivano in `ricette/posta.json` nel repository **privato** `Casita` (in chiaro, `{"ricette":[{"id":"…","t":…}]}`): l'app le aggiunge da sola una volta sola.

Ogni nuovo progetto (per esempio il budget di casa) va in una cartella sua.
