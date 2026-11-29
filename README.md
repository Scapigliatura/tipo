# Tipo

Web app personale per verificare la leggibilità delle insegne: mostra il testo (o una riga di un'immagine) con la **cap height reale in centimetri** sullo schermo dell'iPhone 16.

## Installazione sull'iPhone

1. Apri in **Safari** l'indirizzo dell'app: <https://scapigliatura.github.io/tipo/>
2. Tocca **Condividi** → **Aggiungi alla schermata Home**.
3. Apri Tipo **dall'icona** nella schermata Home. I dati dell'app installata sono separati da quelli di Safari.

## Uso

- Carica i tuoi font (.otf, .ttf, .woff, .woff2) dal pannello **Font**: restano salvati sul telefono.
- Regola **cap height**, peso, spaziatura e interlinea con le ghiere del pannello in basso.
- **Righello**: un righello verticale da 10 cm per controllare la misura con un righello vero.
- **Immagine**: scegli una foto o un rendering, ritaglia la riga, misura un tratto noto con due punti.
- Le misure valgono solo sull'iPhone 16 con "Zoom schermo" disattivato; l'app avvisa se qualcosa le falsa.

## Backup

Font, immagini e combinazioni vivono solo sul telefono. **Eliminare l'icona dalla Home cancella tutto.** Usa **Combinazioni → Esporta** e salva il file in File; **Importa** lo ripristina.

## Aggiornamenti

L'app funziona anche offline. Per ricevere una nuova versione aprila con la rete attiva, chiudila e riaprila.

## Sviluppo

Nessun passaggio di build: i file del repository sono quelli serviti.

- Test: `npm install && npm test`
- Librerie vendorizzate: `scripts/vendor.sh` (fontkit e font dell'interfaccia)
- Documento di progetto: `docs/2026-11-29-tipo-design.md`; piano: `docs/superpowers/plans/2026-11-29-tipo.md`
