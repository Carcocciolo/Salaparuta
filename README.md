# Salaparuta

Gioco da tavolo in 3D per il browser. Da 2 a 8 giocatori: da solo contro i bot, o online con un codice stanza.

## Pubblicare su GitHub Pages
1. Carica **il contenuto** di questa cartella nella radice del repository (index.html deve stare in cima).
2. Settings → Pages → Deploy from a branch → main / (root) → Save.

Aprire index.html con un doppio clic non funziona: serve un server (GitHub Pages va bene).

## File
| File | Cosa contiene |
|---|---|
| index.html, css/style.css | pagina e stile |
| js/data.js | vie, prezzi, carte, nomi dei bot, pedina segreta |
| js/engine.js | regole |
| js/bot.js | come giocano i bot |
| js/scene.js | tavolo 3D e telecamera |
| js/pawns.js, js/dice.js | pedine e dadi |
| js/net.js | stanze online |
| js/main.js | menu e interfaccia |
| lib/ | three.js 0.170.0 e PeerJS 1.5.4 (licenza MIT) |


## Mappa geografica

La schermata di gioco usa una mappa interattiva reale di Salaparuta tramite Leaflet e
OpenStreetMap: puoi spostarti, ingrandire e ridurre la mappa. Le caselle e le pedine
sono riportate come marcatori geografici; le proprietà acquistate assumono il colore
del giocatore proprietario.

La cartografia è © OpenStreetMap contributors (ODbL). La mappa richiede una connessione
Internet per caricare le tessere cartografiche. Le coordinate delle vie già verificate
sono mantenute nel file `js/scene.js`; alcune posizioni ereditate dalla versione
precedente sono indicative e possono essere perfezionate.
