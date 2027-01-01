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

La parte Salute (referti, valori, controlli) è in `salute.js`. Gli allegati stanno in `salute/` nel repository **privato** `Casita`, ognuno cifrato con una chiave sua: qui non vanno mai messi, nemmeno come esempio.

Lo storico degli allenamenti della scheda Sport è in `allenamenti.js`: legge il JSON esportato dall'app Health Auto Export sull'iPhone. Gli allenamenti stanno in `casa.json`, cifrati, nel repository **privato** `Casita`.

Ogni nuovo progetto (per esempio il budget di casa) va in una cartella sua.
