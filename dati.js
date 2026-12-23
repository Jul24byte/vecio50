/* =====================================================================
   DATI DEL GIOCO: è l'unico file che devi modificare.
   - Foto: metti gli originali in "originali/" e lancia "npm run foto"
     (vedi README). Qui scrivi solo il nome del file senza estensione.
   - Tutti giocano tutte le foto, ognuno in un ordine diverso e casuale.
     La pagina finale le mostra dalla più vecchia alla più recente.
   - Per andare a capo in un testo scrivi \n
   ===================================================================== */
window.GIOCO = {
  titolo: 'Andrea è vecio',

  /* ---- barra degli anni ---- */
  annoMin: 1976,
  annoMax: 2026,
  annoPartenza: 2001,          // dove parte la barra a ogni foto

  /* ---- punteggio ----
     punti = puntiMax × e^(−errore² / (2 × tolleranza²)), arrotondati a 10
     con tolleranza 5: 0 anni = 1000, ±1 = 980, ±3 = 840, ±5 = 610, ±10 = 140, ±15 = 10
     tolleranza più alta = gioco più generoso */
  puntiMax: 1000,
  tolleranza: 5,

  /* ---- link di Andrea ----
     Andrea apre:  https://TUO-UTENTE.github.io/TUO-REPO/?k=CODICE
     Con questo link cambiano il testo iniziale e quello finale (vedi "testi"),
     il nome è già "Andrea" e in classifica ha la corona. Le dediche sono uguali per tutti. */
  codiceAndrea: 'k7f3a9',
  nomeAndrea: 'Andrea',

  /* ---- classifica ----
     Incolla qui l'indirizzo dell'app web di Google (vedi README, "Classifica").
     Lasciato vuoto, la classifica mostra nomi di esempio salvati solo sul telefono. */
  classificaUrl: 'https://script.google.com/macros/s/AKfycbzLICru7NYZB_Ceicoy1-Q06J4_UBe8KzuRUfhCuRaXqWGPXPqLKsj9N2uA9tYsTOI5sA/exec',

  /* ---- tempi delle animazioni (millisecondi) ---- */
  durate: {
    segnaposto: 450,           // dopo "Conferma": compare l'anno giusto sulla barra
    voloPunti: 1500,           // i punti saltano fuori dalla foto e volano nello scrigno
    primaDiIngrandire: 700,    // pausa dopo che i punti sono entrati nello scrigno
    ingrandimento: 650,        // foto e barra si ingrandiscono
    barraGrande: 3000,         // quanto resta la barra grande prima della dedica
    conteggioFinale: 2200      // il punteggio finale che sale da 0
  },

  /* ---- testi: uno per il link degli invitati, uno per il link di Andrea ----
     titolo, testo, regole = schermata iniziale
     fine                  = testo della pagina finale (sotto il punteggio)
     Nei testi ogni \n inizia un nuovo blocco. Il primo blocco è in evidenza (e anche l'ultimo, se sono almeno tre). */
  testi: {
    invitati: {
      titolo: 'Quanto conosci Andrea?',
      testo: 'Il bro compie 50 anni, vediamo chi conosce meglio la sua vita:\nper ogni foto devi indovinare l\'anno in cui è stata scattata.\nGioca da solo e non dire niente agli altri!!!',
      regole: [
        'Individua il Rope.',
        'Sposta la barra sull\'anno in cui pensi sia stata scattata la foto.',
        'Conferma: più ti avvicini, più sei figo.'
      ],
      fine: 'Grazie per aver giocato ragassuolo!\nRiapri questo link più tardi per vedere come cambia la classifica.'
    },
    andrea: {
      titolo: 'Buon compleanno\n Bro!',
      testo: 'Cinquant\'anni, vecio.\nAbbiamo messo un pezzo della tua vita in queste foto, e abbiamo deciso di fare un test per l\'alzheimer, devi indovinare quando sono state scattate.\nDietro ogni foto c\'è un messaggio per te 😏',
      regole: [
        'Riconosciti.',
        'Sposta la barra sull\'anno in cui pensi sia stata scattata la foto.',
        'Conferma: più ti avvicini, meno punti alzheimer ottieni!'
      ],
      fine: 'Buon compleanno dei cinquant\'anni signor Roperti!\nÈ davvero bello averti qui con tutti noi per festeggiare la tua vecchiaia.\nSei un grande uomo dalla grande mente (più o meno) che è capace di sfottere e voler bene a qualcuno allo stesso tempo e ti vogliamo tutti bene così come sei fatto, come speriamo ce ne voglia tu.\nBuon compleanno Andrea!!!'
    }
  },

  /* ---- foto ----
     Una voce per foto: file (senza estensione), anno, dedica (può restare vuota: '').
     L'ordine di questo elenco non conta: ogni telefono mescola le foto per conto suo. */
  foto: [
    { file: 'foto01', anno: 2019, dedica: 'Ma che bel costumino rosa signor Roperti' },
    { file: 'foto02', anno: 1988, dedica: 'Il piccolo rope aveva stile' },
    { file: 'foto03', anno: 2003, dedica: 'Tutti sguardi di persone molto intelligenti, credo' },
    { file: 'foto04', anno: 1997, dedica: 'Tutto l\'albero genealogico' },
    { file: 'foto05', anno: 1976, dedica: 'Tranquillo piccolo rope tutti sono brutti appena nati' },
    { file: 'foto06', anno: 2001, dedica: 'Culo ma rende l\'idea' },
    { file: 'foto07', anno: 1979, dedica: 'Ridi ridi, ti aspettano 4 figli e 2 cani' },
    { file: 'foto08', anno: 2009, dedica: 'Il trittico con la grande colonna' },
    { file: 'foto09', anno: 2023, dedica: 'YATZEE!!' },
    { file: 'foto10', anno: 1976, dedica: 'Che famigliola felice' },
    { file: 'foto11', anno: 2006, dedica: 'Stile da vendere' },
    { file: 'foto12', anno: 2000, dedica: 'Ma che bravo ometto di casa' },
    { file: 'foto13', anno: 1985, dedica: 'Che impostazione sublime delle mani, un pianista già da piccolo' },
    { file: 'foto14', anno: 2010, dedica: 'Atti di nudismo in pubblico, non va affatto bene!!' },
    { file: 'foto15', anno: 1983, dedica: 'Pedala pedala che hai cinquant\'anni' },
    { file: 'foto16', anno: 2025, dedica: 'Solo un matrimonio non bastava' },
    { file: 'foto17', anno: 1986, dedica: '10 anni e non sentirli' },
    { file: 'foto18', anno: 2011, dedica: 'Ma che begli omoni dai' },
    { file: 'foto19', anno: 1996, dedica: 'Capelli molto sobri signor Roperti' },
    { file: 'foto20', anno: 2008, dedica: 'Quasi modello in questa foto, dando molta importanza al quasi' },
    { file: 'foto21', anno: 1992, dedica: 'Lui si che era quello ganzo della famiglia' },
    { file: 'foto22', anno: 2001, dedica: 'Ma dai ma che bella coppia affiatata dovrebbero proprio avere 4 figli' }
  ]
};
