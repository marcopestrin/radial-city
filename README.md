# Città Radiale — mappa interattiva (React + SVG)

La mappa 7 × 7 km di Città Radiale come applicazione React scritta in TypeScript.
Tutto quello che si vede sulla mappa è SVG generato da componenti React; i dati stanno in file JSON leggibili.

## Avvio

Serve Node.js 18 o più recente.

```bash
npm install
npm run dev        # server di sviluppo su http://localhost:5173
npm run build      # controllo dei tipi + versione da pubblicare in dist/
npm run preview    # prova la versione di dist/ su http://localhost:4173
```

La cartella `dist/` si può copiare su qualsiasi server web statico (anche in una sottocartella).
Aprire `dist/index.html` con un doppio clic non funziona: il browser blocca il caricamento dei dati JSON dai file locali.
Il codice prodotto da `npm run build` non è minimizzato.

## Cosa fa

- Satellite con zoom e spostamento: rotella, trascinamento, pizzico a due dita, doppio clic, tasti `+` `-` `0`.
- Livelli da accendere e spegnere: satellite, colori dei quartieri, nomi dei quartieri, nomi delle vie, contorni e numeri dei lotti.
- Passando il mouse su un edificio con una funzione compare il suo nome. Cliccandolo lo si ritrova nell'elenco a sinistra.
- Elenco a sinistra: quartieri in ordine alfabetico, poi lotti, poi edifici. Per ogni quartiere e ogni lotto ci sono gli abitanti.
  - Passando il mouse su un quartiere o un lotto, la sua area si illumina sulla mappa.
  - Cliccando un edificio, la mappa ci vola sopra.
- Ricerca per nome di edificio, numero di lotto o nome di quartiere.
- "Etichette delle attività sulla mappa": scrive su ogni edificio la sua funzione. Ogni scritta compare quando è abbastanza grande da leggersi.
- Le scelte dei livelli e lo stato della legenda si ricordano tra una visita e l'altra (memoria locale del browser).
- "Statistiche della città" (in cima alla legenda) apre un riquadro a schede: panoramica, lavoro e imprese, commercio, quartieri (tabella ordinabile; passando su una riga il quartiere si illumina sulla mappa), servizi e distanze, edilizia e territorio, mobilità. Le cifre sono in `public/data/statistiche.json`, prodotto da `tools/statistiche.py`.

## Struttura

```
public/
  data/                 dati della mappa (JSON)
    world.json            estensione della mappa, riquadri del satellite, soglie di zoom
    quarters.json         quartieri: contorno, colore, posizione del nome, abitanti
    lots.json             lotti: contorno, numero, abitanti, edifici residenziali
    streets.json          nomi delle vie: testo e breve percorso lungo cui è scritto
    places.json           edifici con una funzione e luoghi: forma, categoria, lotto, quartiere, posizione dell'etichetta
    categories.json       le 6 categorie di funzione con il loro colore
  tiles/                il satellite in 29 riquadri JPEG: 16 da 1 500 × 1 500 m (sat_R_C) e 13 da 1 000 × 1 000 m
                        per le fasce aggiunte a sud (sat_s_0…6) e a est (sat_e_0…5)

src/
  main.tsx              punto di ingresso
  App.tsx               stato condiviso: dati, livelli, selezione, tooltip, zoom
  types.ts              tipi TypeScript dei dati (stessa forma dei JSON)
  data/loadMapData.ts   carica i JSON e prepara le tabelle di ricerca
  hooks/useViewport.ts  zoom, spostamento, pizzico, animazione "vola fino a"
  lib/
    directory.ts        costruzione e filtro dell'elenco quartieri > lotti > edifici
    format.ts           numeri e testi in italiano
    storage.ts          lettura e scrittura sicure della memoria locale
  components/
    MapView.tsx         l'<svg> della mappa e l'ordine dei livelli
    layers/             un componente per livello (satellite, quartieri, lotti, vie, luoghi, etichette...)
    sidebar/            legenda: livelli, interruttore delle etichette, elenco con ricerca
    Tooltip.tsx, ZoomControls.tsx, ScaleBar.tsx
  styles/app.css        stile (con tema scuro automatico)

tools/
  export_react.py       lo script che ha prodotto public/data e public/tiles dal generatore della città
  centro.py             il Centro: 40 edifici da 4 a 15 piani, la destinazione d'uso di ogni piano, forme e numeri
  cerchia.py            La Cerchia: 100 edifici della foto, piani, imprese e posti liberi
  cerchia_tetti.json    i tetti di La Cerchia nella foto, con lotto e piani (dall'ombra)
  strade.py             gli edifici sul fronte di Viale Roma, Corso Nazionale e Corso Garibaldi, censiti com'è oggi
  censimento.py         il censimento di tutta la mappa (public/data/censimento.json e censimento_villette.json)
  mappa_completa.py     i luoghi, i palazzi e le villette fuori da Centro, La Cerchia e dalle tre strade (lo usa censimento.py)
  censimento_xlsx.py    i fogli Excel e CSV del censimento (censimento_piani.xlsx, censimento_villette.xlsx)
  foto.py               il satellite come terreno: dove c'è prato libero e dove sono i tetti (lo usa perimetri.py)
  perimetri.py          un perimetro sulla mappa per ogni attività e il contorno dei nuovi edifici (public/data/perimetri.json; lo usa censimento.py);
                        nel lotto 294 i capannoni sono divisi in un corpo per azienda (tools/divisioni.json)
  siti.py               dove vanno i nuovi edifici, con parcheggio, accesso, vialetto, giardino o aia (tools/siti.json; lo usa perimetri.py)
  tessiture.py          i pezzi di foto vera per parcheggi, asfalto, pavimenti, ghiaia, prati, siepi e campetti (lo usa disegna_satellite.py)
  diversifica.py        rami e nomi specifici delle imprese, bar, cliniche, aziende agricole, capannoni divisi (lo usa censimento.py)
  analisi_citta.py      proporzioni per settore, servizi per abitante e distanze (stampa le cifre del report)
  statistiche.py        le cifre del riquadro "Statistiche della città" (public/data/statistiche.json; usa le regole di analisi_citta.py)
  disegna_satellite.py  disegna nel satellite gli edifici che la foto di base non ha (e tutto il Centro); alla fine rifà le anteprime
  anteprime_satellite.py le anteprime del satellite a 1/4 della risoluzione (public/tiles/anteprima/*.webp, 1,2 MB in tutto)
  disegna_centro.py     il disegno del Centro, inventato: terreno, ombre ed edifici (facciate, tetti, impianti, corti)
```

## Il Centro

Il Centro ha 40 edifici da 4 a 15 piani. Ogni piano ha una sola destinazione d'uso: case, uffici, sportelli pubblici, negozi, alberghi, musei e così via.
Il programma, cioè cosa c'è in ogni edificio piano per piano, è in `tools/centro.py`, insieme ai coefficienti usati per calcolare abitanti e posti di lavoro.
Gli edifici sono isolati a filo del marciapiede che seguono la forma del lotto, come nei centri delle città: una manica di 12 m lungo le strade attorno a una corte, divisa in più corpi accostati di altezze, facciate e tetti diversi.
Ci sono anche blocchi pieni e 7 torri su un podio.
Il disegno nel satellite è inventato da zero da `tools/disegna_centro.py`, senza pezzi della foto, sullo stile delle viste aeree dei centri delle grandi città:
- tetti piani chiari o scuri, con macchine, torri di raffreddamento, condotti e vani scala;
- facciate a griglia di finestre in pietra o vetro scuro;
- ombre lunghe, anche sulle strade e sui tetti più bassi.
Si vedono il tetto e le facciate rivolte a sud, perché la foto di base è presa un po' da sud.
Gli uffici in affitto (torri e palazzi per uffici) sono divisi in aziende: Azienda 1, Azienda 2…, ognuna con il ramo, i dipendenti e i piani.
## La Cerchia

La Cerchia resta com'è nella foto satellitare: i suoi 100 edifici censiti (`tools/cerchia.py`) sono gli edifici della foto.
I tetti della foto sono in `tools/cerchia_tetti.json`, con il loro lotto e i piani, ricavati dalla lunghezza della loro ombra: 4 piani più uno ogni 2 m d'ombra, da 4 a 15.
Ogni edificio censito è un gruppo di tetti vicini del suo lotto e ha tanti piani quanti il suo tetto più alto. I piani del programma si ridistribuiscono su quell'altezza.
Il Duomo resta com'è; parchi e stazione degli autobus sono spazi aperti e strutture.
Le imprese mantengono il nome e occupano i piani in ordine; quello che avanza resta libero: posti liberi su un piano, o un piano intero ("Spazio libero").

## Viale Roma, Corso Nazionale e Corso Garibaldi

Il censimento comprende anche gli edifici sul fronte delle tre strade, fuori da Centro e La Cerchia (`tools/strade.py`), e ogni altro luogo della mappa: silos, stalle, serre, capannoni, fabbriche, supermercati, scalo merci, uffici e così via (`tools/mappa_completa.py`), ognuno con i suoi abitanti o i suoi addetti. Parchi, piazze, campi e piste sono tra gli spazi aperti. Le villette sono in un file a parte, `censimento_villette.json`.
Restano come sono sulla mappa e nel satellite.
- Edifici con una funzione: quelli entro 45 m dalla strada. Piani e posti di lavoro vengono dalla stima per tipo di edificio (`tools/lavoratori.py`), con un'impresa sola: quella del luogo. Gli uffici in affitto si dividono in aziende.
- Palazzi residenziali e villette: quelli dei lotti sul fronte, in proporzione alla parte del lotto vicina alla strada. Sulla mappa non hanno un contorno.

Nella legenda la sezione "Censimento" ha una scheda per Centro, La Cerchia e ciascuna strada. Cliccando un edificio sulla mappa si aprono, oltre all'elenco degli edifici, la sua scheda e la sua riga nel censimento.

Dopo una modifica al programma si rilanciano, in quest'ordine:

```bash
python3 tools/centro.py --prova      # solo per controllare misure e numeri, non scrive nulla
python3 tools/centro.py              # contorni in places.json, abitanti in lots.json e quarters.json
python3 tools/cerchia.py             # lo stesso per La Cerchia
SENZA_NUOVI=1 USCITA=backup/base python3 tools/disegna_satellite.py   # prima: il satellite senza i nuovi edifici (backup/base), che perimetri.py guarda
python3 tools/censimento.py          # public/data/censimento.json e censimento_villette.json
python3 tools/censimento_xlsx.py     # fogli Excel e CSV
python3 tools/disegna_satellite.py    # sul satellite i nuovi edifici (perimetri.json), i loro insediamenti (siti.json) e i capannoni divisi (divisioni.json)
python3 tools/analisi_citta.py       # proporzioni e distanze (report_analisi_citta.md)
python3 tools/statistiche.py         # public/data/statistiche.json per il riquadro delle statistiche
python3 tools/disegna_satellite.py   # le immagini del satellite (servono numpy, Pillow e shapely)
```

## Coordinate

I dati sono in **metri**. x cresce verso est e y verso sud, come sullo schermo, quindi i percorsi SVG si usano così come sono.
La mappa va da x = −1000 a 6000 e da y = −1500 a 5500 (in origine era 6 × 6 km, fino a x = 5000 e y = 4500: le fasce di 1 km a sud e a est sono state aggiunte dopo).
In `MapView` un solo gruppo `<g transform="...">` converte i metri in pixel. Lo zoom (`scale`) sono i pixel per metro: per esempio 0,5 vuol dire mezzo pixel per ogni metro.

## Prestazioni

- Il satellite si apre con le anteprime leggere (`public/tiles/anteprima/`). L'immagine piena di un riquadro si scarica solo quando lo si guarda da vicino, cioè quando l'anteprima sarebbe sfocata (`SatelliteLayer.tsx`).
- `public/_headers` dice a Cloudflare Pages quanto tenere in cache JavaScript, satellite e dati.

- I livelli sono componenti `memo`: durante lo spostamento React aggiorna solo la trasformazione del gruppo principale, non le migliaia di forme.
- Le etichette delle attività sono raggruppate per soglia di zoom (`ActivityLabelLayer`): ingrandendo si aggiungono gruppi interi invece di ricalcolare ogni scritta.
- L'elenco disegna solo i quartieri e i lotti aperti.
- L'evidenziazione al passaggio del mouse sulla mappa è solo CSS (`.place:hover`).

## Aggiornare i dati

`tools/export_react.py` va eseguito nella cartella del generatore della città (non inclusa in questo progetto):

```bash
python3 export_react.py percorso/del/progetto/public
```

Riscrive i JSON e i riquadri del satellite. L'app non va modificata, basta ricaricare la pagina.
Attenzione: lo script conosce solo la mappa 6 × 6 km originale. Rieseguirlo cancella i ritocchi al satellite e ai dati, comprese le fasce aggiunte a sud e a est e il quartiere Le Magnolie.
