# Modifiche 1di5 — lavoro cumulativo dal 2026-12-22

Base: index.html, style.css, script.js originali caricati da Gabriele il 2026-12-22.
Ogni modifica viene applicata sopra la precedente: lo zip contiene sempre tutto.

1. Classifica Squadre e Mister: primi tre in righe eleganti 1°-2°-3° senza podio,
   coppa oro a silhouette, argento/bronzo in linea, nomi interi senza marquee.
2. Classifica Mister: rimossi i crediti residui (conteggio, colonna, box posizione);
   a parità di punti viene prima chi ha schierato meno squadre.
   Ulteriori parità: miglior singola squadra, poi ordine alfabetico.
   Prima dei voti resta l'ordine originale (più squadre in alto).
   Regola aggiunta anche nel regolamento in app.
3. Modale viola "C'è una NUOVA MISSIONE per te!" con razzo:
   "Ok, andiamo!" apre Missioni e segna come viste;
   "Non ora" chiude, lascia il pulsante in homepage e ricompare alla prossima apertura.
   Una sola volta per apertura.
4. Nuova missione "Risparmiatore": rosa salvata spendendo 600 crediti o meno
   (budget residuo >= 200), squadre di test escluse, retroattiva.
5. Stelline skip spiegate in istruzioni 4 passi, regolamento ufficiale
   e testo di benvenuto: 3 per draft, ognuna scarta un lotto di 5 giocatori,
   azzeramento completo del draft le riaccredita tutte.

Verifiche: sintassi script.js controllata a ogni modifica (node --check).
Non ancora provato dal vivo con dati Firebase da Muse; prova sul sito a carico di Gabriele.
6. Coda modali con priorita': prima voti/podio, poi nuova missione, una alla volta.
   Modale voti: oro/argento/bronzo se una squadra dell'utente e' sul podio
   (miglior risultato, con nota se altre squadre sono sul podio),
   verde "Voti giornata X disponibili!" altrimenti.
   Solo se l'utente ha almeno una squadra con voti in quella giornata.
   Una volta sola per giornata (Chiudi o Vai alla classifica la segnano come vista);
   il banner in homepage resta come promemoria.
   Rifiniture coda (2026-12-22, prima del caricamento): con "Vai alla classifica"
   la modale missione in coda aspetta il ritorno in homepage invece di
   comparire sopra la classifica; niente modali duplicate se la homepage
   viene ridisegnata mentre una modale e' aperta; la modale voti "vista"
   e' ricordata per account, cosi' sullo stesso dispositivo ogni utente
   la vede una volta per giornata.
7. Effetti esultanza modale podio: coriandoli CSS per il 1° posto,
   stelline scintillanti per 2° e 3°, nessun effetto per la modale verde voti.
   Rispetta prefers-reduced-motion.
8. Vuoti di caricamento: overlay con spinner e fasi durante il salvataggio squadra
   ("Controllo nome squadra...", "Salvataggio in corso..."), blocca i tocchi finche'
   non finisce; righe scheletro animate in Classifica Squadre e Mister al posto
   del testo "Caricamento...".
   Rifiniture (2026-12-22, prima del caricamento): scheletri anche nella vista
   Mister durante il caricamento (niente dati della giornata precedente
   mostrati come nuovi), messaggio d'errore anche in vista Mister,
   risposte vecchie ignorate se si cambia giornata in fretta,
   overlay anche nel salvataggio delle modifiche a una formazione esistente.
9. Salvataggio veloce: controllo nome squadra sullo snapshot in memoria
   (fallback a lettura completa se cache vuota; accettato il piccolo rischio
   di nomi duplicati simultanei), niente rilettura del documento utente,
   conteggio squadre aggiornato in locale con ricontrollo in background.
   Da quattro operazioni Firebase a una sola scrittura.
10. Missioni e Statistiche veloci: podi calcolati dallo snapshot in memoria
    invece di riscaricare tutti gli utenti (fallback se cache vuota);
    scheletri nella griglia missioni e segnaposto "…" nelle statistiche
    durante il caricamento.
    Rifiniture (2026-12-22): in Statistiche titolo, avatar e badge missioni
    del profilo precedente non restano visibili durante il caricamento;
    risposte vecchie ignorate se si cambia profilo o si riapre Missioni
    in fretta; sottotitolo Missioni azzerato durante gli scheletri;
    cache podi usata solo se scaricata da meno di 2 minuti, oltre si
    rilegge da Firebase (podi sempre aggiornati dopo un import voti).
11. Firma grafica: trama puntinata sottile su card principali, modali e righe podio;
    riflesso luminoso periodico sui pulsanti primari e sul pulsante modali.
    Rispetta prefers-reduced-motion. Struttura e colori invariati.
12. Missioni come carte da collezione: doppia cornice, numero carta, rarita'
    (Comune/Rara/Epica/Leggendaria), icona centrale grande, trama puntinata,
    completate con cornice oro, riflesso olografico e timbro COMPLETATA.
    Due carte per riga su mobile.
13. Statistiche: missioni completate come carte da collezione, divise per
    categoria di rarita' (Leggendarie, Epiche, Rare, Comuni), solo categorie
    con almeno una carta. Rarita' definita in un unico punto del codice.
14. Statistiche: carte completate in versione mini (sola icona e numero,
    quattro per riga, divise per rarita'); tocco sulla mini carta mostra
    dettaglio con rarita', nome e descrizione, secondo tocco lo chiude.
    Le carte grandi restano nella schermata Missioni.
15. Correzione numero carta in Statistiche: confronto per id missione
    (prima poteva uscire N° 00).
16. Icone missioni tutte viola; in Statistiche mini carte viola con numero
    colorato e bagliore crescente per rarita' (grigio/azzurro/viola/oro).
    Missione completata: fascia "✓ COMPLETATA" sotto la descrizione e barra
    verde, niente timbro sopra il testo.
17. Missioni suddivise per rarita' con intestazioni (Comuni grigio chiaro,
    Rare blu, Epiche viola, Leggendarie oro): icona, titolo e scritta rarita'
    nel colore della categoria, in Missioni e nelle mini carte Statistiche.
    Ogni nuova missione va definita in RARITA_MISSIONI con una delle 4 rarita'.
    Fascia COMPLETATA allineata appena sopra il progresso, in fondo alla carta.
18. Statistiche: categorie in ordine Comuni, Rare, Epiche, Leggendarie;
    mini carte nei colori tenui di categoria, Rare verde acqua invece del blu
    (aggiornato anche in Missioni per coerenza).
19. Filtro missioni per rarita' (Tutte, Comuni, Rare, Epiche, Leggendarie),
    combinabile con il filtro di stato. Numerazione carte: posizione nella
    lista missioni, stabile tra Missioni e Statistiche.
20. Bacheca Podi a righe eleganti 1-2-3 come la classifica, calcolo invariato.
    Intestazione Mister in Statistiche non toccata su richiesta.
21. Prezzo calciatori nelle card draft: icona sacco di soldi invece di "Cr.".
22. Fascia Stelline Skip dorata sopra le carte del draft: stelle grandi,
    conteggio rimaste, pulsante SKIP; reset resta sotto.
23. Carte draft affiancate: cornice gradiente colore ruolo, doppia cornice,
    trama puntinata, corona super player fuori in alto al centro, prezzo
    sacco di soldi senza pulsante, ingresso giro di carta a cascata.
    Nome lungo con movimento destra-sinistra invariato.
24. Box conteggio ruoli coerenti con le carte (cornice gradiente ruolo, doppia
    cornice, puntini). Skip compatto sotto le carte e sopra il reset:
    stelle, "Scarta i 5 giocatori attuali", pulsante freccia in su.
25. Bordi carte draft piu' sottili per leggere meglio i nomi. Pulsante skip
    con icona mescola invece della freccia in su. Reset completo sobrio
    rosso tenue con puntini, testo "Reset completo del draft".
26. Pulsante skip con doppia freccia che si insegue (arrows-rotate).
27. Carte draft compattate in verticale (niente altezza fissa), testi ingranditi
    per mobile: nome, squadra, ruolo, partita e prezzo piu' leggibili.
28. Carte draft compatte ma tutte della stessa altezza, partita e prezzo
    allineati in fondo.
29. Taratura Android carte draft: nome piu' piccolo e meno grassetto, partita
    non tagliata, prezzo ridimensionato in armonia col resto.
30. Partita nelle carte draft sempre su un'unica riga, font fluido in base
    alla larghezza dello schermo.
31. Squadra su un'unica riga con font fluido, crediti ridimensionati anche a
    3 cifre, contorno carta ridotto al minimo per dare spazio al nome.
32. Nome scorrevole contenuto dentro i bordi della carta draft, con margine
    interno su entrambi i lati.
33. Nuove missioni "Sempre Presente" N. 14-17, icona sveglia: serie di
    giornate consecutive con almeno una squadra (test escluse).
    Comune 5, Rara 10, Epica 15, Leggendaria 20.
34. Sempre Presente conta solo la serie in corso. Modale di complimenti per
    missione completata (in coda con le altre, una volta sola). Pallino rosso
    in alto a sinistra su Missioni e Classifiche quando c'e' una novita',
    sparisce entrando nella sezione.
35. Tour guidato prima apertura: 7 tappe con evidenziazione dorata e fumetto,
    Avanti/Indietro/Salta, una volta sola; pulsante "Rivedi il tour" nel
    Regolamento per chi e' gia' registrato.
36. Correzione avvio tour dal Regolamento: niente doppio avvio dalla home,
    overlay sopra ogni schermata.
37. Tour: prima tappa evidenzia tutto il box draft (nome squadra + pulsante);
    elemento evidenziato luminoso, resto del sito scuro.
38. Tour: fumetto in alto quando l'elemento evidenziato e' nella meta' bassa,
    cosi' non copre il box draft.
39. Tour con sezione draft vera in Allenati: 5 carte, stelline skip, budget
    e ruoli spiegati sul campo, poi ritorno in Home. 9 tappe.
40. Tour: fumetto posizionato sopra o sotto l'elemento senza coprirlo;
    Indietro rientra correttamente in Home/Allenati; evidenziazione nascosta
    durante lo spostamento.
41. Tour e modali non si sovrappongono: il tour aspetta che modali missione/
    voti siano chiuse, e si segna come visto all'avvio per non ripartire.
42. Pulsante Admin: riconosciute anche le varianti ruolo/admin/isAdmin nel
    documento utente Firestore.
43. Tour su Android: evidenziazione riallineata dopo lo scorrimento, tappa
    crediti compresa.
44. Tour tappa crediti: fumetto in basso, riga crediti scoperta.
45. Pulsante "Rivedi il tour guidato" anche nelle Istruzioni in Home,
    oltre che nel Regolamento, come richiesto; avviandolo le Istruzioni
    si chiudono e il tour parte dalla Home senza coprire il box draft.
46. Classifiche: clic su squadra/omino apre il resoconto squadra con i voti;
    da li' pulsante "Pagina del Mister" per le statistiche.
47. Ripristinato il passaggio classifiche originale su richiesta: Squadre apre
    il resoconto, Mister apre le statistiche.
48. Resoconto squadra: tabellino voti a righe leggibili su mobile, totale
    dorato in alto, subentranti evidenziati in azzurro, bonus/malus con
    icone e differenza, voto finale grande con voto base sotto.
49. Resoconto squadra: badge solo "GIORNATA X", titolo "Punteggio Finale",
    banner totale senza ripetizioni.
50. Modale scelta giocatore dal campo: sfondo pulito senza puntini.
51. Scelta giocatore: disponibili in alto, poi panchina, poi gia' in campo.
52. Scelta giocatore: rimossa anche la trama puntinata sopra la scheda.
53. Tour tappa budget: testo box colorati chiarito.
54. Tour tappa 1: "schierare 3 squadre per ogni giornata".
55. Home: puntini rimossi da squadre iscritte e le tue squadre; box draft
    con bordo luminoso e pulsante piu' grande.
56. Box draft protagonista: "Tocca a te, Mister!", pulsante prima/seconda/
    terza squadra, indicatore squadre.
57. Box draft semplificato: pulsante solo "INIZIA IL DRAFT", niente indicatore
    squadre, contorno normale. Resta "Tocca a te, Mister!".
58. Modale voti/podio: compare una sola volta, al primo login dopo la
    giornata, per vedere il risultato. Segnata come vista appena appare
    e salvata anche sul documento utente in Firestore
    (modaleVotiVistaGiornata), non solo in localStorage: non ricompare
    ai login successivi ne cambiando dispositivo.
59. Stanze con invito: tasto "Stanze" (icona due utenti) nel footer al
    posto del Regolamento, che si sposta in alto in Home vicino alle
    Istruzioni. Schermata Stanze con elenco delle proprie stanze
    (nome, giornate, partecipanti, posizione/punti), "Crea stanza"
    (nome + durata 1/3/5/10/19 giornate da quella attiva, codice
    invito univoco di 6 caratteri, documento in /stanze con membri e
    membriUids) ed "Entra con codice" (errore chiaro se inesistente,
    nessun doppione se gia' dentro). Dettaglio stanza: codice con
    copia, classifica di giornata (tutte le squadre non-test dei
    membri, punti poi budget residuo) con selettore giornata e
    classifica Mister cumulativa nel periodo (somma di tutte le
    squadre; a parita' prima chi ne ha schierate meno). Box "Le tue
    stanze" in Home sotto il draft se l'utente ha stanze. Tour: tappa
    Regolamento sostituita dalla tappa Stanze. Richiede regole
    Firestore con /stanze read/write per utenti loggati (pubblicate).
60. Stanze: durata a scelta libera del giocatore, da 1 giornata fino a
    quante ne mancano a fine campionato (38 - giornata attiva + 1),
    con nota che mostra intervallo e massimo scegliibile.
61. Home: box "Le tue stanze" spostato in fondo, sotto "Le tue
    Squadre", cosi' non disturba draft, gettoni e squadre iscritte.
62. Stanze: schermata aggiunta all'area centrale a scorrimento, la
    pagina scorre e il footer resta sempre visibile.
63. Stanze: clic su una squadra nella classifica di giornata apre la
    formazione/resoconto (occhio), con ritorno "Torna alla stanza".
    Invito con link (?stanza=CODICE, URL corrente senza dominio fisso):
    condivisione nativa o copia appunti; chi apre il link entra nella
    stanza dopo il login, senza doppioni, parametro pulito dall'URL.
64. Invito stanza da link: niente ingresso automatico. Chi apre il
    link atterra in Home e vede una modale di invito (stanza, creatore,
    giornate, partecipanti) con "Entra nella stanza" / "Non ora": decide
    lui. Gia' membro: notifica e resta in Home. Codice inesistente:
    errore chiaro. Modale in coda dopo voti/podio, prima delle missioni;
    invito consumato alla decisione, non ricompare alle ricariche.
65. Modale invito stanza: pulsante "Entra nella stanza col Draft".
66. Invito stanza accettato: entra nella stanza e va dritto al Draft
    in Home, box draft centrato e campo nome squadra attivo. La squadra
    creata vale per classifica generale e stanza.
67. Backoffice Admin: sezione Stanze con tutte le stanze, ricerca per
    nome/codice, partecipanti espandibili, rimozione singolo utente e
    cancellazione stanza, entrambi con conferma. Squadre e account
    degli utenti non vengono toccati.
68. Creazione stanza: la conferma mostra codice E link di invito
    completo, oltre al pulsante Invita con link nel dettaglio.
69. Link invito stanza: base provvisoria Vercel con parametro
    _vercel_share, poi &stanza=CODICE. Da aggiornare al dominio finale.
70. Filtro nomi squadre/stanze/username: blocca bestemmie, parolacce
    e insulti (italiano e inglese) con normalizzazione accenti,
    leetspeak, spazi/punteggiatura e lettere ripetute. Radici con
    desinenze per evitare falsi positivi su cognomi e parole
    innocenti (Cazzaniga, puttanesca, Negroni, Pompiño). Messaggio
    cortese senza ripetere il termine. Filtro lato client: per il
    lancio pubblico va replicato lato server/regole Firestore.
71. Bug: "Torna alla stanza" dal resoconto squadra ora riapre il
    dettaglio della stanza, non l'elenco di tutte le stanze.
72. Filtro nomi: aggiunte forme femminili/plurali mancanti
    (negra/negre, terrona) e zingaro/a come insulto.
73. Invito stanza: il tour guidato non parte in quell'apertura,
    rimandato alla prossima apertura normale.
74. PWA installabile (Android e iPhone): manifest.webmanifest, sw.js
    (network-first per HTML/JS/CSS, cache solo offline e icone),
    icone carta singola 192/512/maskable + apple-touch 180, meta iOS,
    box "Installa l'app" in fondo alla Home con istruzioni iPhone.
    Caricare anche manifest.webmanifest, sw.js e le 5 icone PNG.
75. Controllo pre-caricamento PWA (27/12): box "Installa l'app" ora
    riconosce il browser interno di WhatsApp/Instagram/Facebook/
    Telegram (da li' non si installa: dice di aprire in Safari/Chrome,
    capita a chi arriva dal link invito stanza); "Non ora" rimanda
    il box di 14 giorni invece di nasconderlo per sempre. Service
    worker v2: precache file per file (un file mancante non blocca
    gli altri) e icone aggiornate in sottofondo invece di restare
    bloccate in cache. Footer mobile: etichette lunghe senza ellissi
    (scorrono col marquee), piu' piccole sotto i 380px. Countdown:
    etichette giorni/ore/min/sec piu' grandi e chiare.
76. Pallino rosso Classifiche: entrando in Classifiche i voti vengono
    segnati come visti (anche su Firestore), non ricompare in Home.
77. "Installa l'app" da box in fondo alla Home a MODALE di apertura,
    in coda dopo voti e invito stanza, prima di missioni e tour
    guidato (il tour aspetta la coda). Android: pulsante che attiva
    il prompt nativo; iPhone: istruzioni Condividi -> Aggiungi alla
    schermata Home con "Ho capito"; browser interno WhatsApp ecc.:
    avviso di aprire in Safari/Chrome. Desktop escluso. "Non ora"
    rimanda di 2 giorni. Chi arriva da invito stanza decide prima
    sull'invito: se accetta va dritto al draft e la modale torna
    alla prossima apertura. Box in Home rimosso (niente doppioni).
    Se l'app e' installata, la modale non compare piu'.
78. Modale installazione: titolo "Porta 1di5 sempre con te" e testo
    dettato da Gabriele (istruzioni CONDIVIDI su iPhone).
79. Modale installazione: titolo "1di5 sempre con te!", 1di5 sempre
    blu grassetto, Condividi/Aggiungi/Home grassetto bianco.
80. Testi Stanze dettati da Gabriele: sottotitolo pagina e regola
    Classifica Mister con numero di giornate della stanza.
81. Nuove missioni "Triplice impegno" N° 18-21: Comune 1 giornata,
    Rara 5, Epica 10, Leggendaria 15 giornate con 3 squadre iscritte
    (test escluse). Stesso titolo per le quattro, icona gettone
    (fa-ticket), colori rarita' come Sempre Presente. Retroattive:
    contano anche le giornate gia' giocate. Utenti esistenti vedranno
    la modale nuova missione alla prima apertura.
82. Nuove missioni stanze: N° 22 "Signore delle Stanze" (Epica,
    icona corona) vinta arrivando primo nella Classifica Mister di
    una stanza terminata (ultima giornata con voti definitivi;
    tie-break come classifica Mister: meno squadre, migliore
    singola, alfabetico; serve almeno una squadra conteggiata) e
    N° 23 "Creatore di Stanze" (Comune, icona porta) creando una
    stanza con almeno 6 partecipanti. Dati stanze caricati da
    Firestore (membriUids array-contains, fallback sui membri) con
    cache in memoria per utente aggiornata da Home/Stanze e
    caricamento parallelo in Missioni/Statistiche: finche' i dati
    non arrivano progresso 0, niente falsi completamenti e modale
    completata solo a dato certo. Retroattive.
83. Service worker: fetch no-store per HTML/JS/CSS, cache v3,
    l'app installata prende sempre i file appena caricati.
84. Album delle Missioni in Statistiche al posto delle mini-card:
    figurine collezionabili 4 per riga, sezioni Comuni/Rare/Epiche/
    Leggendarie con conteggio e barra completamento totale.
    Completata = carta piena cornice/bagliore rarita', icona, nome,
    numero; mancante = sagoma tratteggiata "?", nome nascosto.
    Tocco = flip 3D: retro con descrizione, rarita' e data ottenuta;
    retro mancante con descrizione-indizio e progresso, senza nome.
    Date di completamento registrate da ora (localStorage + Firestore
    missioniCompletateIl) alla prima rilevazione; le gia' completate
    mostrano "Ottenuta" senza data inventata. Nuova figurina entra
    con animazione incollaggio una volta sola sul proprio album
    (bagliore/stelline per Epiche e Leggendarie), reduced-motion
    rispettato. Profilo altrui: suo album, niente animazione.
85. Bugfix album e modale nuove missioni. Flip figurina: facce
    opache (via opacity sulle mancanti), backface-visibility anche
    sui figli, -webkit-transform-style e scambio visibility a meta'
    giro, cosi' su mobile fronte e retro non si mischiano piu'.
    Modale nuova missione: le missioni viste si salvano anche su
    Firestore (missioniVisteIds) e si uniscono a quelle locali al
    login, perche' Safari e app installata hanno localStorage
    separati; alla prima apertura dell'app installata un utente
    esistente non si ritrova piu' tutte le missioni segnate viste
    in silenzio, quindi le missioni appena aggiunte vengono
    notificate. Modale segnata mostrata solo quando compare.
86. Controllo pomeridiano 27/12 sulle novita' del giorno, correzioni
    senza nuove funzioni: (a) alla prima apertura in Home pallino
    Missioni, modale completata e data album ora partono subito
    (prima aspettavano l'ingresso in Missioni); (b) missioni
    viste/completate salvate per account e anche su Firestore
    (missioniCompletateVisteIds): due account sullo stesso telefono
    non si ereditano piu' le notifiche e Safari/app installata
    restano allineati; (c) se la lettura Firestore fallisce alla
    prima apertura, le nuove missioni non vengono piu' segnate
    viste in silenzio; (d) aggiornamenti stanze (es. sesto
    partecipante) riconosciuti anche dopo aver aperto Missioni una
    volta; (e) accettando un invito stanza, le altre modali in coda
    aspettano il prossimo ritorno in Home invece di comparire sopra
    il Draft; (f) figurine album piu' alte (retro leggibile su
    schermi stretti), flip pulito con reduced-motion, data
    ottenimento in ora locale e progresso Missioni mai sopra il
    target (niente 7/1).
87. Stanze: numero massimo di partecipanti scelto alla creazione
    (2-50, default 10, salvato come maxPartecipanti; stanze vecchie
    senza campo = nessun limite), mostrato come X/Y partecipanti in
    elenco, dettaglio e modale invito; ingresso bloccato a stanza
    piena sia con codice sia da link, con messaggio "Stanza al
    completo" (chi e' gia' dentro non e' bloccato). Tre classifiche
    impilate nel dettaglio: Classifica Giornata (tutte le squadre,
    formazioni cliccabili), Classifica Mister della stanza (tutte
    le squadre, cumulativa, testo invariato) e nuova Classifica
    Mister - migliore squadra: per ogni giornata conta solo la
    squadra migliore di ogni allenatore, punti sommati nel periodo,
    tie-break meno giornate conteggiate, migliore singola,
    alfabetico. Dentro la stanza e nell'elenco niente piu' codice,
    copia codice o invito con link: codice e link compaiono solo
    nella conferma alla creazione, con avviso di salvarli subito.
    Form "Entra con codice" e backoffice invariati. Missione
    Signore delle Stanze invariata.
88. Stanze: il creatore puo' rimuovere partecipanti dalla sua
    stanza, sezione Partecipanti nel dettaglio visibile solo a
    lui, con conferma; squadre e classifica generale restano.
    Nessun riferimento a codice/link nella stanza.
89. Header mobile: safe-area-inset-top, logo/foto/admin cliccabili
    sotto notch e Dynamic Island nell'app installata.
90. Safe area rafforzata: in app installata spazio superiore minimo
    47px anche se env(safe-area-inset-top) vale 0.
91. Controllo serale 27/12 su Stanze e header, solo correzioni:
    (a) ingresso in stanza in transazione Firestore: controllo
    "stanza piena" e scrittura atomici, due ingressi simultanei per
    l'ultimo posto non superano piu' il massimo (vale per codice e
    per link; chi e' gia' dentro non e' bloccato); (b) rimozione
    partecipante in transazione sui dati freschi: chi entra mentre
    il creatore conferma non viene buttato fuori e due rimozioni
    non si annullano; (c) dettaglio stanza riletto da Firestore a
    ogni apertura: partecipanti aggiornati, chi e' stato rimosso
    non riapre la stanza e una stanza cancellata non si apre
    (offline si ripiega sulla copia in memoria); (d) stanze vecchie
    o con dati parziali: partecipanti contati come unione di membri
    e membriUids (anche per "stanza piena" e missione Creatore di
    Stanze), membri solo in membriUids presenti in classifiche e
    nell'elenco Partecipanti, stanze senza membriUids ritrovate
    anche se l'utente e' gia' in stanze normali, ingresso che
    completa l'elenco mancante; (e) header: i 47px garantiti in app
    installata valgono solo su iOS, su Android installata niente
    piu' striscia vuota in alto (resta la safe area vera).
    Tre classifiche, testi, missioni (Signore delle Stanze compresa)
    e resto invariati. Da ricaricare: script.js e style.css.
92. Stanze: codice e link di invito di nuovo dentro la stanza,
    ma visibili SOLO al creatore (sezione Invita sotto
    l'intestazione, copia codice e invita con link protetti).
    Ospiti: nessun codice/link/pulsante, anche in elenco.
    Conferma creazione aggiornata. Da ricaricare: index.html,
    style.css e script.js.
93. Bug Android griglia Rosa: molte righe mostravano solo la pillola
    P/D/C/A senza nome (visibili solo i nomi corti, senza marquee).
    Causa: nome flex-item dentro marquee-container inline-flex con
    overflow hidden, will-change/transform e misura che includeva la
    pillola. Ora nome blocco statico sempre visibile (puntini se
    lungo, bianco pieno) in wrap dedicato flex min-width 40px;
    scorrimento solo con overflow reale misurato sul solo spazio del
    nome, distanza esatta senza overshoot, pausa a inizio/fine,
    fallback statico se misura non affidabile, reduced-motion
    rispettato. Rimossa will-change: transform dai marquee.
    Da ricaricare: script.js e style.css.
94. Calcolo voti automatico al login pronto per le nuove regole
    Firestore (scrittura utenti solo proprietario/admin): utente
    normale ricalcola e scrive solo le proprie squadre, admin
    (campo ruolo, pulsante Admin o UID storico) ricalcola tutti;
    try/catch per documento, un rifiuto o un documento malformato
    non blocca gli altri (errore solo in console). Comportamento
    visibile invariato per chi fa login; le squadre di chi non fa
    login si aggiornano al suo login o al login/ricalcolo di un
    admin. Da ricaricare: script.js, PRIMA di pubblicare le nuove
    regole Firestore (poi audit campi admin e regole in console).
95. Grafica missioni approvata (anteprima icone): carte Missioni
    con icona FontAwesome dentro medaglione circolare, anello e
    icona nel colore rarita' (Comune grigio chiaro, Rara verde
    acqua, Epica viola, Leggendaria oro con bagliore dorato
    dietro il medaglione), texture puntinata mantenuta, titolo
    bianco, 2 carte per riga su mobile. Icone aggiornate:
    Centurione fa-users, Leggenda della Panchina fa-chair,
    Sempre Presente calendar-check/calendar-days/fire/gem,
    Triplice impegno ticket/tickets/layer-group/star; le altre
    come anteprima. Completate: banda verde piena "✓ COMPLETATA"
    in fondo alla carta, subito sopra la scritta rarita' (ora in
    fondo su tutte le carte), allineata alla stessa altezza su
    ogni carta (layout colonna, banda margin-top:auto, carte pari
    nella riga); cornice dorata e riflesso olografico mantenuti,
    medaglione nel colore rarita'. Album Missioni in Statistiche:
    figurine 4 per riga con medaglione piccolo colore rarita',
    mancanti scure con "?" nel medaglione; flip di tutta la carta
    fisica (contorno, puntinato e sfondo girano, retro con
    propria cornice colore rarita'), incollaggio/sparkles/date
    invariati, header Mister intoccato.
    Da ricaricare: script.js e style.css.
96. Carte Missioni, regola colori completate: la missione
    completata resta del colore della sua rarita' (cornice
    esterna e interna, medaglione, icona e scritta rarita'),
    niente piu' cornice dorata per tutte; la Leggendaria
    resta oro pieno perche' e' il suo colore. A distinguerla
    solo la banda verde "✓ COMPLETATA" in fondo, subito
    sopra la scritta rarita' e alla stessa altezza su ogni
    carta; niente barra progresso sulle completate (il
    template rende o la banda o il progresso, mai entrambi).
    Riflesso olografico mantenuto ma discreto (bianco al
    12%, non copre il colore). Non completate: barra
    progresso presente e ancorata in fondo alla stessa
    altezza (layout in colonna, margin-top:auto sopra la
    rarita', carte pari altezza nella riga, titolo con
    altezza riservata di 2 righe), testo Progresso
    attuale/target coerente (attuale mai sopra il target).
    Bagliore interno ora nel colore rarita' su tutte le
    carte. Album Missioni invariato (figurine gia' nel
    colore rarita', fronte e retro).
    Da ricaricare: script.js e style.css.
97. Mister del Mese completo (anteprima approvata). Regola: per
    ogni mese calendario, somma dei punti di TUTTE le squadre con
    punteggio definitivo (test escluse) iscritte da ogni Mister
    nelle giornate che iniziano in quel mese; mese della giornata
    dalle date gia' nel codice (CALENDARIO_FALLBACK giornate 8-19:
    ottobre G8-10, novembre G11-13, dicembre G14-16, gennaio
    G17-19). Parita': meno squadre conteggiate, poi miglior
    singola squadra, poi ordine alfabetico. Retroattivo dai dati
    esistenti per albo, Statistiche e missione. Mese concluso =
    mese calendario finito e ultima giornata del mese con voti
    definitivi (niente titolo prima dei voti). ATTENZIONE: per
    febbraio 2027 in poi vanno aggiunte le giornate 20+ a
    CALENDARIO_FALLBACK con inizio/fine, altrimenti titolo di
    gennaio non annunciato e febbraio senza banner/classifica
    mese (come il resto dell'app senza quelle date).
    (a) Modale annuncio molto celebrativa a inizio mese
    successivo/prima apertura dopo la chiusura: oro, medaglione
    grande calendario con corona, raggi rotanti e bagliore,
    confetti solo per il vincitore (stelline per gli altri),
    nome grande, punti/squadre, mese; agli altri anche proprio
    piazzamento e punti (o avviso se senza squadre con punti).
    Una volta per account per mese, segnata vista appena compare
    su localStorage + Firestore (misterDelMeseAnnuncioVistoMese),
    in coda dopo voti e invito stanza, prima di installazione e
    missioni; mai sopra draft/invito (invito accettato: aspetta
    il ritorno in Home). Retroattivo: annuncia solo l'ultimo
    mese concluso non visto, niente raffica storica.
    (b) Classifiche: terza vista "Mister del Mese", mese in
    corso con selettore a pillole dei mesi passati, righe
    eleganti 1-2-3 oro/argento/bronzo, punti/squadre/miglior
    singola, corona al primo, propria posizione evidenziata e
    riepilogo, nomi interi, tocco sul nome = Statistiche.
    (c) Banner Home mese in corso sotto il banner voti (box
    draft intoccato): leader, punti, giornate mancanti alla
    fine del mese; tocco = classifica del mese.
    (d) Statistiche: posto dedicato subito sotto l'header
    Mister (header intoccato), anche su profilo altrui:
    medaglione oro calendario-corona con conteggio titoli,
    mesi vinti con punti/squadre, stato vuoto elegante se zero;
    sotto, albo d'oro generale con vincitori dei mesi conclusi
    e mese in corso con leader provvisorio.
    (e) Missione N. 24 Epica "Mister del Mese", medaglione viola
    calendar-check, retroattiva, in Missioni e Album;
    completata nel colore rarita' con banda verde in fondo e
    senza progresso (regola 96).
    (f) Regolamento sezione 3: testo Mister del Mese con
    parita' completa. Nessun impatto su draft, gettoni, stanze
    e classifiche esistenti. Logica testata con dati finti
    (somma mese, parita', esclusioni test/senza punteggio,
    retroattivo, annuncio solo ultimo mese, modale una volta
    local+Firestore, missione): tutti i test passati.
    Da ricaricare: index.html, style.css e script.js.
98. Mister del Mese, annuncio solo a chi era gia' iscritto in
    quel mese: un nuovo iscritto non vede piu' la modale di
    annuncio di mesi precedenti alla sua iscrizione. Regola: la
    modale del mese M compare solo se l'account esisteva gia'
    durante M, dalla data di iscrizione creatoIl del documento
    utente (Timestamp Firestore o stringa) o, in mancanza, da
    creationTime dell'auth; iscritto in quel mese anche l'ultimo
    giorno conta, iscritto dal primo giorno del mese successivo
    no. Se creatoIl/creationTime mancano entrambi, prova di
    riserva: almeno una squadra in quel mese o in un mese
    precedente (anche di test, dimostra che l'account esisteva);
    senza nessuna evidenza niente annuncio storico, gli annunci
    partono dai mesi in cui l'account lascia una squadra. Per
    chi e' filtrato il mese viene segnato visto in silenzio
    (localStorage + Firestore misterDelMeseAnnuncioVistoMese,
    senza mai retrocedere), cosi' il primo annuncio che vedra'
    sara' quello del primo mese successivo alla sua iscrizione.
    Il vincitore vede sempre il proprio annuncio. Solo la modale
    e' filtrata: albo d'oro, classifica del mese, banner Home,
    Statistiche e missione N. 24 restano retroattivi e visibili
    a tutti. creatoIl ora portato anche nello snapshot utenti
    (tutte le copie). Regolamento sezione 3 aggiornato con la
    regola. Logica testata con dati finti (nuovo iscritto
    gennaio non vede novembre/dicembre e vede gennaio a
    febbraio, iscritto novembre vede novembre, iscritto 31
    dicembre vede dicembre e 1 gennaio no, senza creatoIl con
    squadre novembre vede, senza evidenze non vede lo storico,
    vincitore sempre incluso, forme data Timestamp/seconds/
    creationTime, segnatura silenziosa local+Firestore senza
    riscritture, albo intatto): 22 test passati.
    Da ricaricare: index.html e script.js.
99. Statistiche Mister del Mese, correzione (regole Gabriele):
    in Statistiche utente (profilo proprio e altrui) icona/
    medaglione Mister del Mese SOLO se quel Mister ha vinto
    almeno un mese; con zero titoli niente icona, niente stato
    vuoto, niente sezione (sezione nascosta e svuotata).
    Posizione: sotto Bacheca Podi e prima di Album Missioni/
    missioni in Statistiche; header Mister intoccabile e
    intoccato. Con titoli vinti: medaglione oro calendario-
    corona con conteggio e riferimento breve numero volte +
    mesi abbreviati in ordine cronologico, es. "1 · Gen",
    "2 · Apr / Lug"; anno solo se i titoli sono di anni diversi
    (ambiguo senza), es. "2 · Dic 2026 / Gen 2027". Rimossi da
    Statistiche albo d'oro, risultati di tutti i mesi, mese in
    corso/leader provvisorio e chip punti/squadre (stili albo
    rimossi da style.css); regolamento aggiornato di conseguenza.
    Invariati: classifica Mister del Mese in Classifiche con
    selettore mesi passati, banner Home, modale annuncio (regola
    98 compresa), missione N. 24 e calcolo titoli. Test render
    con dati finti: 0 titoli nessuna sezione, 1 titolo "1 · Gen",
    2 titoli "2 · Apr / Lug" su profilo altrui, anni diversi con
    anno, posizione Bacheca Podi -> Mister del Mese -> Album
    Missioni, niente albo/punti nel render: tutti passati.
    Marker 92-98 riverificati (diff cumulativo solo nelle aree
    Mister del Mese di index.html/script.js/style.css).
    Da ricaricare: index.html, style.css e script.js.
100. Nastro NUOVA sulle missioni nuove (anteprima diagonale
    approvata): quando c'e' una nuova missione o piu' di una,
    ogni card interessata nella pagina Missioni ha in cima il
    nastro rosso diagonale "NUOVA" con leggero effetto
    pulsante (reduced-motion rispettato). Regola: il nastro si
    vede per tutta la prima apertura della pagina Missioni
    dopo l'aggiunta (filtri e re-render nella stessa visita lo
    mantengono) e sparisce alla prossima apertura. Logica con
    lo stato visto esistente missioniVisteIds (localStorage +
    Firestore, chiavi per account): all'apertura Missioni le
    missioni non viste vengono catturate per il render di
    quella visita e subito segnate viste per la prossima,
    senza togliere il nastro nella visita corrente; vale anche
    entrando dal pulsante Home o dalla modale nuova missione
    (la segnatura anticipata da Home e' stata rimossa, cattura
    e segnatura avvengono in apriSchermataMissioni). Nuovo
    utente alla prima apertura (o contesto senza baseline
    salvata): nessuna missione marcata NUOVA in massa, coerente
    con la logica esistente. Modale nuova missione e pallino
    rosso invariati; Album Missioni senza nastro. Logica
    testata con dati finti (una/piu' nuove, stessa visita con
    filtri/re-render, rientro senza nastro, nuovo utente
    niente nastro in massa, persistenza account localStorage +
    Firestore e cambio account, Album senza nastro): 33 test
    passati. Marker 92-99 riverificati (diff cumulativo solo
    nelle aree nastro di script.js/style.css, index.html
    invariato).
    Da ricaricare: script.js e style.css.
101. Modale nuova missione, singolare/plurale con numero esatto
    (regola Gabriele): con una sola missione nuova il titolo
    resta "C'e' una NUOVA MISSIONE per te!" con sottotesto
    "Un nuovo obiettivo ti aspetta nella pagina Missioni.";
    con due o piu' nuove diventa "Ci sono N NUOVE MISSIONI
    per te!" (N = numero esatto delle missioni non viste,
    id duplicati contati una volta) con sottotesto "Nuovi
    obiettivi ti aspettano nella pagina Missioni.". Titolo e
    testo aggiornati quando la modale compare davvero (anche
    se era in coda dietro altre modali); stile viola con
    razzo invariato, niente elenco titoli per non affollare
    il mobile. Pulsanti "Ok, andiamo!"/"Non ora", stato
    visto (missioniVisteIds), una sola volta per apertura e
    nastro NUOVA (100) invariati; zero nuove = nessuna
    modale. Logica testata con dati finti (0 nessuna modale,
    1 singolare, 2 e 5 plurale con numero esatto, duplicati,
    stessa apertura senza doppia modale, viste obsolete
    ignorate): 11 test passati. Marker 92-100 riverificati
    (diff cumulativo solo nella modale nuova missione di
    script.js, index.html e style.css invariati).
    Da ricaricare: script.js.
102. Scroll automatico alla prima missione nuova dal pulsante
    della modale nuova missione ("Ok, andiamo!"): aprendo
    Missioni da li', dopo il render la pagina scorre da sola
    fino alla missione nuova, o alla prima nuova in ordine
    visualizzato (rarita' Comuni -> Leggendarie, poi ordine
    di lista) se sono piu' di una. Target catturato
    all'apertura prima di segnare le missioni come viste;
    filtri resettati come all'apertura Missioni (Tutte/tutte
    le rarita'); scrollIntoView smooth centrato sulla carta
    (data-missione-id), con scroll-margin mobile per tenere
    la carta lontana da header/footer globali, e breve
    evidenziazione bordo/bagliore rosso di 2 secondi oltre
    il nastro NUOVA, che resta per tutta la visita corrente
    (regola 100). Reduced-motion: scroll istantaneo e bordo
    statico. Se la carta non e' presente per filtro/stato,
    mostra tutte le missioni e riprova una volta; se manca
    ancora, fallback in cima alla pagina senza errori.
    Apertura manuale Missioni (footer, pulsante Home,
    Statistiche) senza modale: nessuno scroll forzato e
    nessun target residuo. Modale singolare/plurale (101),
    stato visto e Album invariati. Logica/render testati con
    dati finti (piu' nuove prima visualizzata, singola
    completata, manuale footer/Home senza scroll, filtro
    cambiato durante il caricamento con reset e retry,
    carta assente fallback top, reduced-motion, zero nuove,
    pagina altrui, schermata nascosta, evidenziazione 2s con
    nastro che resta): 27 test passati. Marker 92-101
    riverificati (diff cumulativo solo nelle aree scroll
    missione nuova di script.js/style.css, index.html
    invariato).
    Da ricaricare: script.js e style.css.
103. Onboarding nuovo utente + tour rivisto a 12 passi. Problema:
    un nuovo utente registrato entrava senza nessuna modale e
    senza tour. Cause: tour segnato visto con chiave localStorage
    globale (non per account, un secondo account sullo stesso
    browser non lo vedeva mai) e avvio fuori dalla coda modali.
    Ora solo per i nuovi account, sequenza in coda modali una
    alla volta: 1) benvenuto "Benvenuto Mister [nome], grazie
    per giocare a 1di5, il gioco basato sul draft del
    fantacalcio dove puoi creare squadre sempre piu' forti e
    competere con tutti gli altri Mister" (nome da username/
    nome account, fallback Mister, pulsante Continua; rimossa
    la vecchia modale doppia di registrazione); 2) modale
    installazione app esistente, snooze "Non ora" 2 giorni
    invariato, saltata senza bloccare la sequenza se app gia'
    installata, desktop o rimandata (prompt Android: la
    proposta tour aspetta la risposta al prompt nativo);
    3) modale "Impara a giocare grazie al tour guidato" con
    Avvia il tour / Salta. Solo prima volta per account:
    flag onboardingVisto/tourVisto su Firestore + localStorage
    per uid (registrazione li crea a false). Chi e' nuovo:
    flag assente e account creato da massimo 30 giorni
    (creatoIl o creationTime auth) senza squadre, oppure
    account freschissimo (48 ore) anche con squadra creata da
    invito stanza, oppure nessuna data e nessuna squadra.
    Esistenti senza flag: account piu' vecchio di 30 giorni o
    con squadre gia' presenti (o creatoIl mancante con squadre)
    niente benvenuto retroattivo, flag segnato in silenzio.
    Lettura Firestore fallita: decisione rimandata, niente
    benvenuto alla cieca. Invito stanza: sequenza mai sopra il
    draft, aspetta decisione sull'invito e ritorno in Home,
    riparte dal passo corrente. Tour 12 passi testi Gabriele:
    1 nome squadra/INIZIA IL DRAFT (3 gettoni, draft infiniti
    senza salvare), 2 box budget 800 crediti e residuo come
    tiebreak tra squadre, 3 scelta 1 carta su 5, 4 stelline
    skip, 5 reset draft/allenamento, 6 voce Classifiche,
    7 pagina Classifiche (giornata, mensili, proprio posto;
    dal tour non segna i voti visti ne' spegne il pallino),
    8 Statistiche, 9 Missioni testo attuale, 10 Stanze senza
    la frase sul Regolamento, 11 Allenati, 12 chiusura Home.
    Passi draft in Allenati: niente gettoni consumati, niente
    squadre salvate, draftTentati non incrementato. Fumetto
    nello spazio libero sopra/sotto senza coprire l'elemento
    evidenziato (footer in basso: fumetto sopra; budget in
    alto: fumetto sotto), highlight riallineato a layout
    assestato, avanti/indietro tra schermate, Salta il tour
    sempre disponibile con uscita pulita in Home, tour
    segnato visto all'inizio, replay da Regolamento/Istruzioni
    invariato (se una modale e' aperta il replay aspetta in
    coda), modali in coda in pausa durante il tour. Logica
    testata con dati finti e DOM simulato (nuovo/esistente
    vecchio/con squadre/senza creatoIl, installata/rimandata/
    prompt Android, invito pendente e dopo decisione, sequenza
    completa e seconda apertura, 12 passi ordine/testi/target
    esistenti, avanti/indietro, coda in pausa, replay in coda,
    fumetto sopra footer/sotto budget): 69 test passati.
    Marker 92-102 riverificati (diff cumulativo solo nelle aree
    onboarding/tour/installazione/invito di script.js, modali
    onboarding di index.html e blocco [103] di style.css).
    Da ricaricare: index.html, style.css e script.js.
