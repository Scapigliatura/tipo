# Tipo — Documento di progetto

Data: 29 novembre 2026
Autore della richiesta: Raffaele (UX/UI designer)
Stato: approvato dall'utente il 29/11/2026

## 1. Intento

Raffaele deve progettare le **insegne interne di un negozio** (lavoro nuovo, nessuna esperienza pregressa nel campo). Gli serve uno strumento sul proprio iPhone per vedere un testo, in un font scelto, con le lettere **alla loro altezza reale**: se imposta una cap height di 2,5 cm, la "H" sullo schermo deve misurare 2,5 cm con un righello. Così può giudicare la leggibilità a grandezza vera, senza stampare prove.

Strumento personale: gira solo sul suo iPhone 16, non va sull'App Store.

## 2. Obiettivi

1. Mostrare un testo libero, in un font caricato dall'utente, con **cap height esatta in centimetri** sullo schermo dell'iPhone 16.
2. Regolare i parametri tipografici con **ghiere** ispirate alle ghiere fisiche delle fotocamere Fujifilm (riferimento esplicito dell'utente), raccolte in un **drawer** a scomparsa per lasciare all'anteprima quasi tutto lo schermo.
3. Dare un **aiuto alla leggibilità**: per la cap height impostata, da quanti metri il testo si legge (intervallo "comoda" → "limite"), più il **contrasto** tra testo e sfondo.
4. **Importare un'immagine** (es. un rendering dell'insegna) e portarla in scala reale indicando una misura nota.
5. **Salvare** combinazioni e poterle esportare/importare come backup.

## 3. Non obiettivi

- Pubblicazione sull'App Store; supporto ad altri modelli di iPhone o altri dispositivi.
- Modalità "distanza" (simulare come appare il testo da X metri): esplicitamente esclusa dall'utente per ora.
- Confronto affiancato di più font o dimensioni: si vede una configurazione alla volta.
- Insegne esterne di grandi dimensioni (lettere oltre ~12 cm non entrano a schermo; vedi §6.3).
- Sincronizzazione tra dispositivi o account.

## 4. Anti-obiettivi (fallimento anche se "funziona")

- **Misure sbagliate in silenzio.** Se la cap height mostrata non corrisponde a quella reale e l'app non lo segnala, lo strumento è peggio che inutile. Ogni condizione nota che falsa le misure va rilevata e segnalata.
- **Grassetto o corsivo simulati.** Un peso finto generato dal browser falsa la verifica: mai `font-synthesis`.
- **Ridimensionare il testo per farlo stare.** In anteprima la scala è sempre 1:1; se non ci sta, si scorre.
- **Perdere font e combinazioni salvate** senza possibilità di recupero.

## 5. Vincoli

| Vincolo | Dettaglio |
|---|---|
| Dispositivo | Solo iPhone 16: 460 ppi, fattore di scala 3, viewport 393 × 852 punti CSS |
| Piattaforma | Web app aperta da Safari e aggiunta alla schermata Home (modalità standalone) |
| Hosting | GitHub Pages (gratuito; l'utente creerà un account GitHub). Repository pubblico: nessun font o dato personale va nel repository |
| Tecnologia | HTML, CSS, JavaScript puri, **nessun passaggio di build**. Librerie esterne ammesse solo come file inclusi nel repository (niente CDN a runtime, per l'offline) |
| Offline | Dopo il primo caricamento l'app deve funzionare senza rete (service worker) |
| Dati | Tutto sul dispositivo (IndexedDB): font, immagini, combinazioni |
| Feedback aptico | **Non necessario** (decisione dell'utente): le ghiere non vibrano; lo scatto è solo visivo |
| Archiviazione | La web app installata in Home ha una memoria **separata** da Safari: font caricati in una scheda Safari non compaiono nell'app installata. **Eliminare l'icona dalla Home cancella tutti i dati** |
| Lingua interfaccia | Italiano |

## 6. Design funzionale

### 6.1 Calibrazione della misura

- Costante: `PX_PER_CM = 460 / 2.54 / 3 × CORREZIONE ≈ 60,3675` pixel CSS per centimetro, con `CORREZIONE = 1,0` di default. È una costante nel codice, **senza interfaccia** (l'utente non vuole una schermata di calibrazione): serve solo se la verifica col righello (§11) mostra un errore sistematico, nel qual caso il builder la aggiusta una volta.
- Meta viewport `width=device-width, initial-scale=1`, `-webkit-text-size-adjust: 100%`. **Safari ignora `user-scalable=no` / `maximum-scale`**, quindi lo zoom non si può impedire: il controllo qui sotto è la vera protezione. Tutti i campi di testo devono avere `font-size` ≥ 16px, altrimenti Safari zooma da solo quando li tocchi (falso allarme).
- **Controlli all'avvio e a ogni resize/rotazione**; se uno fallisce, mostrare un avviso persistente ("Misure non affidabili: …" con la causa):
  - `devicePixelRatio === 3` e dimensioni schermo 393 × 852 (in qualunque orientamento). Valori diversi indicano un altro dispositivo o lo "Zoom schermo" di iOS attivo.
  - Nessuno zoom pagina di Safari: `visualViewport.scale === 1` e larghezza del viewport coerente con la larghezza dello schermo.
- **Righello di verifica**: una voce nel drawer mostra un righello **verticale** da 0 a 10 cm lungo il bordo sinistro, con lo zero all'inizio dell'area di anteprima (tacche ogni mm, numeri ogni cm), per controllare con un righello fisico.

### 6.2 Cap height esatta

- **Riferimento: il contorno reale della "H"**, non il valore dichiarato. Il valore `sCapHeight` della tabella `OS/2` è spesso arrotondato o sbagliato (5–10 unità su 1000 bastano a sforare 0,5 mm a 10 cm), quindi:
  - la cap height si misura come **yMax del glifo "H" all'istanza attiva** (per i font variabili, al peso impostato sulla ghiera: la cap height può cambiare lungo l'asse);
  - se manca la "H", si usa `sCapHeight`; se manca anche quello, il font non si può usare e lo si dice;
  - se la H misurata differisce da `sCapHeight` di oltre lo 0,5%, un'informazione discreta lo segnala (vale la H).
- **Libreria**: a scelta del builder (opentype.js o fontkit, inclusa come file nel repository), purché legga `.otf`, `.ttf`, `.woff` **e `.woff2`** (molti font di prova delle fonderie arrivano in woff2) e permetta di misurare il glifo a un'istanza variabile. In alternativa la misura della H può avvenire per rasterizzazione su canvas all'istanza attiva.
- **Optical size**: `font-optical-sizing: none`, così Safari non cambia il disegno del font in base alla dimensione a schermo; ciò che si vede è l'istanza scelta.
- Dimensione CSS: `font-size = capCm × PX_PER_CM × unitsPerEm / capHeightUnits`, ricalcolata a ogni cambio di peso.
- Il font si registra con l'API `FontFace` a partire dai byte salvati.

### 6.3 Anteprima

- Contenuto: **o un testo o un'immagine**, uno alla volta.
- **Testo**: campo di testo libero, scritto dall'utente ogni volta (anche multiriga). Il testo va a capo sulla larghezza disponibile; le parole non si spezzano. Se una parola è più larga dello schermo o il testo è più alto, l'anteprima **scorre col dito** in entrambe le direzioni e compare un indicatore "Non entra tutto nello schermo".
- Area utile: tutto lo schermo meno le safe area. Con drawer chiuso, circa 6,5 × 12,5 cm in verticale e circa 12 × 6 cm in orizzontale. Entrambi gli orientamenti sono supportati.
- Colore di sfondo e del testo come impostati.

### 6.4 Ghiere (nel drawer)

Principio di interazione (dalle ghiere Fujifilm): ogni parametro è una **rotella orizzontale a scatti** che si trascina col dito, si ferma su valori discreti e mostra **sempre il valore corrente** in chiaro, come le scritte incise su una ghiera. Tocco sul valore → inserimento numerico diretto.

| Ghiera | Unità | Intervallo proposto | Passo |
|---|---|---|---|
| Cap height | cm | 0,5 – 20 | 0,1 (1 mm) |
| Peso | valore dell'asse `wght` o pesi disponibili | dipende dal font | vedi sotto |
| Spaziatura lettere | millesimi di em | −100 – +300 | 5 |
| Interlinea | multiplo della cap height | 1,0 – 4,0 | 0,1 |

- **Peso**: attiva solo se il font è variabile con asse `wght` (scorre sull'intervallo dell'asse) o se sono caricati più file della stessa famiglia (scorre tra i pesi disponibili, raggruppati per nome di famiglia dalla tabella `name`). Altrimenti disattivata, con spiegazione.
- **Colori** (testo e sfondo): non a ghiera; selettore colore con campi esadecimali e qualche colore rapido (bianco, nero).
- Il drawer si apre e chiude con un gesto o una maniglia; da chiuso lascia libera l'anteprima. Contiene anche: scelta del font, scelta testo/immagine, colori, aiuto alla leggibilità, righello di verifica, salvataggi.

### 6.5 Aiuto alla leggibilità

Sempre visibile nel drawer, aggiornato a ogni modifica.

- **Distanza di lettura**, come intervallo calcolato dalla cap height:
  - *comoda*: 1 pollice ogni 10 piedi → `capCm × 1,2 m`;
  - *limite*: 1 pollice ogni 30 piedi (indice di leggibilità MUTCD) → `capCm × 3,6 m`.
  - Testo: "Leggibile da circa X m (comoda) fino a circa Y m (limite)". Una nota breve spiega che sono regole empiriche da verificare sul posto.
- **Contrasto** tra colore testo e sfondo, calcolato come rapporto WCAG, con un giudizio: < 3:1 scarso, 3–4,5:1 sufficiente, ≥ 4,5:1 buono.

### 6.6 Immagine in scala

*Aggiornato il 29/11/2026 su richiesta di Raffaele: niente misura con due punti, una sola ghiera.*

Uso dichiarato dall'utente: immagini dalla **Galleria** (rendering o foto), da cui prende **una sola riga di testo alla volta**, mai l'immagine intera.

1. L'utente importa un'immagine dalla Galleria (o da File).
2. **Ritaglio**: seleziona una fascia rettangolare **stretta attorno alle maiuscole** della riga (l'immagine si può ingrandire per precisione). Si conserva solo il ritaglio.
3. La **ghiera "Altezza del ritaglio"** imposta in cm l'altezza reale della fascia, che coincide con la cap height. La larghezza segue le proporzioni. Il ritaglio è mostrato a grandezza reale e scorre col dito come il testo.
4. In modalità Immagine il drawer mostra solo: scelta immagine, rifai ritaglio, la ghiera, leggibilità, righello, salva e combinazioni. Font, peso, spaziatura, interlinea, colori e contrasto restano nella modalità Testo.
5. Limite di sicurezza: oltre 2 m di larghezza a grandezza reale l'anteprima lo segnala; ritagli oltre 16 megapixel vengono rifiutati (limite dei canvas di iOS).

### 6.7 Salvataggi e backup

- Una combinazione salvata ha un nome e contiene: tipo di contenuto, testo, riferimento al font, tutti i valori delle ghiere, colori; per le immagini, riferimento all'immagine e scala calibrata.
- Elenco delle combinazioni: apri, rinomina, elimina.
- **Esporta**: un unico file (JSON) con combinazioni, **font e immagini inclusi**, condiviso tramite **Web Share API con file** (→ "Salva in File"), perché il download con `<a download>` non è affidabile nell'app installata. **Importa**: ripristina da quel file. Così perdere i dati dell'app (es. eliminando l'icona) non fa perdere nulla.
- All'avvio si chiede la memoria persistente (`navigator.storage.persist()`).
- Se l'app è aperta in una normale scheda Safari invece che dall'icona in Home, un avviso invita a usare l'icona (i dati delle due non sono condivisi).
- Promemoria discreto per il backup se ci sono modifiche non esportate da più di 7 giorni.
- Gestione font: elenco dei font caricati, con eliminazione (avviso se usati da combinazioni salvate).

### 6.8 Installazione

- Manifest web e meta tag Apple per l'esecuzione standalone dalla Home, con icona.
- Service worker che mette in cache i file dell'app.
- Istruzioni per l'utente (nel README del repository): creare l'account GitHub, pubblicare su GitHub Pages, aprire l'indirizzo in Safari → Condividi → Aggiungi alla schermata Home.

## 7. Approcci considerati

| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **A. Sito statico senza build** (HTML/CSS/JS puri su GitHub Pages) | Nessun ambiente di sviluppo; file leggibili e modificabili; pubblicazione immediata | Ghiere e drawer da costruire da zero; più faticoso se l'app crescesse molto | **Scelto dall'utente** |
| B. Framework (Svelte/React) con build | Codice a componenti, scala meglio | Ambiente di sviluppo da installare e mantenere; sproporzionato per una schermata | Scartato |
| App nativa iOS (SwiftUI) | Feedback aptico sulle ghiere | Serve un Mac; con Apple ID gratuito l'app scade ogni 7 giorni; l'utente preferisce Safari | Scartato |
| Pagina pubblicata su Claude (artifact) | Nessun hosting da configurare | Richiede l'accesso a Claude sul telefono; i dati salvati nel browser possono sparire | Scartato |

## 8. Decisioni prese dall'utente

- Solo insegne interne di un negozio; misura di riferimento: **cap height**.
- Web app da Safari, calibrata sul suo **iPhone 16**, senza schermata di calibrazione manuale.
- Testo scritto ogni volta; va a capo; una configurazione alla volta.
- Font caricati dall'utente.
- Tutti i parametri: peso, spaziatura, interlinea, colore testo e sfondo.
- Aiuto alla leggibilità sì; modalità distanza no.
- Immagine dalla Galleria, da cui si prende una riga alla volta; la sua altezza reale (= cap height) si regola con una sola ghiera in cm.
- Righello verticale; solo accento arancio; nessun feedback aptico.
- Interfaccia proposta da me, ispirata a Nothing e Teenage Engineering.
- Salvataggio delle combinazioni.
- Ghiere ispirate alla Fujifilm, dentro un drawer; nessun feedback aptico.
- Approccio A.

## 9. Scelte mie (proposte non contestate, da verificare)

- Righello di verifica nel drawer.
- Passo cap height 1 mm; intervalli delle ghiere della tabella §6.4.
- Peso solo con font variabili o più pesi caricati, mai simulato.
- Contrasto WCAG con soglie 3 e 4,5.
- Regole di leggibilità 1"/10' e 1"/30'.
- Testo **o** immagine, non sovrapposti.
- La ghiera Cap height è condivisa tra Testo e Immagine.
- Avviso se il testo contiene caratteri assenti dal font (verrebbero mostrati con un font di sistema, a una dimensione sbagliata).
- Colori rapidi "Nero su bianco" e "Bianco su nero"; promemoria backup rimandabile.
- Direzione visiva in §10bis e mockup HTML da provare sull'iPhone prima dell'interfaccia definitiva.
- Entrambi gli orientamenti.
- Formati font: .otf, .ttf, .woff, .woff2.
- Cap height misurata sulla H reale all'istanza attiva, non sul valore dichiarato dal font.
- Optical size disattivato.
- Costante di correzione nascosta, usata solo se il righello mostra un errore sistematico.
- Backup unico con font e immagini inclusi, esportato via "Salva in File"; avviso se l'app è aperta in Safari invece che dall'icona.

## 10. Lasciato al builder

- Struttura dei file e dei moduli JavaScript.
- Schema dei dati in IndexedDB.
- Fisica dello scorrimento delle ghiere (inerzia, soglie degli scatti), purché rispetti il principio in §6.4.
- Dettagli dell'interazione di ritaglio e calibrazione dell'immagine (lente d'ingrandimento, spostamento dei punti).
- Composizione dei mockup, entro la direzione di §10bis.

## 10bis. Aspetto visivo

L'utente ha chiesto di **proporre l'interfaccia**; i suoi riferimenti estetici sono **Nothing** e **Teenage Engineering**.

Direzione proposta (da validare con i mockup):
- **Base monocromatica** (nero/bianco/grigi) per il drawer e i controlli, con **un solo colore d'accento** per lo stato attivo, come fanno entrambi i riferimenti.
- **Etichette tecniche**: piccole, maiuscole, in monospazio o dot-matrix, con unità sempre esplicite (`CAP 2.5 CM`, `TRK +40`), da strumento di misura.
- **Ghiere** come oggetti fisici: tacche visibili, valore corrente grande e leggibile, griglia ordinata stile pannello di un sintetizzatore.
- **Nessun font o logo dei due marchi**: si usano font open con lo stesso spirito (es. un dot-matrix come Doto e un monospazio come JetBrains Mono o Space Mono), inclusi nel repository.
- L'interfaccia non deve mai colorare o coprire l'anteprima quando il drawer è chiuso: lì si vedono solo i colori scelti per l'insegna.

**Processo**: il builder realizza prima **mockup HTML navigabili sull'iPhone** (drawer e ghiere funzionanti, dati finti), così Raffaele valuta anche la sensazione al dito; dopo la sua approvazione si rifinisce l'interfaccia definitiva. La logica (misura, font, salvataggi) può procedere in parallelo ai mockup. Raffaele può rifinire lo stile in seguito.

## 11. Verifica

- Con un righello fisico: righello di verifica e una "H" a 2,0 / 5,0 / 10,0 cm (verticale) e 2,0 / 5,0 cm (orizzontale, dove l'altezza utile è ~6 cm), in almeno tre font: uno statico, uno variabile a due pesi diversi, uno woff2. Tolleranza: ±0,5 mm o ±0,5%, il maggiore dei due. Un errore sistematico si corregge con `CORREZIONE` (§6.1).
- Con lo "Zoom schermo" attivo e con zoom pagina (pinch) di Safari: deve comparire l'avviso; toccando un campo di testo non deve comparire.
- In modalità aereo: l'app si apre e i dati salvati ci sono.
- Esporta → elimina l'icona dalla Home → reinstalla → importa: tutto torna com'era.
