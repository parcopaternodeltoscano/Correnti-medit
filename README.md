# Correnti Mediterranee — sito-archivio

Un archivio collettivo degli scambi nel Mar Mediterraneo. Workshop, 11–12 dicembre.

Sito statico (HTML, CSS, JavaScript senza dipendenze) pensato per GitHub Pages.
Legge i record dal foglio Google condiviso del workshop e li mostra in tre sezioni:

- **01 Archivio**: tutti i record, in griglia o come registro d'inventario, con ricerca, indice delle voci e scheda di dettaglio.
- **02 Tassonomie**: il playground. Ogni partecipante sceglie un criterio (tag, "a cosa somiglia", origine…), seleziona le voci, le dispone come *grappoli*, *matrice* o *costellazione* e sceglie il trattamento delle immagini. La tavola si stampa in A3 e si condivide con un link che contiene tutte le scelte.
- **03 Info**: il progetto e il percorso.

## File

| File | Cosa contiene |
|---|---|
| `index.html` | struttura delle pagine |
| `style.css` | aspetto: Inter, carta grigia, inchiostro arancio |
| `config.js` | **da modificare**: ID del foglio, cartella delle immagini, colori |
| `app.js` | lettura dei dati, archivio, scheda, tassonomie |
| `effects.js` | effetti di soglia e retino (dal Threshold playground) |
| `esempio.js` | 28 record inventati con immagini disegnate dal codice, usati se il foglio non è raggiungibile |
| `immagini/` | le immagini dei reperti, con i nomi scritti nella colonna "Nome immagine" |

## Collegare il foglio

1. Nel foglio Google: **Condividi → Chiunque abbia il link → Visualizzatore**.
2. In `config.js` controlla `SHEET_ID` (la parte lunga dell'URL del foglio) e `GID` (il numero dopo `gid=` della scheda "Base dati link").
3. Il sito legge la prima riga come intestazione e salta la riga 2 (istruzioni). Le colonne sono riconosciute dal nome:
   `Link`, `Nome immagine`, `Datazione`, `Descrizione`, `Tags`, `Quello che è`, `Tags a cosa somiglia / ricorda`, `Luogo di rinvenimento`, `Luogo di conservazione`, `Luogo/cultura di origine/influenza`.
   Si può aggiungere una colonna `URL immagine` con l'indirizzo diretto dell'immagine.
4. I valori multipli vanno separati da **punto e virgola**. Il sito li porta in minuscolo e toglie gli spazi doppi.
5. Le righe con il solo link (non ancora schedate) non vengono mostrate.

Il link "aggiorna" in alto a destra rilegge il foglio senza ricaricare la pagina.

Per vedere i dati di esempio anche con il foglio collegato: aggiungi `?esempio` all'indirizzo.

## Le immagini

Il modo più affidabile è caricare le immagini nella cartella `immagini/` della repository, con lo stesso nome scritto nella colonna "Nome immagine" (es. `kylix_vulci_01.jpg`). Larghezza consigliata: 1200–1600 px.

Se invece la colonna contiene un URL esterno, il sito prova a elaborarlo; molti siti di musei però non permettono al browser di leggerne i pixel. In quel caso viene applicato un filtro di soglia semplificato (solo soglia, senza retini).

## Pubblicare su GitHub Pages

1. Carica tutti i file nella radice della repository.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Il sito sarà su `https://<utente>.github.io/<repository>/`.

Per provarlo in locale serve un piccolo server (i browser bloccano la lettura dei file aperti con doppio clic):

```
python3 -m http.server
```

e poi apri `http://localhost:8000`.

## Stampa

"Stampa la tavola" stampa solo la tavola in **A3 orizzontale**, con i colori scelti. Nella finestra di stampa attiva "Grafica di sfondo" se il fondo grigio non appare. Il formato A3 piegato in 12 è ancora da definire.
