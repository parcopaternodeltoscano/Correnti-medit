/* Correnti Mediterranee — configurazione
   ------------------------------------------------------------
   SHEET_ID e GID identificano il foglio Google da cui il sito legge i record.
   Il foglio deve essere condiviso come "Chiunque abbia il link può visualizzare"
   (oppure pubblicato sul web: File > Condividi > Pubblica sul web).

   Se il foglio non è raggiungibile, il sito usa i dati di esempio.
*/
window.CONFIG = {
  SHEET_ID: '1eXVo6DUPrmhH5baIJEme3hB5j6ILxZgWiTJ5r_j8lgg',
  GID: '169009496',

  // In alternativa: un CSV locale nella repository (es. 'dati/archivio.csv').
  // Se valorizzato, ha la precedenza sul foglio Google.
  CSV_LOCALE: '',

  // Cartella delle immagini nella repository. Il valore della colonna
  // "Nome immagine" viene aggiunto qui (es. immagini/kylix_01.jpg).
  // Se la colonna contiene già un URL completo, viene usato così com'è.
  CARTELLA_IMMAGINI: 'immagini/',

  // Prefisso dei numeri d'inventario
  PREFISSO: 'CM',

  // Righe da saltare dopo l'intestazione (la riga 2 del foglio contiene le istruzioni)
  RIGHE_ISTRUZIONI: 1,

  // Palette (dalla locandina)
  INCHIOSTRO: '#ff5a00',
  CARTA: '#b7b7b7'
};
