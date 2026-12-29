<p align="center">
  <img src="logo.png" alt="Coffee Calc" width="180">
</p>

<h1 align="center">Calcolatore Infusioni Caffè</h1>

<p align="center">
  <a href="https://merlone28.github.io/coffee-calc/"><strong>Apri la web app → merlone28.github.io/coffee-calc</strong></a>
</p>

Web app (PWA) per calcolare dosi, acqua e rapporti di estrazione per sei metodi di infusione: **Hario V60, AeroPress, Kalita 101, Hario Switch, moka e cold brew**.

## Funzionalità

- **Calcolo bidirezionale** del peso del caffè e dell'acqua. Quando cambi rapporto, resta fissa l'ultima quantità inserita. Puoi scegliere anche direttamente **Caffè** o **Acqua**. L'app ricorda la scelta per ciascun metodo.
- **Rapporti specifici** per V60 (1:14–1:17), moka (1:7–1:12), AeroPress (1:6–1:18,5) e cold brew concentrato (1:5–1:10) o pronto da bere (1:12–1:16).
- **Procedura passo-passo** con tempi e quantità ricalcolate in tempo reale: bloom, versate parziali, apertura valvola, diluizione
- **Preset rapidi** per fissare l'acqua in base al numero di tazze, alla caldaia o al volume. Per la moka l'acqua è fissa di default. Con una caldaia da 165 g, passando da 1:10 a 1:8 la dose sale da 16,5 g a 20,6 g e l'acqua resta a 165 g.
- **Link delle ricette** con tostatura e quantità da tenere fissa. Il **timer del cold brew** conserva i dati della preparazione avviata anche se chiudi l'app e cambi ricetta prima di registrarla.
- **Ricerca nel diario** per metodo, ricetta, autore o note, anche senza accenti. Puoi combinare la ricerca con il filtro per metodo. La ricerca copre l'intero diario e lascia invariati i grafici e i backup. Con **Ripeti** puoi ricaricare qualsiasi infusione con un metodo riconosciuto senza duplicare la voce.
- **Profili macinino 1Zpresso** (X-Ultra, X-Pro S, J-Ultra, J-Max S, JX-Pro S, K-Ultra, K-Max, Q2/J): click di partenza e range per ogni metodo in formato giri.numero.click (fasce verificate per X-Ultra), possibilità di salvare il proprio setting per metodo
- **Guida alla macinatura**: come leggere i numeri, taratura dello zero, tabella "nel bicchiere → cosa fare" con i click calcolati sul passo del tuo macinino, consigli per tostatura e freschezza
- **Linee guida sull'acqua** secondo gli standard SCA: TDS, durezza, alcalinità, pH
- **Diario delle infusioni** con voti, note, confronto, statistiche e backup JSON (esporta/importa). Salvato in IndexedDB, senza limite di voci (l'elenco mostra 50 voci alla volta); il vecchio diario in `localStorage` viene migrato automaticamente alla prima apertura. Se il browser non offre IndexedDB si ricade su `localStorage` e l'app avvisa di esportare un backup spesso
- **TDS ed EY**: nel diario puoi annotare il TDS misurato col rifrattometro e il peso della bevanda; l'app calcola la resa di estrazione (EY = TDS × bevanda / caffè) e la confronta con l'intervallo SCA 18–22 % con un consiglio se sei sotto o sopra. Senza il peso stima la bevanda come acqua − 2× caffè
- **Andamento nel tempo**: sezione sotto il diario con voto nel tempo, EY nel tempo (con la fascia target 18–22 %) e voto medio per metodo, filtrabili per periodo (30 giorni, 90 giorni, 12 mesi, tutto) e per metodo, più tre riquadri di sintesi con la variazione rispetto al periodo precedente. Ogni grafico ha un tooltip (anche da tastiera) e una vista a tabella
- **Condivisione tra dispositivi**: il pulsante "Condividi" del diario invia il file di backup dal foglio di condivisione del sistema (AirDrop, WhatsApp, e-mail...), dove il browser lo permette; altrimenti c'è "Esporta". Sull'app installata (Android e desktop Chrome) "Condividi con..." su un file `.json` apre l'app e mostra cosa verrebbe aggiunto o aggiornato, prima di unirlo. L'unione non cancella mai nulla; se la stessa infusione è stata modificata su due dispositivi vince la modifica più recente. Le eliminazioni non si propagano
- **Unità di misura**: di default grammi, ml e °C. Il pulsante in alto apre le impostazioni: peso (g / oz), volume (ml / fl oz) e temperatura (°C / °F) si cambiano una per una, oppure con i preset "Tutto metrico" / "Tutto imperiale". Campi, procedure, timer, diario e immagine condivisa si convertono; ricette, diario salvato e link condivisi restano in grammi e °C. La scelta viene ricordata
- **Funziona offline** e salva le tue impostazioni sul dispositivo
- **Italiano e inglese**: alla prima visita la lingua segue il browser (italiano o inglese, altrimenti inglese); il pulsante IT/EN in alto la cambia e la scelta viene ricordata

## Installazione su smartphone

Apri l'app nel browser, poi:

- **Android (Chrome)**: menu ⋮ → *Aggiungi a schermata Home*
- **iPhone (Safari)**: Condividi → *Aggiungi a Home*

L'app si apre a schermo intero con la propria icona, anche senza connessione.

## Tecnologia

Web app statica senza build step e senza dipendenze esterne (font Chakra Petch e JetBrains Mono inclusi in `fonts/`, licenza OFL), stile visivo "Impeccable" con tema chiaro e scuro, con manifest e service worker per l'installazione e l'uso offline. Nessun dato lascia il dispositivo: le impostazioni sono salvate in `localStorage`, il diario in IndexedDB.

```
index.html          struttura della pagina (carica solo js/main.js)
css/style.css       stili
js/main.js          punto d'ingresso: chiama gli init* nell'ordine e fa il primo render
js/core.js          formattazione, icone SVG
js/data/            metodi (IT/EN) e ricette celebri
js/i18n.js          stringhe IT/EN e helper di traduzione
js/app.js           stato, dosi e rapporti, ripristino ricette, tab, tostatura e freschezza
js/grinder.js       profili macinino e guida alla macinatura
js/render.js        render principale, banner, tema
js/timer.js         timer guidato / manuale / cold brew
js/notify.js        notifiche  ·  js/share.js  link e immagine
js/diary.js         diario, ricerca, ripetizione, confronto, import/export
js/diary-store.js   archivio del diario (IndexedDB con copia in memoria, fallback localStorage)
js/diary-sync.js    backup e unione di due diari (funzioni pure)
js/diary-share.js   condivisione del backup e ricezione da "Condividi con..."
js/extraction.js    TDS ed EY (resa di estrazione)
js/insights.js      andamento nel tempo del diario (calcoli e grafici SVG)
js/units.js         unità metriche/imperiali (conversione dei testi e dei campi)
js/sw-register.js   registrazione del service worker
```

Il codice è in **moduli ES** nativi (`import`/`export`, nessun bundler). I moduli non fanno nulla al caricamento: i listener e le inizializzazioni stanno nelle funzioni `initApp()`, `initGrinder()`, … chiamate da `main.js`, così i riferimenti circolari tra moduli (render ↔ diario ↔ timer) sono sicuri. Poiché i moduli non si caricano da `file://`, serve un server HTTP (`npm start`).

## Sviluppo

```bash
npm start                 # server locale su http://localhost:8000
npm install && npx playwright install chromium
npm test                  # test in Chromium di calcoli, timer, diario, interfaccia e PWA
```

Quando modifichi `index.html` o gli asset, incrementa `CACHE` in `sw.js` (e aggiungi eventuali nuovi file a `ASSETS`): gli utenti vedranno il banner "Nuova versione disponibile".

## Licenza

Uso libero. Buon caffè! ☕
