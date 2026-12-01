# OncoPlatform

Sito statico mobile-first per la revisione sistematica dell'evidenza in oncologia molecolare.
Ogni meccanismo segue 6 passi in ordine: stato normale e alterazione, catena causale, ridondanze, storia dei tentativi, finestra terapeutica, buchi residui (più specifica dei parametri del modello).

Dati in `data/mechanisms.json`. Ogni affermazione ha una fonte (PubMed o registro trial) con `verificata: true` solo se controllata in sessione; altrimenti compare "fonte non reperita". Nessuna simulazione, nessuna indicazione terapeutica per singoli pazienti.

Anteprima locale: `python3 -m http.server` nella radice.

## Sito online

Indirizzo pubblico (GitHub Pages, dopo l'attivazione in Settings → Pages, ramo `main`, cartella `/ (root)`):
https://rupi7800-blip.github.io/OncoPlatform/

## App installabile (PWA)

Il sito si può installare come app (Android, computer, iPhone/iPad con "Aggiungi a Home") e, dopo la prima visita, le schede si aprono anche senza connessione. File: `manifest.webmanifest`, `sw.js` (service worker), `pwa.js` (registrazione e pulsante "Installa app"), icone `icon-*.png`, `icon-maskable-*.png`, `apple-touch-icon.png`, `favicon-32.png`. I dati delle schede (`data/mechanisms.json`) si scaricano dalla rete quando disponibile, altrimenti si usa l'ultima copia salvata. Quando cambiano `index.html`, `app.js`, `style.css` o `pwa.js`, aumentare `VERSIONE` in `sw.js` per forzare l'aggiornamento della copia salvata. I preferiti restano nel browser (`localStorage`), separati dalla cache dell'app.
