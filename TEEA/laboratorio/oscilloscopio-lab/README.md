# Banco di misura – oscilloscopio, alimentatore e generatore di funzioni

Web app didattica in HTML, CSS e JavaScript puro. Sul banco ci sono un oscilloscopio a due canali
(in alto), un alimentatore e un generatore di funzioni (sotto), più un pannello per i collegamenti
(sonde, rete RC, calibratore, uscite dell'alimentatore, disturbo) e la stampa in PDF di schermo e
impostazioni. Di ogni strumento si può scegliere **marca e modello** dal menu «Strumenti sul banco».

Modelli disponibili:

| Strumento     | Modelli                                                        |
|---------------|----------------------------------------------------------------|
| Oscilloscopio | Hameg HM407 (40 MHz, con readout e AUTOSET), LABOS 2020 (20 MHz) |
| Alimentatore  | Hameg HM8040-2 (triplo: 2 × 0…20 V 0,5 A + 5 V 1 A)            |
| Generatore    | Hameg HM8030-5 (50 mHz … 5 MHz), LABOS FG-2 (0,1 Hz … 2 MHz)   |

## Copyright

In fondo alla pagina c'è il piè di pagina con il logo PN e «© 2026 prof. Pasquale Naclerio»; lo
stesso piè di pagina, più piccolo, è in fondo a ogni foglio stampato. Il logo è copiato dentro
`index.html` (colore che segue il tema) e conservato come file in `img/pn.svg`; per cambiare
anno o testo modifica i due blocchi `site-foot` e `print-foot` in fondo a `index.html`.

## Come si avvia

Apri `index.html` con un browser recente (Chrome, Edge, Firefox, Safari). Non serve un server né
una connessione: i file JavaScript sono normali script, quindi la pagina funziona anche con un doppio
clic dal disco. Per pubblicarla basta copiare l'intera cartella sul sito e collegare `index.html`.

## Scrivere i valori da tastiera

Il tasto «⌨ Scrivi i valori» nella barra in alto rende modificabile il numero sotto ogni manopola:
clic, si scrive il valore (vale anche per la frequenza sotto la manopola FREQUENCY dei generatori e
per le tensioni sui display dell'alimentatore; virgola e prefissi ammessi: 2 V, 200 mV, 50µs, 1,5k, −2 div), Invio per
confermare, Esc per annullare. Le manopole a scatti vanno sul valore più vicino della scala, le altre
sono limitate alla loro corsa; un valore non valido diventa rosso. La lettura del testo è in
`Knob.prototype.parseText` (`js/ui/components.js`, parser generico `fmt.parseQty` in `js/format.js`);
per una manopola con una scala particolare si dà l'opzione `parse` (esempi: `ctl.parseRot`,
`ctl.parseHoldoff`, `ctl.parseVar` in `js/ui/controls.js`).

## Struttura delle cartelle

```
oscilloscopio-lab/
├── index.html            barra superiore, strumenti, collegamenti, piè di pagina, guida, stampa
├── img/
│   ├── pn.svg            logo PN (usato nel piè di pagina della pagina e dei fogli stampati)
│   └── pn-ing.svg        variante del logo con «ing.» (conservata, non usata)
├── css/
│   ├── base.css          colori, pagina, barra dei modelli, disposizione, finestre
│   ├── instruments.css   corpo e schermo dei modelli LABOS
│   ├── controls.css      manopole, pulsanti, levette, spie, display (aspetto comune)
│   ├── bench.css         pannello "Collegamenti sul banco"
│   ├── print.css         foglio A4 stampato
│   └── modelli/
│       └── hameg.css     aspetto dei pannelli Hameg
├── modelli/              UN FILE PER OGNI MODELLO DI STRUMENTO
│   ├── oscilloscopi/     hameg-hm407.js, labos-2020.js
│   ├── generatori/       hameg-hm8030-5.js, labos-fg2.js
│   └── alimentatori/     hameg-hm8040-2.js
└── js/
    ├── config.js         costanti comuni (reticolo, sonde, trigger, sintesi, punti del banco)
    ├── format.js         numeri all'italiana (virgola, prefissi µ m k M)
    ├── state.js          configurazione iniziale (Lab.defaults) e lettura dei file salvati
    ├── models.js         registro dei modelli
    ├── core/
    │   ├── fft.js        trasformata di Fourier
    │   ├── filters.js    risposte in frequenza: passa-basso, passa-alto, sonda ×10…
    │   ├── synth.js      forme d'onda: armoniche → filtri → segnale nel tempo
    │   ├── generator.js  grandezze del generatore (frequenza, ampiezza, offset)
    │   ├── psu.js        tensioni e correnti dell'alimentatore
    │   └── engine.js     canali, trigger, base dei tempi (AUTO, NORM, SINGLE, ALT, CHOP…)
    ├── render/
    │   └── crt.js        schermo, persistenza del fosforo, scritte del readout, immagine per la stampa
    ├── ui/
    │   ├── components.js manopola, pulsante, levetta, spia, display: componenti riusabili
    │   ├── controls.js   funzioni comuni ai pannelli dei modelli
    │   ├── bench.js      pannello dei collegamenti e schema RC
    │   └── print.js      testo delle tabelle e composizione del PDF
    └── main.js           avvio, cambio di modello, ciclo di animazione, salva/apri configurazione
```

## Come è fatto un modello

Ogni file in `modelli/` registra un modello con `Lab.models.add(tipo, { … })`, dove `tipo` è
`'scope'`, `'gen'` o `'psu'`. Dentro ci sono:

- `id` e `nome`: identificativo (salvato nei file di configurazione) e nome nel menu;
- `specs`: le caratteristiche usate dalla simulazione. Oscilloscopio: elenco dei VOLTS/DIV e dei
  TIME/DIV, banda, frequenza di CHOP, capacità d'ingresso, calibratore. Generatore: gamme, corsa
  della manopola, cifre del display, ampiezza e offset massimi, banda. Alimentatore: tensione e
  corrente massime, uscita fissa, ripple;
- `html`: il pannello frontale. Ogni comando ha un segnaposto `<div data-m="nome"></div>`;
- `build(root)`: crea i comandi nei segnaposto (manopole, tasti, spie) collegandoli allo stato, e
  restituisce `{ refresh(), tick(engine) }` per aggiornare spie e display;
- `normalize(state)` (facoltativo): adatta le regolazioni quando si passa a questo modello;
- `readout(state)` (facoltativo, oscilloscopi): le scritte sullo schermo;
- `help`: il testo della guida per questo modello;
- `rack: true` per i moduli accesi dal tasto POWER del telaio (moduli Hameg HM8000).

Lo stato salva grandezze fisiche (volt per divisione, secondi per divisione, frequenza tramite gamma
e manopola): quando si cambia modello le regolazioni restano e le manopole a scatti si portano sul
valore più vicino della scala del nuovo modello.

**Aggiungere un modello.** Copia il file del modello più simile, cambia `id`, `nome`, `specs`, `html`
e i comandi in `build`; aggiungi la riga `<script src="modelli/…">` in fondo a `index.html` e, se
serve, i colori in un nuovo file in `css/modelli/` (collegato nell'`<head>`). Il modello compare da
solo nel menu.

## Modifiche frequenti

**Cambiare la configurazione all'apertura.** In `js/state.js` modifica `Lab.defaults`: ad esempio
`models.scope: 'labos-2020'` per partire con l'altro oscilloscopio, `vmode: 'CH1'` per un solo
canale, `src: ['cal', 'none']` per collegare il CH1 al calibratore. In alternativa prepara il banco,
premi «Salva configurazione» e distribuisci il file `.json`: gli studenti lo aprono con «Apri
configurazione». I file salvati con la versione precedente (versione 1) si aprono ancora.

**Spostare o togliere un comando.** Nel file del modello sposta il segnaposto `data-m="…"` nell'`html`;
per togliere un comando elimina il segnaposto e la riga corrispondente in `build`.

**Aggiungere una forma d'onda.** In `js/core/synth.js`, funzione `ideal()`, aggiungi un `case`; poi
aggiungi il tasto nel file del modello di generatore.

**Aggiungere un circuito sul banco.** (Sarà sostituito dalla finestra dei circuiti.) Scrivi la sua
risposta in frequenza in `js/core/filters.js`, aggiungi una voce a `C.SOURCES` in `js/config.js` e un
`case` in `buildChannel()` di `js/core/engine.js`.

## Hameg HM407: cosa è simulato

Funzionamento analogico completo, readout sullo schermo e AUTOSET. Come sullo strumento vero alcuni
tasti hanno una seconda funzione con la pressione lunga (o Maiusc + clic): CH I e CH II attivano il
VAR della sensibilità, DUAL il modo X-Y, NM/AT il trigger normale, DEL.TRIG./VAR. il VAR della base
dei tempi. I comandi della memoria digitale, i cursori e il prova-componenti sono sul pannello ma non
ancora attivi (un clic mostra un avviso). DEL.POS. per ora regola l'hold-off.

## Come funziona la simulazione

Ogni segnale è calcolato per armoniche: la forma ideale viene scomposta con la FFT, ogni armonica è
moltiplicata per la risposta del circuito che attraversa (uscita del generatore, rete RC, sonda,
accoppiamento AC, banda dell'oscilloscopio) e poi il segnale viene ricomposto. Per questo
sfasamenti, attenuazioni, tempi di salita, sonda non compensata e inclinazione dell'onda quadra in AC
sono il risultato del calcolo. Il tempo simulato scorre come il tempo reale.

Semplificazioni: i segnali sono in regime periodico (niente transitori), la rete RC non è caricata
dalla sonda, il disturbo è rumore bianco a banda limitata, l'alimentatore non ha ancora carichi
(corrente 0 mA).

## Stampa in PDF

Il pulsante «Stampa in PDF» chiede titolo, studente, classe e note, compone un foglio A4 (immagine
dello schermo con il readout e i fattori di scala, tabelle di oscilloscopio, generatore, alimentatore
e collegamenti, con i modelli usati) e apre la stampa del browser: si sceglie «Salva come PDF».

Stile predefinito: **banco disegnato + riepilogo**, su due pagine (`js/ui/print-styles.js`,
`css/print-styles.css`).
- Pagina 1, il banco disegnato: oscilloscopio con lo schermo, alimentatore e generatore stilizzati
  con le manopole nella loro posizione, la rete RC e i cavi colorati dei collegamenti.
- Pagina 2, il riepilogo: schermo con le misure segnate (frecce di Vpp e periodo), schede con i
  valori in grande, calcolo passo per passo e la sezione «Il circuito» (schema, τ, fc, f/fc, valori
  previsti dalla teoria per rapporto VB/VA, sfasamento e ritardo, da confrontare con le misure).
Impaginazione: ogni foglio è un blocco `.ps-sheet` con il piè di pagina in fondo (non un elemento
«fixed», che Safari stampa una sola volta). Safari ignora i margini di `@page` e ne usa di più
larghi: il contenuto di ogni foglio deve restare sotto circa 240 mm. Nei testi stampati evitare
frecce e simboli rari (↗ ↘ ⟷), che il carattere di Safari non ha.
Nella finestra di stampa restano sceglibili anche «Tecnico» (tabelle), «Scheda di misura» e le due
pagine da sole.
Con «Con le soluzioni» le misure e i calcoli sono già compilati; senza, restano le righe da riempire.
