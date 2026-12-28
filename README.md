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
| js/modelli.js | modelli 3D delle caselle |
| js/mappa.js | mappa 3D del paese |
| js/effetti.js | texture ed effetti |
| js/party.js | scritte, stelle e monete delle animazioni |
| js/prato.js | il paesaggio intorno al tabellone |
| js/festa.js | fuochi, onde e colonne di luce |
| js/audio.js | suoni sintetizzati |
| js/statistiche.js | patrimonio e riepilogo finale |
| js/net.js | stanze online |
| js/main.js | menu e interfaccia |
| lib/ | three.js 0.170.0 e PeerJS 1.5.4 (licenza MIT) |

Mappa del paese: © contributori OpenStreetMap (ODbL). Per aggiornarla: openstreetmap.org → Esporta, poi `python3 -I strumenti/converti.py map.osm js/mappa-dati.js`.

Quando pubblichi una modifica a js/ o css/, aumenta il numero `?v=13` in index.html e negli import (tutti uguali), così i telefoni non usano la copia vecchia.
