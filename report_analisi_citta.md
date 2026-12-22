# Città Radiale: analisi di proporzioni e distanze

Cifre da `python3 tools/analisi_citta.py` sul censimento (1.944 edifici, 12.296 villette, 77.005 abitanti, 53.340 posti di lavoro, 3.906 posti liberi).
I valori "attesi" sono ordini di grandezza medi per una città italiana di circa 77.000 abitanti, da conoscenza generale e non da una fonte
precisa: servono a vedere gli squilibri grossi, non a giudicare le differenze di pochi punti. Le distanze sono in linea d'aria, dal centro
del lotto o dell'edificio; 800 m sono circa 10 minuti a piedi.

## 1. Verdetto

La città funziona come rete (autobus, ospedale, bar sono quasi sempre vicini) ma è **sbilanciata nella composizione dei posti di lavoro e nei
servizi di quartiere**:

1. Il **terziario e il settore pubblico** pesano troppo: uffici 27%, istruzione 19%, amministrazione 11%, sanità 10%. Insieme sono il 66% dei posti.
2. **Industria** pesa troppo poco (11%, atteso 18–25%); **commercio e ristorazione** sono saliti al 15% e restano sotto il 18–22% atteso.
3. **47% degli abitanti** (36.000) vive in 9 quartieri con meno di 15 posti di lavoro ogni 100 abitanti e quasi nessun servizio proprio.
4. Le **farmacie** (10) sono molto meno di quante servirebbero. Nidi e scuole coprono ogni quartiere (99% dei residenti entro 800 m); bar, ristoranti e negozi sono diffusi.
5. Qualche **fabbrica e un depuratore** sono a meno di 300 m da case; Parco del Lago ha 1.249 addetti con un locale a 549 m.

## 2. Posti di lavoro per settore

| Settore | Addetti | Quota | Imprese | Atteso | Giudizio |
|---|---:|---:|---:|---|---|
| Terziario avanzato (uffici, professioni, finanza, IT) | 14.519 | 27,2% | 1.008 | 15–20% | alto, quasi il doppio |
| Istruzione e ricerca | 10.018 | 18,8% | 160 | 7–12% | alto |
| Amministrazione e servizi pubblici | 5.571 | 10,4% | 168 | 5–8% | alto (comprende aeroporto, fiere, culto) |
| Industria e artigianato | 5.660 | 10,6% | 283 | 18–25% | basso |
| Commercio e ristorazione | 7.714 | 14,5% | 1.153 | 18–22% | un po' basso |
| Sanità | 5.250 | 9,8% | 139 | 7–10% | al limite, per un ospedale che serve più della città |
| Logistica e trasporti | 2.413 | 4,5% | 133 | 5–7% | in linea |
| Alberghi e ricettivo | 1.053 | 2,0% | 37 | 2–4% | in linea |
| Agricoltura | 545 | 1,0% | 241 | 1–3% | in linea (tante aziende piccole) |
| Manutenzione spazi aperti | 320 | 0,6% | — | — | — |
| Energia e impianti | 277 | 0,5% | 21 | 1–2% | basso |

**Perché alcuni settori sono grossi.**
- **Istruzione:** il campus universitario da solo ha 2.555 addetti e le facoltà altri 895. Nidi e scuole sono 75 edifici, di cui 50 con addetti realistici (nido 12,
  infanzia 20, primaria 40, media 50, liceo 90). Tra le scuole esistenti, due valori sono fuori scala: Scuola primaria PL-006 (760) e Scuola media LC-054 (708), per una
  stima basata sull'area (m² per addetto) e non sul numero di studenti. Una scuola primaria reale ha 40–100 addetti. Limitare le scuole esistenti a 150 addetti ne toglierebbe circa 2.060.
- **Sanità:** il complesso di San Luca ha 3.345 addetti (ospedale 1.131, day hospital 812, neurologia 415, pronto soccorso 355...), un ospedale grande
  per 77.000 abitanti. Va bene se serve un'area più vasta.
- **Terziario:** anche con notai e studi legali a 10 ciascuno, gli uffici restano 14.519 addetti. 125 rami diversi, i più grossi
  software gestionale (527), ricerca e sviluppo (505), assicurazioni auto (441), revisione (432), commercialisti (353).
- **Industria:** è bassa anche per il dimezzamento dei posti di lavoro delle fabbriche (5.708 addetti oggi). Il commercio ha 1.155 imprese, da farmacie e supermercati a negozi di quasi 50 tipi diversi.

**Rapporto lavoro/residenti:** 0,69 posti per abitante. Con il 40% di occupati tra i residenti (circa 31.000), la città importa circa 22.000 pendolari: plausibile
per una città con un centro direzionale, ma è una cifra alta.

## 3. Servizi per abitante

| Servizio | Numero | Ogni 10.000 ab. | Atteso per 77.000 ab. | Giudizio |
|---|---:|---:|---|---|
| Bar, ristoranti, pizzerie, gelaterie | 398 | 52 | 250–400 | in linea |
| Scuole dell'infanzia e primarie | 41 | 5,3 | 25–35 | in linea |
| Asili nido | 16 | 2,1 | 8–10 | in linea |
| Farmacie | 10 | 1,3 | 20–25 | basso |
| Uffici postali | 3 | 0,4 | 12–17 | basso |
| Filiali bancarie | 8 | 1,0 | 20–25 | basso |
| Biblioteche | 2 | 0,3 | 8–10 | basso |
| Chiese e luoghi di culto | 20 | 2,6 | 40–50 | basso |
| Supermercati, discount e minimarket | 46 | 6,0 | 25–40 | in linea |
| Palestre e impianti sportivi | 22 | 2,9 | — | ok |
| Ospedali e pronto soccorso | 2 e 2 | — | 1 ospedale | ok |
| Verde pubblico | 55,8 ha | 7,2 m² per abitante | almeno 9 (standard italiano) | basso |

**258 locali di ristoro (bar, ristoranti, mense) per 53.340 addetti, circa 205 addetti per locale**: ancora alto rispetto ai 40–60 posti di un locale medio, ma nella
fascia in cui anche i dintorni degli uffici bastano per pranzare in due turni.

## 4. Distanze dalle case ai servizi (peso: abitanti)

| Servizio più vicino | Mediana | 90° percentile | Entro 400 m | Entro 800 m | Entro 1,5 km |
|---|---:|---:|---:|---:|---:|
| Bar o ristorante | 124 m | 349 m | 96% | 100% | 100% |
| Supermercato o alimentari | 272 m | 614 m | 65% | 99% | 100% |
| Farmacia | 635 m | 1.168 m | 24% | 65% | 97% |
| Scuola primaria o infanzia | 327 m | 658 m | 65% | 98% | 100% |
| Medico (poliambulatorio, casa della salute, ospedale) | 724 m | 2.579 m | 17% | 54% | 69% |
| Parco o giardino | 601 m | 1.323 m | 28% | 68% | 98% |
| Fermata dell'autobus | 182 m | 326 m | 95% | 100% | 100% |
| Ospedale | 1.581 m | 2.698 m | 1% | 18% | 48% (64% entro 2 km, 100% entro 4 km) |

Le **fermate**, i **bar** e i **negozi di alimentari** sono ben distribuiti; la **farmacia** è il punto debole (35% dei residenti oltre 800 m).

**Quartieri più lontani da una farmacia** (distanza mediana, metri; tra parentesi la scuola dell'infanzia o primaria più vicina):

| Quartiere | Abitanti | Farmacia | Scuola |
|---|---:|---:|---:|
| Sant'Anna | 557 | 1.566 | 468 |
| I Gelsi | 1.205 | 1.371 | 374 |
| Le Grazie | 3.739 | 1.357 | 382 |
| Gli Ulivi | 1.605 | 1.247 | 411 |
| Santa Lucia | 1.945 | 1.149 | 362 |
| Le Corti | 7.983 | 1.073 | 618 |
| Villanova | 2.096 | 800 | 322 |
| San Rocco | 2.534 | 570 | 173 |

## 5. Quartieri dormitorio

Nove quartieri hanno meno di 15 posti di lavoro ogni 100 abitanti: Le Corti (7.983 ab., 85 posti), Borgo Nuovo (6.322, 38), San Michele (5.123, 677),
Le Magnolie (3.838, 232), Le Grazie (3.739, 518), Gli Olmi (3.641, 126), Villanova (2.096, 18), I Mandorli (1.675, 0), Gli Ulivi (1.605, 0): **36.022 abitanti, il 47%**.
Si spostano tutti, ma l'autobus c'è (mediana 182 m dalla fermata). All'opposto La Cerchia (10.719 posti, 10.111 ab.) e Centro (6.102, 6.347) hanno quasi un posto per abitante.

## 6. Distanze tra attività

**Poli di lavoro** (distanza in km tra i baricentri):

| Da \ A | Stazione | San Luca | Città degli Studi | Aeroporto | Polo Logistico | Zona Ind. Sud | Zona Artigianale |
|---|---:|---:|---:|---:|---:|---:|---:|
| Centro (6.102 addetti) | 1,0 | 0,8 | 1,2 | 2,0 | 1,5 | 3,6 | 3,5 |
| La Cerchia (10.719 addetti) | 1,2 | 1,0 | 1,4 | 2,1 | 1,7 | 3,7 | 3,4 |
| Zona Industriale Sud (1.822 addetti) | 3,0 | 2,9 | 2,4 | 1,7 | 3,1 | — | 2,3 |

Il cuore (Centro, La Cerchia, Stazione, San Luca, Città degli Studi) sta in un cerchio di 1,5 km. Zona Industriale Sud e Zona Artigianale sono a 3,5 km: i
loro addetti arrivano solo con l'autobus (la fermata più vicina è a 28 e 313 m). Il baricentro dei posti di lavoro è a (2.089, 1.498); i residenti stanno a una
mediana di 1,9 km, il 15% a più di 3 km.

**Pranzo.** Distanza dal locale più vicino (bar, ristorante, mensa): 87% degli addetti entro 300 m, 97% entro 600 m, 1% oltre 1 km. L'eccezione è
Parco del Lago (1.249 addetti, mediana 549 m, 4% entro 300 m); Le Grazie (597 addetti) ha il 37% entro 300 m e tutti entro 600 m.

**Fabbriche e impianti vicino alle case** (distanza dal lotto abitato più vicino):

| Edificio | Quartiere | Lotto abitato | Distanza |
|---|---|---|---:|
| Laboratori artigiani | La Cerchia | lotto 73 (112 ab.) | 65 m |
| Laboratori artigiani | Parco del Lago | lotto 659 (32 ab.) | 73 m |
| Fabbrica verticale | La Cerchia | lotto 59 (128 ab.) | 94 m |
| Biscottificio | Zona Industriale Sud | lotto 910 Riva dei Salici (25 ab.) | 148 m |
| Carpenteria metallica | Le Officine | lotto 58 La Cerchia (160 ab.) | 176 m |
| Distribuzione alimentari per la ristorazione | Polo Logistico | lotto 203 Le Corti (1.191 ab.) | 187 m |
| Depuratore | Golena del Fiume | lotto 602 (131 ab.) | 193 m |
| Stampaggio lamiere | Le Officine | lotto 58 La Cerchia (160 ab.) | 231 m |
| Pannelli in legno | Zona Industriale Sud | lotto 535 Gli Ulivi (178 ab.) | 278 m |

In totale **19 edifici industriali o di impianto a meno di 400 m** da un lotto abitato. Nel lotto 602 stanno anche l'acquacoltura e la pescheria nuove, a 193 m dal depuratore;
il lotto 785 (Golena) è a 800 m dal depuratore.

## 7. Proposte (in attesa di OK, niente di questo è stato applicato)

**A. Farmacie.** 5 nuove nei lotti 578 (Belvedere, serve 8.000 residenti oggi senza farmacia entro 800 m), 381 (Santa Lucia), 538 (Gli Ulivi), 801 (Campagna Est) e 459 (Le Grazie).

**B. Riequilibrare i settori** (da scegliere):
1. **Limitare le scuole fuori scala** (PL-006, LC-054, GR-008, SE-019 e simili) a un massimo di 150 addetti: istruzione da 10.018 a circa 7.950; il campus non cambia.
2. **Terziario:** ridurre del 25% gli addetti delle imprese più grandi (circa −3.600), per portarlo intorno al 22% dei posti.
3. **Fabbriche al 75% degli addetti originali** invece del 50%, che oggi le lascia sotto la proporzione: circa +2.850. Questo contraddice in parte il dimezzamento, quindi vale solo se vuoi più equilibrio.

**C. Distanze con le abitazioni.**
1. Spostare acquacoltura e pescheria dal lotto 602 al lotto 785 (Golena), a 800 m dal depuratore.
2. Una fascia verde di 150–200 m attorno al depuratore (lotto 602, 131 abitanti a 193 m).
3. Per la logistica alimentare del Polo Logistico (lotto 203, Le Corti): confermare che i camion usino solo la strada di servizio.
4. Per Carpenteria metallica e Stampaggio lamiere di Le Officine (lotto 58, 160 abitanti a 176 m): accettare oppure spostarle in Zona Artigianale.

**D. Parco del Lago.** Altri locali accanto a PL-006: oggi il più vicino è a 549 m.

**E. Verde.** Per arrivare ai 9 m² per abitante servono circa 14 ettari di verde pubblico in più.

## 8. Limiti dell'analisi

- I valori attesi sono stime a occhio; le conclusioni si leggono per ordine di grandezza.
- Le distanze sono in linea d'aria: la distanza a piedi è maggiore, fino al 30%.
- Gli edifici senza contorno sulla mappa (palazzi residenziali, villette, i 13 locali e le 15 aziende agricole nuove) sono misurati dal centro del loro lotto.
- Gli addetti sono stime dall'area degli edifici (m² per addetto), non da dati reali: per le scuole e per i grandi contorni (CS-062) la stima è poco affidabile.
- Gli utenti (studenti, pazienti, clienti) non ci sono: la capienza di bar, scuole e ospedali si giudica dagli addetti.
