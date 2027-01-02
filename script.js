const firebaseConfig = {
    apiKey: "AIzaSyAURiTLIXNg6fFkL1fnHkiHafMytsDHW8I",
    authDomain: "draft-serie-a-4aadd.firebaseapp.com",
    projectId: "draft-serie-a-4aadd",
    storageBucket: "draft-serie-a-4aadd.firebasestorage.app",
    messagingSenderId: "382868267295",
    appId: "1:382868267295:web:f958edb9ffb50fc984102a",
    measurementId: "G-THYVRMRWWH"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// ----------------------------------------------------
// FILTRO NOMI: bestemmie, parolacce e insulti
// Applicato a nome squadra, nome stanza e username.
// Controllo lato client: aggirabile modificando il codice,
// per il lancio pubblico va replicato lato server/Firestore.
// ----------------------------------------------------
// Radici con desinenze ammesse: cosi' "cazzaniga" (cognome),
// "cazzuola" (attrezzo) e "puttanesca" (piatto) NON vengono
// bloccati, mentre le forme offensive si'.
const RADICI_VIETATE_NOMI = [
    // Italiano: parolacce e insulti
    ["cazz", ["o", "i", "ata", "ate", "ati", "otto", "otti", "one", "oni", "uto", "uta"]],
    ["incazz", ["ato", "ata", "ati", "ate", "o", "a"]],
    ["stronz", ["o", "a", "i", "e", "ata", "ate", "one", "oni"]],
    ["coglion", ["e", "i", "ata", "ate", "azzo", "azza", "azzi"]],
    ["minchi", ["a", "e", "one", "oni", "ata", "ate"]],
    ["puttan", ["a", "e", "ata", "ate", "iere", "ieri", "ella", "elle"]],
    ["troi", ["a", "e", "ata", "ate", "one", "oni", "accia", "acce"]],
    ["merd", ["a", "e", "oso", "osa", "osi", "ose", "accia", "acce", "aio"]],
    ["bastard", ["o", "a", "i", "e", "ata", "ate"]],
    ["vaffancul", ["o"]], ["affancul", ["o"]], ["fancul", ["o"]],
    ["cul", ["o", "i", "one", "ona", "oni", "one"]],
    ["fig", ["a", "he"]], ["fic", ["a", "he"]],
    ["zoccol", ["a", "e", "one", "oni"]],
    ["mignott", ["a", "e", "one", "oni"]],
    ["bagasci", ["a", "e"]],
    ["segaiol", ["o", "i"]],
    ["pompin", ["o", "i"]],
    ["scopat", ["a", "e"]], ["chiavat", ["a", "e"]], ["trombat", ["a", "e"]],
    ["inculat", ["o", "a", "i", "e"]],
    ["sborr", ["a", "e", "ata", "ate"]],
    ["tetton", ["a", "e"]],
    ["froci", ["o", "i"]], ["culatton", ["e", "i"]],
    ["mongoloid", ["e", "i"]], ["ritardat", ["o", "a", "i", "e"]],
    ["deficient", ["e", "i"]], ["cretin", ["o", "a", "i", "e"]],
    ["imbecill", ["e", "i"]], ["idiot", ["a", "i", "e", "o"]],
    ["terron", ["e", "a", "i"]],
    ["zingar", ["o", "a", "i", "e", "accio", "accia"]],
    ["negr", ["o", "a", "i", "e", "accio", "accia", "acci", "acce"]],
    ["scroto", [""]], ["testicol", ["o", "i"]],
    // English
    ["fuck", ["", "s", "er", "ers", "ing", "ed", "face", "head", "off"]],
    ["motherfuck", ["er", "ers", "ing"]],
    ["shit", ["", "s", "ty", "head", "face"]], ["bullshit", ["", "s"]],
    ["bitch", ["", "es", "y"]],
    ["bastard", ["", "s"]],
    ["asshol", ["e", "es"]], ["arsehol", ["e", "es"]],
    ["ass", ["", "es"]],
    ["dick", ["", "s", "head", "heads"]],
    ["cock", ["", "s", "head"]],
    ["puss", ["y", "ies"]],
    ["cunt", ["", "s"]],
    ["whor", ["e", "es"]], ["slut", ["", "s", "ty"]],
    ["nigg", ["er", "ers", "a", "as"]],
    ["faggot", ["", "s"]], ["wanker", ["", "s"]], ["bollocks", [""]],
    ["retard", ["", "s", "ed"]]
];
// Sottostringhe forti nel nome compatto (senza spazi/punteggiatura,
// lettere ripetute collassate): beccano anche "RealCazzoFC",
// "c a z z o", "c.azzo", le bestemmie composte e le frasi ingiuriose.
const SOTTOSTRINGHE_VIETATE_NOMI = [
    // Bestemmie composte (forme collassate)
    "dioporco", "porcodio", "diocane", "dioladro", "diomaiale",
    "diobestia", "dioboia", "dioputana", "porcamadona", "madonaporca",
    "porcocristo", "cristoporco", "gesuporco", "porcogesu",
    "madonaputana", "putanamadona", "cristoputana",
    // Frasi ingiuriose
    "figliodiputana", "figlioditroia", "pezzodimerda",
    "testadicazo", "faciadicazo",
    // Parolacce inequivocabili anche attaccate ad altre parole
    "cazo", "cazat", "stronzo", "stronza", "stronzi", "stronze",
    "coglion", "putana", "putane", "troia", "troie", "merda", "merde",
    "minchia", "fanculo", "inculat", "frocio", "froci",
    "bastardo", "bastarda", "zocola", "mignota", "bagascia",
    "segaiolo", "pompino", "scopata", "sborata",
    "fuck", "bitch", "ashole", "cunt", "whore", "niger", "nigga",
    "faggot", "wanker"
];
// Parole innocenti mai bloccate (controllo per parola intera)
const PAROLE_CONSENTITE_NOMI = new Set([
    "puttanesca", "cazzaniga", "cazzuola", "scarselli", "cassano",
    "dickens", "cocktail", "shiitake", "negroni", "finocchio",
    "figata", "figo", "sega", "scopa", "tromba", "madonna",
    "porco", "assisi", "passione", "classic", "scudetto"
]);

function normalizzaNomePerFiltro(nome) {
    const leet = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
    return String(nome || "")
        .toLowerCase()
        .replace(/ñ/g, "ny") // la ñ e' una lettera a se': "Pompiño" non e' un insulto
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .split("").map(c => leet[c] || c).join("");
}
function collassaLettereRipetute(s) {
    return s.replace(/(.)\1+/g, "$1");
}
// true se il nome contiene bestemmie, parolacce o insulti
function nomeNonConsentito(nome) {
    const norm = normalizzaNomePerFiltro(nome);
    const parole = norm.split(/[^a-z]+/).filter(Boolean);
    for (const parola of parole) {
        if (PAROLE_CONSENTITE_NOMI.has(parola)) continue;
        const collassata = collassaLettereRipetute(parola);
        for (const [radice, desinenze] of RADICI_VIETATE_NOMI) {
            const radiceCollassata = collassaLettereRipetute(radice);
            if (!collassata.startsWith(radiceCollassata)) continue;
            const resto = collassata.slice(radiceCollassata.length);
            if (desinenze.some(d => collassaLettereRipetute(d) === resto)) return true;
        }
    }
    // Le parole consentite escono dal compatto prima del controllo
    // per sottostringa (es. "Puttanesca FC" non deve scattare).
    const compatto = collassaLettereRipetute(
        parole.filter(p => !["puttanesca","cazzaniga","cazzuola","dickens","cocktail","shiitake","negroni"].includes(p)).join(""));
    return SOTTOSTRINGHE_VIETATE_NOMI.some(s => compatto.includes(s));
}
function avvisaNomeNonConsentito() {
    mostraNotifica("Nome non consentito",
        "Questo nome non è consentito, scegline un altro.", "warning");
}

// ----------------------------------------------------
// CALENDARIO MANUALE DI RIFERIMENTO (SENZA API ESTERNE)
// ----------------------------------------------------
const CALENDARIO_FALLBACK = {
    8: { inizio: new Date("2026-10-20T18:30:00"), fine: new Date("2026-10-22T23:00:00") },
    9: { inizio: new Date("2026-10-27T18:30:00"), fine: new Date("2026-10-29T23:00:00") },
    10: { inizio: new Date("2026-10-31T15:30:00"), fine: new Date("2026-11-02T23:00:00") },
    11: { inizio: new Date("2026-11-06T20:45:00"), fine: new Date("2026-11-08T23:00:00") },
    12: { inizio: new Date("2026-11-21T15:00:00"), fine: new Date("2026-11-23T23:00:00") },
    13: { inizio: new Date("2026-11-27T20:45:00"), fine: new Date("2026-11-30T23:00:00") },
    14: { inizio: new Date("2026-12-04T20:45:00"), fine: new Date("2026-12-07T23:00:00") },
    15: { inizio: new Date("2026-12-11T20:45:00"), fine: new Date("2026-12-14T23:00:00") },
    16: { inizio: new Date("2026-12-18T18:30:00"), fine: new Date("2026-12-20T23:00:00") },
    17: { inizio: new Date("2027-01-02T12:30:00"), fine: new Date("2027-01-03T23:00:00") },
    18: { inizio: new Date("2027-01-05T18:30:00"), fine: new Date("2027-01-07T23:00:00") },
    19: { inizio: new Date("2027-01-09T15:00:00"), fine: new Date("2027-01-11T23:00:00") },
    20: { inizio: new Date("2027-01-15T18:30:00"), fine: new Date("2027-01-18T23:00:00") },
    21: { inizio: new Date("2027-01-22T20:45:00"), fine: new Date("2027-01-25T23:00:00") }
};

let ACTIVE_MATCHDAY = 13;
let CURRENT_MATCHDAY_START = null;
let CURRENT_MATCHDAY_END = null;

let calendarioPartite = [];

const TEAM_ABBR = {
    atalanta: "ATA",
    bologna: "BOL",
    cagliari: "CAG",
    como: "COM",
    fiorentina: "FIO",
    frosinone: "FRO",
    genoa: "GEN",
    inter: "INT",
    juventus: "JUV",
    lazio: "LAZ",
    lecce: "LEC",
    milan: "MIL",
    monza: "MON",
    napoli: "NAP",
    parma: "PAR",
    roma: "ROM",
    sassuolo: "SAS",
    torino: "TOR",
    udinese: "UDI",
    venezia: "VEN"
};

function getTeamAbbr(teamName) {
    if (!teamName) return "N/D";
    const clean = String(teamName).trim();
    const key = clean.toLowerCase();
    if (TEAM_ABBR[key]) return TEAM_ABBR[key];
    return clean.slice(0, 3).toUpperCase();
}

function getPartitaLabel(squadra, giornata = ACTIVE_MATCHDAY) {
    if (!squadra || !Array.isArray(calendarioPartite) || calendarioPartite.length === 0) {
        return "";
    }
    const targetTeam = String(squadra).trim().toLowerCase();
    const targetDay = Number(giornata);

    const match = calendarioPartite.find(m =>
        Number(m.giornata) === targetDay &&
        (String(m.casa).trim().toLowerCase() === targetTeam || String(m.trasferta).trim().toLowerCase() === targetTeam)
    );
    if (!match) return "";
    return `${getTeamAbbr(match.casa)} - ${getTeamAbbr(match.trasferta)}`;
}

let currentUser = null;
let customPlayersList = [];
let availablePlayers = [];
let budget = 800;
let isViewingOwnProfile = false;

const limits = { Portiere: 3, Difensore: 7, Centrocampista: 8, Attaccante: 6 };
const roleIcons = {
    Portiere: "fa-solid fa-hand",
    Difensore: "fa-solid fa-shield-halved",
    Centrocampista: "fa-solid fa-person-running",
    Attaccante: "fa-solid fa-futbol"
};

const ROLE_SHORT_LETTERS = {
    Portiere: "P",
    Difensore: "D",
    Centrocampista: "C",
    Attaccante: "A"
};

function getRoleLetter(ruolo) {
    return ROLE_SHORT_LETTERS[ruolo] || String(ruolo || "?").charAt(0).toUpperCase();
}

const roleColors = {
    Portiere: "var(--role-por)",
    Difensore: "var(--role-dif)",
    Centrocampista: "var(--role-cen)",
    Attaccante: "var(--role-att)"
};

let userSquadre = [];
let activeTeamIndex = -1;
let isVotiOkAvailable = false;
let currentSelectedMatchday = ACTIVE_MATCHDAY;

const CLASSIFICA_PAGE_SIZE = 10;
let classificaCurrentPage = 1;
let classificaRichiestaSeq = 0; // ignora risposte vecchie se si cambia giornata in fretta
let classificaDataCache = {
    giornata: null,
    esistonoVoti: false,
    righe: []
};

let classificaActiveView = "squadre"; // "squadre" | "mister"
let misterRankingMode = "giornata";   // [112] prima Giornata, poi Generale
let misterCurrentPage = 1;
let allUsersSnapshotCache = [];
let allUsersSnapshotCacheAt = 0; // quando la cache utenti e' stata scaricata
// Dati stanze per le missioni N° 22-23, caricati da Firestore e
// tenuti in memoria per utente. Finche' non sono pronti, le due
// missioni restano a progresso 0: niente falsi completamenti.
let stanzeMissioniCachePerUid = {};
let stanzeMissioniPromessePerUid = {};
let stanzeMissioniErroriPerUid = {};
let profiloRichiestaSeq = 0;
let missioniRichiestaSeq = 0;
let misterDataCache = {
    mode: "generale",
    giornata: null,
    esistonoVoti: false,
    righe: []
};

let currentRecapSquadraObj = null;
let currentRecapSquadraIndex = -1;

let tempNomeSquadra = "";
let isTestMode = false;
let rosa = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };
let schierati = [];
let riserveSelezionate = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };

let turno = 0;
let moduloSelezionato = "";

// STELLINE PER GLI SKIP NEL DRAFT
const MAX_DRAFT_SKIPS = 3;
let draftSkipsLeft = MAX_DRAFT_SKIPS;

function getStarsHtml() {
    let starsHtml = "";
    for (let i = 0; i < MAX_DRAFT_SKIPS; i++) {
        starsHtml += i < draftSkipsLeft
            ? `<i class="fa-solid fa-star"></i>`
            : `<i class="fa-regular fa-star" style="opacity:0.35;"></i>`;
    }
    return starsHtml;
}

function getSkipBarHtml() {
    const hasSkips = draftSkipsLeft > 0;
    return `
        <div class="skip-bar ${hasSkips ? "" : "esaurita"}">
            <span id="draft-skip-stars" class="skip-stars">${getStarsHtml()}</span>
            <div class="skip-txt">
                <span id="draft-skip-label">${hasSkips ? "Scarta i 5 giocatori attuali" : "Skip esauriti"}</span>
            </div>
            <button type="button" id="btn-draft-skip" class="skip-btn" onclick="usaSkipDraft()" title="${hasSkips ? "Usa una stellina per cambiare le 5 opzioni" : "Skip esauriti"}" ${hasSkips ? "" : "disabled"}><i class="fa-solid fa-arrows-rotate"></i></button>
        </div>
    `;
}

function getDraftControlsBarHtml(isAllenamento = false) {
    const resetLabel = isAllenamento
        ? "Reset completo allenamento"
        : "Reset completo del draft";

    return `
        <div id="draft-bottom-actions" style="margin-top:14px;">
            <button type="button" id="btn-draft-reset" onclick="annullaERicominciaDraft()" class="btn-action-danger" style="display:flex; align-items:center; justify-content:center; gap:8px; min-height:46px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:800; width:100%;">
                <i class="fa-solid fa-arrow-rotate-left"></i>
                <span>${resetLabel}</span>
            </button>
        </div>
    `;
}

function renderDraftPanelShell(title, subtitle, isAllenamento = false) {
    const draftPanel = document.getElementById("draft-panel");
    if (!draftPanel) return;
    draftPanel.innerHTML = `
        <div style="margin-bottom:8px;">
            <h2 style="margin:0;">${title}</h2>
            <span class="draft-panel-subtitle">${subtitle}</span>
        </div>
        <div id="players" class="players-container"></div>
        ${getSkipBarHtml()}
        ${getDraftControlsBarHtml(isAllenamento)}
    `;
}

function renderSkipStars() {
    const hasSkips = draftSkipsLeft > 0;
    const btn = document.getElementById("btn-draft-skip");
    const labelEl = document.getElementById("draft-skip-label");
    const starsContainer = document.getElementById("draft-skip-stars");
    const bar = document.querySelector(".skip-bar");

    if (labelEl) labelEl.textContent = hasSkips
        ? "Scarta i 5 giocatori attuali"
        : "Skip esauriti";
    if (starsContainer) starsContainer.innerHTML = getStarsHtml();
    const sideSkip = document.getElementById("draft-side-skip");
    if (sideSkip) {
        sideSkip.disabled = !hasSkips;
        sideSkip.innerHTML = '<span class="draft-side-stars">' + getStarsHtml() + '</span><small>' +
            (hasSkips ? "Scarta i 5 giocatori" : "Skip esauriti") + "</small>";
    }
    if (bar) bar.classList.toggle("esaurita", !hasSkips);

    if (btn) {
        btn.disabled = !hasSkips;
        btn.title = hasSkips ? "Usa una stellina per cambiare le 5 opzioni" : "Skip esauriti";
    }
}

function usaSkipDraft() {
    if (!isTestMode && !isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Il Draft è chiuso per questa giornata.", "warning");
        return;
    }
    if (draftSkipsLeft <= 0) {
        mostraNotifica("Skip Esauriti", "Hai già utilizzato tutte le stelline skip disponibili per questo draft.", "warning");
        return;
    }
    const totaleInRosa = Object.values(rosa).reduce((acc, arr) => acc + arr.length, 0);
    if (turno > 24 || totaleInRosa >= 24) return;

    draftSkipsLeft--;
    renderSkipStars();
    renderPlayers();
}

const STORAGE_KEY_MISSIONI_VISTE = "1di5_missioni_viste_ids";
// Chiavi per account: sullo stesso telefono due account non devono
// ereditarsi missioni viste/completate a vicenda.
function chiaveMissioniViste() {
    return STORAGE_KEY_MISSIONI_VISTE + "_" + ((typeof currentUser !== "undefined" && currentUser) ? currentUser.uid : "anon");
}
let datiUtenteCloudCaricati = false; // false se la lettura Firestore e' fallita

function getIdMissioniAttuali(uData) {
    if (typeof ottieniListaTraguardi !== "function") return [];
    const baseData = uData || (typeof ultimiDatiUtenteMissioni === "object" ? ultimiDatiUtenteMissioni : {});
    return ottieniListaTraguardi(baseData).map((m, idx) => String(m.id || m.titolo || idx));
}

function getMissioniVisteSalvati() {
    try {
        const raw = localStorage.getItem(chiaveMissioniViste());
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
        return [];
    }
}

function salvaMissioniViste(ids) {
    const puliti = [...new Set(ids.map(String))];
    try {
        localStorage.setItem(chiaveMissioniViste(), JSON.stringify(puliti));
    } catch (e) {}
    // Anche su Firestore: Safari e app installata (PWA) hanno
    // localStorage separati, senza questo le missioni viste in un
    // contesto risultano mai viste (o gia' viste) nell'altro.
    if (typeof currentUser !== "undefined" && currentUser && typeof db !== "undefined") {
        db.collection("utenti").doc(currentUser.uid)
            .update({ missioniVisteIds: puliti }).catch(() => {});
    }
}

// Unisce le missioni viste salvate su Firestore con quelle locali,
// prima del render Home: cosi' una missione aggiunta di recente
// risulta nuova anche aprendo l'app installata per la prima volta.
function unisciMissioniVisteRemote(idsRemoti) {
    if (!Array.isArray(idsRemoti) || !idsRemoti.length) return;
    const locali = getMissioniVisteSalvati();
    const unite = [...new Set([...locali, ...idsRemoti.map(String)])];
    try { localStorage.setItem(chiaveMissioniViste(), JSON.stringify(unite)); } catch (e) {}
}

function ciSonoNuoveMissioni(uData) {
    const attuali = getIdMissioniAttuali(uData);
    if (!attuali.length) return false;

    const viste = getMissioniVisteSalvati();

    if (localStorage.getItem(chiaveMissioniViste()) === null) {
        // Prima apertura in questo contesto (es. app installata, che su
        // iOS ha localStorage separato da Safari). Utente nuovo senza
        // squadre: registra in silenzio. Utente esistente: NON segnare
        // tutto come visto, altrimenti le missioni appena aggiunte non
        // vengono mai notificate; la modale deve comparire.
        // Lettura Firestore fallita: non sappiamo se e' nuovo o
        // esistente, rimanda la decisione senza segnare nulla.
        if (!datiUtenteCloudCaricati && !(uData && Array.isArray(uData.squadre))) return false;
        const utenteEsistente = (uData && Array.isArray(uData.squadre) && uData.squadre.length > 0) ||
            (typeof userSquadre !== "undefined" && Array.isArray(userSquadre) && userSquadre.length > 0);
        if (!utenteEsistente) {
            salvaMissioniViste(attuali);
            return false;
        }
        return true;
    }

    return attuali.some(id => !viste.includes(id));
}

// [100] Nastro NUOVA sulle card Missioni: all'apertura della
// pagina Missioni si cattura l'insieme delle missioni non viste
// (stato esistente missioniVisteIds, localStorage + Firestore) e
// lo si tiene per tutta quella visita, anche se subito dopo le
// missioni vengono segnate come viste per la prossima apertura.
// Filtri/ricerca e re-render nella stessa visita riusano questo
// insieme; uscire e rientrare ricattura (ormai tutte viste, niente
// nastro). Prima volta senza baseline salvata (nuovo utente o
// contesto nuovo senza dati remoti): niente nastro in massa.
let missioniNuoveVisitaCorrente = new Set();
let missioniNuoveVisitaUid = null;

function catturaMissioniNuovePerVisita(uData) {
    missioniNuoveVisitaUid = (typeof currentUser !== "undefined" && currentUser)
        ? currentUser.uid : null;
    missioniNuoveVisitaCorrente = new Set();
    try {
        if (localStorage.getItem(chiaveMissioniViste()) === null) {
            return missioniNuoveVisitaCorrente;
        }
        const viste = getMissioniVisteSalvati();
        if (!viste.length) return missioniNuoveVisitaCorrente;
        getIdMissioniAttuali(uData).forEach(id => {
            if (!viste.includes(id)) missioniNuoveVisitaCorrente.add(id);
        });
    } catch (e) {}
    return missioniNuoveVisitaCorrente;
}

function missioneNuovaInVisitaCorrente(id) {
    const uid = (typeof currentUser !== "undefined" && currentUser)
        ? currentUser.uid : null;
    return uid !== null && uid === missioniNuoveVisitaUid &&
        missioniNuoveVisitaCorrente.has(String(id));
}

// [102] Scroll automatico alla prima missione nuova, solo dal
// pulsante "Ok, andiamo!" della modale nuova missione. Il target
// viene catturato all'apertura Missioni PRIMA di segnare le
// missioni come viste, in ordine visualizzato (rarita' Comuni ->
// Leggendarie, poi ordine di lista come in renderizzaTraguardi):
// con piu' nuove si scorre alla prima che si vede in pagina.
// Apertura manuale (footer, Home, Statistiche): nessun target,
// nessuno scroll forzato. Il nastro NUOVA resta per tutta la
// visita corrente (regola 100).
let missioneNuovaDaScorrereId = null;
let timerEvidenziaMissioneNuova = null;

function catturaPrimaMissioneNuovaDaScorrere(uData) {
    try {
        const viste = getMissioniVisteSalvati();
        const nuove = new Set(getIdMissioniAttuali(uData)
            .filter(id => !viste.includes(id)));
        if (!nuove.size) return null;
        const ordineRarita = { COMUNE: 0, RARA: 1, EPICA: 2, LEGGENDARIA: 3 };
        const ordinate = ottieniListaTraguardi(uData || {})
            .map((t, idx) => ({ t, idx }))
            .sort((a, b) =>
                ((ordineRarita[raritaMissione(a.t)] ?? 1) -
                 (ordineRarita[raritaMissione(b.t)] ?? 1)) || (a.idx - b.idx));
        const prima = ordinate.find(({ t, idx }) =>
            nuove.has(String(t.id || t.titolo || idx)));
        return prima
            ? String(prima.t.id || prima.t.titolo || prima.idx)
            : null;
    } catch (e) {
        return null;
    }
}

function trovaCartaMissione(id) {
    const grid = document.getElementById("badge-grid-container");
    if (!grid || !grid.querySelectorAll) return null;
    const carte = grid.querySelectorAll(".collectible-card[data-missione-id]");
    for (const carta of carte) {
        if (carta.dataset && String(carta.dataset.missioneId) === String(id)) {
            return carta;
        }
    }
    return null;
}

// Dopo il render: scroll centrato sulla carta catturata, con
// breve evidenziazione bordo/bagliore (2s, oltre il nastro
// NUOVA). Se la carta non e' presente per filtro/stato, mostra
// tutte le missioni (reset filtri) e riprova una volta; se
// manca ancora, fallback in cima senza errori. Reduced-motion:
// scroll istantaneo.
function scorriAllaMissioneNuovaSePendente() {
    const id = missioneNuovaDaScorrereId;
    if (!id) return;
    missioneNuovaDaScorrereId = null;
    const esegui = () => {
        let screen = null;
        try {
            screen = document.getElementById("missioni-screen");
            if (!screen || screen.style.display === "none") return;
            let carta = trovaCartaMissione(id);
            if (!carta && (filtroMissioniCorrente !== "tutte" ||
                           filtroRaritaCorrente !== "tutte")) {
                resettaFiltriMissioni();
                renderizzaTraguardi(ultimiDatiUtenteMissioni);
                carta = trovaCartaMissione(id);
            }
            if (!carta) {
                screen.scrollTop = 0;
                return;
            }
            if (timerEvidenziaMissioneNuova) {
                clearTimeout(timerEvidenziaMissioneNuova);
            }
            carta.classList.add("missione-nuova-evidenziata");
            timerEvidenziaMissioneNuova = setTimeout(() => {
                carta.classList.remove("missione-nuova-evidenziata");
                timerEvidenziaMissioneNuova = null;
            }, 2000);
            const riduciMovimento = typeof window !== "undefined" &&
                window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            carta.scrollIntoView({
                behavior: riduciMovimento ? "auto" : "smooth",
                block: "center",
                inline: "nearest"
            });
        } catch (e) {
            try { if (screen) screen.scrollTop = 0; } catch (e2) {}
        }
    };
    // Doppio frame: layout delle carte assestato dopo il render.
    if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => requestAnimationFrame(esegui));
    } else {
        esegui();
    }
}

function updateHomeNewMissionButton(uData) {
    if (uData && Object.keys(uData).length) {
        verificaMissioniCompletate(uData);
        aggiornaPalliniNav(uData);
    }
    const container = document.getElementById("home-new-mission-container");
    if (!container) return;
    const hasNew = ciSonoNuoveMissioni(uData);
    container.style.display = hasNew ? "block" : "none";

    if (hasNew) {
        let iconEl = container.querySelector("i");
        if (!iconEl) {
            iconEl = document.createElement("i");
            const target = container.querySelector("button") || container;
            target.prepend(iconEl);
        }
        iconEl.className = "fa-solid fa-rocket";
        iconEl.style.color = "#FFFFFF";
        mostraModaleNuovaMissioneSeServe(uData);
    }
}




// OVERLAY CARICAMENTO E SCHELETRI
function mostraOverlayCaricamento(titolo) {
    const overlay = document.getElementById("loading-overlay");
    const title = document.getElementById("loading-overlay-title");
    if (title && titolo) title.textContent = titolo;
    if (overlay) overlay.style.display = "flex";
}
function aggiornaOverlayCaricamento(titolo) {
    const title = document.getElementById("loading-overlay-title");
    if (title && titolo) title.textContent = titolo;
}
function nascondiOverlayCaricamento() {
    const overlay = document.getElementById("loading-overlay");
    if (overlay) overlay.style.display = "none";
}
function htmlScheletriPodio() {
    let html = "";
    for (let i = 0; i < 3; i++) {
        html += `<div class="skeleton-podium-row" aria-hidden="true"><div class="skeleton-circle"></div><div class="skeleton-lines"><div class="skeleton-line"></div><div class="skeleton-line small"></div></div><div class="skeleton-score"></div></div>`;
    }
    return html;
}
function htmlScheletriTabella(colonne) {
    let html = "";
    for (let i = 0; i < 4; i++) {
        html += `<tr class="skeleton-row" aria-hidden="true"><td colspan="${colonne}"><div class="skeleton-line"></div><div class="skeleton-line small"></div></td></tr>`;
    }
    return html;
}

// CODA MODALI: una alla volta, in ordine di priorita' di accodamento.
// La modale voti/podio viene accodata prima di quella missioni.
let codaModali = [];
let modaleInCorso = false;
let tipoModaleInCorso = null;
// In pausa quando l'utente lascia la homepage dalla modale voti
// ("Vai alla classifica"): la modale successiva aspetta il ritorno in homepage.
let codaModaliInPausa = false;
let sospendiModaliPerDraft = false;
// [103] Onboarding nuovo utente + tour: stato della sequenza
// (benvenuto -> installazione -> proposta tour), per account.
let onboardingUidCorrente = null;
let onboardingPassoCorrente = null; // "benvenuto" | "installa" | "tour"
let onboardingAccodato = false; // sequenza in coda o in corso
let onboardingCompletatoSessione = false;
let onboardingInstallaInAttesaPrompt = false;
let tourAttivo = false;
let tourInAvvio = false;
let tappaTourCorrente = 0;

function accodaModale(tipo, mostraFn) {
    if (tipo === tipoModaleInCorso) return;
    if (codaModali.some(m => m.tipo === tipo)) return;
    codaModali.push({ tipo, mostraFn });
    processaCodaModali();
}

function processaCodaModali() {
    if (modaleInCorso || codaModaliInPausa || codaModali.length === 0) return;
    const prossima = codaModali.shift();
    modaleInCorso = true;
    tipoModaleInCorso = prossima.tipo;
    prossima.mostraFn();
}

function rilasciaCodaModali() {
    modaleInCorso = false;
    tipoModaleInCorso = null;
    setTimeout(processaCodaModali, 250);
}

const STORAGE_KEY_MODALE_VOTI_VISTA = "1di5_modale_voti_vista_giornata";
let modaleVotiGiornataCorrente = null;
let modaleVotiUidCorrente = null;

// Chiave per account: sullo stesso telefono/browser ogni utente
// deve vedere la propria modale una volta per giornata.
function chiaveModaleVotiVista(uid) {
    return STORAGE_KEY_MODALE_VOTI_VISTA + "_" + (uid || "anon");
}

function verificaModaleVoti() {
    if (!currentUser || !isVotiOkAvailable) return;
    const giornata = getUltimaGiornataConVoti();

    let vista = 0;
    try { vista = Number(localStorage.getItem(chiaveModaleVotiVista(currentUser.uid))) || 0; } catch (e) {}
    // Controllo anche sul documento utente in Firestore: la modale deve
    // comparire una sola volta, al primo login dopo la giornata, anche
    // cambiando telefono/browser o se localStorage viene cancellato.
    if (Array.isArray(allUsersSnapshotCache)) {
        const mioDoc = allUsersSnapshotCache.find(u => u.userId === currentUser.uid);
        if (mioDoc && Number(mioDoc.modaleVotiVistaGiornata) > vista) {
            vista = Number(mioDoc.modaleVotiVistaGiornata);
        }
    }
    if (vista >= giornata) return;

    // Serve lo snapshot di tutti gli utenti per calcolare le posizioni.
    if (!Array.isArray(allUsersSnapshotCache) || allUsersSnapshotCache.length === 0) return;

    const listaGiornata = [];
    allUsersSnapshotCache.forEach(userEntry => {
        (userEntry.squadre || []).forEach(sq => {
            const g = sq.giornata !== undefined ? Number(sq.giornata) : 8;
            const haVoti = sq.punteggioTotale !== null && sq.punteggioTotale !== undefined;
            if (g === giornata && haVoti && !sq.isTest) {
                listaGiornata.push({
                    userId: userEntry.userId,
                    nomeSquadra: sq.nomeSquadra || "Squadra",
                    punteggio: Number(sq.punteggioTotale) || 0,
                    budgetResiduo: sq.budget !== undefined && sq.budget !== null ? Number(sq.budget) : 0
                });
            }
        });
    });

    const mie = listaGiornata.filter(x => x.userId === currentUser.uid);
    if (mie.length === 0) return; // nessuna squadra in giornata: niente modale

    listaGiornata.sort((a, b) =>
        b.punteggio !== a.punteggio ? b.punteggio - a.punteggio : b.budgetResiduo - a.budgetResiduo
    );
    listaGiornata.forEach((item, idx) => { item.rank = idx + 1; });

    const mieConRango = listaGiornata.filter(x => x.userId === currentUser.uid);
    const migliore = mieConRango[0];
    const altreSulPodio = mieConRango.filter(x => x.rank <= 3).length - 1;

    accodaModale("voti", () => mostraModaleVoti(giornata, migliore, altreSulPodio));
}


function generaEffettoPodio(rank) {
    const fx = document.getElementById("votes-modal-fx");
    if (!fx) return;
    fx.innerHTML = "";
    if (rank === 1) {
        const colori = ["#ffd23f", "#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#ffffff"];
        for (let i = 0; i < 70; i++) {
            const pezzo = document.createElement("i");
            pezzo.className = "confetti-piece";
            pezzo.style.left = (Math.random() * 100) + "%";
            pezzo.style.background = colori[i % colori.length];
            pezzo.style.animationDelay = (Math.random() * 0.9) + "s";
            pezzo.style.transform = "rotate(" + (Math.random() * 180) + "deg)";
            fx.appendChild(pezzo);
        }
    } else if (rank === 2 || rank === 3) {
        for (let i = 0; i < 28; i++) {
            const stella = document.createElement("i");
            stella.className = "spark-star";
            stella.textContent = "✦";
            stella.style.left = (4 + Math.random() * 92) + "%";
            stella.style.top = (4 + Math.random() * 88) + "%";
            stella.style.fontSize = (10 + Math.random() * 16) + "px";
            stella.style.animationDelay = (Math.random() * 0.8) + "s";
            fx.appendChild(stella);
        }
    }
}

function mostraModaleVoti(giornata, migliore, altreSulPodio) {
    modaleVotiGiornataCorrente = giornata;
    modaleVotiUidCorrente = currentUser ? currentUser.uid : null;
    const modal = document.getElementById("votes-modal");
    const card = document.getElementById("votes-modal-card");
    const icon = document.getElementById("votes-modal-icon");
    const title = document.getElementById("votes-modal-title");
    const text = document.getElementById("votes-modal-text");
    if (!modal || !card || !icon || !title || !text) { rilasciaCodaModali(); return; }

    const varianti = { 1: "gold", 2: "silver", 3: "bronze" };
    if (migliore && migliore.rank <= 3) {
        card.className = `new-mission-modal-card votes-modal-card ${varianti[migliore.rank]}`;
        icon.className = "fa-solid fa-trophy";
        title.textContent = `Hai conquistato il ${migliore.rank}° posto!`;
        text.textContent = `${migliore.nomeSquadra} · ${migliore.punteggio} pt · Giornata ${giornata}` +
            (altreSulPodio > 0 ? ` — e ${altreSulPodio === 1 ? "un'altra squadra" : altreSulPodio + " altre squadre"} sul podio!` : "");
    } else {
        card.className = "new-mission-modal-card votes-modal-card green";
        icon.className = "fa-solid fa-circle-check";
        title.textContent = `Voti giornata ${giornata} disponibili!`;
        text.textContent = "Scopri come si sono classificate le tue squadre.";
    }
    window.__podioDaCondividere = (migliore && migliore.rank <= 3)
        ? { rank: migliore.rank, nomeSquadra: migliore.nomeSquadra, punteggio: migliore.punteggio, giornata: giornata } : null;
    const btnSharePodio = document.getElementById("votes-modal-share");
    if (btnSharePodio) btnSharePodio.style.display = window.__podioDaCondividere ? "" : "none";
    generaEffettoPodio(migliore && migliore.rank <= 3 ? migliore.rank : 0);
    modal.style.display = "flex";
    // Segnata come vista appena compare: e' il messaggio del primo login
    // dopo la giornata, una volta sola anche se l'utente chiude l'app
    // senza premere nessun pulsante.
    segnaModaleVotiComeVista();
}

function segnaModaleVotiComeVista() {
    if (modaleVotiGiornataCorrente === null) return;
    try { localStorage.setItem(chiaveModaleVotiVista(modaleVotiUidCorrente), String(modaleVotiGiornataCorrente)); } catch (e) {}
    // Salvataggio anche sul documento utente: cosi' la modale non
    // ricompare ai login successivi, su nessun dispositivo.
    if (modaleVotiUidCorrente && typeof db !== "undefined") {
        db.collection("utenti").doc(modaleVotiUidCorrente)
            .update({ modaleVotiVistaGiornata: modaleVotiGiornataCorrente })
            .catch(() => {});
        if (Array.isArray(allUsersSnapshotCache)) {
            const mioDoc = allUsersSnapshotCache.find(u => u.userId === modaleVotiUidCorrente);
            if (mioDoc) mioDoc.modaleVotiVistaGiornata = modaleVotiGiornataCorrente;
        }
    }
}

// Segna i voti di una giornata come visti (localStorage + Firestore):
// usato anche entrando in Classifiche, cosi' il pallino rosso non
// ricompare tornando in Home.
function segnaVotiGiornataVisti(giornata) {
    if (!currentUser || !giornata) return;
    try { localStorage.setItem(chiaveModaleVotiVista(currentUser.uid), String(giornata)); } catch (e) {}
    if (typeof db !== "undefined") {
        db.collection("utenti").doc(currentUser.uid)
            .update({ modaleVotiVistaGiornata: giornata }).catch(() => {});
        if (Array.isArray(allUsersSnapshotCache)) {
            const mioDoc = allUsersSnapshotCache.find(u => u.userId === currentUser.uid);
            if (mioDoc) mioDoc.modaleVotiVistaGiornata = giornata;
        }
    }
}

function chiudiModaleVoti() {
    segnaModaleVotiComeVista();
    const modal = document.getElementById("votes-modal");
    if (modal) modal.style.display = "none";
    rilasciaCodaModali();
}

function vaiAllaClassificaDaModale() {
    const giornata = modaleVotiGiornataCorrente;
    // La modale missione in coda non deve comparire sopra la classifica:
    // aspetta che l'utente torni in homepage.
    codaModaliInPausa = true;
    chiudiModaleVoti();
    apriSchermataClassifica(giornata);
}

// ===== MISTER DEL MESE (inizio) =====
// Titolo mensile: per ogni mese calendario si sommano i punti di
// TUTTE le squadre con punteggio definitivo (test escluse) iscritte
// da ogni Mister nelle giornate che INIZIANO in quel mese. Il mese
// di una giornata viene dalle date gia' nel codice
// (CALENDARIO_FALLBACK: giornate 8-19, ottobre 2026 - gennaio 2027).
// Giornate fuori da quel calendario non hanno una data di inizio e
// non contano per nessun mese: per febbraio 2027 in poi vanno
// aggiunte le giornate 20+ a CALENDARIO_FALLBACK con inizio/fine,
// altrimenti banner, classifica del mese e annuncio del titolo di
// gennaio restano fermi (come il resto dell'app, che senza quelle
// date non sa nemmeno quale sia la giornata attiva).
// Parita': meno squadre conteggiate, poi miglior singola squadra,
// poi ordine alfabetico. Retroattivo: i mesi gia' chiusi vengono
// calcolati dai dati esistenti (titoli in Statistiche, missione), ma
// l'annuncio in modale riguarda solo l'ultimo mese chiuso non
// ancora visto: niente raffica storica alla prima apertura. E lo
// vede solo chi era gia' iscritto durante quel mese: un nuovo
// iscritto non riceve annunci di mesi precedenti alla sua
// iscrizione (classifica del mese e missione restano invece
// retroattivi e visibili a tutti, e' la storia del gioco).
const NOMI_MESI_1DI5 = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
    "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const STORAGE_KEY_MISTER_MESE_VISTO = "1di5_mister_del_mese_annuncio_visto";
let meseClassificaSelezionato = null;
let modaleMisterMeseChiaveCorrente = null;
let modaleMisterMeseUidCorrente = null;

function chiaveMeseDaData(data) {
    const d = data instanceof Date ? data : new Date(data);
    if (isNaN(d.getTime())) return null;
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

function chiaveMeseGiornata(giornata) {
    const info = CALENDARIO_FALLBACK[Number(giornata)];
    return info && info.inizio ? chiaveMeseDaData(info.inizio) : null;
}

function giornateDelMese(chiaveMese) {
    return Object.keys(CALENDARIO_FALLBACK)
        .map(n => parseInt(n, 10))
        .filter(g => chiaveMeseGiornata(g) === chiaveMese)
        .sort((a, b) => a - b);
}

function mesiConGiornate() {
    return [...new Set(Object.keys(CALENDARIO_FALLBACK)
        .map(g => chiaveMeseGiornata(g)).filter(Boolean))].sort();
}

function nomeMeseLungo(chiaveMese, maiuscola) {
    const parti = String(chiaveMese || "").split("-");
    const mese = NOMI_MESI_1DI5[Number(parti[1]) - 1];
    if (!mese) return String(chiaveMese || "");
    const nome = maiuscola ? mese.charAt(0).toUpperCase() + mese.slice(1) : mese;
    return nome + " " + parti[0];
}

function nomeMeseSolo(chiaveMese, maiuscola) {
    const parti = String(chiaveMese || "").split("-");
    const mese = NOMI_MESI_1DI5[Number(parti[1]) - 1] || "";
    return maiuscola && mese ? mese.charAt(0).toUpperCase() + mese.slice(1) : mese;
}

function formattaPuntiMese(n) {
    const valore = Math.round((Number(n) || 0) * 100) / 100;
    return valore.toLocaleString("it-IT", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function contestoMisterMese(opzioni) {
    const o = opzioni || {};
    return {
        adesso: o.adesso ? new Date(o.adesso) : new Date(),
        ultimaGiornataVoti: o.ultimaGiornataVoti !== undefined
            ? Number(o.ultimaGiornataVoti) : getUltimaGiornataConVoti(),
        votiDisponibili: o.votiDisponibili !== undefined
            ? !!o.votiDisponibili : !!isVotiOkAvailable
    };
}

// Giornata definitiva: precedente all'ultima con voti, oppure
// l'ultima stessa con il file voti disponibile (stessa regola
// usata per le stanze terminate della missione Signore delle Stanze).
function giornataDefinitivaMese(giornata, opzioni) {
    const ctx = contestoMisterMese(opzioni);
    const g = Number(giornata);
    if (g < ctx.ultimaGiornataVoti) return true;
    return g === ctx.ultimaGiornataVoti && ctx.votiDisponibili;
}

// Mese concluso per titolo/albo/missione/annuncio: mese calendario
// finito E ultima giornata del mese con voti definitivi. Cosi' il
// titolo non viene assegnato prima che i punti siano definitivi,
// anche se il mese finisce prima dell'uscita dei voti.
function meseConcluso(chiaveMese, opzioni) {
    const ctx = contestoMisterMese(opzioni);
    const giornate = giornateDelMese(chiaveMese);
    if (!giornate.length) return false;
    const parti = String(chiaveMese).split("-");
    const inizioMeseSuccessivo = new Date(Number(parti[0]), Number(parti[1]), 1);
    if (ctx.adesso < inizioMeseSuccessivo) return false;
    return giornataDefinitivaMese(giornate[giornate.length - 1], ctx);
}

// Logica pura (testabile): snapshot utenti passato esplicitamente,
// nella forma di allUsersSnapshotCache ({userId, username, squadre}).
function calcolaClassificaMisterMese(utentiSnapshot, chiaveMese) {
    const perMister = new Map();
    (utentiSnapshot || []).forEach(userEntry => {
        if (!userEntry || !userEntry.userId) return;
        (userEntry.squadre || []).forEach(sq => {
            if (!sq || sq.isTest) return;
            if (sq.punteggioTotale === null || sq.punteggioTotale === undefined) return;
            const punti = Number(sq.punteggioTotale);
            if (!Number.isFinite(punti)) return;
            const g = sq.giornata !== undefined ? Number(sq.giornata) : 8;
            if (chiaveMeseGiornata(g) !== chiaveMese) return;
            let riga = perMister.get(userEntry.userId);
            if (!riga) {
                riga = {
                    userId: userEntry.userId,
                    username: userEntry.username || "Utente",
                    punti: 0,
                    numeroSquadre: 0,
                    migliorSingola: null
                };
                perMister.set(userEntry.userId, riga);
            }
            riga.punti += punti;
            riga.numeroSquadre += 1;
            if (riga.migliorSingola === null || punti > riga.migliorSingola) {
                riga.migliorSingola = punti;
            }
        });
    });
    const lista = Array.from(perMister.values());
    lista.forEach(riga => { riga.punti = Math.round(riga.punti * 100) / 100; });
    lista.sort((a, b) => {
        if (b.punti !== a.punti) return b.punti - a.punti;
        if (a.numeroSquadre !== b.numeroSquadre) return a.numeroSquadre - b.numeroSquadre;
        if (b.migliorSingola !== a.migliorSingola) return b.migliorSingola - a.migliorSingola;
        const perNome = String(a.username).localeCompare(String(b.username), "it", { sensitivity: "base" });
        if (perNome !== 0) return perNome;
        return String(a.userId).localeCompare(String(b.userId));
    });
    lista.forEach((riga, idx) => { riga.rank = idx + 1; });
    return lista;
}

// Albo d'oro: un vincitore per ogni mese concluso con almeno una
// squadra con punteggio definitivo. Retroattivo dai dati esistenti.
function alboMisterDelMese(utentiSnapshot, opzioni) {
    return mesiConGiornate()
        .filter(chiave => meseConcluso(chiave, opzioni))
        .map(chiave => {
            const classifica = calcolaClassificaMisterMese(utentiSnapshot, chiave);
            return { chiave, mese: nomeMeseLungo(chiave, true), classifica, vincitore: classifica[0] || null };
        })
        .filter(voce => voce.vincitore);
}

// Snapshot con le squadre fresche dell'utente in esame al posto
// della copia in cache (profilo/missioni leggono il suo documento
// appena scaricato): i suoi punti sono quelli veri, gli altri
// restano quelli dello snapshot.
function snapshotConUtenteAggiornato(snapshot, uData) {
    const base = Array.isArray(snapshot) ? snapshot.slice() : [];
    const uid = uData && uData.uid;
    if (!uid || !Array.isArray(uData.squadre)) return base;
    const idx = base.findIndex(u => u.userId === uid);
    const voce = {
        userId: uid,
        username: getRealUsername(uData, (currentUser && uid === currentUser.uid) ? currentUser : null),
        photoURL: uData.photoURL || (idx >= 0 ? base[idx].photoURL : null),
        creatoIl: uData.creatoIl || (idx >= 0 ? base[idx].creatoIl : null) || null,
        onboardingVisto: uData.onboardingVisto === true ||
            (idx >= 0 && base[idx].onboardingVisto === true),
        tourVisto: uData.tourVisto === true ||
            (idx >= 0 && base[idx].tourVisto === true),
        squadre: uData.squadre
    };
    if (idx >= 0) base[idx] = Object.assign({}, base[idx], voce);
    else base.push(voce);
    return base;
}

// Stato titoli per un utente (missione N° 24 e Statistiche).
// Senza snapshot utenti i titoli restano vuoti: niente falsi
// completamenti finche' i dati di tutti non sono arrivati.
function statoMisterDelMese(uData) {
    const uid = (uData && uData.uid) || null;
    if (uData && Array.isArray(uData.misterDelMeseTitoli)) {
        return { uid, titoli: uData.misterDelMeseTitoli, albo: uData.misterDelMeseTitoli, datiPronti: true };
    }
    const snapshotGrezzo = (uData && Array.isArray(uData.utentiSnapshotMese))
        ? uData.utentiSnapshotMese : allUsersSnapshotCache;
    const snapshot = snapshotConUtenteAggiornato(snapshotGrezzo, uData);
    const opzioni = (uData && uData.misterDelMeseContesto) || undefined;
    const albo = alboMisterDelMese(snapshot, opzioni);
    return {
        uid,
        albo,
        titoli: uid ? albo.filter(voce => voce.vincitore.userId === uid) : [],
        datiPronti: Array.isArray(snapshot) && snapshot.length > 0
    };
}

function chiaveAnnuncioMisterMeseVisto(uid) {
    return STORAGE_KEY_MISTER_MESE_VISTO + "_" + (uid || "anon");
}

function meseAnnuncioGiaVisto(uid, opzioni) {
    if (opzioni && opzioni.vistoMese) return String(opzioni.vistoMese);
    let visto = "";
    try { visto = localStorage.getItem(chiaveAnnuncioMisterMeseVisto(uid)) || ""; } catch (e) {}
    if (Array.isArray(allUsersSnapshotCache)) {
        const mioDoc = allUsersSnapshotCache.find(u => u.userId === uid);
        if (mioDoc && mioDoc.misterDelMeseAnnuncioVistoMese &&
            String(mioDoc.misterDelMeseAnnuncioVistoMese) > visto) {
            visto = String(mioDoc.misterDelMeseAnnuncioVistoMese);
        }
    }
    if (typeof ultimiDatiUtenteMissioni === "object" && ultimiDatiUtenteMissioni &&
        ultimiDatiUtenteMissioni.uid === uid &&
        ultimiDatiUtenteMissioni.misterDelMeseAnnuncioVistoMese &&
        String(ultimiDatiUtenteMissioni.misterDelMeseAnnuncioVistoMese) > visto) {
        visto = String(ultimiDatiUtenteMissioni.misterDelMeseAnnuncioVistoMese);
    }
    return visto;
}

// Data di iscrizione dell'account, in qualunque forma arrivi:
// creatoIl del documento utente (Timestamp Firestore con toDate()
// o con seconds/_seconds, Date, stringa ISO, millisecondi) oppure
// creationTime dell'auth Firebase (stringa). null se non leggibile.
function dataIscrizioneAccount(valore) {
    if (valore === null || valore === undefined || valore === "") return null;
    let data = null;
    if (valore instanceof Date) {
        data = valore;
    } else if (typeof valore === "object" && typeof valore.toDate === "function") {
        try { data = valore.toDate(); } catch (e) { data = null; }
    } else if (typeof valore === "object" &&
        (typeof valore.seconds === "number" || typeof valore._seconds === "number")) {
        const secondi = typeof valore.seconds === "number" ? valore.seconds : valore._seconds;
        data = new Date(secondi * 1000);
    } else if (typeof valore === "number") {
        data = new Date(valore);
    } else if (typeof valore === "string") {
        data = new Date(valore);
    }
    return (data instanceof Date && !isNaN(data.getTime())) ? data : null;
}

// Data di creazione dell'account di questo uid: prima creatoIl del
// documento utente (snapshot, poi dati utente gia' in memoria),
// poi creationTime dell'auth. Se opzioni porta creatoIl o
// creationTime (anche null, per i test) valgono solo quelli e non
// si guardano i dati globali.
function dataCreazioneAccountMisterMese(utentiSnapshot, uid, opzioni) {
    if (opzioni && ("creatoIl" in opzioni || "creationTime" in opzioni)) {
        return dataIscrizioneAccount(opzioni.creatoIl) ||
            dataIscrizioneAccount(opzioni.creationTime);
    }
    if (Array.isArray(utentiSnapshot)) {
        const mioDoc = utentiSnapshot.find(u => u.userId === uid);
        const daSnapshot = dataIscrizioneAccount(mioDoc && mioDoc.creatoIl);
        if (daSnapshot) return daSnapshot;
    }
    if (typeof ultimiDatiUtenteMissioni === "object" && ultimiDatiUtenteMissioni &&
        ultimiDatiUtenteMissioni.uid === uid) {
        const daMemoria = dataIscrizioneAccount(ultimiDatiUtenteMissioni.creatoIl);
        if (daMemoria) return daMemoria;
    }
    if (typeof currentUser !== "undefined" && currentUser &&
        currentUser.uid === uid && currentUser.metadata) {
        return dataIscrizioneAccount(currentUser.metadata.creationTime);
    }
    return null;
}

// Prova di esistenza senza data di iscrizione: almeno una squadra
// in quel mese o in un mese precedente (giornata senza mese noto
// nel calendario non prova niente). Le squadre di test contano
// come prova: dimostrano che l'account esisteva gia'.
function haSquadraEntroMese(utentiSnapshot, uid, chiaveMese) {
    if (!Array.isArray(utentiSnapshot)) return false;
    const mioDoc = utentiSnapshot.find(u => u.userId === uid);
    if (!mioDoc || !Array.isArray(mioDoc.squadre)) return false;
    return mioDoc.squadre.some(sq => {
        if (!sq) return false;
        const g = sq.giornata !== undefined ? Number(sq.giornata) : 8;
        const chiaveGiornata = chiaveMeseGiornata(g);
        return !!chiaveGiornata && chiaveGiornata <= chiaveMese;
    });
}

// L'account esisteva gia' durante il mese? Con la data di
// iscrizione: creato prima dell'inizio del mese successivo
// (iscritto in quel mese, anche l'ultimo giorno, conta). Senza
// data (creatoIl e creationTime mancanti): conta solo la prova
// delle squadre; senza nessuna evidenza niente annuncio storico,
// gli annunci partono dai mesi in cui l'account lascia una
// squadra, cioe' dai mesi futuri rispetto all'iscrizione.
function accountEsistevaDuranteMese(utentiSnapshot, uid, chiaveMese, opzioni) {
    const creato = dataCreazioneAccountMisterMese(utentiSnapshot, uid, opzioni);
    if (creato) {
        const parti = String(chiaveMese).split("-");
        const inizioMeseSuccessivo = new Date(Number(parti[0]), Number(parti[1]), 1);
        return creato < inizioMeseSuccessivo;
    }
    return haSquadraEntroMese(utentiSnapshot, uid, chiaveMese);
}

// Solo l'ultimo mese concluso con un vincitore, e solo se questo
// account non lo ha gia' visto: i mesi storici precedenti restano
// nei titoli in Statistiche/missione, senza raffica di modali. In piu'
// l'annuncio va solo a chi era gia' iscritto durante quel mese
// (il vincitore ovviamente sempre): per chi si e' iscritto dopo,
// o non ha nessuna evidenza di esistenza in quel mese, niente
// modale e il mese viene segnato visto in silenzio, cosi' non
// resta in sospeso e il prossimo mese annunciato sara' il primo
// successivo alla sua iscrizione. Classifica del mese e
// missione non sono filtrati: i mesi passati restano visibili
// a tutti nella classifica Mister del Mese in Classifiche.
function valutaAnnuncioMisterDelMese(utentiSnapshot, uid, opzioni) {
    const albo = alboMisterDelMese(utentiSnapshot, opzioni);
    if (!albo.length) return { annuncio: null, meseDaSegnareVistoSilenziosamente: null };
    const ultimo = albo[albo.length - 1];
    if (meseAnnuncioGiaVisto(uid, opzioni) >= ultimo.chiave) {
        return { annuncio: null, meseDaSegnareVistoSilenziosamente: null };
    }
    const miaRiga = ultimo.classifica.find(r => r.userId === uid) || null;
    const sonoVincitore = !!(miaRiga && miaRiga.rank === 1);
    if (!sonoVincitore &&
        !accountEsistevaDuranteMese(utentiSnapshot, uid, ultimo.chiave, opzioni)) {
        return { annuncio: null, meseDaSegnareVistoSilenziosamente: ultimo.chiave };
    }
    return {
        annuncio: Object.assign({}, ultimo, { miaRiga, sonoVincitore }),
        meseDaSegnareVistoSilenziosamente: null
    };
}

function annuncioMisterDelMeseDaMostrare(utentiSnapshot, uid, opzioni) {
    return valutaAnnuncioMisterDelMese(utentiSnapshot, uid, opzioni).annuncio;
}

function giornateMancantiMese(chiaveMese, opzioni) {
    return giornateDelMese(chiaveMese)
        .filter(g => !giornataDefinitivaMese(g, opzioni)).length;
}

function mesiSelezionabiliClassifica(opzioni) {
    const ctx = contestoMisterMese(opzioni);
    const corrente = chiaveMeseDaData(ctx.adesso);
    return mesiConGiornate().filter(chiave => chiave <= corrente);
}

function meseDefaultClassifica(opzioni) {
    const mesi = mesiSelezionabiliClassifica(opzioni);
    return mesi.length ? mesi[mesi.length - 1] : null;
}

// --- Banner Home: mese in corso, sotto il banner stato voti,
// senza disturbare il box draft (che sta sopra, invariato). ---
function aggiornaBannerMisterDelMeseHome() {
    const container = document.getElementById("home-mister-mese-container");
    if (!container) return;
    const chiave = chiaveMeseDaData(new Date());
    if (!giornateDelMese(chiave).length ||
        !Array.isArray(allUsersSnapshotCache) || !allUsersSnapshotCache.length) {
        container.style.display = "none";
        return;
    }
    const classifica = calcolaClassificaMisterMese(allUsersSnapshotCache, chiave);
    const leader = classifica[0] || null;
    const mancanti = giornateMancantiMese(chiave);
    const titolo = document.getElementById("home-mister-mese-title");
    const sotto = document.getElementById("home-mister-mese-sub");
    if (titolo) titolo.textContent = "Mister del Mese di " + nomeMeseSolo(chiave, false);
    if (sotto) {
        const coda = mancanti === 0
            ? "Tutte le giornate del mese sono chiuse: titolo a inizio " +
                nomeMeseSolo(chiaveMeseDaData(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)), false) + "."
            : (mancanti === 1
                ? "Manca 1 giornata alla fine del mese."
                : "Mancano " + mancanti + " giornate alla fine del mese.");
        sotto.textContent = leader
            ? "In testa: " + leader.username + " con " + formattaPuntiMese(leader.punti) + " punti. " + coda
            : "Nessun punto definitivo ancora. " + coda;
    }
    const btn = document.getElementById("home-mister-mese-btn");
    if (btn) btn.onclick = () => apriClassificaMisterDelMese(chiave);
    container.style.display = "block";
}

// --- Classifica del mese in Classifiche (terza vista) ---
function selezionaMeseClassifica(chiave) {
    renderClassificaMisterDelMese(chiave);
}

function renderClassificaMisterDelMese(chiaveScelta) {
    const pillsEl = document.getElementById("mese-pills-container");
    const regolaEl = document.getElementById("mese-regola-text");
    const righeEl = document.getElementById("mese-ranking-rows");
    const miaEl = document.getElementById("mese-my-position");
    if (!pillsEl || !righeEl) return;
    const mesi = mesiSelezionabiliClassifica();
    if (!mesi.length) {
        pillsEl.innerHTML = "";
        if (regolaEl) regolaEl.textContent = "Nessun mese di campionato ancora iniziato.";
        righeEl.innerHTML = '<div class="mese-empty">La classifica del mese apparirà con la prima giornata.</div>';
        if (miaEl) miaEl.style.display = "none";
        return;
    }
    let chiave = chiaveScelta || meseClassificaSelezionato || meseDefaultClassifica();
    if (!mesi.includes(chiave)) chiave = meseDefaultClassifica();
    meseClassificaSelezionato = chiave;

    pillsEl.innerHTML = mesi.map(m =>
        '<button type="button" class="mese-pill' + (m === chiave ? " active" : "") +
        '" onclick="selezionaMeseClassifica(\'' + m + '\')" aria-pressed="' + (m === chiave) + '">' +
        escapeHtmlStanze(nomeMeseLungo(m, true)) + "</button>"
    ).join("");
    const attiva = pillsEl.querySelector(".mese-pill.active");
    if (attiva) pillsEl.scrollLeft = Math.max(0, attiva.offsetLeft - 12);

    const giornate = giornateDelMese(chiave);
    const concluso = meseConcluso(chiave);
    const classifica = calcolaClassificaMisterMese(allUsersSnapshotCache, chiave);
    if (regolaEl) {
        regolaEl.innerHTML = "<strong>Mister del Mese di " + escapeHtmlStanze(nomeMeseSolo(chiave, false)) +
            ":</strong> somma dei punti di tutte le squadre con punteggio definitivo iscritte nelle giornate " +
            giornate.join(", ") + " (giornate che iniziano in questo mese). A parità di punti viene prima chi ha " +
            "schierato <strong>meno squadre</strong>, poi la miglior singola squadra, poi l'ordine alfabetico." +
            (concluso ? " Mese concluso: il primo è il Mister del Mese."
                : " Mese in corso: classifica aggiornata a ogni giornata con voti definitivi.");
    }
    aggiornaIntestazioneClassifica();

    const miaRiga = currentUser ? classifica.find(r => r.userId === currentUser.uid) : null;
    if (miaEl) {
        if (miaRiga) {
            miaEl.style.display = "block";
            miaEl.innerHTML = '<i class="fa-solid fa-user-tie"></i> Sei <strong>' + miaRiga.rank +
                '°</strong> con <strong>' + formattaPuntiMese(miaRiga.punti) + " pt</strong> · " +
                miaRiga.numeroSquadre + (miaRiga.numeroSquadre === 1 ? " squadra" : " squadre");
        } else {
            miaEl.style.display = "none";
            miaEl.innerHTML = "";
        }
    }

    if (!classifica.length) {
        righeEl.innerHTML = '<div class="mese-empty">Nessuna squadra con punteggio definitivo in questo mese, per ora.</div>';
        return;
    }
    righeEl.innerHTML = classifica.map(riga => {
        const podio = riga.rank <= 3 ? " mese-rank-" + riga.rank : "";
        const mio = currentUser && riga.userId === currentUser.uid ? " mese-rank-mine" : "";
        const corona = riga.rank === 1
            ? ' <i class="fa-solid fa-crown mese-crown" title="' +
                (concluso ? "Mister del Mese" : "In testa") + '"></i>' : "";
        return '<div class="mese-rank-row' + podio + mio + '">' +
            '<span class="mese-rank-pos">' + riga.rank + "°</span>" +
            '<span class="mese-rank-main">' +
                '<button type="button" class="mese-rank-name" onclick="apriProfiloUtente(\'' +
                    escapeHtmlStanze(riga.userId) + '\')">' + escapeHtmlStanze(riga.username) + corona + "</button>" +
                '<span class="mese-rank-sub">' + riga.numeroSquadre +
                    (riga.numeroSquadre === 1 ? " squadra" : " squadre") +
                    " · miglior singola " + formattaPuntiMese(riga.migliorSingola) + "</span>" +
            "</span>" +
            '<span class="mese-rank-pts">' + formattaPuntiMese(riga.punti) + " pt</span>" +
        "</div>";
    }).join("");
}

async function apriClassificaMisterDelMese(chiave) {
    meseClassificaSelezionato = chiave || meseDefaultClassifica();
    await apriSchermataClassifica(currentSelectedMatchday || getUltimaGiornataConVoti());
    cambiaVistaClassifica("mese");
    const screen = document.getElementById("classifica-screen");
    if (screen) screen.scrollTop = 0;
}

// --- Statistiche (99): medaglione Mister del Mese SOLO se il
// Mister del profilo (proprio o altrui) ha vinto almeno un mese.
// Zero titoli: niente icona, niente stato vuoto, niente sezione.
// Posizione in pagina: sotto Bacheca Podi e prima dell'Album
// Missioni (header Mister intoccato). In Statistiche NON si
// mostrano risultati/albo di tutti i mesi: i mesi passati restano
// nella classifica Mister del Mese in Classifiche. ---
const ABBREVIAZIONI_MESI_1DI5 = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu",
    "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];

// Mese/anno di un titolo vinto, da chiave "AAAA-MM" o, in mancanza,
// dal nome lungo gia' calcolato ("aprile 2027"). null se illeggibile.
function meseAnnoTitoloMisterDelMese(voce) {
    if (!voce) return null;
    const chiave = String(voce.chiave || "");
    let parti = chiave.match(/^(\d{4})-(\d{1,2})$/);
    if (parti) {
        const mese = Number(parti[2]);
        if (mese >= 1 && mese <= 12) return { anno: Number(parti[1]), mese };
    }
    const testo = String(voce.mese || "").trim().toLowerCase();
    const idx = NOMI_MESI_1DI5.findIndex(nome => testo.startsWith(nome));
    if (idx < 0) return null;
    parti = testo.match(/(\d{4})/);
    return { anno: parti ? Number(parti[1]) : null, mese: idx + 1 };
}

// Riferimento breve ai titoli vinti: numero volte e mesi abbreviati
// in ordine cronologico, es. "1 · Gen", "2 · Apr / Lug". L'anno
// compare solo se i titoli sono di anni diversi (ambiguo senza),
// es. "2 · Dic 2026 / Gen 2027".
function riferimentoTitoliMisterDelMese(titoli) {
    const voci = (titoli || []).map(meseAnnoTitoloMisterDelMese).filter(Boolean);
    voci.sort((a, b) => ((a.anno || 0) - (b.anno || 0)) || (a.mese - b.mese));
    const anni = [...new Set(voci.map(v => v.anno).filter(Boolean))];
    const mostraAnno = anni.length > 1;
    const mesi = voci.map(v => ABBREVIAZIONI_MESI_1DI5[v.mese - 1] +
        (mostraAnno && v.anno ? " " + v.anno : ""));
    return (titoli || []).length + " · " + mesi.join(" / ");
}

function renderizzaMisterDelMeseProfilo(uData) {
    const sezione = document.getElementById("profilo-mister-mese-section");
    if (!sezione || !uData) return;
    const titoli = statoMisterDelMese(uData).titoli || [];
    if (!titoli.length) {
        sezione.innerHTML = "";
        sezione.style.display = "none";
        return;
    }
    sezione.innerHTML = '<div class="mister-mese-profilo-head">' +
        '<span class="mister-mese-medal vinto">' +
            '<img src="mister-oro.png" class="mister-mese-profilo-icona" alt="Mister del Mese">' +
            '<span class="mister-mese-medal-crown"><svg viewBox="0 0 640 512" width="30" height="24" aria-hidden="true"><path fill="#ffd23f" stroke="#b45309" stroke-width="18" d="M70 420l-35-250 145 110 140-190 140 190 145-110-35 250z"/><rect x="70" y="425" width="500" height="45" rx="18" fill="#ffd23f" stroke="#b45309" stroke-width="14"/></svg></span>' +
            '<span class="mister-mese-medal-count">' + titoli.length + "</span>" +
        "</span>" +
        '<span class="mister-mese-profilo-testo">' +
            "<strong>Mister del Mese</strong>" +
            '<span class="mister-mese-profilo-riepilogo">' +
                escapeHtmlStanze(riferimentoTitoliMisterDelMese(titoli)) + "</span>" +
        "</span></div>";
    sezione.style.display = "";
}

// --- Modale annuncio: in coda dopo voti (e invito stanza), mai
// sopra draft/invito; una volta per account per mese, segnata
// vista appena compare, su localStorage + Firestore come i voti. ---
function verificaModaleMisterDelMese(opzioni) {
    if (!currentUser) return;
    if (!Array.isArray(allUsersSnapshotCache) || !allUsersSnapshotCache.length) return;
    const valutazione = valutaAnnuncioMisterDelMese(
        allUsersSnapshotCache, currentUser.uid, opzioni);
    if (valutazione.meseDaSegnareVistoSilenziosamente) {
        // Iscritto dopo quel mese (o nessuna evidenza di esistenza
        // allora): niente annuncio storico, mese segnato visto in
        // silenzio su localStorage + Firestore.
        segnaAnnuncioMisterDelMeseComeVisto(
            currentUser.uid, valutazione.meseDaSegnareVistoSilenziosamente);
        return;
    }
    if (!valutazione.annuncio) return;
    const annuncio = valutazione.annuncio;
    accodaModale("mister-mese", () => mostraModaleMisterDelMese(annuncio));
}

function generaEffettiMisterMese(sonoVincitore) {
    const fx = document.getElementById("mister-mese-modal-fx");
    if (!fx) return;
    fx.innerHTML = "";
    if (sonoVincitore) {
        const colori = ["#ffd23f", "#f59e0b", "#fff7cc", "#4ade80", "#38bdf8", "#ffffff"];
        for (let i = 0; i < 90; i++) {
            const pezzo = document.createElement("i");
            pezzo.className = "confetti-piece";
            pezzo.style.left = (Math.random() * 100) + "%";
            pezzo.style.background = colori[i % colori.length];
            pezzo.style.animationDelay = (Math.random() * 1.1) + "s";
            pezzo.style.transform = "rotate(" + (Math.random() * 180) + "deg)";
            fx.appendChild(pezzo);
        }
    } else {
        for (let i = 0; i < 22; i++) {
            const stella = document.createElement("i");
            stella.className = "spark-star";
            stella.textContent = "✦";
            stella.style.left = (4 + Math.random() * 92) + "%";
            stella.style.top = (4 + Math.random() * 88) + "%";
            stella.style.fontSize = (10 + Math.random() * 15) + "px";
            stella.style.animationDelay = (Math.random() * 0.8) + "s";
            fx.appendChild(stella);
        }
    }
}

function mostraModaleMisterDelMese(annuncio) {
    const modal = document.getElementById("mister-mese-modal");
    const card = document.getElementById("mister-mese-modal-card");
    if (!modal || !card || !annuncio) { rilasciaCodaModali(); return; }
    modaleMisterMeseChiaveCorrente = annuncio.chiave;
    modaleMisterMeseUidCorrente = currentUser ? currentUser.uid : null;
    const vincitore = annuncio.vincitore;
    const meseSolo = nomeMeseSolo(annuncio.chiave, false);
    card.className = "new-mission-modal-card mister-mese-card " +
        (annuncio.sonoVincitore ? "vincitore" : "altro");
    const kicker = document.getElementById("mister-mese-modal-kicker");
    if (kicker) kicker.textContent = "MISTER DEL MESE · " + nomeMeseLungo(annuncio.chiave, true).toUpperCase();
    const title = document.getElementById("mister-mese-modal-title");
    if (title) title.textContent = vincitore.username;
    const subtitle = document.getElementById("mister-mese-modal-subtitle");
    if (subtitle) {
        subtitle.textContent = annuncio.sonoVincitore
            ? "Sei tu, Mister!"
            : "È il Mister del Mese di " + meseSolo + "!";
    }
    const points = document.getElementById("mister-mese-modal-points");
    if (points) {
        points.textContent = formattaPuntiMese(vincitore.punti) + " punti · " +
            vincitore.numeroSquadre + (vincitore.numeroSquadre === 1 ? " squadra" : " squadre");
    }
    const text = document.getElementById("mister-mese-modal-text");
    if (text) {
        text.textContent = annuncio.sonoVincitore
            ? "Hai fatto più punti di tutti a " + meseSolo +
                ", sommando tutte le tue squadre iscritte nelle giornate del mese."
            : "Ha fatto più punti di tutti a " + meseSolo +
                ", sommando tutte le sue squadre iscritte nelle giornate del mese.";
    }
    const placement = document.getElementById("mister-mese-modal-placement");
    if (placement) {
        if (annuncio.sonoVincitore) {
            placement.style.display = "none";
            placement.textContent = "";
        } else if (annuncio.miaRiga) {
            placement.style.display = "block";
            placement.textContent = "Tu hai chiuso al " + annuncio.miaRiga.rank + "° posto con " +
                formattaPuntiMese(annuncio.miaRiga.punti) + " punti · " +
                annuncio.miaRiga.numeroSquadre +
                (annuncio.miaRiga.numeroSquadre === 1 ? " squadra" : " squadre");
        } else {
            placement.style.display = "block";
            placement.textContent = "In quel mese non hai squadre con punteggio definitivo: il prossimo titolo è tutto da giocare.";
        }
    }
    generaEffettiMisterMese(annuncio.sonoVincitore);
    modal.style.display = "flex";
    segnaModaleMisterDelMeseComeVista();
}

function segnaAnnuncioMisterDelMeseComeVisto(uid, chiaveMese) {
    if (!uid || !chiaveMese) return;
    // Mai retrocedere: un mese gia' segnato visto piu' avanti
    // (altro dispositivo/contesto) resta quello.
    if (meseAnnuncioGiaVisto(uid) >= chiaveMese) return;
    try {
        localStorage.setItem(chiaveAnnuncioMisterMeseVisto(uid), chiaveMese);
    } catch (e) {}
    if (typeof db !== "undefined") {
        db.collection("utenti").doc(uid)
            .update({ misterDelMeseAnnuncioVistoMese: chiaveMese })
            .catch(() => {});
    }
    if (Array.isArray(allUsersSnapshotCache)) {
        const mioDoc = allUsersSnapshotCache.find(u => u.userId === uid);
        if (mioDoc) mioDoc.misterDelMeseAnnuncioVistoMese = chiaveMese;
    }
    if (typeof ultimiDatiUtenteMissioni === "object" && ultimiDatiUtenteMissioni &&
        ultimiDatiUtenteMissioni.uid === uid) {
        ultimiDatiUtenteMissioni.misterDelMeseAnnuncioVistoMese = chiaveMese;
    }
}

function segnaModaleMisterDelMeseComeVista() {
    segnaAnnuncioMisterDelMeseComeVisto(
        modaleMisterMeseUidCorrente, modaleMisterMeseChiaveCorrente);
}

function chiudiModaleMisterDelMese() {
    segnaModaleMisterDelMeseComeVista();
    const modal = document.getElementById("mister-mese-modal");
    if (modal) modal.style.display = "none";
    rilasciaCodaModali();
}

function vaiAllaClassificaMeseDaModale() {
    const chiave = modaleMisterMeseChiaveCorrente;
    // Le modali in coda aspettano il ritorno in Home, come per i voti.
    codaModaliInPausa = true;
    chiudiModaleMisterDelMese();
    apriClassificaMisterDelMese(chiave);
}
// ===== MISTER DEL MESE (fine) =====

let modaleNuovaMissioneMostrataPer = "";

// MODALE MISSIONE COMPLETATA + PALLINI ROSSI NAVIGAZIONE
const STORAGE_KEY_MISSIONI_COMPLETATE_VISTE = "1di5_missioni_completate_viste_ids";
let modaleCompletataMostrataPer = "";

function chiaveCompletateViste() {
    return STORAGE_KEY_MISSIONI_COMPLETATE_VISTE + "_" + ((typeof currentUser !== "undefined" && currentUser) ? currentUser.uid : "anon");
}
function getCompletateViste() {
    try {
        const raw = localStorage.getItem(chiaveCompletateViste());
        return raw === null ? null : (JSON.parse(raw) || []);
    } catch (e) { return []; }
}

function salvaCompletateViste(ids) {
    const puliti = [...new Set((ids || []).map(String))];
    try { localStorage.setItem(chiaveCompletateViste(), JSON.stringify(puliti)); } catch (e) {}
    // Anche su Firestore, come le viste: Safari e app installata
    // hanno memorie separate e la celebrazione non deve ripetersi
    // (o perdersi) cambiando contesto.
    if (typeof currentUser !== "undefined" && currentUser && typeof db !== "undefined") {
        db.collection("utenti").doc(currentUser.uid)
            .update({ missioniCompletateVisteIds: puliti }).catch(() => {});
    }
}
function unisciCompletateVisteRemote(idsRemoti) {
    if (!Array.isArray(idsRemoti) || !idsRemoti.length) return;
    const locali = getCompletateViste() || [];
    const unite = [...new Set([...locali, ...idsRemoti.map(String)])];
    try { localStorage.setItem(chiaveCompletateViste(), JSON.stringify(unite)); } catch (e) {}
}

function impostaPallinoNav(idBtn, visibile) {
    const btn = document.getElementById(idBtn);
    if (!btn) return;
    let dot = btn.querySelector(".nav-red-dot");
    if (visibile && !dot) {
        dot = document.createElement("span");
        dot.className = "nav-red-dot";
        btn.appendChild(dot);
    } else if (!visibile && dot) {
        dot.remove();
    }
}

function aggiornaPalliniNav(uData) {
    // Missioni: nuove missioni non viste o completate non ancora celebrate.
    let novitaMissioni = false;
    try { novitaMissioni = ciSonoNuoveMissioni(uData); } catch (e) {}
    const viste = getCompletateViste();
    if (viste !== null && uData) {
        const completate = ottieniListaTraguardi(uData).filter(t => t.sbloccato).map(t => t.id);
        if (completate.some(id => !viste.includes(id))) novitaMissioni = true;
    }
    impostaPallinoNav("nav-footer-missioni", novitaMissioni);
    // Classifiche: voti di giornata non ancora visti.
    let novitaClassifica = false;
    if (currentUser && isVotiOkAvailable) {
        const giornata = getUltimaGiornataConVoti();
        let vista = 0;
        try { vista = Number(localStorage.getItem(chiaveModaleVotiVista(currentUser.uid))) || 0; } catch (e) {}
        if (Array.isArray(allUsersSnapshotCache)) {
            const mioDoc = allUsersSnapshotCache.find(u => u.userId === currentUser.uid);
            if (mioDoc && Number(mioDoc.modaleVotiVistaGiornata) > vista) vista = Number(mioDoc.modaleVotiVistaGiornata);
        }
        novitaClassifica = vista < giornata;
    }
    impostaPallinoNav("nav-footer-classifica", novitaClassifica);
}

function verificaMissioniCompletate(uData) {
    if (!uData) return;
    // Missioni stanze: finche' i dati Firestore non sono arrivati,
    // non celebrare e non inizializzare le completate viste senza
    // di loro (altrimenti al loro arrivo sembrerebbero nuove).
    // Se il caricamento e' fallito, si procede con le altre.
    if (currentUser && !datiStanzeMissioniPronti(currentUser.uid) &&
        !stanzeMissioniErroriPerUid[currentUser.uid]) {
        caricaDatiStanzeMissioni(currentUser.uid).then(() => {
            verificaMissioniCompletate(uData);
        });
        return;
    }
    const completate = ottieniListaTraguardi(uData).filter(t => t.sbloccato);
    const ids = completate.map(t => t.id);
    const viste = getCompletateViste();
    if (viste === null) {
        // Prima volta: registra senza celebrare il passato.
        salvaCompletateViste(ids);
        return;
    }
    const nuove = completate.filter(t => !viste.includes(t.id));
    if (!nuove.length) return;
    registraDateMissioniCompletate(nuove);
    const chiave = nuove.map(t => t.id).sort().join("|");
    if (chiave === modaleCompletataMostrataPer) return;
    modaleCompletataMostrataPer = chiave;
    accodaModale("completata", () => mostraModaleMissioneCompletata(nuove, ids));
}

function mostraModaleMissioneCompletata(nuove, idsCompletate) {
    const modal = document.getElementById("mission-done-modal");
    const title = document.getElementById("mission-done-title");
    const text = document.getElementById("mission-done-text");
    const icon = document.getElementById("mission-done-icon");
    if (!modal || !title || !text) { rilasciaCodaModali(); return; }
    const prima = nuove[0];
    if (icon) icon.className = prima.icona || "fa-solid fa-trophy";
    title.textContent = nuove.length === 1
        ? `Complimenti! Missione completata: ${prima.titolo}`
        : `Complimenti! ${nuove.length} missioni completate!`;
    text.textContent = nuove.length === 1
        ? prima.descrizione
        : nuove.map(t => t.titolo).join(" · ");
    modal.dataset.idsCompletate = JSON.stringify(idsCompletate);
    modal.style.display = "flex";
}

function chiudiModaleMissioneCompletata(vaiAlleMissioni) {
    const modal = document.getElementById("mission-done-modal");
    if (modal) {
        try {
            const ids = JSON.parse(modal.dataset.idsCompletate || "[]");
            const giaViste = getCompletateViste() || [];
            salvaCompletateViste([...new Set([...giaViste, ...ids])]);
        } catch (e) {}
        modal.style.display = "none";
    }
    rilasciaCodaModali();
    aggiornaPalliniNav(ultimiDatiUtenteMissioni);
    if (vaiAlleMissioni) apriSchermataMissioni();
}


// [101] Testi modale nuova missione: singolare con una sola
// missione nuova, plurale con il numero esatto da due in poi.
function testiModaleNuoveMissioni(numero) {
    if (numero === 1) {
        return {
            titolo: "C'è una <span>NUOVA MISSIONE</span> per te!",
            testo: "Un nuovo obiettivo ti aspetta nella pagina Missioni."
        };
    }
    return {
        titolo: `Ci sono ${numero} <span>NUOVE MISSIONI</span> per te!`,
        testo: "Nuovi obiettivi ti aspettano nella pagina Missioni."
    };
}

function mostraModaleNuovaMissioneSeServe(uData) {
    const attuali = getIdMissioniAttuali(uData);
    const viste = getMissioniVisteSalvati();
    const nuove = [...new Set(attuali.filter(id => !viste.includes(id)))];
    if (!nuove.length) return;

    // Una sola volta per apertura dell'app: "Non ora" non segna le missioni
    // come viste, quindi alla prossima apertura la modale ricompare.
    const chiave = nuove.slice().sort().join("|");
    if (chiave === modaleNuovaMissioneMostrataPer) return;

    accodaModale("missione", () => {
        // Segnata come mostrata solo quando compare davvero: se resta
        // in coda dietro altre modali, non deve risultare gia' vista.
        modaleNuovaMissioneMostrataPer = chiave;
        const modal = document.getElementById("new-mission-modal");
        if (!modal) { rilasciaCodaModali(); return; }
        // [101] Titolo e testo aggiornati al momento in cui la
        // modale compare davvero, con il conteggio esatto delle
        // missioni nuove di questa apertura.
        const testi = testiModaleNuoveMissioni(nuove.length);
        const titolo = document.getElementById("new-mission-modal-title");
        if (titolo) titolo.innerHTML = testi.titolo;
        const testo = modal.querySelector(".new-mission-modal-text");
        if (testo) testo.textContent = testi.testo;
        modal.style.display = "flex";
    });
}

function chiudiModaleNuovaMissione() {
    const modal = document.getElementById("new-mission-modal");
    if (modal) modal.style.display = "none";
    rilasciaCodaModali();
    // Non segnare le missioni come viste: il pulsante in homepage resta
    // visibile e la modale ricompare alla prossima apertura.
}

function vaiAlleMissioniDaModale() {
    chiudiModaleNuovaMissione();
    // [102] Solo da qui: dopo il render si scorre alla prima
    // missione nuova in ordine visualizzato.
    apriSchermataMissioni(null, { scrollPrimaNuova: true });
}

function segnaMissioniComeViste(uData) {
    salvaMissioniViste(getIdMissioniAttuali(uData));
    updateHomeNewMissionButton(uData);
}

function apriSchermataMissioniDaHome() {
    // Niente segnaMissioniComeViste() qui: apriSchermataMissioni
    // cattura prima le nuove per il nastro NUOVA (100) e poi le
    // segna viste per la prossima apertura. Apertura manuale:
    // nessuno scroll forzato (102).
    apriSchermataMissioni();
}

function refreshFooterMarquees() {
    document.querySelectorAll('#global-footer-bar .footer-nav-label').forEach(el => {
        initMarquee(el, false);
    });
}

function setActiveFooterNav(activeId) {
    document.querySelectorAll(".footer-nav-tile").forEach(btn => {
        btn.classList.toggle("active-nav", btn.id === activeId);
    });
    refreshFooterMarquees();
}

function nascondiTutteLeSchermate() {
    const ids = [
        "welcome-screen",
        "istruzioni-screen",
        "regolamento-screen",
        "main-app",
        "recap-screen",
        "classifica-screen",
        "profilo-screen",
        "missioni-screen",
        "stanze-screen",
        "admin-screen"
    ];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });
}

function initMarquee(el, isInline = false) {
    if (!el) return;
    el.classList.add('marquee-container');
    if (isInline) el.classList.add('inline');

    const textEl = el.querySelector('.marquee-text');
    if (!textEl) return;

    textEl.classList.remove('scroll-active');

    requestAnimationFrame(() => {
        const containerWidth = el.clientWidth;
        const textWidth = textEl.scrollWidth;

        if (textWidth > containerWidth && containerWidth > 0) {
            const distance = containerWidth - textWidth - 5;
            textEl.style.setProperty('--scroll-distance', `${distance}px`);
            const duration = Math.max(3, Math.abs(distance) * 0.04);
            textEl.style.setProperty('--scroll-duration', `${duration}s`);
            textEl.classList.add('scroll-active');
        } else {
            textEl.style.removeProperty('--scroll-distance');
        }
    });
}

function refreshAllMarquees() {
    document.querySelectorAll('.marquee-container').forEach(el => {
        const isInline = el.classList.contains('inline');
        initMarquee(el, isInline);
    });
    refreshFooterMarquees();
}

// Marquee nomi nella griglia Rosa: decisione pura, testabile.
// Ritorna null (nome statico, sempre visibile) se il nome sta nello
// spazio disponibile o se le misure non sono affidabili (wrap nascosto
// o larghezza 0): mai un nome spostato fuori a vuoto.
function calcolaMarqueeSlot(nomeLarghezza, wrapLarghezza) {
    if (!nomeLarghezza || !wrapLarghezza) return null;
    if (nomeLarghezza <= wrapLarghezza + 1) return null;
    const distanza = wrapLarghezza - nomeLarghezza;
    return {
        distanza: distanza,
        durata: Math.max(3.5, Math.abs(distanza) * 0.05)
    };
}

function refreshSlotNomi() {
    document.querySelectorAll('.slot .slot-nome-wrap').forEach(wrap => {
        const nome = wrap.querySelector('.slot-nome');
        if (!nome) return;
        const wrapW = wrap.clientWidth;
        // Stessa larghezza gia' misurata: non riavviare l'animazione
        // (su Android il resize della barra URL la farebbe ripartire).
        if (wrapW > 0 && nome.dataset.wrapW === String(wrapW)) return;
        requestAnimationFrame(() => {
            const w = wrap.clientWidth;
            if (!w) return; // nascosto: resta il fallback statico visibile
            const eraAttivo = nome.classList.contains('marquee-attivo');
            if (eraAttivo) nome.classList.remove('marquee-attivo');
            // Da statico, scrollWidth = larghezza piena del nome anche
            // se tagliato coi puntini.
            const calcolo = calcolaMarqueeSlot(nome.scrollWidth, w);
            nome.dataset.wrapW = String(w);
            if (!calcolo) {
                nome.style.removeProperty('--slot-scroll-distance');
                nome.style.removeProperty('--slot-scroll-duration');
                return;
            }
            nome.style.setProperty('--slot-scroll-distance', `${calcolo.distanza}px`);
            nome.style.setProperty('--slot-scroll-duration', `${calcolo.durata}s`);
            nome.classList.add('marquee-attivo');
        });
    });
}

window.addEventListener('resize', () => {
    refreshAllMarquees();
    refreshSlotNomi();
});

async function inizializzaGiornataEDeadlineDinamica() {
    localStorage.removeItem("draft_seriea_matchday_info");
    localStorage.removeItem("draft_seriea_matchday_time");

    const adesso = new Date();
    const giornateOrdinate = Object.keys(CALENDARIO_FALLBACK)
        .map(n => parseInt(n, 10))
        .sort((a, b) => a - b);

    let trovata = giornateOrdinate[giornateOrdinate.length - 1] || 13;
    for (const giornata of giornateOrdinate) {
        const info = CALENDARIO_FALLBACK[giornata];
        if (adesso <= info.fine) {
            trovata = giornata;
            break;
        }
    }

    ACTIVE_MATCHDAY = trovata;
    const fallbackInfo = CALENDARIO_FALLBACK[ACTIVE_MATCHDAY] || CALENDARIO_FALLBACK[13];
    CURRENT_MATCHDAY_START = fallbackInfo.inizio;
    CURRENT_MATCHDAY_END = fallbackInfo.fine;
    currentSelectedMatchday = getUltimaGiornataConVoti();
}

function getUltimaGiornataConVoti() {
    return Math.max(1, ACTIVE_MATCHDAY - 1);
}

function getRealUsername(uData, defaultAuthUser) {
    if (uData && uData.username && uData.username.trim() !== "") return uData.username.trim();
    if (uData && uData.displayName && uData.displayName.trim() !== "") return uData.displayName.trim();
    if (uData && (uData.nome || uData.cognome)) {
        const nomeCompleto = `${uData.nome || ''} ${uData.cognome || ''}`.trim();
        if (nomeCompleto !== "") return nomeCompleto;
    }
    if (uData && uData.email && uData.email.includes('@')) return uData.email.split('@')[0];
    if (defaultAuthUser) {
        if (defaultAuthUser.displayName && defaultAuthUser.displayName.trim() !== "") return defaultAuthUser.displayName.trim();
        if (defaultAuthUser.email && defaultAuthUser.email.includes('@')) return defaultAuthUser.email.split('@')[0];
    }
    return "Utente";
}

// [258] Override mercato admin: letto da configurazione/mercato.
let overrideMercato = null;
async function caricaOverrideMercato() {
    try {
        const snap = await db.collection("configurazione").doc("mercato").get();
        if (snap.exists) {
            const d = snap.data();
            if (Number(d.giornata) === ACTIVE_MATCHDAY) overrideMercato = !!d.apertoManualmente;
        }
    } catch (e) {}
}
function isMarketOpen() {
    if (overrideMercato !== null) return overrideMercato;
    if (isTestMode) return true;
    const adesso = new Date();
    if (!CURRENT_MATCHDAY_START || !CURRENT_MATCHDAY_END) return true;

    if (adesso >= CURRENT_MATCHDAY_START && adesso <= CURRENT_MATCHDAY_END) return false;

    if (adesso > CURRENT_MATCHDAY_END) {
        inizializzaGiornataEDeadlineDinamica();
        return true;
    }
    return true;
}

function isMarketOpenForMatchday(giornata) {
    if (overrideMercato !== null && Number(giornata) === ACTIVE_MATCHDAY) return overrideMercato;
    if (isTestMode) return true;
    if (giornata < ACTIVE_MATCHDAY) return false;
    if (giornata === ACTIVE_MATCHDAY) return isMarketOpen();
    return true;
}

function initCountdown() {
    function updateTimer() {
        const now = new Date();
        if (!CURRENT_MATCHDAY_START || !CURRENT_MATCHDAY_END) return;

        if (now >= CURRENT_MATCHDAY_START && now <= CURRENT_MATCHDAY_END) {
            document.querySelectorAll(".countdown-timer").forEach(el => {
                el.innerHTML = `<span style='color:var(--accent-red); font-size:14px; font-weight:900;'>🔒 G${ACTIVE_MATCHDAY} IN CORSO (BLOCCATO)</span>`;
            });
            const textEl = document.getElementById("welcome-deadline-text");
            if (textEl) textEl.innerText = `Le partite della giornata ${ACTIVE_MATCHDAY} sono in corso. Il Draft riaprirà al termine dell'ultimo match. Allenati nella sezione dedicata`;
            return;
        }

        if (now > CURRENT_MATCHDAY_END) {
            inizializzaGiornataEDeadlineDinamica();
            return;
        }

        const diff = CURRENT_MATCHDAY_START - now;
        if (diff <= 0) {
            inizializzaGiornataEDeadlineDinamica();
            return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        ["w-cd-days", "recap-cd-days"].forEach(id => {
            if (document.getElementById(id)) document.getElementById(id).innerText = String(days).padStart(2, '0');
        });
        ["w-cd-hours", "recap-cd-hours"].forEach(id => {
            if (document.getElementById(id)) document.getElementById(id).innerText = String(hours).padStart(2, '0');
        });
        ["w-cd-mins", "recap-cd-mins"].forEach(id => {
            if (document.getElementById(id)) document.getElementById(id).innerText = String(mins).padStart(2, '0');
        });
        ["w-cd-secs", "recap-cd-secs"].forEach(id => {
            if (document.getElementById(id)) document.getElementById(id).innerText = String(secs).padStart(2, '0');
        });

        const textEl = document.getElementById("welcome-deadline-text");
        if (textEl) textEl.innerText = `Iscrivi le tue squadre alla giornata ${ACTIVE_MATCHDAY} entro:`;
        const heroGiornata = document.getElementById("hero-giornata-label");
        if (heroGiornata) heroGiornata.innerText = `GIORNATA ${ACTIVE_MATCHDAY}`;
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}

document.addEventListener("DOMContentLoaded", async () => {
    renderSkipStars();
    await inizializzaGiornataEDeadlineDinamica();
    initCountdown();
    await Promise.all([caricaGiocatoriDaExcel(), caricaCalendarioDaExcel()]);
    await verificaDisponibilitaVotiOk();
    if (auth.currentUser) {
        await verificaECalcolaVotiAutomaticamente();
    }
});

function togglePasswordVisibility(inputId, iconElement) {
    const input = document.getElementById(inputId);
    if (input.type === "password") {
        input.type = "text";
        iconElement.classList.remove("fa-eye");
        iconElement.classList.add("fa-eye-slash");
    } else {
        input.type = "password";
        iconElement.classList.remove("fa-eye-slash");
        iconElement.classList.add("fa-eye");
    }
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    const forgotForm = document.getElementById('forgot-form');
    const tabsHeader = document.getElementById('auth-tabs-header');

    loginForm.style.display = 'none';
    regForm.style.display = 'none';
    forgotForm.style.display = 'none';

    document.getElementById('tab-login-btn').className = '';
    document.getElementById('tab-register-btn').className = '';

    if (tab === 'login') {
        loginForm.style.display = 'block';
        document.getElementById('tab-login-btn').className = 'active';
        tabsHeader.style.display = 'flex';
    } else if (tab === 'register') {
        regForm.style.display = 'block';
        document.getElementById('tab-register-btn').className = 'active';
        tabsHeader.style.display = 'flex';
    } else if (tab === 'forgot') {
        forgotForm.style.display = 'block';
        tabsHeader.style.display = 'none';
    }
}

// [110] Contattaci: il semplice mailto su alcuni telefoni (specie
// app installata senza app mail predefinita) non fa nulla in
// silenzio. Mostra sempre una modale con scelta: aprire la mail
// oppure copiare l'indirizzo.
async function apriContattaci(event) {
    if (event) event.preventDefault();
    const apri = await mostraConferma("Contattaci",
        "Scrivici a <strong>info@1di5.it</strong> per problemi, domande o suggerimenti.<br><br>" +
        "Se sul telefono non si apre nessuna app di posta, copia l'indirizzo e incollalo nella tua mail.",
        "info", "Apri la mail", "Copia indirizzo");
    if (apri) {
        window.location.href = "mailto:info@1di5.it?subject=Contatto%20da%20app%201di5";
    } else {
        let ok = false;
        try { ok = await copiaTestoStanze("info@1di5.it"); } catch (e) {}
        mostraNotifica(ok ? "Indirizzo copiato" : "Il nostro indirizzo",
            ok ? "<strong>info@1di5.it</strong> copiato: incollalo nella tua app di posta."
               : "Scrivici a <strong>info@1di5.it</strong>.",
            ok ? "success" : "info");
    }
}

function apriPopupPrivacy(event) {
    if (event) event.preventDefault();
    const popup = document.getElementById('privacy-popup-modal');
    if (popup) popup.style.display = 'flex';
}

function chiudiPopupPrivacy() {
    const popup = document.getElementById('privacy-popup-modal');
    if (popup) popup.style.display = 'none';
}

function chiudiPopupPrivacyBackdrop(event) {
    if (event && event.target && event.target.id === 'privacy-popup-modal') {
        chiudiPopupPrivacy();
    }
}

function apriPopupRegolamento(event) {
    if (event) event.preventDefault();
    mostraNotifica(
        "Regolamento di Gioco – 1di5",
        "Ogni giornata hai <strong>3 gettoni</strong> per creare rose da <strong>24 giocatori</strong> (3P, 7D, 8C, 6A) con <strong>800 crediti</strong>. In ogni draft hai anche <strong>3 stelline skip</strong> per scartare un lotto di 5 giocatori che non ti convince e riceverne uno nuovo; se azzeri il draft, le stelline ti vengono riaccreditate. A parità di punteggio prevale il credito residuo. Puoi consultare il regolamento completo in qualsiasi momento dall'app.",
        "info"
    );
}


// [250] Errori Firebase tradotti in italiano, senza riferimenti tecnici.
function messaggioErroreAuth(err) {
    const codice = (err && err.code) || "";
    const messaggi = {
        "auth/email-already-in-use": "Questa email è già registrata. Prova ad accedere oppure recupera la password.",
        "auth/invalid-email": "L'indirizzo email non è valido. Controllalo e riprova.",
        "auth/weak-password": "La password è troppo debole: deve avere almeno 6 caratteri.",
        "auth/missing-password": "Inserisci una password.",
        "auth/user-not-found": "Nessun account trovato con questa email.",
        "auth/wrong-password": "Password errata. Riprova oppure recupera la password.",
        "auth/invalid-credential": "Email o password errate. Controlla e riprova.",
        "auth/user-disabled": "Questo account è stato disattivato. Scrivici a info@1di5.it.",
        "auth/too-many-requests": "Troppi tentativi. Aspetta qualche minuto e riprova.",
        "auth/network-request-failed": "Connessione assente o instabile. Controlla la rete e riprova.",
        "auth/operation-not-allowed": "Registrazione momentaneamente non disponibile. Riprova più tardi."
    };
    return messaggi[codice] || "Qualcosa è andato storto. Controlla i dati e riprova.";
}
async function handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    try {
        await auth.sendPasswordResetEmail(email);
        mostraNotifica("Email Inviata", "✉️ Email di ripristino inviata! Controlla la tua casella di posta.", "success");
        switchAuthTab('login');
    } catch (err) {
        mostraNotifica("Errore Invio", messaggioErroreAuth(err), "error");
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const nome = document.getElementById('reg-nome').value.trim();
    const cognome = document.getElementById('reg-cognome').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const privacyCheckbox = document.getElementById('reg-accept-privacy');

    if (username.length < 3) { mostraNotifica("Nome Mister", "Il nome Mister è troppo corto: servono almeno 3 caratteri.", "warning"); return; }
    if (username.length > 20) { mostraNotifica("Nome Mister", "Il nome Mister è troppo lungo: massimo 20 caratteri.", "warning"); return; }
    if (nomeNonConsentito(username)) { avvisaNomeNonConsentito(); return; }

    if (privacyCheckbox && !privacyCheckbox.checked) {
        mostraNotifica("Consenso Richiesto", "Devi accettare l'Informativa Privacy e il Regolamento di gioco per registrarti.", "warning");
        return;
    }

    try {
        const res = await auth.createUserWithEmailAndPassword(email, password);
        try {
            await res.user.updateProfile({ displayName: username });
            await res.user.sendEmailVerification();
        } catch (profileErr) {}

        // [257] Dati personali in documento privato separato.
        try {
            await db.collection("utenti_privati").doc(res.user.uid).set(
                { nome: nome, cognome: cognome, email: email }, { merge: true });
        } catch (e) {}
        try {
            await db.collection("utenti").doc(res.user.uid).set({
                username: username,
                displayName: username,
                privacyAccepted: true,
                privacyAcceptedAt: new Date(),
                squadre: [],
                draftTentati: 0,
                // [103] Nuovo account: onboarding e tour da vedere.
                onboardingVisto: false,
                tourVisto: false,
                creatoIl: new Date()
            }, { merge: true });
        } catch (fsErr) {
            // [114] Niente silenzio: riprova una volta e, se il
            // documento manca ancora, avvisa. Al prossimo login
            // assicuraDocumentoUtente lo ricrea comunque.
            console.warn("Errore scrittura profilo Firestore:", fsErr);
            try {
                await new Promise(r => setTimeout(r, 1200));
                await assicuraDocumentoUtente(res.user);
            } catch (fsErr2) {
                mostraNotifica("Profilo da completare",
                    "Account creato, ma il profilo non si è salvato. Chiudi e riapri l'app: si sistema da solo al prossimo accesso.",
                    "warning");
            }
        }

        const modal = document.getElementById('auth-modal');
        const globalHeader = document.getElementById('global-header-bar');
        const globalFooter = document.getElementById('global-footer-bar');
        if (modal) modal.style.display = 'none';
        if (globalHeader) globalHeader.style.display = 'flex';
        if (globalFooter) { globalFooter.style.display = 'block'; refreshFooterMarquees(); }

        // [103] Niente modale doppia: il benvenuto lo fa la
        // sequenza onboarding (benvenuto -> installazione -> tour).
    } catch (err) {
        mostraNotifica("Errore Registrazione", messaggioErroreAuth(err), "error");
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        await auth.signInWithEmailAndPassword(email, password);
    } catch (err) {
        mostraNotifica("Errore Login", messaggioErroreAuth(err), "error");
    }
}


// [113] Auto-riparazione profilo: account Auth senza documento
// utenti (registrazione con scrittura Firestore fallita, login
// Google, documento cancellato) -> Statistiche dava
// "Utente Non Trovato". Al login, se manca, lo ricreiamo dai
// dati Auth; squadre/draftTentati partono da zero perche' in
// quel documento non c'era nulla da conservare.
async function assicuraDocumentoUtente(user) {
    if (!user) return null;
    const ref = db.collection("utenti").doc(user.uid);
    const snap = await ref.get();
    if (snap.exists) {
        // [257] Migrazione: sposta dati personali nel privato.
        const d = snap.data();
        if (d.email || d.nome || d.cognome) {
            try {
                await db.collection("utenti_privati").doc(user.uid).set(
                    { nome: d.nome || "", cognome: d.cognome || "", email: d.email || user.email || "" },
                    { merge: true });
                await ref.update({
                    email: firebase.firestore.FieldValue.delete(),
                    nome: firebase.firestore.FieldValue.delete(),
                    cognome: firebase.firestore.FieldValue.delete()
                });
            } catch (e) {}
        }
        return d;
    }
    const username = (user.displayName || "").trim() ||
        ((user.email || "").split("@")[0] || "Mister");
    const dati = {
        username: username,
        displayName: username,
        squadre: [],
        draftTentati: 0,
        onboardingVisto: false,
        tourVisto: false,
        creatoIl: new Date()
    };
    await ref.set(dati, { merge: true });
    return dati;
}

auth.onAuthStateChanged(async (user) => {
    const modal = document.getElementById('auth-modal');
    const globalHeader = document.getElementById('global-header-bar');
    const globalFooter = document.getElementById('global-footer-bar');

    if (user) {
        currentUser = user;
        if (modal) modal.style.display = 'none';
        if (globalHeader) globalHeader.style.display = 'flex';
        if (globalFooter) { globalFooter.style.display = 'block'; refreshFooterMarquees(); }

        let displayUsername = getRealUsername(null, user);
        try {
            const uData = await assicuraDocumentoUtente(user);
        caricaOverrideMercato();
            if (uData) {
                displayUsername = getRealUsername(uData, user);
                controllaRuoloAdmin(uData);
                aggiornaAvatarGrafica(uData.photoURL || null);
            }
        } catch (e) {}

        const displayEl = document.getElementById('user-display-name');
        if (displayEl) displayEl.innerText = displayUsername;

        const introGreetingEl = document.getElementById('welcome-intro-greeting');
        if (introGreetingEl) {
            introGreetingEl.innerHTML = `<i class="fa-solid fa-crown"></i><span>Bentornato Mister ${displayUsername}!</span>`;
        }
        await verificaDisponibilitaVotiOk();
        await verificaECalcolaVotiAutomaticamente();
        await caricaDatiUtenteCloud();
        if (typeof gestisciInvitoStanzaPendente === "function") gestisciInvitoStanzaPendente();
    } else {
        currentUser = null;
        if (modal) modal.style.display = 'flex';
        if (globalHeader) globalHeader.style.display = 'none';
        if (globalFooter) globalFooter.style.display = 'none';
        // [106] Arrivo da link invito senza sessione su questo
        // dominio/browser: avvisa che l'invito aspetta dopo l'accesso.
        if (typeof mostraAvvisoInvitoInAttesa === "function") mostraAvvisoInvitoInAttesa();
    }
});

async function logout() {
    const ok = await mostraConferma(
        "Disconnessione",
        "Vuoi davvero disconnetterti dal tuo account?",
        "warning",
        "Sì, esci",
        "No"
    );
    if (ok) {
        auth.signOut().then(() => location.reload());
    }
}

async function caricaDatiUtenteCloud() {
    if (!currentUser) return;
    try {
        const doc = await db.collection("utenti").doc(currentUser.uid).get();
        datiUtenteCloudCaricati = true;
        if (doc.exists) {
            const uData = doc.data();
            userSquadre = uData.squadre || [];
            unisciMissioniVisteRemote(uData.missioniVisteIds);
            unisciCompletateVisteRemote(uData.missioniCompletateVisteIds);
            // Dati missioni disponibili gia' in Home alla prima
            // apertura: pallino, celebrazione completate e data
            // album non devono aspettare l'ingresso in Missioni.
            ultimiDatiUtenteMissioni = { ...uData, squadre: userSquadre, uid: currentUser.uid };
            if (uData.photoURL) aggiornaAvatarGrafica(uData.photoURL);
        } else {
            userSquadre = [];
            ultimiDatiUtenteMissioni = { squadre: [], uid: currentUser.uid };
        }
        await calcolaEVisualizzaTotaleSquadreGlobali(ACTIVE_MATCHDAY);
        renderWelcomeScreen();
    } catch (err) {
        datiUtenteCloudCaricati = false;
        console.error("Errore caricamento dati utente:", err);
        renderWelcomeScreen();
    }
}

async function calcolaEVisualizzaTotaleSquadreGlobali(giornataCorrente = ACTIVE_MATCHDAY) {
    // [248] Ultimo numero noto subito, poi aggiornamento fresco.
    try {
        const ultimo = localStorage.getItem("1di5-squadre-iscritte-" + giornataCorrente);
        const b0 = document.getElementById("total-global-teams-count");
        if (b0 && ultimo) b0.innerText = ultimo;
        const t0 = document.getElementById("global-teams-giornata-num");
        if (t0) t0.innerText = giornataCorrente;
    } catch (e) {}
    try {
        // [249] Prima il conteggio pronto: lettura istantanea.
        try {
            const cDoc = await db.collection("configurazione").doc("conteggi").get();
            const pronto = cDoc.exists ? cDoc.data()["giornata" + giornataCorrente] : null;
            if (typeof pronto === "number") {
                const b1 = document.getElementById("total-global-teams-count");
                if (b1) b1.innerText = pronto;
                try { localStorage.setItem("1di5-squadre-iscritte-" + giornataCorrente, String(pronto)); } catch (e) {}
                return;
            }
        } catch (e) {}
        const snapshot = await getUtentiSnapshotCached(true) // [243] conteggio sempre fresco;
        let conteggioTotale = 0;

        allUsersSnapshotCache = [];
        snapshot.forEach(doc => {
            const uData = doc.data();
            const squadreArr = uData.squadre || [];
            allUsersSnapshotCache.push({
                userId: doc.id,
                username: getRealUsername(uData, null),
                photoURL: uData.photoURL || null,
                modaleVotiVistaGiornata: uData.modaleVotiVistaGiornata || 0,
                misterDelMeseAnnuncioVistoMese: uData.misterDelMeseAnnuncioVistoMese || "",
                creatoIl: uData.creatoIl || null,
                onboardingVisto: uData.onboardingVisto === true,
                tourVisto: uData.tourVisto === true,
                squadre: squadreArr
            });
            squadreArr.forEach(sq => {
                let g = sq.giornata !== undefined ? sq.giornata : 8;
                if (g === giornataCorrente) conteggioTotale++;
            });
        });
        allUsersSnapshotCacheAt = Date.now();

        const badgeEl = document.getElementById("total-global-teams-count");
        if (badgeEl) {
            badgeEl.innerText = conteggioTotale;
            try { localStorage.setItem("1di5-squadre-iscritte-" + giornataCorrente, String(conteggioTotale)); } catch (e) {}
            badgeEl.classList.toggle("cifre-4", String(conteggioTotale).length === 4);
            badgeEl.classList.toggle("cifre-5", String(conteggioTotale).length >= 5);
            badgeEl.style.cursor = "pointer";
            badgeEl.onclick = () => apriSchermataClassifica(giornataCorrente);
        }

        const titleEl = document.getElementById("global-teams-giornata-num");
        if (titleEl) {
            titleEl.innerText = giornataCorrente;
            titleEl.style.cursor = "pointer";
            titleEl.onclick = () => apriSchermataClassifica(giornataCorrente);
        }

        const globalCardBox = document.querySelector(".global-teams-box");
        if (globalCardBox) {
            globalCardBox.style.cursor = "pointer";
            globalCardBox.onclick = () => apriSchermataClassifica(giornataCorrente);
        }
    } catch (err) {
        // [246] Lettura fallita: riprova, mai 0 fuorviante.
        const badgeEl = document.getElementById("total-global-teams-count");
        if (badgeEl) badgeEl.innerText = "…";
        setTimeout(() => calcolaEVisualizzaTotaleSquadreGlobali(giornataCorrente), 3000);
    }
}


// Nomi squadre gia' usati in giornata, dallo snapshot in memoria se presente.
// Evita di riscaricare tutti gli utenti a ogni salvataggio.
function nomiSquadreDaCache(giornata) {
    if (!Array.isArray(allUsersSnapshotCache) || allUsersSnapshotCache.length === 0) return null;
    const nomi = [];
    allUsersSnapshotCache.forEach(userEntry => {
        (userEntry.squadre || []).forEach(sq => {
            const g = sq.giornata !== undefined ? Number(sq.giornata) : 8;
            if (g === Number(giornata) && sq.nomeSquadra) nomi.push(sq.nomeSquadra.toLowerCase().trim());
        });
    });
    return nomi;
}

async function ottieniNomiSquadreGlobaliGiornata(giornata) {
    try {
        const snapshot = await getUtentiSnapshotCached(true) // [244] elenco sempre fresco;
        let nomiSquadre = [];

        snapshot.forEach(doc => {
            const uData = doc.data();
            const squadreArr = uData.squadre || [];
            squadreArr.forEach(sq => {
                let g = sq.giornata !== undefined ? sq.giornata : 8;
                if (g === giornata && sq.nomeSquadra) {
                    nomiSquadre.push(sq.nomeSquadra.toLowerCase().trim());
                }
            });
        });
        return nomiSquadre;
    } catch (err) {
        return [];
    }
}

function verificaDisponibilitaVotiOk() {
    const ultimaGiornataVoti = getUltimaGiornataConVoti();
    const fileName = `voti_ok${ultimaGiornataVoti}.xlsx`;
    // [232] Timeout: un HEAD appeso non deve bloccare le missioni.
    const ctrlVoti = (typeof AbortController !== "undefined") ? new AbortController() : null;
    const timerVoti = ctrlVoti ? setTimeout(() => ctrlVoti.abort(), 5000) : null;
    return fetch(fileName, { method: "HEAD", cache: "no-store", signal: ctrlVoti ? ctrlVoti.signal : undefined })
        .finally(() => { if (timerVoti) clearTimeout(timerVoti); })
        .then(res => {
            isVotiOkAvailable = res.ok;
            updateHomeStatusBannerState();
            return res.ok;
        })
        .catch(() => {
            isVotiOkAvailable = false;
            updateHomeStatusBannerState();
            return false;
        });
}

function updateHomeStatusBannerState() {
    const container = document.getElementById("home-status-banner-container");
    const banner = document.getElementById("home-status-banner");
    const icon = document.getElementById("home-status-icon");
    const text = document.getElementById("home-status-text");
    const ultimaGiornataVoti = getUltimaGiornataConVoti();

    container.style.display = "block";
    banner.style.cursor = "pointer";
    banner.onclick = () => apriSchermataClassifica(ultimaGiornataVoti);

    if (!isVotiOkAvailable) {
        banner.className = "home-status-banner waiting";
        icon.className = "fa-solid fa-hourglass-half";
        text.innerText = `In attesa dei voti della giornata ${ultimaGiornataVoti}`;
    } else {
        banner.className = "home-status-banner ready";
        icon.className = "fa-solid fa-trophy";
        text.innerHTML = `Voti giornata ${ultimaGiornataVoti} disponibili!`;
    }
}

function apriSchermataIstruzioni() {
    nascondiTutteLeSchermate();
    setActiveFooterNav(null);
    const screen = document.getElementById("istruzioni-screen");
    if (screen) {
        screen.style.display = "block";
        screen.scrollTop = 0;
    }
}

function apriIstruzioniRapide() {
    const boxino = document.getElementById("istruzioni-4-passi-boxino");
    if (!boxino) return;

    const isVisible = boxino.style.display === "block";
    boxino.style.display = isVisible ? "none" : "block";

    if (!isVisible) {
        boxino.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}

function apriSchermataRegolamento() {
    nascondiTutteLeSchermate();
    setActiveFooterNav(null);
    const screen = document.getElementById("regolamento-screen");
    if (screen) {
        screen.style.display = "block";
        screen.scrollTop = 0;
    }
}

function chiudiRegoleGuida() {
    const boxino = document.getElementById("istruzioni-4-passi-boxino");
    if (boxino) boxino.style.display = "none";
}

function renderWelcomeScreen() {
    chiudiRegoleGuida();
    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-home");
    document.getElementById("welcome-screen").style.display = "block";

    const squadreGiornataCorrente = userSquadre.filter(sq => (sq.giornata !== undefined ? sq.giornata : 8) === ACTIVE_MATCHDAY);
    let gettoniRimasti = 3 - squadreGiornataCorrente.length;
    const _tk=document.getElementById("tokens-count-display-inline"); if(_tk) _tk.innerText = `${gettoniRimasti} / 3`;
    document.querySelectorAll(".hero-gettone").forEach(el => {
        el.classList.toggle("usato", Number(el.dataset.gettone) > gettoniRimasti);
    });
    if (!isMarketOpen()) {
        document.getElementById("new-team-creation-area").style.display = "none";
        document.getElementById("tokens-exhausted-msg").style.display = "block";
        document.getElementById("tokens-exhausted-msg").innerText = "🔒 Il Draft è chiuso. Non è più possibile creare o modificare rose per questo turno.";
    } else if (gettoniRimasti <= 0) {
        document.getElementById("new-team-creation-area").style.display = "none";
        document.getElementById("tokens-exhausted-msg").style.display = "block";
        document.getElementById("tokens-exhausted-msg").innerText = "⚠️ Hai utilizzato tutti i 3 gettoni a disposizione per questa giornata!";
    } else {
        document.getElementById("new-team-creation-area").style.display = "block";
        document.getElementById("tokens-exhausted-msg").style.display = "none";
    }

    updateHomeStatusBannerState();
    aggiornaBoxStanzeHome();
    // Dopo un invito stanza accettato le altre modali aspettano il
    // prossimo ritorno in Home: niente sopra il campo nome squadra.
    codaModaliInPausa = sospendiModaliPerDraft || tourAttivo;
    sospendiModaliPerDraft = false;
    // [103] Nuovo utente: la sequenza benvenuto -> installazione ->
    // proposta tour entra in coda per prima (una alla volta).
    if (typeof verificaOnboardingNuovoUtente === "function") verificaOnboardingNuovoUtente();
    verificaModaleVoti();
    aggiornaBannerMisterDelMeseHome();
    verificaModaleMisterDelMese();
    if (typeof verificaModaleInstallaApp === "function") verificaModaleInstallaApp();
    const datiMissioniHome = (typeof ultimiDatiUtenteMissioni === "object" && ultimiDatiUtenteMissioni &&
        Object.keys(ultimiDatiUtenteMissioni).length) ? ultimiDatiUtenteMissioni : undefined;
    updateHomeNewMissionButton(datiMissioniHome);
    aggiornaPalliniNav(datiMissioniHome);
    if (currentUser && typeof caricaDatiStanzeMissioni === "function") {
        caricaDatiStanzeMissioni(currentUser.uid);
    }
    avviaTourGuidato(false);
    processaCodaModali();
    document.getElementById("user-created-teams-title").innerText = `Le tue Squadre • Giornata ${ACTIVE_MATCHDAY}`;
    if (window.__nascondiCaricamento) window.__nascondiCaricamento();

    const container = document.getElementById("created-teams-container");
    container.innerHTML = "";

    if (squadreGiornataCorrente.length === 0) {
        container.innerHTML = `<p style="color:var(--text-muted); font-size:12px;">Nessuna squadra ancora creata per la giornata ${ACTIVE_MATCHDAY}.</p>`;
        return;
    }

    squadreGiornataCorrente.forEach((sq) => {
        const item = document.createElement("div");
        item.className = "team-card-item";

        let punteggioHtml = "";
        if (sq.punteggioTotale !== undefined && sq.punteggioTotale !== null) {
            punteggioHtml = `<div style="font-size:11px; font-weight:900; color:var(--accent-gold); margin-top:2px;">🏆 Punteggio: ${sq.punteggioTotale} pt</div>`;
        }

        const realIndex = userSquadre.indexOf(sq);
        const nomeSquadra = sq.nomeSquadra || "Squadra Senza Nome";
        const isLongName = nomeSquadra.length > 18;
        const infoModulo = sq.moduloSelezionato ? ` • Modulo ${sq.moduloSelezionato}` : "";

        item.innerHTML = `
            <div class="team-card-left-content">
                <div class="team-card-icon-box">
                    <i class="fa-solid fa-shirt"></i>
                </div>
                <div class="team-card-info">
                    <div class="team-card-name-wrapper ${isLongName ? 'is-scrolling' : ''}">
                        <span class="team-card-name-scroll ${isLongName ? 'scrolling' : ''}">${escapeHtmlStanze(nomeSquadra)}</span>
                    </div>
                    <span class="team-card-label">${infoModulo}</span>
                    ${punteggioHtml}
                </div>
            </div>
            <div class="team-card-actions">
                <button onclick="apriRecapSquadraUtenteCorrente(${realIndex})" class="btn-team-action">
                    <i class="fa-solid fa-eye"></i> Visualizza
                </button>
            </div>
        `;
        container.appendChild(item);
    });

    refreshAllMarquees();
}

function getPodiumCupSvg(rank) {
    if (rank === 1) {
        return `<svg class="podium-cup" viewBox="0 0 24 24" fill="#ffd23f" role="img" aria-label="1° posto"><path d="M7 3h10v6a5 5 0 0 1-10 0V3z"/><path d="M7 4.5H3.8a3.2 3.2 0 0 0 3.4 4.4L7 7.6V4.5zM17 4.5h3.2a3.2 3.2 0 0 1-3.4 4.4L17 7.6V4.5z"/><path d="M11 13.8h2V17h-2zM8.3 20.5h7.4L15 17H9l-.7 3.5z"/></svg>`;
    }
    const colore = rank === 2 ? "#eef6fc" : "#b87347";
    const spessore = rank === 2 ? "1.7" : "1.5";
    return `<svg class="podium-cup" viewBox="0 0 24 24" fill="none" stroke="${colore}" stroke-width="${spessore}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${rank}° posto"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4"/><path d="M12 14v3M8.5 20h7M10 17h4l.7 3H9.3L10 17z"/></svg>`;
}

function getFasciaClassifica(rank, totalCount, esistonoVoti) {
    if (!esistonoVoti || !rank) {
        return { label: "Iscritta", cssClass: "tier-pending" };
    }
    if (rank <= 3) {
        return { label: "Podio", cssClass: "tier-podium" };
    }
    if (rank <= 10) {
        return { label: "Top 10", cssClass: "tier-top10" };
    }
    if (totalCount > 10 && rank <= Math.ceil(totalCount * 0.5)) {
        return { label: "Zona Alta", cssClass: "tier-upper" };
    }
    if (totalCount > 10 && rank <= Math.ceil(totalCount * 0.8)) {
        return { label: "Metà Classifica", cssClass: "tier-mid" };
    }
    return { label: "Zona Bassa", cssClass: "tier-low" };
}

function renderBoxSquadreAllenatoreClassifica(righe, esistonoVoti, giornata) {
    const box = document.getElementById("my-teams-ranking-box");
    const list = document.getElementById("my-ranking-teams-list");
    const badge = document.getElementById("my-ranking-box-badge");
    if (!box || !list || !badge) return;

    if (!currentUser) {
        box.style.display = "none";
        return;
    }

    const mieSquadre = righe.filter(item => item.userId === currentUser.uid);
    if (mieSquadre.length === 0) {
        box.style.display = "none";
        return;
    }

    box.style.display = "block";
    badge.innerText = mieSquadre.length;
    list.innerHTML = "";

    mieSquadre.forEach(item => {
        const posLabel = esistonoVoti && item.rank ? `#${item.rank}` : "ISC";
        const fascia = getFasciaClassifica(item.rank, righe.length, esistonoVoti);
        const scoreLabel = esistonoVoti && item.punteggio !== null
            ? `<strong>${item.punteggio} pt</strong> &bull; ${item.budgetResiduo} cr`
            : `In attesa voti &bull; ${item.budgetResiduo} cr`;

        const card = document.createElement("div");
        card.className = "my-ranking-team-card";
        card.innerHTML = `
            <div class="my-ranking-team-pos">${posLabel}</div>
            <div class="my-ranking-team-info">
                <div class="my-ranking-team-top">
                    <div class="my-ranking-team-name">
                        <div class="marquee-container">
                            <span class="marquee-text">${escapeHtmlStanze(item.nomeSquadra)}</span>
                        </div>
                    </div>
                    <div class="my-ranking-team-right">
                        <span class="my-ranking-tier-pill ${fascia.cssClass}">${fascia.label}</span>
                        <button onclick="visualizzaSquadraGenerica('${item.userId}', '${item.nomeSquadra.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', ${giornata})" class="btn-classifica-eye" title="Vedi Formazione" aria-label="Vedi Formazione">
                            <svg class="lucide-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                        </button>
                    </div>
                </div>
                <div class="my-ranking-team-meta">${scoreLabel}</div>
            </div>
        `;
        list.appendChild(card);
    });

    refreshAllMarquees();
}

function renderPaginaClassifica(page = 1) {
    const { giornata, esistonoVoti, righe } = classificaDataCache;
    const tableBody = document.getElementById("classifica-table-body");
    const pageInfo = document.getElementById("classifica-page-info");
    const paginationEl = document.getElementById("classifica-pagination");
    if (!tableBody || !paginationEl) return;

    if (!righe || righe.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nessuna squadra iscritta per la giornata n°${giornata}.</td></tr>`;
        paginationEl.style.display = "none";
        if (pageInfo) pageInfo.innerText = "";
        return;
    }

    const totalPages = Math.ceil(righe.length / CLASSIFICA_PAGE_SIZE);
    classificaCurrentPage = Math.max(1, Math.min(page, totalPages));

    const startIdx = (classificaCurrentPage - 1) * CLASSIFICA_PAGE_SIZE;
    const slice = righe.slice(startIdx, startIdx + CLASSIFICA_PAGE_SIZE);

    if (pageInfo) {
        const endIdx = Math.min(startIdx + CLASSIFICA_PAGE_SIZE, righe.length);
        pageInfo.innerText = `Mostrate ${startIdx + 1}–${endIdx} di ${righe.length} (Pag. ${classificaCurrentPage}/${totalPages})`;
    }

    tableBody.innerHTML = "";
    slice.forEach((item) => {
        const tr = document.createElement("tr");
        if (currentUser && item.userId === currentUser.uid) tr.className = "current-user-row";

        if (!esistonoVoti) {
            tr.innerHTML = `
                <td class="rank-cell" style="color:var(--text-muted);">-</td>
                <td style="font-weight:800; color:#fff;"><div class="marquee-container"><span class="marquee-text">${escapeHtmlStanze(item.nomeSquadra)}</span></div></td>
                <td class="cell-pts" style="color:var(--text-muted); font-size:10px;">-</td>
                <td class="cell-cred" style="color:var(--accent-gold); font-weight:700;">${item.budgetResiduo}</td>
                <td style="font-weight:700; color:var(--accent-blue); cursor:pointer;" onclick="apriProfiloUtente('${item.userId}')"><div class="marquee-container"><span class="marquee-text">${escapeHtmlStanze(item.username)}</span></div></td>
                <td class="cell-eye">
                    <button onclick="visualizzaSquadraGenerica('${item.userId}', '${item.nomeSquadra.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', ${giornata})" class="btn-classifica-eye" title="Vedi Formazione">
                        <svg class="lucide-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                </td>
            `;
        } else {
            let rankDisplay = item.rank;
            if (item.rank === 1) rankDisplay = `<img src="icone/coppa1.png" class="fanta-trophy-img" alt="1° Posto">`;
            else if (item.rank === 2) rankDisplay = `<img src="icone/coppa2.png" class="fanta-trophy-img" alt="2° Posto">`;
            else if (item.rank === 3) rankDisplay = `<img src="icone/coppa3.png" class="fanta-trophy-img" alt="3° Posto">`;

            tr.innerHTML = `
                <td class="rank-cell">${rankDisplay}</td>
                <td style="font-weight:800; color:#fff;"><div class="marquee-container"><span class="marquee-text">${escapeHtmlStanze(item.nomeSquadra)}</span></div></td>
                <td class="cell-pts" style="font-weight:900; color:var(--accent-neon-green);">${item.punteggio}</td>
                <td class="cell-cred" style="color:var(--accent-gold); font-weight:700;">${item.budgetResiduo}</td>
                <td style="font-weight:700; color:var(--accent-blue); cursor:pointer;" onclick="apriProfiloUtente('${item.userId}')"><div class="marquee-container"><span class="marquee-text">${escapeHtmlStanze(item.username)}</span></div></td>
                <td class="cell-eye">
                    <button onclick="visualizzaSquadraGenerica('${item.userId}', '${item.nomeSquadra.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', ${giornata})" class="btn-classifica-eye" title="Vedi Formazione">
                        <svg class="lucide-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                </td>
            `;
        }
        tableBody.appendChild(tr);
    });

    if (totalPages > 1) {
        paginationEl.style.display = "flex";
        let navHtml = `
            <button type="button" class="btn-page-nav" onclick="vaiAPaginaClassifica(${classificaCurrentPage - 1})" ${classificaCurrentPage === 1 ? "disabled" : ""} title="Pagina precedente">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
        `;
        for (let p = 1; p <= totalPages; p++) {
            navHtml += `
                <button type="button" class="btn-page-nav ${p === classificaCurrentPage ? "active" : ""}" onclick="vaiAPaginaClassifica(${p})">${p}</button>
            `;
        }
        navHtml += `
            <button type="button" class="btn-page-nav" onclick="vaiAPaginaClassifica(${classificaCurrentPage + 1})" ${classificaCurrentPage === totalPages ? "disabled" : ""} title="Pagina successiva">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
        `;
        paginationEl.innerHTML = navHtml;
    } else {
        paginationEl.style.display = "none";
        paginationEl.innerHTML = "";
    }

    refreshAllMarquees();
}

function vaiAPaginaClassifica(page) {
    renderPaginaClassifica(page);
    const tableContainer = document.querySelector("#classifica-squadre-view .classifica-list-header");
    if (tableContainer) {
        tableContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}

function aggiornaIntestazioneClassifica() {
    const headingEl = document.getElementById("classifica-heading-text");
    if (!headingEl) return;

    if (classificaActiveView === "mese") {
        headingEl.innerText = "Mister del Mese" + (meseClassificaSelezionato
            ? " – " + nomeMeseLungo(meseClassificaSelezionato, true) : "");
    } else if (classificaActiveView === "mister") {
        if (misterRankingMode === "generale") {
            headingEl.innerText = "Classifica Generale Mister";
        } else {
            headingEl.innerText = `Classifica Mister – Giornata n°${misterSelectedMatchday || currentSelectedMatchday}`;
        }
    } else {
        headingEl.innerText = classificaDataCache.esistonoVoti
            ? `Classifica della giornata n°${currentSelectedMatchday}`
            : `Squadre iscritte – Giornata n°${currentSelectedMatchday}`;
    }
}

function cambiaVistaClassifica(vista) {
    classificaActiveView = (vista === "mister" || vista === "mese") ? vista : "squadre";

    const tabSquadre = document.getElementById("tab-classifica-squadre");
    const tabMister = document.getElementById("tab-classifica-mister");
    const tabMese = document.getElementById("tab-classifica-mese");
    const viewSquadre = document.getElementById("classifica-squadre-view");
    const viewMister = document.getElementById("classifica-mister-view");
    const viewMese = document.getElementById("classifica-mese-view");

    if (tabSquadre) tabSquadre.classList.toggle("active", classificaActiveView === "squadre");
    if (tabMister) tabMister.classList.toggle("active", classificaActiveView === "mister");
    if (tabMese) tabMese.classList.toggle("active", classificaActiveView === "mese");
    if (viewSquadre) viewSquadre.style.display = classificaActiveView === "squadre" ? "block" : "none";
    if (viewMister) viewMister.style.display = classificaActiveView === "mister" ? "block" : "none";
    if (viewMese) viewMese.style.display = classificaActiveView === "mese" ? "block" : "none";

    if (classificaActiveView === "mister") {
        calcolaERenderizzaClassificaMister(misterRankingMode, currentSelectedMatchday);
    } else if (classificaActiveView === "mese") {
        renderClassificaMisterDelMese();
    } else {
        aggiornaIntestazioneClassifica();
        refreshAllMarquees();
    }
}

function cambiaModalitaMister(mode) {
    misterRankingMode = mode === "giornata" ? "giornata" : "generale";

    const btnGen = document.getElementById("btn-mister-mode-generale");
    const btnGio = document.getElementById("btn-mister-mode-giornata");
    if (btnGen) btnGen.classList.toggle("active", misterRankingMode === "generale");
    if (btnGio) btnGio.classList.toggle("active", misterRankingMode === "giornata");

    calcolaERenderizzaClassificaMister(misterRankingMode, currentSelectedMatchday);
}

let misterSelectedMatchday = null;

function calcolaERenderizzaClassificaMister(mode = misterRankingMode, giornata = null) {
    misterRankingMode = mode;
    misterCurrentPage = 1;

    if (giornata === undefined || giornata === null) {
        giornata = misterSelectedMatchday || currentSelectedMatchday || getUltimaGiornataConVoti();
    }
    misterSelectedMatchday = giornata;

    const btnGioLabel = document.getElementById("btn-mister-giornata-label");
    if (btnGioLabel) btnGioLabel.innerText = `Giornata ${giornata}`;

    const btnGen = document.getElementById("btn-mister-mode-generale");
    const btnGio = document.getElementById("btn-mister-mode-giornata");
    if (btnGen) btnGen.classList.toggle("active", mode === "generale");
    if (btnGio) btnGio.classList.toggle("active", mode === "giornata");

    const regolaTextEl = document.getElementById("mister-regola-text");
    const listTitleEl = document.getElementById("mister-list-title");
    const misterScrollBox = document.getElementById("mister-matchday-scroll-box");
    if (mode === "generale") {
        if (misterScrollBox) misterScrollBox.style.display = "none";
        if (regolaTextEl) {
            regolaTextEl.innerHTML = `<strong>Classifica Generale Mister:</strong> Somma totale dei punti ottenuti da tutte le squadre schierate in stagione. A parità di punteggio viene prima chi ha schierato <strong>meno squadre</strong>, perché ha ottenuto una media punti per squadra più alta.`;
        }
        if (listTitleEl) listTitleEl.innerText = "Graduatoria Generale Mister";
    } else {
        renderMisterMatchdayPills(giornata);
        if (regolaTextEl) {
            regolaTextEl.innerHTML = `<strong>Classifica Mister (Giornata ${giornata}):</strong> Somma dei punti delle squadre schierate dal mister nella Giornata ${giornata}. A parità di punteggio viene prima chi ha schierato <strong>meno squadre</strong>, perché ha ottenuto una media punti per squadra più alta.`;
        }
        if (listTitleEl) listTitleEl.innerText = `Mister iscritti – Giornata n°${giornata}`;
        aggiornaIntestazioneClassifica();
    }

    const mappaMister = new Map();

    allUsersSnapshotCache.forEach(userEntry => {
        const { userId, username, photoURL, squadre } = userEntry;
        const squadreFiltrate = (squadre || []).filter(sq => {
            const g = sq.giornata !== undefined ? Number(sq.giornata) : 8;
            return mode === "generale" ? true : g === Number(giornata);
        });

        if (squadreFiltrate.length === 0) return;

        let puntiTotali = 0;
        let haVoti = false;
        let migliorPunteggioSq = 0;

        squadreFiltrate.forEach(sq => {
            if (sq.punteggioTotale !== null && sq.punteggioTotale !== undefined) {
                const pts = Number(sq.punteggioTotale) || 0;
                puntiTotali += pts;
                haVoti = true;
                if (pts > migliorPunteggioSq) migliorPunteggioSq = pts;
            }
        });

        puntiTotali = Math.round(puntiTotali * 100) / 100;

        mappaMister.set(userId, {
            userId,
            username,
            photoURL: photoURL || null,
            punteggio: haVoti ? puntiTotali : null,
            punteggioNum: puntiTotali,
            numeroSquadre: squadreFiltrate.length,
            migliorPunteggioSq
        });
    });

    const listaMister = Array.from(mappaMister.values());
    const esistonoVoti = listaMister.some(m => m.punteggio !== null);

    if (esistonoVoti) {
        listaMister.sort((a, b) => {
            const pA = a.punteggio !== null ? a.punteggio : -1;
            const pB = b.punteggio !== null ? b.punteggio : -1;
            if (pB !== pA) return pB - pA;
            // A parità di punti viene prima chi ha schierato meno squadre:
            // a parità di totale significa più punti per squadra.
            if (a.numeroSquadre !== b.numeroSquadre) return a.numeroSquadre - b.numeroSquadre;
            if (b.migliorPunteggioSq !== a.migliorPunteggioSq) return b.migliorPunteggioSq - a.migliorPunteggioSq;
            return String(a.username || "").localeCompare(String(b.username || ""));
        });
    } else {
        // Prima dei voti non c'è una parità da risolvere: resta l'ordine
        // originale, chi ha iscritto più squadre in alto.
        listaMister.sort((a, b) => b.numeroSquadre - a.numeroSquadre || String(a.username || "").localeCompare(String(b.username || "")));
    }

    const righeConRango = listaMister.map((m, idx) => ({
        ...m,
        rank: esistonoVoti ? idx + 1 : null
    }));

    misterDataCache = {
        mode,
        giornata,
        esistonoVoti,
        righe: righeConRango
    };

    aggiornaIntestazioneClassifica();

    const podiumArea = document.getElementById("mister-podium-area");
    if (podiumArea) {
        podiumArea.innerHTML = "";
        if (!esistonoVoti || righeConRango.length === 0) {
            podiumArea.style.display = "none";
        } else {
            podiumArea.style.display = "";
            const topTre = righeConRango.slice(0, 3);
            const ordinePodio = [1, 2, 3];

            ordinePodio.forEach(targetRank => {
                const misterItem = topTre[targetRank - 1];
                if (!misterItem) return;

                const classes = { 1: "gold", 2: "silver", 3: "bronze" };
                const altriPariPunti = righeConRango.filter(x => x.punteggio === misterItem.punteggio).length - 1;
                const subtextHtml = altriPariPunti > 0
                    ? `<div class="podium-tie-subtext">🤝 e altri ${altriPariPunti} mister a ${misterItem.punteggio} pt</div>`
                    : "";

                const card = document.createElement("div");
                card.className = `podium-card ${classes[targetRank]}`;
                card.innerHTML = `
                    <div class="podium-rank-badge"><div class="podium-position">${targetRank}°</div>${getPodiumCupSvg(targetRank)}</div>
                    <div class="podium-main">
                        <div class="podium-team-name" style="cursor:pointer;" onclick="apriProfiloUtente('${misterItem.userId}')">${escapeHtmlStanze(misterItem.username)}</div>
                        <div class="podium-user-name"><i class="fa-solid fa-shield-halved"></i> ${misterItem.numeroSquadre} ${misterItem.numeroSquadre === 1 ? "squadra" : "squadre"}</div>
                        ${subtextHtml}
                    </div>
                    <div class="podium-side">
                        <div class="podium-score">${misterItem.punteggio} pt</div>
                        <button onclick="apriProfiloUtente('${misterItem.userId}')" class="btn-classifica-eye" title="Vedi Profilo Mister" aria-label="Vedi Profilo Mister">
                            <i class="fa-solid fa-user"></i>
                        </button>
                    </div>
                `;
                podiumArea.appendChild(card);
            });
        }
    }

    renderBoxMisterLoggato(righeConRango, esistonoVoti);
    renderPaginaMister(1);
}

function renderBoxMisterLoggato(righe, esistonoVoti) {
    const box = document.getElementById("my-mister-ranking-box");
    const content = document.getElementById("my-mister-ranking-content");
    const badge = document.getElementById("my-mister-ranking-badge");
    if (!box || !content || !badge) return;

    if (!currentUser) {
        box.style.display = "none";
        return;
    }

    const mioProfilo = righe.find(item => item.userId === currentUser.uid);
    if (!mioProfilo) {
        box.style.display = "none";
        return;
    }

    box.style.display = "block";
    const posLabel = esistonoVoti && mioProfilo.rank ? `#${mioProfilo.rank}` : "ISC";
    badge.innerText = esistonoVoti && mioProfilo.rank ? `${mioProfilo.rank}° su ${righe.length}` : `${mioProfilo.numeroSquadre} sq.`;

    const fascia = getFasciaClassifica(mioProfilo.rank, righe.length, esistonoVoti);
    const scoreLabel = esistonoVoti && mioProfilo.punteggio !== null
        ? `<strong>${mioProfilo.punteggio} pt</strong> &bull; ${mioProfilo.numeroSquadre} ${mioProfilo.numeroSquadre === 1 ? "squadra" : "squadre"}`
        : `In attesa voti &bull; ${mioProfilo.numeroSquadre} ${mioProfilo.numeroSquadre === 1 ? "squadra" : "squadre"}`;

    content.innerHTML = `
        <div class="my-ranking-team-card">
            <div class="my-ranking-team-pos">${posLabel}</div>
            <div class="my-ranking-team-info">
                <div class="my-ranking-team-top">
                    <div class="my-ranking-team-name">
                        <div class="marquee-container">
                            <span class="marquee-text">${escapeHtmlStanze(mioProfilo.username)}</span>
                        </div>
                    </div>
                    <div class="my-ranking-team-right">
                        <span class="my-ranking-tier-pill ${fascia.cssClass}">${fascia.label}</span>
                        <button onclick="apriProfiloUtente('${mioProfilo.userId}')" class="btn-classifica-eye" title="Vedi Statistiche Mister" aria-label="Vedi Statistiche Mister">
                            <i class="fa-solid fa-chart-column"></i>
                        </button>
                    </div>
                </div>
                <div class="my-ranking-team-meta">${scoreLabel}</div>
            </div>
        </div>
    `;
}

function renderPaginaMister(page = 1) {
    const { mode, giornata, esistonoVoti, righe } = misterDataCache;
    const tableBody = document.getElementById("mister-table-body");
    const pageInfo = document.getElementById("mister-page-info");
    const paginationEl = document.getElementById("mister-pagination");
    if (!tableBody || !paginationEl) return;

    if (!righe || righe.length === 0) {
        const msg = mode === "generale"
            ? "Nessun mister con squadre registrate nella stagione."
            : `Nessun mister iscritto per la giornata n°${giornata}.`;
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">${msg}</td></tr>`;
        paginationEl.style.display = "none";
        if (pageInfo) pageInfo.innerText = "";
        return;
    }

    const totalPages = Math.ceil(righe.length / CLASSIFICA_PAGE_SIZE);
    misterCurrentPage = Math.max(1, Math.min(page, totalPages));

    const startIdx = (misterCurrentPage - 1) * CLASSIFICA_PAGE_SIZE;
    const slice = righe.slice(startIdx, startIdx + CLASSIFICA_PAGE_SIZE);

    if (pageInfo) {
        const endIdx = Math.min(startIdx + CLASSIFICA_PAGE_SIZE, righe.length);
        pageInfo.innerText = `Mostrati ${startIdx + 1}–${endIdx} di ${righe.length} (Pag. ${misterCurrentPage}/${totalPages})`;
    }

    tableBody.innerHTML = "";
    slice.forEach(item => {
        const tr = document.createElement("tr");
        if (currentUser && item.userId === currentUser.uid) tr.className = "current-user-row";

        let rankDisplay = "-";
        if (esistonoVoti && item.rank) {
            if (item.rank === 1) rankDisplay = `<img src="icone/coppa1.png" class="fanta-trophy-img" alt="1° Posto">`;
            else if (item.rank === 2) rankDisplay = `<img src="icone/coppa2.png" class="fanta-trophy-img" alt="2° Posto">`;
            else if (item.rank === 3) rankDisplay = `<img src="icone/coppa3.png" class="fanta-trophy-img" alt="3° Posto">`;
            else rankDisplay = item.rank;
        }

        const ptsHtml = esistonoVoti && item.punteggio !== null
            ? `<td class="cell-pts" style="font-weight:900; color:var(--accent-neon-green);">${item.punteggio}</td>`
            : `<td class="cell-pts" style="color:var(--text-muted); font-size:10px;">-</td>`;

        tr.innerHTML = `
            <td class="rank-cell" style="${!esistonoVoti ? 'color:var(--text-muted);' : ''}">${rankDisplay}</td>
            <td style="font-weight:800; color:#fff; cursor:pointer;" onclick="apriProfiloUtente('${item.userId}')">
                <div class="marquee-container"><span class="marquee-text">${escapeHtmlStanze(item.username)}</span></div>
            </td>
            ${ptsHtml}
            <td class="cell-squadre-cnt" style="text-align:center; color:var(--accent-blue); font-weight:800;">${item.numeroSquadre}</td>
            <td class="cell-eye">
                <button onclick="apriProfiloUtente('${item.userId}')" class="btn-classifica-eye" title="Vedi Profilo Mister">
                    <i class="fa-solid fa-user"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });

    if (totalPages > 1) {
        paginationEl.style.display = "flex";
        let navHtml = `
            <button type="button" class="btn-page-nav" onclick="vaiAPaginaMister(${misterCurrentPage - 1})" ${misterCurrentPage === 1 ? "disabled" : ""} title="Pagina precedente">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
        `;
        for (let p = 1; p <= totalPages; p++) {
            navHtml += `
                <button type="button" class="btn-page-nav ${p === misterCurrentPage ? "active" : ""}" onclick="vaiAPaginaMister(${p})">${p}</button>
            `;
        }
        navHtml += `
            <button type="button" class="btn-page-nav" onclick="vaiAPaginaMister(${misterCurrentPage + 1})" ${misterCurrentPage === totalPages ? "disabled" : ""} title="Pagina successiva">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
        `;
        paginationEl.innerHTML = navHtml;
    } else {
        paginationEl.style.display = "none";
        paginationEl.innerHTML = "";
    }

    refreshAllMarquees();
}

function vaiAPaginaMister(page) {
    renderPaginaMister(page);
    const tableContainer = document.querySelector("#classifica-mister-view .classifica-list-header");
    if (tableContainer) {
        tableContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}

async function apriSchermataClassifica(giornata, opzioni) {
    // [103] Dal tour guidato: guardare la pagina non segna i voti
    // come visti e non spegne il pallino (niente effetti collaterali).
    const dalTour = !!(opzioni && opzioni.dalTour);
    if (!dalTour) {
        impostaPallinoNav("nav-footer-classifica", false);
        if (isVotiOkAvailable) segnaVotiGiornataVisti(getUltimaGiornataConVoti());
    }
    if (giornata === undefined || giornata === null) {
        giornata = getUltimaGiornataConVoti();
    }
    misterSelectedMatchday = giornata;
    currentSelectedMatchday = giornata;
    classificaCurrentPage = 1;
    const richiestaSeq = ++classificaRichiestaSeq;

    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-classifica");
    document.getElementById("classifica-screen").style.display = "block";
    document.getElementById("classifica-screen").scrollTop = 0;

    renderMatchdayPills(giornata);

    const podiumArea = document.getElementById("podium-area");
    const regolaParitaBox = document.getElementById("regola-parita-box");
    const myTeamsBox = document.getElementById("my-teams-ranking-box");
    const paginationEl = document.getElementById("classifica-pagination");
    const tableBody = document.getElementById("classifica-table-body");

    podiumArea.innerHTML = htmlScheletriPodio();
    podiumArea.style.display = "";
    if (regolaParitaBox) regolaParitaBox.style.display = "none";
    if (myTeamsBox) myTeamsBox.style.display = "none";
    if (paginationEl) paginationEl.style.display = "none";
    tableBody.innerHTML = htmlScheletriTabella(6);

    // Anche la vista Mister deve mostrare gli scheletri: senza questo,
    // cambiando tab durante il caricamento si vedrebbero i dati vecchi
    // della giornata precedente come se fossero quelli nuovi.
    const misterPodiumArea = document.getElementById("mister-podium-area");
    const misterTableBody = document.getElementById("mister-table-body");
    const myMisterBox = document.getElementById("my-mister-ranking-box");
    const misterPaginationEl = document.getElementById("mister-pagination");
    if (misterPodiumArea) {
        misterPodiumArea.innerHTML = htmlScheletriPodio();
        misterPodiumArea.style.display = "";
    }
    if (misterTableBody) misterTableBody.innerHTML = htmlScheletriTabella(5);
    if (myMisterBox) myMisterBox.style.display = "none";
    if (misterPaginationEl) misterPaginationEl.style.display = "none";

    try {
        const snapshot = await getUtentiSnapshotCached(true) // [244] elenco sempre fresco;
        // Se nel frattempo l'utente ha scelto un'altra giornata, questa
        // risposta e' vecchia: non deve sovrascrivere quella nuova.
        if (richiestaSeq !== classificaRichiestaSeq) return;
        let tutteSquadreLega = [];
        allUsersSnapshotCache = [];

        snapshot.forEach(doc => {
            const uData = doc.data();
            const username = getRealUsername(uData, null);
            const squadreArr = uData.squadre || [];

            allUsersSnapshotCache.push({
                userId: doc.id,
                username,
                photoURL: uData.photoURL || null,
                modaleVotiVistaGiornata: uData.modaleVotiVistaGiornata || 0,
                misterDelMeseAnnuncioVistoMese: uData.misterDelMeseAnnuncioVistoMese || "",
                creatoIl: uData.creatoIl || null,
                onboardingVisto: uData.onboardingVisto === true,
                tourVisto: uData.tourVisto === true,
                squadre: squadreArr
            });

            squadreArr.forEach(sq => {
                let g = sq.giornata !== undefined ? sq.giornata : 8;
                if (g === giornata) {
                    let budgetResiduo = sq.budget !== undefined && sq.budget !== null ? sq.budget : 0;
                    const haVotiSquadra = sq.punteggioTotale !== null && sq.punteggioTotale !== undefined;
                    tutteSquadreLega.push({
                        username: username,
                        userId: doc.id,
                        nomeSquadra: sq.nomeSquadra,
                        punteggio: haVotiSquadra ? sq.punteggioTotale : null,
                        budgetResiduo: budgetResiduo,
                        squadraObj: sq
                    });
                }
            });
        });

        allUsersSnapshotCacheAt = Date.now();
        renderClassificaMisterDelMese();
        const esistonoVotiGiornata = tutteSquadreLega.some(sq => sq.punteggio !== null);

        if (tutteSquadreLega.length === 0) {
            podiumArea.innerHTML = "";
            podiumArea.style.display = "none";
            classificaDataCache = { giornata, esistonoVoti: false, righe: [] };
            renderPaginaClassifica(1);
            calcolaERenderizzaClassificaMister(misterRankingMode, giornata);
            aggiornaIntestazioneClassifica();
            return;
        }

        if (!esistonoVotiGiornata) {
            podiumArea.innerHTML = "";
            podiumArea.style.display = "none";
            classificaDataCache = { giornata, esistonoVoti: false, righe: tutteSquadreLega };
            renderBoxSquadreAllenatoreClassifica(tutteSquadreLega, false, giornata);
            renderPaginaClassifica(1);
            calcolaERenderizzaClassificaMister(misterRankingMode, giornata);
            aggiornaIntestazioneClassifica();
            return;
        }

        podiumArea.innerHTML = "";
        podiumArea.style.display = "";
        if (regolaParitaBox) regolaParitaBox.style.display = "flex";

        tutteSquadreLega.sort((a, b) => {
            if (b.punteggio !== a.punteggio) return b.punteggio - a.punteggio;
            return b.budgetResiduo - a.budgetResiduo;
        });

        let classificaConRango = tutteSquadreLega.map((item, i) => ({ ...item, rank: i + 1 }));
        const topTre = classificaConRango.filter(item => item.rank <= 3);

        if (topTre.length > 0) {
            const gruppiPodio = { 1: [], 2: [], 3: [] };
            topTre.forEach(item => {
                if (gruppiPodio[item.rank]) gruppiPodio[item.rank].push(item);
            });

            [1, 2, 3].forEach(targetRank => {
                const listaGruppo = gruppiPodio[targetRank];
                if (listaGruppo && listaGruppo.length > 0) {
                    const classes = { 1: "gold", 2: "silver", 3: "bronze" };
                    const leaderCard = listaGruppo[0];
                    const puntiLeader = leaderCard.punteggio;
                    const quantiConStessoPunteggio = tutteSquadreLega.filter(x => x.punteggio === puntiLeader).length;
                    const altriPariPunti = quantiConStessoPunteggio - 1;

                    let subtextHtml = "";
                    if (altriPariPunti > 0) {
                        subtextHtml = `<div class="podium-tie-subtext">🤝 e altri ${altriPariPunti} fantallenator${altriPariPunti === 1 ? 'e' : 'i'} a ${puntiLeader} pt</div>`;
                    }

                    const card = document.createElement("div");
                    card.className = `podium-card ${classes[targetRank]}`;
                    card.innerHTML = `
                        <div class="podium-rank-badge"><div class="podium-position">${targetRank}°</div>${getPodiumCupSvg(targetRank)}</div>
                        <div class="podium-main">
                            <div class="podium-team-name">${escapeHtmlStanze(leaderCard.nomeSquadra)}</div>
                            <div class="podium-user-name" onclick="apriProfiloUtente('${leaderCard.userId}')">${escapeHtmlStanze(leaderCard.username)}</div>
                            ${subtextHtml}
                        </div>
                        <div class="podium-side">
                            <div class="podium-score">${leaderCard.punteggio} pt</div>
                            <div class="podium-budget">Budget: ${leaderCard.budgetResiduo} cr</div>
                            <button onclick="visualizzaSquadraGenerica('${leaderCard.userId}', '${leaderCard.nomeSquadra.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', ${giornata})" class="btn-classifica-eye" title="Vedi Formazione" aria-label="Vedi Formazione">
                                <svg class="lucide-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                            </button>
                        </div>
                    `;
                    podiumArea.appendChild(card);
                }
            });
        }

        classificaDataCache = { giornata, esistonoVoti: true, righe: classificaConRango };
        renderBoxSquadreAllenatoreClassifica(classificaConRango, true, giornata);
        renderPaginaClassifica(1);
        calcolaERenderizzaClassificaMister(misterRankingMode, giornata);
        aggiornaIntestazioneClassifica();

    } catch (err) {
        if (richiestaSeq !== classificaRichiestaSeq) return;
        podiumArea.innerHTML = "";
        podiumArea.style.display = "none";
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--accent-red);">Errore durante il caricamento della classifica.</td></tr>`;
        if (misterPodiumArea) {
            misterPodiumArea.innerHTML = "";
            misterPodiumArea.style.display = "none";
        }
        if (misterTableBody) {
            misterTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--accent-red);">Errore durante il caricamento della classifica.</td></tr>`;
        }
        const meseRowsEl = document.getElementById("mese-ranking-rows");
        if (meseRowsEl) {
            meseRowsEl.innerHTML = '<div class="mese-empty" style="color:var(--accent-red);">Errore durante il caricamento della classifica del mese.</div>';
        }
    }
}

function calcolaPodiUtenteDaSnapshot(targetUserId, allDocs) {
    let ori = 0;
    let argenti = 0;
    let bronzi = 0;
    const ultimaGiornataVoti = getUltimaGiornataConVoti();

    if (!targetUserId || !Array.isArray(allDocs)) {
        return { ori: 0, argenti: 0, bronzi: 0, podiTotali: 0 };
    }

    for (let g = 1; g <= ultimaGiornataVoti; g++) {
        const listaGiornata = [];
        allDocs.forEach(docU => {
            const uid = docU.id || docU.userId;
            const dU = typeof docU.data === "function" ? docU.data() : docU;
            const sArr = (dU && dU.squadre) || [];
            sArr.forEach(sq => {
                const gSq = sq.giornata !== undefined ? Number(sq.giornata) : 8;
                const haVoti = sq.punteggioTotale !== null && sq.punteggioTotale !== undefined;
                if (gSq === g && haVoti) {
                    listaGiornata.push({
                        userId: uid,
                        punteggio: Number(sq.punteggioTotale) || 0,
                        budgetResiduo: sq.budget !== undefined && sq.budget !== null ? Number(sq.budget) : 0
                    });
                }
            });
        });

        if (listaGiornata.length === 0) continue;

        listaGiornata.sort((a, b) =>
            b.punteggio !== a.punteggio
                ? b.punteggio - a.punteggio
                : b.budgetResiduo - a.budgetResiduo
        );

        listaGiornata.forEach((item, index) => {
            if (item.userId === targetUserId) {
                if (index === 0) ori++;
                else if (index === 1) argenti++;
                else if (index === 2) bronzi++;
            }
        });
    }

    return {
        ori,
        argenti,
        bronzi,
        podiTotali: ori + argenti + bronzi
    };
}

// ===== MISSIONI STANZE (N° 22-23) =====
function numeroMembriStanza(stanza) {
    // Unione di membri e membriUids: nelle stanze vecchie o con dati
    // parziali uno dei due elenchi puo' essere incompleto, e contare
    // solo il primo farebbe risultare posti liberi che non ci sono.
    const uids = new Set();
    (stanza && stanza.membri || []).forEach(m => { if (m && m.uid) uids.add(m.uid); });
    (stanza && stanza.membriUids || []).forEach(uid => { if (uid) uids.add(uid); });
    return uids.size;
}

function utenteMembroStanza(stanza, uid) {
    if (!stanza || !uid) return false;
    if ((stanza.membri || []).some(m => m && m.uid === uid)) return true;
    return (stanza.membriUids || []).includes(uid);
}

// Stanza terminata per la missione: l'ultima giornata della stanza
// deve avere i voti definitivi. Se e' precedente all'ultima giornata
// con voti, i suoi voti sono gia' chiusi; se coincide con essa,
// serve che il file voti di quella giornata sia disponibile.
function stanzaTerminataPerMissione(stanza, ultimaGiornataVoti, votiDisponibili) {
    const fine = Number(stanza && stanza.giornataFine);
    const ultima = Number(ultimaGiornataVoti);
    if (!Number.isFinite(fine) || !Number.isFinite(ultima)) return false;
    if (fine < ultima) return true;
    return fine === ultima && !!votiDisponibili;
}

// Logica pura (testabile): stanze e snapshot utenti passati esplicitamente.
function calcolaMissioniStanze(uid, stanze, utentiSnapshot, ultimaGiornataVoti, votiDisponibili) {
    const esito = { signoreDelleStanze: false, creatoreDiStanze: false, datiPronti: false };
    if (!uid || !Array.isArray(stanze)) return esito;
    esito.datiPronti = true;
    esito.creatoreDiStanze = stanze.some(stanza =>
        stanza && stanza.creatoreUid === uid && numeroMembriStanza(stanza) >= 6
    );
    esito.signoreDelleStanze = stanze.some(stanza => {
        if (!stanza || !utenteMembroStanza(stanza, uid)) return false;
        if (!stanzaTerminataPerMissione(stanza, ultimaGiornataVoti, votiDisponibili)) return false;
        const classifica = classificaMisterStanza(stanza, utentiSnapshot || []);
        const vincitore = classifica[0];
        // Squadre conteggiate > 0: senza voti/punteggi non si vince
        // per ordine alfabetico a 0 punti.
        return !!vincitore && vincitore.uid === uid && vincitore.squadre > 0;
    });
    return esito;
}

function statoMissioniStanze(uData) {
    const vuoto = { signoreDelleStanze: false, creatoreDiStanze: false, datiPronti: false };
    // Dati espliciti (es. profilo di un altro utente): valgono solo
    // per l'utente a cui appartengono.
    const espliciti = uData && uData.stanzeMissioni;
    // Per l'utente corrente, una cache stanze piu' fresca dei dati
    // espliciti (es. sesto partecipante entrato dopo l'apertura di
    // Missioni) deve vincere, altrimenti pallino/modale non scattano.
    if (espliciti && currentUser && (espliciti.uid === currentUser.uid) &&
        stanzeMissioniCachePerUid[currentUser.uid] &&
        stanzeMissioniCachePerUid[currentUser.uid].pronto &&
        (stanzeMissioniCachePerUid[currentUser.uid].caricatoIl || 0) > (espliciti.caricatoIl || 0)) {
        const cacheFresca = stanzeMissioniCachePerUid[currentUser.uid];
        return calcolaMissioniStanze(currentUser.uid, cacheFresca.stanze,
            (Array.isArray(allUsersSnapshotCache) && allUsersSnapshotCache.length)
                ? allUsersSnapshotCache : cacheFresca.utentiSnapshot,
            getUltimaGiornataConVoti(), isVotiOkAvailable);
    }
    if (espliciti && Array.isArray(espliciti.stanze)) {
        if (uData.uid && espliciti.uid && uData.uid !== espliciti.uid) return vuoto;
        return calcolaMissioniStanze(
            espliciti.uid || uData.uid,
            espliciti.stanze,
            espliciti.utentiSnapshot || allUsersSnapshotCache,
            espliciti.ultimaGiornataVoti,
            espliciti.votiDisponibili
        );
    }
    const uid = (uData && uData.uid) || (currentUser ? currentUser.uid : null);
    if (!uid) return vuoto;
    // Profilo altrui senza dati stanze caricati: mai attribuire
    // all'altro utente le stanze dell'utente corrente.
    if (uData && uData.uid && currentUser && uData.uid !== currentUser.uid) return vuoto;
    const cache = stanzeMissioniCachePerUid[uid];
    if (!cache || !cache.pronto) return vuoto;
    return calcolaMissioniStanze(
        uid,
        cache.stanze,
        (Array.isArray(allUsersSnapshotCache) && allUsersSnapshotCache.length)
            ? allUsersSnapshotCache : cache.utentiSnapshot,
        getUltimaGiornataConVoti(),
        isVotiOkAvailable
    );
}

function datiStanzeMissioniPronti(uid) {
    const cache = uid ? stanzeMissioniCachePerUid[uid] : null;
    return !!(cache && cache.pronto);
}

// Carica (o riusa) le stanze di un utente per le missioni, insieme
// allo snapshot utenti necessario alla Classifica Mister e allo
// stato dei voti. Cache in memoria 2 minuti, richieste deduplicate.
async function caricaDatiStanzeMissioni(uid, forzaAggiornamento) {
    if (!uid) return null;
    const cache = stanzeMissioniCachePerUid[uid];
    if (!forzaAggiornamento && cache && cache.pronto &&
        (Date.now() - cache.caricatoIl) < 120000) {
        return cache;
    }
    if (stanzeMissioniPromessePerUid[uid]) return stanzeMissioniPromessePerUid[uid];
    const promessa = (async () => {
        try {
            const [, stanze] = await Promise.all([
                Promise.all([
                    assicuraSnapshotUtentiStanze(),
                    verificaDisponibilitaVotiOk()
                ]),
                caricaStanzeUtente(uid)
            ]);
            const dati = {
                uid: uid,
                stanze: stanze,
                utentiSnapshot: allUsersSnapshotCache,
                ultimaGiornataVoti: getUltimaGiornataConVoti(),
                votiDisponibili: isVotiOkAvailable,
                caricatoIl: Date.now(),
                pronto: true
            };
            stanzeMissioniCachePerUid[uid] = dati;
            delete stanzeMissioniErroriPerUid[uid];
            if (currentUser && uid === currentUser.uid) {
                aggiornaInterfacciaMissioniStanze();
            }
            return dati;
        } catch (e) {
            // Errore registrato: le missioni stanze restano a 0 e la
            // modale completata non le celebra a vuoto, ma le altre
            // missioni non restano bloccate per sempre.
            stanzeMissioniErroriPerUid[uid] = Date.now();
            return null;
        } finally {
            delete stanzeMissioniPromessePerUid[uid];
        }
    })();
    stanzeMissioniPromessePerUid[uid] = promessa;
    return promessa;
}

// Quando i dati stanze arrivano, aggiorna cio' che e' a schermo e
// ricontrolla pallino/modale completata a dato ormai certo.
function aggiornaInterfacciaMissioniStanze() {
    const schermoMissioni = document.getElementById("missioni-screen");
    if (schermoMissioni && schermoMissioni.style.display === "block" &&
        ultimiDatiUtenteMissioni && Object.keys(ultimiDatiUtenteMissioni).length) {
        renderizzaTraguardi(ultimiDatiUtenteMissioni);
    }
    const schermoProfilo = document.getElementById("profilo-screen");
    if (schermoProfilo && schermoProfilo.style.display === "block" &&
        ultimiDatiProfiloMissioni && currentUser &&
        ultimiDatiProfiloMissioni.uid === currentUser.uid) {
        renderizzaMisterDelMeseProfilo(ultimiDatiProfiloMissioni);
        renderizzaBadgeMissioniProfilo(ultimiDatiProfiloMissioni);
    }
    aggiornaPalliniNav(ultimiDatiUtenteMissioni);
    if (ultimiDatiUtenteMissioni && Object.keys(ultimiDatiUtenteMissioni).length) {
        verificaMissioniCompletate(ultimiDatiUtenteMissioni);
    }
}

function ottieniListaTraguardi(uData) {
    const squadre = (uData && uData.squadre) ? uData.squadre : [];
    const numSquadre = squadre.length;
    const draftTentati = (uData && uData.draftTentati !== undefined) ? (Number(uData.draftTentati) || 0) : 0;
    const haFoto = !!(uData && uData.photoURL && uData.photoURL.trim() !== "");
    const haSpesoTutto = squadre.some(sq => !sq.isTest && Number(sq.budget) === 0);
    // "Risparmiatore": spendere 600 crediti o meno su 800 significa
    // conservare un budget residuo di almeno 200 crediti.
    const haRisparmiato = squadre.some(sq => !sq.isTest && Number(sq.budget) >= 200);

    const podiStats = (uData && uData.podiStats) ? uData.podiStats : { ori: 0, argenti: 0, bronzi: 0, podiTotali: 0 };
    const ori = Number(podiStats.ori) || 0;
    const argenti = Number(podiStats.argenti) || 0;
    const bronzi = Number(podiStats.bronzi) || 0;
    const podiTotali = Number(podiStats.podiTotali) || (ori + argenti + bronzi);

    // "Sempre Presente": serie piu' lunga di giornate consecutive con
    // almeno una squadra salvata (squadre test escluse).
    const giornatePresenti = [...new Set(
        squadre.filter(sq => !sq.isTest && sq.giornata !== undefined)
            .map(sq => Number(sq.giornata))
            .filter(g => Number.isFinite(g))
    )].sort((a, b) => a - b);
    // Solo la serie in corso: quella che termina all'ultima giornata
    // partecipata, se e' la giornata attiva o quella appena passata.
    let seriePresenza = 0;
    if (giornatePresenti.length) {
        const ultima = giornatePresenti[giornatePresenti.length - 1];
        if (ultima >= ACTIVE_MATCHDAY - 1) {
            seriePresenza = 1;
            for (let i = giornatePresenti.length - 2; i >= 0; i--) {
                if (giornatePresenti[i] === giornatePresenti[i + 1] - 1) seriePresenza++;
                else break;
            }
        }
    }

    // "Triplice impegno": giornate in cui l'utente ha iscritto
    // 3 squadre (squadre test escluse). Retroattivo, come le altre
    // missioni: conta anche le giornate gia' giocate.
    const squadrePerGiornata = {};
    squadre.forEach(sq => {
        if (sq.isTest || sq.giornata === undefined) return;
        const g = Number(sq.giornata);
        if (!Number.isFinite(g)) return;
        squadrePerGiornata[g] = (squadrePerGiornata[g] || 0) + 1;
    });
    const giornateTriplice = Object.values(squadrePerGiornata)
        .filter(n => n >= 3).length;

    const missioniStanze = statoMissioniStanze(uData);
    const misterDelMese = statoMisterDelMese(uData);

    const haPrimoPosto = ori >= 1;
    const haAlmenoSecondoPosto = (ori + argenti) >= 1;
    const haAlmenoTerzoPosto = (ori + argenti + bronzi) >= 1;

    return [
        { id: "primo_scatto", titolo: "Primo Scatto", descrizione: "Carica la tua foto profilo personalizzata", icona: "fa-solid fa-camera", colore: "var(--accent-blue)", sbloccato: haFoto, attuale: haFoto ? 1 : 0, target: 1 },
        { id: "cecchino", titolo: "Cecchino", descrizione: "Crea e salva una rosa spendendo esattamente 800 crediti", icona: "fa-solid fa-crosshairs", colore: "var(--accent-neon-green)", sbloccato: haSpesoTutto, attuale: haSpesoTutto ? 1 : 0, target: 1 },
        { id: "risparmiatore", titolo: "Risparmiatore", descrizione: "Crea e salva una rosa spendendo 600 crediti o meno", icona: "fa-solid fa-piggy-bank", colore: "var(--accent-gold)", sbloccato: haRisparmiato, attuale: haRisparmiato ? 1 : 0, target: 1 },
        { id: "mister_d_oro", titolo: "Mister d'Oro", descrizione: "Una tua squadra si è classificata prima in almeno una giornata", icona: "fa-solid fa-medal", colore: "var(--accent-gold)", sbloccato: haPrimoPosto, attuale: haPrimoPosto ? 1 : 0, target: 1 },
        { id: "mister_d_argento", titolo: "Mister d'Argento", descrizione: "Una tua squadra si è classificata almeno seconda in una giornata", icona: "fa-solid fa-award", colore: "#cbd5e1", sbloccato: haAlmenoSecondoPosto, attuale: haAlmenoSecondoPosto ? 1 : 0, target: 1 },
        { id: "mister_bronzo", titolo: "Mister Bronzo", descrizione: "Una tua squadra si è classificata almeno terza in una giornata", icona: "fa-solid fa-shield", colore: "#d97706", sbloccato: haAlmenoTerzoPosto, attuale: haAlmenoTerzoPosto ? 1 : 0, target: 1 },
        { id: "mister_podio", titolo: "Mister Podio", descrizione: "Colleziona almeno 15 podi con tutte le tue squadre", icona: "fa-solid fa-trophy", colore: "#facc15", sbloccato: podiTotali >= 15, attuale: podiTotali, target: 15 },
        { id: "mago_dei_draft", titolo: "Mago dei Draft", descrizione: "Tenta 100 draft totali", icona: "fa-solid fa-wand-magic-sparkles", colore: "#38bdf8", sbloccato: draftTentati >= 100, attuale: draftTentati, target: 100 },
        { id: "re_dei_draft", titolo: "Re dei Draft", descrizione: "Tenta 300 draft totali", icona: "fa-solid fa-crown", colore: "var(--accent-gold)", sbloccato: draftTentati >= 300, attuale: draftTentati, target: 300 },
        { id: "squadre_50", titolo: "Mister Esperto", descrizione: "Crea e salva 50 squadre", icona: "fa-solid fa-shield-halved", colore: "#38bdf8", sbloccato: numSquadre >= 50, attuale: numSquadre, target: 50 },
        { id: "squadre_100", titolo: "Centurione", descrizione: "Crea e salva 100 squadre", icona: "fa-solid fa-users", colore: "var(--accent-gold)", sbloccato: numSquadre >= 100, attuale: numSquadre, target: 100 },
        { id: "squadre_500", titolo: "Leggenda della Panchina", descrizione: "Crea e salva 500 squadre", icona: "fa-solid fa-chair", colore: "#a78bfa", sbloccato: numSquadre >= 500, attuale: numSquadre, target: 500 },
        { id: "squadre_1000", titolo: "Mitico 1000", descrizione: "Raggiungi quota 1000 squadre iscritte!", icona: "fa-solid fa-fire-flame-curved", colore: "#f43f5e", sbloccato: numSquadre >= 1000, attuale: numSquadre, target: 1000 },
        { id: "sempre_presente_5", titolo: "Sempre Presente", descrizione: "Partecipa a 5 giornate di campionato consecutive con almeno una squadra", icona: "fa-solid fa-calendar-check", colore: "#d1d5db", sbloccato: seriePresenza >= 5, attuale: seriePresenza, target: 5 },
        { id: "sempre_presente_10", titolo: "Sempre Presente", descrizione: "Partecipa a 10 giornate di campionato consecutive con almeno una squadra", icona: "fa-solid fa-calendar-days", colore: "#99f6e4", sbloccato: seriePresenza >= 10, attuale: seriePresenza, target: 10 },
        { id: "sempre_presente_15", titolo: "Sempre Presente", descrizione: "Partecipa a 15 giornate di campionato consecutive con almeno una squadra", icona: "fa-solid fa-fire", colore: "#c4b5fd", sbloccato: seriePresenza >= 15, attuale: seriePresenza, target: 15 },
        { id: "sempre_presente_20", titolo: "Sempre Presente", descrizione: "Partecipa a 20 giornate di campionato consecutive con almeno una squadra", icona: "fa-solid fa-gem", colore: "#ffd23f", sbloccato: seriePresenza >= 20, attuale: seriePresenza, target: 20 },
        { id: "triplice_impegno_1", titolo: "Triplice impegno", descrizione: "Iscrivi tre squadre contemporaneamente ad una giornata", icona: "fa-solid fa-ticket", colore: "#d1d5db", sbloccato: giornateTriplice >= 1, attuale: giornateTriplice, target: 1 },
        { id: "triplice_impegno_5", titolo: "Triplice impegno", descrizione: "Iscrivi tre squadre contemporaneamente a 5 giornate", icona: "fa-solid fa-clone", colore: "#99f6e4", sbloccato: giornateTriplice >= 5, attuale: giornateTriplice, target: 5 },
        { id: "triplice_impegno_10", titolo: "Triplice impegno", descrizione: "Iscrivi tre squadre contemporaneamente a 10 giornate", icona: "fa-solid fa-layer-group", colore: "#c4b5fd", sbloccato: giornateTriplice >= 10, attuale: giornateTriplice, target: 10 },
        { id: "triplice_impegno_15", titolo: "Triplice impegno", descrizione: "Iscrivi tre squadre contemporaneamente a 15 giornate", icona: "fa-solid fa-star", colore: "#ffd23f", sbloccato: giornateTriplice >= 15, attuale: giornateTriplice, target: 15 },
        { id: "signore_delle_stanze", titolo: "Signore delle Stanze", descrizione: "Vinci come Mister all'interno di una stanza creata o a cui sei invitato", icona: "fa-solid fa-crown", colore: "#c4b5fd", sbloccato: missioniStanze.signoreDelleStanze, attuale: missioniStanze.signoreDelleStanze ? 1 : 0, target: 1 },
        { id: "creatore_di_stanze", titolo: "Creatore di Stanze", descrizione: "Crea una stanza con almeno 6 partecipanti", icona: "fa-solid fa-door-open", colore: "#d1d5db", sbloccato: missioniStanze.creatoreDiStanze, attuale: missioniStanze.creatoreDiStanze ? 1 : 0, target: 1 },
        { id: "mister_del_mese", titolo: "Mister del Mese", descrizione: "Vinci il titolo di Mister del Mese in un mese di campionato", icona: "fa-solid fa-calendar-check", colore: "#c4b5fd", sbloccato: misterDelMese.titoli.length >= 1, attuale: misterDelMese.titoli.length >= 1 ? 1 : 0, target: 1 },
        // [254] Missioni facili per i nuovi utenti (N° 25-28).
        { id: "primo_draft", titolo: "Primo Draft", descrizione: "Crea e salva la tua prima squadra", icona: "fa-solid fa-shield-halved", colore: "#d1d5db", sbloccato: numSquadre >= 1, attuale: Math.min(numSquadre, 1), target: 1 },
        { id: "benvenuto_mister", titolo: "Benvenuto Mister", descrizione: "Completa il tour guidato", icona: "fa-solid fa-compass", colore: "#d1d5db", sbloccato: !!(uData && uData.tourVisto), attuale: (uData && uData.tourVisto) ? 1 : 0, target: 1 },
        { id: "app_in_tasca", titolo: "App in tasca", descrizione: "Installa 1di5 sulla schermata Home del telefono", icona: "fa-solid fa-mobile-screen-button", colore: "#d1d5db", sbloccato: !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true, attuale: ((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true) ? 1 : 0, target: 1 },
        { id: "tre_gettoni", titolo: "Tre Gettoni", descrizione: "Usa tutti e 3 i gettoni in una giornata", icona: "fa-solid fa-ticket", colore: "#d1d5db", sbloccato: giornateTriplice >= 1, attuale: giornateTriplice >= 1 ? 1 : 0, target: 1 }
    ];
}

function nascondiBoxinoMissioneProfilo() {
    const box = document.getElementById("profilo-missione-boxino");
    if (box) {
        box.style.display = "none";
        box.dataset.activeId = "";
        box.innerHTML = "";
    }
    document.querySelectorAll(".scudetto-missione-wrap.active").forEach(el => el.classList.remove("active"));
}

function mostraBoxinoMissioneProfilo(id, titolo, descrizione, colore, target) {
    const box = document.getElementById("profilo-missione-boxino");
    if (!box) return;
    box.style.display = "block";
    box.dataset.activeId = id;
    box.style.borderColor = colore || "var(--accent-neon-green)";
    box.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span style="font-size:12px; font-weight:800; color:#ffffff;">${titolo}</span>
            <span style="font-size:10px; font-weight:800; color:var(--accent-neon-green); background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.35); padding:2px 7px; border-radius:999px;">
                <i class="fa-solid fa-check"></i> Ottenuto (${target})
            </span>
        </div>
        <div style="font-size:11px; color:#cbd5e1; margin-top:4px; line-height:1.35;">${descrizione}</div>
    `;
}


const RARITA_MISSIONI = {
    primo_scatto: "COMUNE",
    cecchino: "EPICA",
    risparmiatore: "RARA",
    mister_d_oro: "EPICA",
    mister_d_argento: "RARA",
    mister_bronzo: "RARA",
    mister_podio: "LEGGENDARIA",
    mago_dei_draft: "COMUNE",
    re_dei_draft: "EPICA",
    squadre_50: "COMUNE",
    squadre_100: "RARA",
    squadre_500: "EPICA",
    squadre_1000: "LEGGENDARIA",
    sempre_presente_5: "COMUNE",
    sempre_presente_10: "RARA",
    sempre_presente_15: "EPICA",
    sempre_presente_20: "LEGGENDARIA",
    triplice_impegno_1: "COMUNE",
    triplice_impegno_5: "RARA",
    triplice_impegno_10: "EPICA",
    triplice_impegno_15: "LEGGENDARIA",
    signore_delle_stanze: "EPICA",
    creatore_di_stanze: "COMUNE",
    mister_del_mese: "EPICA",
    primo_draft: "COMUNE",
    benvenuto_mister: "COMUNE",
    app_in_tasca: "COMUNE",
    tre_gettoni: "COMUNE"
};
function raritaMissione(t) {
    return RARITA_MISSIONI[t && t.id] || "RARA";
}


// ----------------------------------------------------
// ALBUM DELLE MISSIONI (Statistiche): figurine collezionabili.
// Completata = carta piena colore rarita'; mancante = sagoma
// tratteggiata con "?" e nome nascosto. Tocca: flip 3D, retro
// con descrizione, rarita' e data ottenuta (se registrata).
// Retro mancante: descrizione come indizio + progresso, senza nome.
// ----------------------------------------------------
function chiaveDateMissioni(uid) { return "1di5_missioni_completate_il_" + (uid || "anon"); }
function getDateMissioniLocali(uid) {
    try { return JSON.parse(localStorage.getItem(chiaveDateMissioni(uid)) || "{}") || {}; }
    catch (e) { return {}; }
}
// Da ora in poi: quando una missione risulta completata per la
// prima volta, registra la data (localStorage + Firestore sul
// documento utente). Le gia' completate in passato non hanno
// data: nell'album mostrano solo "Ottenuta", niente date inventate.
function registraDateMissioniCompletate(nuove) {
    if (!currentUser || !nuove || !nuove.length) return;
    const ora = new Date();
    const oggi = ora.getFullYear() + "-" + String(ora.getMonth() + 1).padStart(2, "0") + "-" + String(ora.getDate()).padStart(2, "0");
    const date = getDateMissioniLocali(currentUser.uid);
    let cambiato = false;
    nuove.forEach(t => {
        if (!date[t.id]) { date[t.id] = oggi; cambiato = true; }
    });
    if (!cambiato) return;
    try { localStorage.setItem(chiaveDateMissioni(currentUser.uid), JSON.stringify(date)); } catch (e) {}
    if (typeof db !== "undefined") {
        const aggiornamento = {};
        nuove.forEach(t => { aggiornamento["missioniCompletateIl." + t.id] = date[t.id]; });
        db.collection("utenti").doc(currentUser.uid).update(aggiornamento).catch(() => {});
    }
}
function formattaDataMissione(iso) {
    if (!iso) return "";
    const parti = String(iso).slice(0, 10).split("-");
    if (parti.length !== 3) return "";
    return parti[2] + "/" + parti[1] + "/" + parti[0];
}

function renderizzaBadgeMissioniProfilo(uData) {
    const profiloScreen = document.getElementById("profilo-screen");
    if (!profiloScreen || !uData) return;
    const uidProfilo = uData.uid || (currentUser ? currentUser.uid : null);
    const proprioProfilo = !!(currentUser && uidProfilo === currentUser.uid);

    let sezione = document.getElementById("profilo-missioni-completate-section");
    if (!sezione) {
        sezione = document.createElement("div");
        sezione.id = "profilo-missioni-completate-section";
        sezione.className = "profilo-section-card";
        sezione.style.marginTop = "20px";
        profiloScreen.appendChild(sezione);
    }
    sezione.style.display = "";

    const tutte = ottieniListaTraguardi(uData);
    const completate = tutte.filter(t => t.sbloccato);
    const dateMissioni = Object.assign({},
        (uData.missioniCompletateIl && typeof uData.missioniCompletateIl === "object") ? uData.missioniCompletateIl : {},
        proprioProfilo ? getDateMissioniLocali(uidProfilo) : {});

    // Figurine nuove da "incollare" con animazione, una volta sola:
    // solo sul proprio album. Prima apertura dell'album: le gia'
    // completate vengono registrate senza animazione a raffica.
    let figurineNuove = new Set();
    if (proprioProfilo) {
        const chiaveViste = "1di5_album_figurine_viste_" + uidProfilo;
        let viste = null;
        try {
            const raw = localStorage.getItem(chiaveViste);
            viste = raw === null ? null : (JSON.parse(raw) || []);
        } catch (e) { viste = []; }
        const idsCompletate = completate.map(t => t.id);
        if (viste === null) {
            try { localStorage.setItem(chiaveViste, JSON.stringify(idsCompletate)); } catch (e) {}
        } else {
            figurineNuove = new Set(idsCompletate.filter(id => !viste.includes(id)));
            if (figurineNuove.size) {
                try { localStorage.setItem(chiaveViste, JSON.stringify([...new Set([...viste, ...idsCompletate])])); } catch (e) {}
            }
        }
    }

    const categorie = [
        { chiave: "COMUNE", titolo: "Comuni" },
        { chiave: "RARA", titolo: "Rare" },
        { chiave: "EPICA", titolo: "Epiche" },
        { chiave: "LEGGENDARIA", titolo: "Leggendarie" }
    ];
    const percentuale = tutte.length ? Math.round(completate.length / tutte.length * 100) : 0;

    let html = '<div class="album-missioni-header">' +
        '<h3><i class="fa-solid fa-book-open"></i> Album Missioni</h3>' +
        '<span class="album-missioni-conteggio">' + completate.length + '/' + tutte.length + '</span></div>' +
        '<div class="album-missioni-barra"><div class="album-missioni-barra-fill" style="width:' + percentuale + '%"></div></div>' +
        '<p class="album-missioni-hint">Tocca una figurina per girarla.</p>';

    categorie.forEach(cat => {
        const gruppo = tutte.filter(t => raritaMissione(t) === cat.chiave);
        if (!gruppo.length) return;
        const fatte = gruppo.filter(t => t.sbloccato).length;
        html += '<div class="profilo-rarita-gruppo rarita-' + cat.chiave.toLowerCase() + '">' +
            '<div class="profilo-rarita-titolo">◆ ' + cat.titolo + ' · ' + fatte + '/' + gruppo.length + '</div>' +
            '<div class="album-missioni-grid">';
        gruppo.forEach(t => {
            const numero = tutte.findIndex(x => x.id === t.id) + 1;
            const numeroTesto = "N° " + String(numero).padStart(2, "0");
            const nuova = figurineNuove.has(t.id);
            if (t.sbloccato) {
                const data = formattaDataMissione(dateMissioni[t.id]);
                html += '<button type="button" class="album-figurina rarita-' + cat.chiave.toLowerCase() + ' completata' +
                    (nuova ? ' album-figurina-nuova' : '') + '" data-missione="' + t.id + '" ' +
                    'aria-label="' + escapeHtmlStanze(t.titolo) + ', completata">' +
                    '<span class="album-figurina-inner">' +
                    '<span class="album-figurina-fronte">' +
                    '<span class="album-figurina-medal"><span class="album-figurina-art"><i class="' + t.icona + '"></i></span></span>' +
                    '<span class="album-figurina-nome">' + escapeHtmlStanze(t.titolo) + '</span>' +
                    '<span class="album-figurina-num">' + numeroTesto + ' ✓</span>' +
                    '</span>' +
                    '<span class="album-figurina-retro">' +
                    '<span class="album-figurina-retro-rarita">' + numeroTesto + '</span>' +
                    '<span class="album-figurina-retro-desc">' + escapeHtmlStanze(t.descrizione) + '</span>' +
                    '<span class="album-figurina-retro-data">' + '✓ Ottenuta' + '</span>' +
                    '</span></span></button>';
            } else {
                const attuale = Math.min(Number(t.attuale) || 0, Number(t.target) || 1);
                html += '<button type="button" class="album-figurina rarita-' + cat.chiave.toLowerCase() + ' mancante" ' +
                    'data-missione="' + t.id + '" aria-label="Figurina ' + numeroTesto + ' mancante">' +
                    '<span class="album-figurina-inner">' +
                    '<span class="album-figurina-fronte">' +
                    '<span class="album-figurina-medal album-figurina-medal-mancante"><span class="album-figurina-art album-figurina-punto">?</span></span>' +
                    '<span class="album-figurina-nome">???</span>' +
                    '<span class="album-figurina-num">' + numeroTesto + '</span>' +
                    '</span>' +
                    '<span class="album-figurina-retro">' +
                    '<span class="album-figurina-retro-rarita">' + numeroTesto + '</span>' +
                    '<span class="album-figurina-retro-desc">' + escapeHtmlStanze(t.descrizione) + '</span>' +
                    '<span class="album-figurina-retro-data">Progresso ' + attuale + '/' + t.target + '</span>' +
                    '</span></span></button>';
            }
        });
        html += '</div></div>';
    });

    sezione.innerHTML = html;
    sezione.querySelectorAll(".album-figurina").forEach(card => {
        card.addEventListener("click", () => card.classList.toggle("girata"));
    });
}

async function apriProfiloUtente(targetUserId) {
    if (!targetUserId && currentUser) targetUserId = currentUser.uid;
    if (!targetUserId) return;

    isViewingOwnProfile = (currentUser && targetUserId === currentUser.uid);
    const richiestaSeq = ++profiloRichiestaSeq;

    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-statistiche");
    document.getElementById("profilo-screen").style.display = "block";
    document.getElementById("profilo-screen").scrollTop = 0;
    // Niente dati del profilo precedente mentre carica: titolo, avatar e
    // badge missioni ripartono neutri, come i valori "...".
    const titoloProfilo = document.getElementById("profilo-username-title");
    if (titoloProfilo) titoloProfilo.innerText = "Statistiche…";
    const avatarProfilo = document.getElementById("profilo-avatar-img");
    if (avatarProfilo) avatarProfilo.src = "https://via.placeholder.com/60";
    const sezioneBadgeProfilo = document.getElementById("profilo-missioni-completate-section");
    if (sezioneBadgeProfilo) sezioneBadgeProfilo.style.display = "none";
    const sezioneMeseProfilo = document.getElementById("profilo-mister-mese-section");
    if (sezioneMeseProfilo) sezioneMeseProfilo.style.display = "none";
    ["stat-squadre-create","stat-draft-tentati","stat-miglior-punteggio","stat-punti-totali","stat-budget-speso","stat-giocatore-preferito","stat-squadra-preferita","stat-modulo-preferito","stat-podi-oro","stat-podi-argento","stat-podi-bronzo"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = "…";
    });

    try {
        // [234] Timeout + un secondo tentativo: mai Statistiche appese.
        const leggiDocUtente = () => Promise.race([
            db.collection("utenti").doc(targetUserId).get(),
            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))]);
        let userDoc;
        try { userDoc = await leggiDocUtente(); }
        catch (e1) { userDoc = await leggiDocUtente(); }
        if (richiestaSeq !== profiloRichiestaSeq) return; // profilo cambiato nel frattempo
        if (!userDoc.exists && isViewingOwnProfile && currentUser) {
            // [113] Proprio profilo senza documento: ricrealo e rileggi.
            try { await assicuraDocumentoUtente(currentUser); } catch (e) {}
            userDoc = await leggiDocUtente();
            if (richiestaSeq !== profiloRichiestaSeq) return;
        }
        if (!userDoc.exists) {
            mostraNotifica("Utente Non Trovato", "Impossibile trovare i dati dell'utente richiesto.", "error");
            tornaAllaHome();
            return;
        }

        const uData = userDoc.data();
        const username = getRealUsername(uData, null);
        document.getElementById("profilo-username-title").innerText = `Statistiche di ${username}`;

        const profImg = document.getElementById("profilo-avatar-img");
        const cameraOverlay = document.querySelector("#profilo-screen .profilo-header .fa-camera")?.parentElement;
        const uploadTextElement = document.getElementById("upload-foto-label");

        if (uData && uData.photoURL && uData.photoURL.trim() !== "") {
            if (profImg) profImg.src = uData.photoURL;
        } else {
            if (profImg) profImg.src = "https://via.placeholder.com/60";
        }

        if (isViewingOwnProfile) {
            if (cameraOverlay) cameraOverlay.style.display = "flex";
            if (uploadTextElement) uploadTextElement.style.display = "block";
        } else {
            if (cameraOverlay) cameraOverlay.style.display = "none";
            if (uploadTextElement) uploadTextElement.style.display = "none";
        }

        const squadre = uData.squadre || [];
        const draftTentati = uData.draftTentati || 0;

        let squadreCreateCount = squadre.length;
        let puntiTotali = 0;
        let migliorPunteggio = 0;
        let budgetSpesoTotale = 0;
        let conteggioGiocatoriUtente = {};
        let conteggioSquadreSerieA = {};

        squadre.forEach(sq => {
            let pts = sq.punteggioTotale !== undefined && sq.punteggioTotale !== null ? sq.punteggioTotale : 0;
            puntiTotali += pts;
            if (pts > migliorPunteggio) migliorPunteggio = pts;

            let budgetResiduo = sq.budget !== undefined && sq.budget !== null ? sq.budget : 800;
            budgetSpesoTotale += Math.max(0, 800 - budgetResiduo);

            try {
                let giocatoriDellaSquadra = [];
                if (sq.schierati && Array.isArray(sq.schierati)) giocatoriDellaSquadra.push(...sq.schierati);
                if (sq.rosa) {
                    if (Array.isArray(sq.rosa)) giocatoriDellaSquadra.push(...sq.rosa);
                    else if (typeof sq.rosa === 'object') {
                        Object.values(sq.rosa).forEach(listaRuolo => {
                            if (Array.isArray(listaRuolo)) giocatoriDellaSquadra.push(...listaRuolo);
                        });
                    }
                }
                if (sq.riserveSelezionate) {
                    if (Array.isArray(sq.riserveSelezionate)) giocatoriDellaSquadra.push(...sq.riserveSelezionate);
                    else if (typeof sq.riserveSelezionate === 'object') {
                        Object.values(sq.riserveSelezionate).forEach(listaRiserve => {
                            if (Array.isArray(listaRiserve)) giocatoriDellaSquadra.push(...listaRiserve);
                        });
                    }
                }

                giocatoriDellaSquadra.forEach(p => {
                    if (p) {
                        if (p.nome && String(p.nome).trim() !== "") {
                            const nomeG = String(p.nome).trim();
                            conteggioGiocatoriUtente[nomeG] = (conteggioGiocatoriUtente[nomeG] || 0) + 1;
                        }
                        if (p.squadra && String(p.squadra).trim() !== "" && String(p.squadra).trim() !== "N/D") {
                            const nomeSa = String(p.squadra).trim();
                            conteggioSquadreSerieA[nomeSa] = (conteggioSquadreSerieA[nomeSa] || 0) + 1;
                        }
                    }
                });
            } catch (errInner) {}
        });

        let giocatorePreferito = "Nessuno";
        let maxScelteG = 0;
        for (let [nomeG, count] of Object.entries(conteggioGiocatoriUtente)) {
            if (count > maxScelteG) { maxScelteG = count; giocatorePreferito = nomeG; }
        }

        let squadraPreferita = "Nessuna";
        let maxScelteS = 0;
        for (let [nomeS, count] of Object.entries(conteggioSquadreSerieA)) {
            if (count > maxScelteS) { maxScelteS = count; squadraPreferita = nomeS; }
        }

        let conteggioModuli = {};
        squadre.forEach(sq => {
            if (sq.moduloSelezionato && String(sq.moduloSelezionato).trim() !== "") {
                const modulo = String(sq.moduloSelezionato).trim();
                conteggioModuli[modulo] = (conteggioModuli[modulo] || 0) + 1;
            }
        });

        let moduloPreferito = "Nessuno";
        let maxScelteModulo = 0;
        for (let [mod, count] of Object.entries(conteggioModuli)) {
            if (count > maxScelteModulo) { maxScelteModulo = count; moduloPreferito = mod; }
        }

        const [podiStats, stanzeMissioni] = await Promise.all([
            ottieniPodiStats(targetUserId),
            caricaDatiStanzeMissioni(targetUserId) // [232] cache 2 min, niente rilettura forzata
        ]);
        if (richiestaSeq !== profiloRichiestaSeq) return;

        document.getElementById("stat-squadre-create").innerText = squadreCreateCount;
        document.getElementById("stat-draft-tentati").innerText = draftTentati;
        document.getElementById("stat-miglior-punteggio").innerText = `${migliorPunteggio.toFixed(1)} pt`;
        document.getElementById("stat-punti-totali").innerText = `${puntiTotali.toFixed(1)} pt`;
        document.getElementById("stat-budget-speso").innerText = `${budgetSpesoTotale} cr`;
        document.getElementById("stat-giocatore-preferito").innerHTML = maxScelteG > 0 ? `${giocatorePreferito} <span style="font-size:12px; color:var(--accent-blue); font-weight:700;">(${maxScelteG})</span>` : "Nessuno";
        document.getElementById("stat-squadra-preferita").innerHTML = maxScelteS > 0 ? `${squadraPreferita} <span style="font-size:12px; color:var(--accent-neon-green); font-weight:700;">(${maxScelteS})</span>` : "Nessuna";
        document.getElementById("stat-modulo-preferito").innerHTML = maxScelteModulo > 0 ? `${moduloPreferito} <span style="font-size:12px; color:var(--accent-gold); font-weight:700;">(${maxScelteModulo})</span>` : "Nessuno";
        document.getElementById("stat-podi-oro").innerText = podiStats.ori;
        document.getElementById("stat-podi-argento").innerText = podiStats.argenti;
        document.getElementById("stat-podi-bronzo").innerText = podiStats.bronzi;

        ultimiDatiProfiloMissioni = { ...uData, podiStats, uid: targetUserId, stanzeMissioni };
        renderizzaMisterDelMeseProfilo(ultimiDatiProfiloMissioni);
        renderizzaBadgeMissioniProfilo(ultimiDatiProfiloMissioni);
    } catch (err) {
        if (richiestaSeq !== profiloRichiestaSeq) return;
        mostraNotifica("Errore Statistiche", "Si è verificato un problema nel caricamento delle statistiche utente.", "error");
        tornaAllaHome();
    }
}

let filtroMissioniCorrente = "tutte";
let filtroRaritaCorrente = "tutte";
let ultimiDatiUtenteMissioni = {};
let ultimiDatiProfiloMissioni = null;

// Reset filtri come all'apertura Missioni: tutte le missioni,
// tutte le rarita'. Usato anche dal retry scroll (102).
function resettaFiltriMissioni() {
    filtroMissioniCorrente = "tutte";
    filtroRaritaCorrente = "tutte";
    document.querySelectorAll(".mission-filter-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === "tutte");
    });
    document.querySelectorAll(".mission-rarity-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.rarity === "tutte");
    });
}

function impostaFiltroRarita(nuovaRarita) {
    filtroRaritaCorrente = nuovaRarita;
    document.querySelectorAll(".mission-rarity-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.rarity === nuovaRarita);
    });
    renderizzaTraguardi(ultimiDatiUtenteMissioni);
}

function impostaFiltroMissioni(nuovoFiltro) {
    filtroMissioniCorrente = nuovoFiltro;
    document.querySelectorAll(".mission-filter-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === nuovoFiltro);
    });
    renderizzaTraguardi(ultimiDatiUtenteMissioni);
}


// Podi calcolati dallo snapshot in memoria, senza riscaricare tutti gli utenti.
async function ottieniPodiStats(uid) {
    // Cache solo se recente (2 minuti): oltre, i podi potrebbero essere
    // cambiati (es. voti importati) e si rilegge da Firebase.
    const cacheRecente = Date.now() - allUsersSnapshotCacheAt < 120000;
    if (cacheRecente && Array.isArray(allUsersSnapshotCache) && allUsersSnapshotCache.length > 0) {
        const docs = allUsersSnapshotCache.map(u => ({
            id: u.userId,
            data: () => ({ squadre: u.squadre || [] })
        }));
        return calcolaPodiUtenteDaSnapshot(uid, docs);
    }
    const snap = await getUtentiSnapshotCached();
    allUsersSnapshotCache = [];
    snap.forEach(doc => {
        const uData = doc.data();
        allUsersSnapshotCache.push({
            userId: doc.id,
            username: getRealUsername(uData, null),
            photoURL: uData.photoURL || null,
            modaleVotiVistaGiornata: uData.modaleVotiVistaGiornata || 0,
            misterDelMeseAnnuncioVistoMese: uData.misterDelMeseAnnuncioVistoMese || "",
            creatoIl: uData.creatoIl || null,
            onboardingVisto: uData.onboardingVisto === true,
            tourVisto: uData.tourVisto === true,
            squadre: uData.squadre || []
        });
    });
    allUsersSnapshotCacheAt = Date.now();
    return calcolaPodiUtenteDaSnapshot(uid, snap.docs);
}
function mostraScheletriMissioni() {
    const grid = document.getElementById("badge-grid-container");
    if (!grid) return;
    let html = "";
    for (let i = 0; i < 6; i++) {
        html += `<div class="skeleton-mission-card" aria-hidden="true"><div class="skeleton-circle"></div><div class="skeleton-line" style="margin-top:14px;"></div><div class="skeleton-line small"></div></div>`;
    }
    grid.innerHTML = html;
}

async function apriSchermataMissioni(targetUserId, opzioni) {
    const uid = targetUserId || (currentUser ? currentUser.uid : null);
    const paginaPropria = !targetUserId ||
        (currentUser && targetUserId === currentUser.uid);
    // [102] Target scroll solo se richiesto dalla modale nuova
    // missione sulla propria pagina; ogni altra apertura lo
    // azzera (niente scroll forzato, niente target residui).
    missioneNuovaDaScorrereId = (paginaPropria && opzioni &&
        opzioni.scrollPrimaNuova)
        ? catturaPrimaMissioneNuovaDaScorrere(ultimiDatiUtenteMissioni)
        : null;
    if (paginaPropria) {
        // [100] Prima cattura le nuove per il nastro di questa
        // visita, poi segna viste (localStorage + Firestore):
        // alla prossima apertura il nastro non ci sara' piu'.
        catturaMissioniNuovePerVisita(ultimiDatiUtenteMissioni);
        impostaPallinoNav("nav-footer-missioni", false);
        segnaMissioniComeViste(ultimiDatiUtenteMissioni);
    } else {
        missioniNuoveVisitaCorrente = new Set();
        missioniNuoveVisitaUid = null;
    }
    if (!uid) return;

    const richiestaSeq = ++missioniRichiestaSeq;
    resettaFiltriMissioni();

    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-missioni");
    document.getElementById("missioni-screen").style.display = "block";
    document.getElementById("missioni-screen").scrollTop = 0;
    mostraScheletriMissioni();
    const subMissioni = document.getElementById("missioni-sottotitolo");
    if (subMissioni) subMissioni.innerText = "Completa gli obiettivi per sbloccare i badge del tuo profilo";

    try {
        const [userDoc, podiStats, stanzeMissioni] = await Promise.all([
            Promise.race([db.collection("utenti").doc(uid).get(),
                new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))]), // [232]
            ottieniPodiStats(uid),
            caricaDatiStanzeMissioni(uid) // [232] cache 2 min, niente rilettura forzata
        ]);
        if (richiestaSeq !== missioniRichiestaSeq) return; // schermata riaperta nel frattempo
        const baseData = userDoc.exists ? userDoc.data() : {};
        const uData = { ...baseData, podiStats, uid, stanzeMissioni };
        ultimiDatiUtenteMissioni = uData;
        // Segna viste per la prossima apertura senza togliere il
        // nastro NUOVA catturato per questa visita (100).
        if (paginaPropria) segnaMissioniComeViste(uData);
        const username = getRealUsername(uData, currentUser);
        const subEl = document.getElementById("missioni-sottotitolo");
        if (subEl) subEl.innerText = `Traguardi e badge di ${username}`;
        renderizzaTraguardi(uData);
        scorriAllaMissioneNuovaSePendente();
        if (currentUser && uid === currentUser.uid) verificaMissioniCompletate(uData);
    } catch (e) {
        if (richiestaSeq !== missioniRichiestaSeq) return;
        // [232] Se una lettura fallisce/va in timeout, mostra gli
        // ultimi dati buoni invece di azzerare le missioni.
        const datiBuoni = (paginaPropria && ultimiDatiUtenteMissioni &&
            ultimiDatiUtenteMissioni.uid === uid &&
            Array.isArray(ultimiDatiUtenteMissioni.squadre))
            ? ultimiDatiUtenteMissioni : {};
        ultimiDatiUtenteMissioni = datiBuoni;
        if (paginaPropria) segnaMissioniComeViste(datiBuoni);
        renderizzaTraguardi(datiBuoni);
        // [102] Fallback senza errori: carta assente = cima pagina.
        scorriAllaMissioneNuovaSePendente();
    }
}

async function incrementaDraftTentatiCloud() {
    if (!currentUser) return;
    try {
        const userRef = db.collection("utenti").doc(currentUser.uid);
        await db.runTransaction(async (transaction) => {
            const doc = await transaction.get(userRef);
            let currentDrafts = 0;
            if (doc.exists && doc.data().draftTentati !== undefined) currentDrafts = doc.data().draftTentati;
            transaction.update(userRef, { draftTentati: currentDrafts + 1 });
        });
    } catch (e) {}
}

function renderMatchdayPills(selectedDay) {
    const container = document.getElementById("matchdays-pills-container");
    if (!container) return;
    container.innerHTML = "";

    const ultimaConVoti = getUltimaGiornataConVoti();
    const labelBtn = document.getElementById("matchday-active-btn-label");
    if (labelBtn) {
        labelBtn.innerText = selectedDay === ultimaConVoti
            ? `Giornata ${selectedDay} (Ultimi voti)`
            : `Giornata ${selectedDay}`;
    }

    const wrapper = container.closest(".matchday-scroll-wrapper");
    const arrows = wrapper ? wrapper.querySelectorAll(".matchday-arrow-btn") : [];
    if (arrows.length >= 2) {
        arrows[0].disabled = selectedDay <= 1;
        arrows[1].disabled = selectedDay >= ACTIVE_MATCHDAY;
    }

    for (let g = 1; g <= ACTIVE_MATCHDAY; g++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `btn-matchday-pill ${g === selectedDay ? 'active' : ''}`;
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", g === selectedDay ? "true" : "false");
        btn.innerText = g === ultimaConVoti ? `Giornata ${g} ★` : `Giornata ${g}`;
        btn.onclick = () => apriSchermataClassifica(g);
        container.appendChild(btn);
    }

    requestAnimationFrame(() => {
        const activePill = container.querySelector(".btn-matchday-pill.active");
        if (activePill) {
            activePill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
    });
}

function scorriGiornata(delta) {
    const prossima = currentSelectedMatchday + delta;
    if (prossima >= 1 && prossima <= ACTIVE_MATCHDAY) {
        apriSchermataClassifica(prossima);
    }
}

function renderMisterMatchdayPills(selectedDay) {
    const box = document.getElementById("mister-matchday-scroll-box");
    const container = document.getElementById("mister-matchdays-pills-container");
    if (!box || !container) return;

    box.style.display = "flex";
    container.innerHTML = "";

    const ultimaConVoti = getUltimaGiornataConVoti();
    const arrows = box.querySelectorAll(".matchday-arrow-btn");
    if (arrows.length >= 2) {
        arrows[0].disabled = selectedDay <= 1;
        arrows[1].disabled = selectedDay >= ACTIVE_MATCHDAY;
    }

    for (let g = 1; g <= ACTIVE_MATCHDAY; g++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `btn-matchday-pill ${g === selectedDay ? 'active' : ''}`;
        btn.innerText = g === ultimaConVoti ? `Giornata ${g} ★` : `Giornata ${g}`;
        btn.onclick = () => {
            misterSelectedMatchday = g;
            calcolaERenderizzaClassificaMister("giornata", g);
        };
        container.appendChild(btn);
    }

    requestAnimationFrame(() => {
        const activePill = container.querySelector(".btn-matchday-pill.active");
        if (activePill) {
            activePill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
    });
}

function scorriGiornataMister(delta) {
    const base = misterSelectedMatchday || currentSelectedMatchday || getUltimaGiornataConVoti();
    const prossima = base + delta;
    if (prossima >= 1 && prossima <= ACTIVE_MATCHDAY) {
        misterSelectedMatchday = prossima;
        calcolaERenderizzaClassificaMister("giornata", prossima);
    }
}

function apriSelezioneGiornataRapida() {
    const ultimaConVoti = getUltimaGiornataConVoti();
    const existing = document.getElementById("selection-modal");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.className = "custom-modal-overlay";
    overlay.id = "selection-modal";
    overlay.onclick = (e) => {
        if (e.target === overlay) chiudiModale();
    };

    let itemsHtml = "";
    for (let g = ACTIVE_MATCHDAY; g >= 1; g--) {
        const isSelected = g === currentSelectedMatchday;
        const isUltimaVoti = g === ultimaConVoti;
        const badgeTxt = isUltimaVoti
            ? `<span style="color:var(--accent-neon-green); font-size:10px; font-weight:700;">★ Ultimi voti</span>`
            : (g > ultimaConVoti
                ? `<span style="color:var(--accent-gold); font-size:10px; font-weight:700;">In corso</span>`
                : `<span style="color:var(--text-muted); font-size:10px;">Archivio</span>`);

        itemsHtml += `
            <div class="modal-player-item" style="${isSelected ? 'border-color: var(--accent-blue); background: rgba(56, 189, 248, 0.12);' : ''}" onclick="chiudiModale(); apriSchermataClassifica(${g});">
                <div style="font-weight:700; color:#fff; font-size:12px;">Giornata ${g}</div>
                <div>${badgeTxt}</div>
            </div>
        `;
    }

    overlay.innerHTML = `
        <div class="custom-modal-card" style="border: 1px solid var(--card-border); text-align:left;">
            <h3 style="color:var(--accent-blue); font-size:14px; margin-bottom:6px; text-align:center;">
                <i class="fa-solid fa-calendar-days"></i> Seleziona Giornata
            </h3>
            <p style="font-size:11px; color:var(--text-muted); margin-bottom:10px; text-align:center;">
                Scegli la giornata da visualizzare:
            </p>
            <div style="max-height: 260px; overflow-y: auto; margin-bottom: 12px;">
                ${itemsHtml}
            </div>
            <button onclick="chiudiModale()" class="btn-action-primary" style="width:100%; padding:8px; font-size:11px;">
                Chiudi
            </button>
        </div>
    `;

    document.body.appendChild(overlay);
}

function apriRecapSquadraUtenteCorrente(index) {
    const sq = userSquadre[index];
    if (!sq) return;
    currentRecapSquadraIndex = index;
    // [227] Apertura immediata: niente attesa Firestore per lo
    // username, si usa quello gia' in memoria.
    const datiMemoria = (typeof ultimiDatiUtenteMissioni === "object" && ultimiDatiUtenteMissioni &&
        currentUser && ultimiDatiUtenteMissioni.uid === currentUser.uid) ? ultimiDatiUtenteMissioni : null;
    const username = getRealUsername(datiMemoria, currentUser);
    renderRecapScreenReadOnly(sq, username, false, currentUser ? currentUser.uid : null);
}

let recapOrigine = "classifica";
async function visualizzaSquadraGenerica(userId, nomeSquadra, giornata, origine) {
    recapOrigine = origine === "stanza" ? "stanza" : "classifica";
    try {
        // [236] Timeout apertura squadra da classifica.
        const doc = await Promise.race([
            db.collection("utenti").doc(userId).get(),
            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))]);
        if (!doc.exists) {
            mostraNotifica("Utente Non Trovato", "Impossibile trovare l'allenatore selezionato.", "error");
            return;
        }

        const uData = doc.data();
        const username = getRealUsername(uData, null);
        const squadreArr = uData.squadre || [];
        const sq = squadreArr.find(s => s.nomeSquadra.toLowerCase() === nomeSquadra.toLowerCase() && (s.giornata !== undefined ? s.giornata : 8) === parseInt(giornata));

        if (!sq) {
            mostraNotifica("Squadra Non Trovata", "Squadra non trovata per questa giornata.", "warning");
            return;
        }

        currentRecapSquadraIndex = (currentUser && userId === currentUser.uid)
            ? userSquadre.findIndex(s => s.nomeSquadra.toLowerCase() === nomeSquadra.toLowerCase() && (s.giornata !== undefined ? s.giornata : 8) === parseInt(giornata))
            : -1;

        renderRecapScreenReadOnly(sq, username, true, userId);
    } catch (err) {
        mostraNotifica("Errore Caricamento", "Errore nel caricamento della squadra: " + err.message, "error");
    }
}

function tornaDaRecap() {
    if (recapOrigine === "stanza" && typeof stanzaCorrente !== "undefined" && stanzaCorrente) {
        // Torna DENTRO la stanza, non nell'elenco di tutte le stanze:
        // niente apriSchermataStanze() (azzerava stanzaCorrente e
        // mostrava la lista), si riapre direttamente il dettaglio.
        const stanzaId = stanzaCorrente.id;
        nascondiTutteLeSchermate();
        setActiveFooterNav("nav-footer-stanze");
        const screen = document.getElementById("stanze-screen");
        if (screen) screen.style.display = "block";
        apriDettaglioStanza(stanzaId);
    } else {
        apriSchermataClassifica(currentSelectedMatchday);
    }
}

function renderRecapScreenReadOnly(sq, usernameOwner, fromClassifica = false, ownerUserId = null) {
    nascondiTutteLeSchermate();
    setActiveFooterNav(null);
    document.getElementById("recap-screen").style.display = "block";
    document.getElementById("recap-screen").scrollTop = 0;

    currentRecapSquadraObj = sq;

    document.getElementById("recap-nome-squadra").innerText = sq.nomeSquadra;
    document.getElementById("recap-utente-owner").innerText = `Username: ${usernameOwner}`;
    document.getElementById("recap-modulo-title").innerText = sq.moduloSelezionato;

    const btnBackClassifica = document.getElementById("btn-recap-back-classifica");
    btnBackClassifica.style.display = fromClassifica ? "inline-flex" : "none";
    btnBackClassifica.innerHTML = recapOrigine === "stanza"
        ? '<i class="fa-solid fa-users"></i> Torna alla stanza'
        : '<i class="fa-solid fa-ranking-star"></i> Classifica';

    const btnModifica = document.getElementById("btn-recap-modifica-formazione");
    const isOwner = currentUser && ownerUserId === currentUser.uid;
    // [229] Condivisione solo delle proprie formazioni.
    const btnCondividi = document.getElementById("btn-recap-condividi");
    if (btnCondividi) btnCondividi.style.display = isOwner ? "" : "none";
    const rigaSocial = document.querySelector(".social-share-row");
    if (rigaSocial) rigaSocial.style.display = isOwner ? "" : "none";
    const giornataSquadra = sq.giornata !== undefined ? sq.giornata : ACTIVE_MATCHDAY;
    const isMarketOpenForThisTeam = isMarketOpenForMatchday(giornataSquadra);

    btnModifica.style.display = (isOwner && isMarketOpenForThisTeam && !sq.isTest) ? "inline-flex" : "none";

    const recapBanner = document.getElementById("recap-deadline-banner");
    if (recapBanner) recapBanner.style.display = (giornataSquadra === ACTIVE_MATCHDAY && !sq.isTest) ? "" : "none";
    const recapBadge = document.getElementById("recap-badge-status");
    if (sq.isTest) {
        recapBadge.style.background = "rgba(139, 92, 246, 0.2)";
        recapBadge.style.borderColor = "#a78bfa";
        recapBadge.style.color = "#c4b5fd";
        recapBadge.innerText = "🏋️ ALLENAMENTO (NON SALVATO)";
    } else {
        recapBadge.style.background = "rgba(16, 185, 129, 0.2)";
        recapBadge.style.borderColor = "var(--accent-neon-green)";
        recapBadge.style.color = "var(--accent-neon-green)";
        recapBadge.innerText = `GIORNATA ${giornataSquadra}`;
    }

    const recapCampo = document.getElementById("recap-campo");
    recapCampo.innerHTML = "";
    creaRepartoCampo(recapCampo, "Portiere", [sq.schierati.find(p => p.ruolo === "Portiere")], true);
    creaRepartoCampo(recapCampo, "Difensore", sq.schierati.filter(p => p.ruolo === "Difensore"), true);
    creaRepartoCampo(recapCampo, "Centrocampista", sq.schierati.filter(p => p.ruolo === "Centrocampista"), true);
    creaRepartoCampo(recapCampo, "Attaccante", sq.schierati.filter(p => p.ruolo === "Attaccante"), true);

    const panchinaDiv = document.getElementById("recap-panchina");
    panchinaDiv.innerHTML = "";

    const hasVoti = !!(sq.votiGiornata && Object.keys(sq.votiGiornata).length > 0);
    const subentratiSet = new Set();
    if (hasVoti) {
        (sq.schierati || []).forEach(tit => {
            const vInfo = sq.votiGiornata[tit.nome];
            const isSenzaVoto = !vInfo || vInfo.sv === true || vInfo.voto === undefined || vInfo.voto === null || vInfo.voto === 0;
            if (isSenzaVoto) {
                const riserveRuolo = (sq.riserveSelezionate && sq.riserveSelezionate[tit.ruolo]) || [];
                for (const ris of riserveRuolo) {
                    if (!subentratiSet.has(ris.nome)) {
                        const risInfo = sq.votiGiornata[ris.nome];
                        if (risInfo && risInfo.sv !== true && risInfo.voto > 0) {
                            subentratiSet.add(ris.nome);
                            break;
                        }
                    }
                }
            }
        });
    }

    ["Portiere", "Difensore", "Centrocampista", "Attaccante"].forEach(ruolo => {
        const riserve = (sq.riserveSelezionate && sq.riserveSelezionate[ruolo]) || [];
        riserve.forEach((ris, i) => {
            const card = document.createElement("div");
            card.className = "recap-bench-card";

            let voteBadgeHtml = "";
            if (hasVoti) {
                const rInfo = sq.votiGiornata[ris.nome];
                const haVoto = rInfo && rInfo.sv !== true && rInfo.voto > 0;
                const votoTxt = haVoto ? `Voto ${rInfo.voto}` : "S.V.";
                const fantaVal = haVoto ? rInfo.fantavoto : 0;
                const fantaTxt = haVoto ? `FV ${fantaVal}` : "FV 0";
                const statoSub = subentratiSet.has(ris.nome)
                    ? `<span style="color:var(--accent-gold); font-weight:700; margin-left:4px;">• Subentrato</span>`
                    : `<span style="color:var(--text-muted); margin-left:4px;">• In panchina</span>`;

                voteBadgeHtml = `
                    <div style="margin-top:4px; font-size:11px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                        <span style="font-weight:800; color:${haVoto ? '#e2e8f0' : 'var(--accent-red)'};">${votoTxt}</span>
                        <span style="font-weight:800; color:var(--accent-blue);">${fantaTxt}</span>
                        ${statoSub}
                    </div>
                `;
            }

            card.innerHTML = `
                <div>
                    <div class="bench-player-meta">
                        <i class="${roleIcons[ruolo]}"></i> ${ruolo} (R${i+1})
                    </div>
                    <div class="bench-player-name">
                        <div class="marquee-container" style="max-width:220px;"><span class="marquee-text">${ris.nome}</span></div>
                    </div>
                    ${voteBadgeHtml}
                </div>
            `;
            panchinaDiv.appendChild(card);
        });
    });

    if (sq.isTest) {
        document.getElementById("tabellino-container").innerHTML =
            '<div class="recap-allenamento-actions">' +
            '<button type="button" class="btn-action-primary" onclick="avviaTestDraft()">Nuovo Draft allenamento</button>' +
            '<button type="button" class="btn-action-primary recap-home-btn" onclick="tornaAllaHome()">Home</button>' +
            '</div>';
    } else if (sq.votiGiornata && Object.keys(sq.votiGiornata).length > 0) {
        mostraTabellinoVoti(sq);
    } else {
        document.getElementById("tabellino-container").innerHTML = `<p style="text-align:center; color:var(--text-muted); font-size:12px;">I voti per questa squadra non sono ancora stati calcolati.</p>`;
    }

    aggiornaOrdineRecapMobile(hasVoti);
    refreshAllMarquees();
}

function aggiornaOrdineRecapMobile(hasVoti) {
    const recapScreen = document.getElementById("recap-screen");
    const recapContent = recapScreen ? recapScreen.querySelector(".recap-content") : null;
    const votiBox = recapScreen ? recapScreen.querySelector(".voti-box") : null;
    if (!recapScreen || !recapContent || !votiBox) return;

    const isMobile = window.innerWidth <= 768;
    if (isMobile && hasVoti) {
        if (votiBox.nextElementSibling !== recapContent) recapScreen.insertBefore(votiBox, recapContent);
    } else {
        if (recapContent.nextElementSibling !== votiBox) recapScreen.insertBefore(recapContent, votiBox);
    }
}

window.addEventListener("resize", () => {
    const recapScreen = document.getElementById("recap-screen");
    if (recapScreen && recapScreen.style.display !== "none" && currentRecapSquadraObj) {
        const hasVoti = !!(currentRecapSquadraObj.votiGiornata && Object.keys(currentRecapSquadraObj.votiGiornata).length > 0);
        aggiornaOrdineRecapMobile(hasVoti);
    }
});

function tornaAllaHome() {
    isTestMode = false;
    const colonnaSinistraDraft = document.querySelector(".desktop-col-left");
    if (colonnaSinistraDraft) colonnaSinistraDraft.style.display = "block";

    const btnCancellaTutto = document.querySelector("#conferma-container button.btn-action-danger");
    if (btnCancellaTutto) btnCancellaTutto.style.display = "inline-flex";

    renderWelcomeScreen();
    const welcomeEl = document.getElementById("welcome-screen");
    if (welcomeEl) welcomeEl.scrollTop = 0;
}

function avviaTestDraft(opzioni) {
    if (customPlayersList.length < 24) {
        mostraNotifica("Lista Giocatori Non Pronta", "Caricamento giocatori in corso o file <strong>giocatori.xlsx</strong> non valido.", "warning");
        return;
    }

    // [103] Dal tour: Allenati dimostrativo, non conta come draft
    // tentato (e non consuma gettoni ne' salva squadre).
    if (!(opzioni && opzioni.dalTour)) incrementaDraftTentatiCloud();
    isTestMode = true;
    tempNomeSquadra = "Allenamento Libero";

    resetDraftState();

    renderDraftPanelShell(
        "Allenati - Scegli i giocatori",
        "Draft di allenamento: non vale per la classifica",
        true
    );

    document.getElementById("btn-conferma-formazione").innerHTML = `<i class="fa-solid fa-dumbbell"></i> Termina Allenamento e Vedi Recap`;

    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-allenati");

    const mainApp = document.getElementById("main-app");
    mainApp.style.display = "flex";
    mainApp.scrollTop = 0;
    document.getElementById("current-draft-team-title").innerText = "ALLENAMENTO LIBERO";

    nextPick();
}

async function preparaEAvviaDraft() {
    if (!isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", `⚠️ Il Draft è chiuso per la <strong>Giornata ${ACTIVE_MATCHDAY}</strong>.`, "warning");
        return;
    }

    const squadreGiornataCorrente = userSquadre.filter(sq => (sq.giornata !== undefined ? sq.giornata : 8) === ACTIVE_MATCHDAY);
    if (squadreGiornataCorrente.length >= 3) {
        mostraNotifica("Gettoni Esauriti", `Hai già utilizzato tutti i 3 gettoni disponibili per la <strong>Giornata ${ACTIVE_MATCHDAY}</strong>!`, "warning");
        return;
    }

    const inputName = document.getElementById("new-team-name-input").value.trim();
    if (!inputName) {
        mostraNotifica("Nome Mancante", "Inserisci un nome per la tua nuova squadra prima di avviare il draft!", "warning");
        return;
    }
    if (nomeNonConsentito(inputName)) { avvisaNomeNonConsentito(); return; }

    const nomiEsistentiLega = await ottieniNomiSquadreGlobaliGiornata(ACTIVE_MATCHDAY);
    if (nomiEsistentiLega.includes(inputName.toLowerCase())) {
        mostraNotifica("Nome Già In Uso", `❌ Il nome "<strong>${inputName}</strong>" è già stato scelto da un utente per la Giornata ${ACTIVE_MATCHDAY}! Scegli un nome differente.`, "error");
        return;
    }

    if (customPlayersList.length < 24) {
        mostraNotifica("Lista Giocatori Non Pronta", "Caricamento giocatori in corso o file <strong>giocatori.xlsx</strong> non valido.", "warning");
        return;
    }

    incrementaDraftTentatiCloud();
    isTestMode = false;
    tempNomeSquadra = inputName;

    resetDraftState();

    renderDraftPanelShell(
        "Scegli il tuo giocatore",
        "",
        false
    );

    document.getElementById("btn-conferma-formazione").innerHTML = `<i class="fa-solid fa-lock"></i> Conferma e salva la tua formazione`;

    nascondiTutteLeSchermate();
    setActiveFooterNav(null);

    const mainApp = document.getElementById("main-app");
    mainApp.style.display = "flex";
    mainApp.scrollTop = 0;
    document.getElementById("current-draft-team-title").innerText = `Rosa: ${tempNomeSquadra} (Giornata ${ACTIVE_MATCHDAY})`;

    nextPick();
}

function resetDraftState() {
    budget = 800;
    turno = 0;
    draftSkipsLeft = MAX_DRAFT_SKIPS;
    moduloSelezionato = "";
    rosa = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };
    schierati = [];
    riserveSelezionate = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };
    availablePlayers = [...customPlayersList];

    const colonnaSinistraDraft = document.querySelector(".desktop-col-left");
    if (colonnaSinistraDraft) colonnaSinistraDraft.style.display = "block";

    const btnCancellaTutto = document.querySelector("#conferma-container button.btn-action-danger");
    if (btnCancellaTutto) btnCancellaTutto.style.display = "inline-flex";

    document.getElementById("campo-panel-container").style.display = "none";
    document.getElementById("panchina-panel-container").style.display = "none";
    document.getElementById("campo").innerHTML = "";
    document.getElementById("panchina-grafica").innerHTML = "";
    document.getElementById("conferma-container").style.display = "none";

    renderSkipStars();
    renderSlots();
    updateDashboardCounters();
}

async function annullaERicominciaDraft() {
    const ok = await mostraConferma(
        isTestMode ? "Ricomincia Allenamento" : "Ricomincia Draft",
        isTestMode
            ? "Vuoi azzerare la sessione di allenamento e ripartire da capo?"
            : "Vuoi davvero ricominciare il draft? I giocatori selezionati verranno azzerati.",
        "warning",
        "Sì, ricomincia",
        "No"
    );
    if (ok) {
        incrementaDraftTentatiCloud();
        resetDraftState();

        renderDraftPanelShell(
            isTestMode ? "Allenati - Scegli i giocatori" : "Scegli il tuo giocatore",
            isTestMode
                ? "Draft di allenamento: non vale per la classifica"
                : "",
            isTestMode
        );
        document.getElementById("main-app").scrollTop = 0;
        nextPick();
    }
}

async function caricaCalendarioDaExcel() {
    try {
        const response = await fetch("calendario.xlsx");
        if (!response.ok) throw new Error("File calendario.xlsx non trovato!");

        const arrayBuffer = await response.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        calendarioPartite = jsonData
            .map(row => ({
                giornata: Number(row.giornata || row.Giornata || row.GIORNATA),
                casa: String(row.casa || row.Casa || row.CASA || "").trim(),
                trasferta: String(row.trasferta || row.Trasferta || row.TRASFERTA || "").trim()
            }))
            .filter(m => !Number.isNaN(m.giornata) && m.casa && m.trasferta);
    } catch (error) {
        console.warn("Errore caricamento calendario.xlsx:", error);
        calendarioPartite = [];
    }
}

async function caricaGiocatoriDaExcel() {
    try {
        const response = await fetch("giocatori.xlsx");
        if (!response.ok) throw new Error("File giocatori.xlsx non trovato!");

        const arrayBuffer = await response.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) throw new Error("Il file giocatori.xlsx è vuoto!");
        parseAndSetPlayers(jsonData);
    } catch (error) {
        console.warn("Errore caricamento giocatori.xlsx:", error);
    }
}

function parseAndSetPlayers(data) {
    customPlayersList = data.map(row => {
        let r = row.ruolo || row.Ruolo || row.RUOLO || "Centrocampista";
        let rUpper = String(r).trim().toUpperCase();
        if (rUpper === 'P' || rUpper === 'PORTIERE') r = 'Portiere';
        else if (rUpper === 'D' || rUpper === 'DIFENSORE') r = 'Difensore';
        else if (rUpper === 'C' || rUpper === 'CENTROCAMPISTA') r = 'Centrocampista';
        else if (rUpper === 'A' || rUpper === 'ATTACCANTE') r = 'Attaccante';

        let val = parseInt(row.valore || row.Valore || row.VALORE || row.costo || 1);
        if (isNaN(val) || val < 1) val = 1;

        return {
            nome: row.nome || row.Nome || row.NOME || "Sconosciuto",
            ruolo: r,
            squadra: row.squadra || row.Squadra || "N/D",
            valore: val
        };
    });
}

function updateDashboardCounters() {
    document.getElementById("budget-display").innerText = budget;

    const budgetCard = document.getElementById("budget-card-row");
    if (budgetCard) {
        budgetCard.classList.remove("high-credits", "medium-credits", "low-credits");
        if (budget >= 300) budgetCard.classList.add("high-credits");
        else if (budget >= 100) budgetCard.classList.add("medium-credits");
        else budgetCard.classList.add("low-credits");
    }

    ["Portiere", "Difensore", "Centrocampista", "Attaccante"].forEach(r => {
        document.getElementById(`count-box-${r}`).innerText = `${rosa[r].length}/${limits[r]}`;
    });
}

function updateProgressBar() {
    let percentage = (turno / 24) * 100;
    document.getElementById("progress-bar").style.width = percentage + "%";
}

function nextPick() {
    turno++;
    updateProgressBar();
    updateDashboardCounters();
    const mainApp = document.getElementById("main-app");

    const totaleInRosa = Object.values(rosa).reduce((acc, arr) => acc + arr.length, 0);

    if (turno > 24 || totaleInRosa >= 24) {
        showModuloSelection();
        return;
    }
    renderPlayers();
}

function renderPlayers() {
    const container = document.getElementById("players");
    if (!container) return;
    container.innerHTML = "";

    let totalAcquistati = Object.values(rosa).reduce((acc, curr) => acc + curr.length, 0);
    let giocatoriMancanti = 24 - totalAcquistati;

    let ruoliDisponibili = availablePlayers.filter(p => rosa[p.ruolo].length < limits[p.ruolo]);
    let maxCostAllowed = budget - (giocatoriMancanti - 1);
    let candidates = ruoliDisponibili.filter(p => p.valore <= maxCostAllowed);

    if (candidates.length === 0) candidates = ruoliDisponibili.filter(p => p.valore <= budget);

    if (candidates.length === 0) {
        mostraNotifica("Budget Esaurito", "Impossibile trovare giocatori compatibili con il budget residuo.", "warning");
        showModuloSelection();
        return;
    }

    let ruoliNecessari = Object.keys(limits).filter(r => rosa[r].length < limits[r]);
    let five = [];

    if (ruoliNecessari.length > 1) {
        let tentativi = 0;
        while (five.length < 5 && tentativi < 100) {
            tentativi++;
            let shuffled = [...candidates].sort(() => Math.random() - 0.5);
            let tempSelection = [];

            for (let p of shuffled) {
                if (tempSelection.length >= 5) break;
                let ugualiInGruppo = tempSelection.filter(x => x.ruolo === p.ruolo).length;
                if (ugualiInGruppo < 3) tempSelection.push(p);
            }

            if (tempSelection.length === 5 && !tempSelection.every(p => p.ruolo === tempSelection[0].ruolo)) {
                five = tempSelection;
                break;
            }
        }
    }

    if (five.length < 5) five = candidates.sort(() => Math.random() - 0.5).slice(0, 5);

    five.forEach(p => {
        const isSuper = Number(p.valore) > 100;
        const letteraRuolo = getRoleLetter(p.ruolo);
        const partitaLabel = getPartitaLabel(p.squadra, ACTIVE_MATCHDAY);
        const card = document.createElement("div");
        card.className = `player-card ${p.ruolo}${isSuper ? " super-player" : ""}`;
        card.onclick = () => {
            if (container.dataset.sceltaInCorso) return;
            container.dataset.sceltaInCorso = "1";
            card.classList.add("is-picked", "carta-scelta-volo");
            container.querySelectorAll(".player-card").forEach(c => {
                if (c !== card) c.classList.add("carta-spenta");
            });
            if (document.activeElement && typeof document.activeElement.blur === "function") {
                document.activeElement.blur();
            }
            const rosaEl = document.getElementById("side-count-" + p.ruolo) || document.getElementById("count-box-" + p.ruolo)?.closest(".role-square-box") || document.querySelector(".section-rosa");
            if (rosaEl && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                const r = card.getBoundingClientRect();
                const t = rosaEl.getBoundingClientRect();
                const clone = card.cloneNode(true);
                clone.className += " carta-volante";
                clone.style.left = r.left + "px";
                clone.style.top = r.top + "px";
                clone.style.width = r.width + "px";
                clone.style.height = r.height + "px";
                document.body.appendChild(clone);
                requestAnimationFrame(() => {
                    clone.style.transform = "translate(" + (t.left + t.width / 2 - (r.left + r.width / 2)) + "px," +
                        (t.top + t.height / 2 - (r.top + r.height / 2)) + "px) scale(.16) rotate(-4deg)";
                    clone.style.opacity = ".15";
                });
                setTimeout(() => {
                    clone.remove();
                    const nuovoContatore = document.getElementById("side-count-" + p.ruolo) || rosaEl;
                    nuovoContatore.classList.remove("role-box-pulse");
                    void nuovoContatore.offsetWidth;
                    nuovoContatore.classList.add("role-box-pulse");
                }, 660);
            }
            setTimeout(() => {
                delete container.dataset.sceltaInCorso;
                draft(p.nome);
            }, 620);
        };

        card.innerHTML = `
            ${isSuper ? `<span class="player-crown-head" title="Valore superiore a 100 crediti"><i class="fa-solid fa-crown"></i></span>` : ""}
            <div class="draft-card-main">
                <div class="player-name">
                    <div class="marquee-container">
                        <span class="marquee-text">${p.nome}</span>
                    </div>
                </div>
                <div class="draft-card-bottom">
                    <div class="draft-card-info">
                        <div class="player-team">${p.squadra}</div>
                        <div class="player-match-badge" title="Partita Giornata ${ACTIVE_MATCHDAY}"><i class="fa-regular fa-calendar"></i> ${partitaLabel || "-"}</div>
                    </div>
                    <div class="draft-card-right">
                        <div class="player-role-letter" title="${p.ruolo}">${letteraRuolo}</div>
                        <div class="valore-badge-draft"><i class="fa-solid fa-coins"></i> ${p.valore}</div>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });

    // [179] Contatori ruolo a destra delle righe + skip
    [["Portiere","PORTIERI"],["Difensore","DIFENSORI"],["Centrocampista","CENTROC."],["Attaccante","ATTACCANTI"]].forEach(([ruolo,label]) => {
        const side = document.createElement("div");
        side.className = "draft-side-count " + ruolo;
        side.id = "side-count-" + ruolo;
        side.innerHTML = "<span>" + label + "</span><strong>" + rosa[ruolo].length + "/" + limits[ruolo] + "</strong>";
        container.appendChild(side);
    });
    const sideSkip = document.createElement("button");
    sideSkip.type = "button";
    sideSkip.className = "draft-side-skip";
    sideSkip.id = "draft-side-skip";
    sideSkip.onclick = () => usaSkipDraft();
    container.appendChild(sideSkip);

    renderSkipStars();
    refreshAllMarquees();
}

function draft(nome) {
    if (!isTestMode && !isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Il Draft è chiuso per questa giornata.", "warning");
        return;
    }

    const p = availablePlayers.find(x => x.nome === nome);
    if (!p) return;

    if (rosa[p.ruolo].length >= limits[p.ruolo]) {
        mostraNotifica("Limite Ruolo Raggiunto", `Hai già raggiunto il limite massimo di <strong>${limits[p.ruolo]}</strong> giocatori per il ruolo <strong>${p.ruolo}</strong>!`, "warning");
        return;
    }

    if (p.valore > budget) {
        mostraNotifica("Crediti Insufficienti", `Non hai abbastanza crediti per acquistare <strong>${p.nome}</strong>! Budget residuo: <strong>${budget}</strong>`, "error");
        return;
    }

    budget -= p.valore;
    rosa[p.ruolo].push(p);
    availablePlayers = availablePlayers.filter(x => x.nome !== nome);

    renderSlots();
    nextPick();
}

function renderSlots() {
    const titleContainer = document.querySelector(".section-rosa h2");
    if (titleContainer && !document.getElementById("rosa-legenda-box")) {
        titleContainer.innerHTML = `La Tua Rosa <span style="font-size:11px; color:var(--accent-blue); font-weight:normal;">(Clicca per schierare)</span>`;

        const legendaDiv = document.createElement("div");
        legendaDiv.className = "rosa-legenda";
        legendaDiv.id = "rosa-legenda-box";
        legendaDiv.innerHTML = `
            <span style="font-weight:700; color:#fff; font-size:10px; text-transform:uppercase;">Legenda:</span>
            <div class="legenda-item"><span class="slot-tag titolare">T</span> Titolare</div>
            <div class="legenda-item"><span class="slot-tag riserva">R</span> Riserva</div>
        `;
        titleContainer.insertAdjacentElement("afterend", legendaDiv);
    }

    ["Portiere", "Difensore", "Centrocampista", "Attaccante"].forEach(ruolo => {
        const div = document.getElementById("slot-" + ruolo);
        const countSpan = document.getElementById("count-rosa-" + ruolo);
        const letteraRuolo = getRoleLetter(ruolo);

        div.innerHTML = "";
        countSpan.innerText = rosa[ruolo].length;

        if (rosa[ruolo].length === 0) {
            div.innerHTML = `<div style="font-size:9px; color:var(--text-muted); text-align:center; padding:8px 0; font-style:italic;">Vuoto</div>`;
            return;
        }

        rosa[ruolo].forEach(p => {
            const isTit = schierati.some(s => s.nome === p.nome);
            const isBench = riserveSelezionate[ruolo].some(r => r.nome === p.nome);
            const isSuper = Number(p.valore) > 100;

            const slot = document.createElement("div");
            let statusClass = (isTit || isBench) ? "schierato" : "";
            let tagStatus = "";
            if (isTit) tagStatus = `<span class="slot-tag titolare" title="Titolare in Campo">T</span>`;
            else if (isBench) tagStatus = `<span class="slot-tag riserva" title="Riserva in Panchina">R</span>`;

            slot.className = `slot ${ruolo} ${statusClass}`;
            // Nome NON piu' flex-item dentro un marquee-container inline-flex:
            // su Android le righe col marquee attivo mostravano solo la
            // pillola del ruolo, nome invisibile. Ora il nome e' un blocco
            // statico sempre visibile (puntini se troppo lungo) dentro un
            // wrap dedicato; lo scorrimento parte solo con overflow reale
            // misurato da refreshSlotNomi() sul solo spazio del nome.
            slot.innerHTML = `
                <span class="slot-nome-wrap"><span class="slot-nome">${p.nome}${isSuper ? " ★" : ""}</span></span>
                <span class="rosa-role-letter-pill">${letteraRuolo}</span>
                <div>${tagStatus}</div>
            `;
            slot.onclick = () => schieraGiocatoreDaLista(p, ruolo);
            div.appendChild(slot);
        });
    });

    refreshAllMarquees();
    refreshSlotNomi();
}

function schieraGiocatoreDaLista(playerObj, ruolo) {
    if (!isTestMode && !isMarketOpen()) return;
    if (!moduloSelezionato) {
        mostraNotifica("Modulo Mancante", "Scegli il modulo tattico prima di schierare i giocatori!", "warning");
        return;
    }

    const isTit = schierati.some(s => s.nome === playerObj.nome);
    const isBench = riserveSelezionate[ruolo].some(r => r.nome === playerObj.nome);

    if (isTit) {
        schierati = schierati.filter(s => s.nome !== playerObj.nome);
    } else if (isBench) {
        riserveSelezionate[ruolo] = riserveSelezionate[ruolo].filter(r => r.nome !== playerObj.nome);
    } else {
        const [D, C, A] = moduloSelezionato.split("-").map(n => parseInt(n));
        const maxTitolariRuolo = ruolo === "Portiere" ? 1 : (ruolo === "Difensore" ? D : (ruolo === "Centrocampista" ? C : A));
        const titolariAttualiRuolo = schierati.filter(s => s.ruolo === ruolo).length;

        if (titolariAttualiRuolo < maxTitolariRuolo) {
            schierati.push(playerObj);
        } else if (riserveSelezionate[ruolo].length < 2) {
            riserveSelezionate[ruolo].push(playerObj);
        } else {
            mostraNotifica("Posti Esauriti", `Hai già esaurito i posti in campo e le 2 riserve per il ruolo <strong>${ruolo}</strong>!`, "warning");
        }
    }

    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();
}

function apriModaleScelta(ruolo, targetType, indexTitolare = null) {
    if (!isTestMode && !isMarketOpen()) return;
    if (!moduloSelezionato) {
        mostraNotifica("Modulo Mancante", "Scegli il modulo tattico prima di schierare i giocatori!", "warning");
        return;
    }

    const giocatoriRuolo = rosa[ruolo];
    if (giocatoriRuolo.length === 0) {
        mostraNotifica("Nessun Giocatore", `Non hai alcun giocatore nel ruolo: <strong>${ruolo}</strong>`, "warning");
        return;
    }

    const colorRuolo = roleColors[ruolo];
    const overlay = document.createElement("div");
    overlay.className = "custom-modal-overlay";
    overlay.id = "selection-modal";

    let titoloTarget = targetType === "campo" ? `Titolare (${ruolo})` : `Panchina R${targetType + 1} (${ruolo})`;
    if (targetType === "campo_indice" && indexTitolare !== null) titoloTarget = `Slot Titolare #${indexTitolare + 1} (${ruolo})`;

    let cardHtml = `
        <div class="custom-modal-card" style="border: 2px solid ${colorRuolo};">
            <h3 style="color:${colorRuolo}; font-size:16px; margin-bottom:12px;">Seleziona ${titoloTarget}</h3>
            <div style="max-height: 250px; overflow-y: auto; text-align: left; margin-bottom: 12px;">
    `;

    const giocatoriOrdinati = [...giocatoriRuolo].sort((a, b) => {
        const stato = (p) => schierati.some(s => s.nome === p.nome) ? 2
            : (riserveSelezionate[ruolo].some(r => r.nome === p.nome) ? 1 : 0);
        return stato(a) - stato(b);
    });
    giocatoriOrdinati.forEach(p => {
        const isTitolarissimo = schierati.some(s => s.nome === p.nome);
        const isRiserva = riserveSelezionate[ruolo].some(r => r.nome === p.nome);
        const partitaLabel = getPartitaLabel(p.squadra, ACTIVE_MATCHDAY);
        const partitaHtml = partitaLabel ? ` <span style="color:var(--accent-blue); font-weight:800;">· ${partitaLabel}</span>` : "";
        let statoLabel = `<span style="color:var(--accent-blue); font-size:10px;">Disponibile</span>`;
        if (isTitolarissimo) statoLabel = `<span style="color:var(--accent-neon-green); font-size:10px;">👤 Già in Campo</span>`;
        else if (isRiserva) statoLabel = `<span style="color:var(--accent-gold); font-size:10px;">🛋️ In Panchina</span>`;

        let paramType = targetType === "campo_indice" ? `campo_indice_${indexTitolare}` : targetType;

        cardHtml += `
            <div class="modal-player-item" style="border-left: 3px solid ${colorRuolo};" onclick="assegnaGiocatoreDaModale('${p.nome.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', '${ruolo}', '${paramType}')">
                <div>
                    <div class="marquee-container" style="max-width:200px;"><span class="marquee-text" style="color:#fff; font-size:12px; font-weight:bold;">${p.nome}</span></div>
                    <span style="font-size:10px; color:var(--text-muted);">${p.squadra}${partitaHtml}</span>
                </div>
                <div>${statoLabel}</div>
            </div>
        `;
    });

    cardHtml += `
            </div>
            <div style="display:flex; gap:8px;">
                <button onclick="apriModaleRimuoviGiocatore('${ruolo}')" class="btn-action-danger" style="flex:1; padding:8px; font-size:11px;">Rimuovi giocatore</button>
                <button onclick="chiudiModale()" class="btn-action-primary" style="flex:1; padding:8px; font-size:11px; background:rgba(51, 65, 85, 0.9);">Chiudi</button>
            </div>
        </div>
    `;

    overlay.innerHTML = cardHtml;
    document.body.appendChild(overlay);
    refreshAllMarquees();
}

function apriModaleRimuoviGiocatore(ruolo) {
    chiudiModale();

    const colorRuolo = roleColors[ruolo];
    const overlay = document.createElement("div");
    overlay.className = "custom-modal-overlay";
    overlay.id = "selection-modal";

    const titolariRuolo = schierati.filter(s => s.ruolo === ruolo);
    const riserveRuolo = riserveSelezionate[ruolo] || [];

    let cardHtml = `
        <div class="custom-modal-card" style="border: 2px solid ${colorRuolo};">
            <h3 style="color:${colorRuolo}; font-size:16px; margin-bottom:4px;">Rimuovi Giocatore</h3>
            <p style="font-size:11px; color:var(--text-muted); margin-bottom:12px;">Scegli il giocatore da rimuovere:</p>
            <div style="max-height: 250px; overflow-y: auto; text-align: left; margin-bottom: 12px;">
    `;

    if (titolariRuolo.length + riserveRuolo.length === 0) {
        cardHtml += `<div style="text-align:center; color:var(--text-muted); font-size:12px; padding:15px;">Nessun giocatore schierato in questo ruolo.</div>`;
    } else {
        titolariRuolo.forEach(p => {
            const partitaLabel = getPartitaLabel(p.squadra, ACTIVE_MATCHDAY);
            const partitaHtml = partitaLabel ? ` <span style="color:var(--accent-blue); font-weight:800;">· ${partitaLabel}</span>` : "";
            cardHtml += `
                <div class="modal-player-item" style="border-left: 3px solid var(--accent-neon-green);" onclick="eseguiRimozioneGiocatore('${p.nome.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', '${ruolo}')">
                    <div>
                        <div class="marquee-container" style="max-width:200px;"><span class="marquee-text" style="color:#fff; font-size:12px; font-weight:bold;">${p.nome}</span></div>
                        <span style="font-size:10px; color:var(--text-muted); white-space:nowrap;">${p.squadra}${partitaHtml}</span>
                    </div>
                    <div><span style="color:var(--accent-neon-green); font-size:10px; font-weight:bold;">👤 In Campo</span></div>
                </div>
            `;
        });

        riserveRuolo.forEach((p, idx) => {
            const partitaLabel = getPartitaLabel(p.squadra, ACTIVE_MATCHDAY);
            const partitaHtml = partitaLabel ? ` <span style="color:var(--accent-blue); font-weight:800;">· ${partitaLabel}</span>` : "";
            cardHtml += `
                <div class="modal-player-item" style="border-left: 3px solid var(--accent-gold);" onclick="eseguiRimozioneGiocatore('${p.nome.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;")}', '${ruolo}')">
                    <div>
                        <div class="marquee-container" style="max-width:200px;"><span class="marquee-text" style="color:#fff; font-size:12px; font-weight:bold;">${p.nome}</span></div>
                        <span style="font-size:10px; color:var(--text-muted); white-space:nowrap;">${p.squadra}${partitaHtml}</span>
                    </div>
                    <div><span style="color:var(--accent-gold); font-size:10px; font-weight:bold;">🛋️ Panchina R${idx + 1}</span></div>
                </div>
            `;
        });
    }

    cardHtml += `
            </div>
            <button onclick="chiudiModale()" class="btn-action-primary" style="width:100%; padding:8px; font-size:11px; background:rgba(51, 65, 85, 0.9);">Chiudi</button>
        </div>
    `;

    overlay.innerHTML = cardHtml;
    document.body.appendChild(overlay);
    refreshAllMarquees();
}

function eseguiRimozioneGiocatore(nomeGiocatore, ruolo) {
    schierati = schierati.filter(s => s.nome !== nomeGiocatore);
    if (riserveSelezionate[ruolo]) riserveSelezionate[ruolo] = riserveSelezionate[ruolo].filter(r => r.nome !== nomeGiocatore);

    chiudiModale();
    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();
}

function chiudiModale() {
    const modal = document.getElementById("selection-modal");
    if (modal) modal.remove();
}

function assegnaGiocatoreDaModale(nomeGiocatore, ruolo, targetType) {
    // [164] Ripara eventuali duplicati gia' creati dai cambi.
    schierati = schierati.filter((s, i, a) => a.findIndex(x => x.nome === s.nome) === i);
    if (moduloSelezionato) {
        const [mD, mC, mA] = moduloSelezionato.split("-").map(n => parseInt(n, 10));
        const limitiModulo = { Portiere: 1, Difensore: mD, Centrocampista: mC, Attaccante: mA };
        const conteggi = {};
        schierati = schierati.filter(s => {
            conteggi[s.ruolo] = (conteggi[s.ruolo] || 0) + 1;
            return conteggi[s.ruolo] <= (limitiModulo[s.ruolo] || 0);
        });
    }
    Object.keys(riserveSelezionate).forEach(r => {
        riserveSelezionate[r] = (riserveSelezionate[r] || [])
            .filter(Boolean)
            .filter((x, i, a) => a.findIndex(y => y.nome === x.nome) === i)
            .filter(x => !schierati.some(s => s.nome === x.nome))
            .slice(0, 2);
    });
    const playerObj = rosa[ruolo].find(p => p.nome === nomeGiocatore);
    if (!playerObj) return;

    const idxGiocatoreInCampo = schierati.findIndex(s => s.nome === playerObj.nome);
    const idxGiocatoreInPanca = (riserveSelezionate[ruolo] || []).findIndex(r => r.nome === playerObj.nome);

    if (targetType === "campo") {
        if (idxGiocatoreInCampo !== -1) schierati.splice(idxGiocatoreInCampo, 1);
        if (idxGiocatoreInPanca !== -1) riserveSelezionate[ruolo].splice(idxGiocatoreInPanca, 1);
        schierati.push(playerObj);
    } else if (targetType.startsWith("campo_indice_")) {
        const indexTitolare = parseInt(targetType.replace("campo_indice_", ""), 10);
        const titolariRuolo = schierati.filter(s => s.ruolo === ruolo);
        const vecchioTitolare = titolariRuolo[indexTitolare];

        if (vecchioTitolare && vecchioTitolare.nome === playerObj.nome) {
            chiudiModale();
            return;
        }
        // [164] Il vecchio titolare va rimosso dal campo prima
        // di inserire il nuovo: prima restava in campo e finiva
        // anche in panchina, gonfiando i titolari a ogni cambio.
        if (vecchioTitolare) {
            schierati = schierati.filter(s => s.nome !== vecchioTitolare.nome);
        }
        schierati = schierati.filter(s => s.nome !== playerObj.nome);
        if (idxGiocatoreInPanca !== -1) {
            riserveSelezionate[ruolo].splice(idxGiocatoreInPanca, 1);
        }
        const indiciRuolo = [];
        schierati.forEach((s, idx) => {
            if (s.ruolo === ruolo) indiciRuolo.push(idx);
        });
        const insertIdx = indiciRuolo[indexTitolare] ?? schierati.length;
        schierati.splice(insertIdx, 0, playerObj);

        if (vecchioTitolare && !riserveSelezionate[ruolo].some(r => r.nome === vecchioTitolare.nome)) {
            if (idxGiocatoreInPanca !== -1) {
                riserveSelezionate[ruolo].splice(
                    Math.min(idxGiocatoreInPanca, riserveSelezionate[ruolo].length), 0, vecchioTitolare);
            } else if (riserveSelezionate[ruolo].length < 2) {
                riserveSelezionate[ruolo].push(vecchioTitolare);
            }
            // Panchina piena e scelto disponibile: il vecchio
            // torna semplicemente disponibile nella rosa.
        }
    } else {
        const index = parseInt(targetType, 10);
        const vecchioInPanca = riserveSelezionate[ruolo][index];

        if (vecchioInPanca && vecchioInPanca.nome === playerObj.nome) {
            chiudiModale();
            return;
        }

        if (idxGiocatoreInCampo !== -1) schierati.splice(idxGiocatoreInCampo, 1);
        if (idxGiocatoreInPanca !== -1) riserveSelezionate[ruolo].splice(idxGiocatoreInPanca, 1);

        riserveSelezionate[ruolo][index] = playerObj;
        if (vecchioInPanca && idxGiocatoreInCampo !== -1) {
            schierati.splice(idxGiocatoreInCampo, 0, vecchioInPanca);
        }
    }

    chiudiModale();
    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();
}

function showModuloSelection() {
    const headerTitle = isTestMode ? `Allenamento Completato!` : `Draft Completato per ${tempNomeSquadra}!`;
    const moduliDisponibili = [
        { codice: "5-4-1", label: "Muro difensivo", desc: "5 Dif • 4 Cen • 1 Att" },
        { codice: "5-3-2", label: "Corto muso", desc: "5 Dif • 3 Cen • 2 Att" },
        { codice: "4-4-2", label: "Classico", desc: "4 Dif • 4 Cen • 2 Att" },
        { codice: "4-3-3", label: "Offensivo", desc: "4 Dif • 3 Cen • 3 Att" },
        { codice: "4-5-1", label: "Copertura", desc: "4 Dif • 5 Cen • 1 Att" },
        { codice: "3-5-2", label: "Densità in mezzo", desc: "3 Dif • 5 Cen • 2 Att" },
        { codice: "3-4-3", label: "All'attacco!", desc: "3 Dif • 4 Cen • 3 Att" }
    ];

    const cardsHtml = moduliDisponibili.map(m => `
        <button type="button" class="modulo-card-btn ${moduloSelezionato === m.codice ? 'active' : ''}" data-modulo="${m.codice}" onclick="setModulo('${m.codice}')">
            <span class="modulo-card-code">${m.codice}</span>
            <span class="modulo-card-label">${m.label}</span>
            <span class="modulo-card-desc">${m.desc}</span>
        </button>
    `).join("");

    document.getElementById("draft-panel").innerHTML = `
        <div class="modulo-selection-card">
            <div class="modulo-selection-header">
                <div class="modulo-selection-badge"><i class="fa-solid fa-chess-board"></i> SCELTA TATTICA</div>
                <h3>${headerTitle}</h3>
                <p>Seleziona il modulo tattico per schierare titolari e riserve:</p>
            </div>
            <div class="modulo-cards-grid">
                ${cardsHtml}
            </div>
            <div style="text-align:center; margin-top:14px;">
                <button onclick="annullaERicominciaDraft()" class="btn-action-danger"><i class="fa-solid fa-trash-can"></i> Scarta Rosa e Ricomincia</button>
            </div>
        </div>
    `;
    document.getElementById("main-app").scrollTop = 0;
}

function setModulo(nuovoModulo) {
    if (!isTestMode && !isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Impossibile impostare la formazione.", "warning");
        return;
    }

    if (!nuovoModulo) return;
    moduloSelezionato = nuovoModulo;

    document.querySelectorAll(".modulo-card-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.modulo === moduloSelezionato);
    });

    schierati = [];
    riserveSelezionate = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };

    document.getElementById("campo-panel-container").style.display = "block";
    document.getElementById("panchina-panel-container").style.display = "block";

    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();
    document.getElementById("conferma-container").style.display = "flex";
    scrollToPitchOnMobile();
}

function ripristinaCampoTattico() {
    if (!moduloSelezionato) return;

    const [D, C, A] = moduloSelezionato.split("-").map(n => parseInt(n));
    const campo = document.getElementById("campo");
    campo.innerHTML = "";

    creaRepartoCampo(campo, "Portiere", 1);
    creaRepartoCampo(campo, "Difensore", D);
    creaRepartoCampo(campo, "Centrocampista", C);
    creaRepartoCampo(campo, "Attaccante", A);

    refreshAllMarquees();
}

function creaRepartoCampo(campoContainer, ruolo, countOrPlayers, isReadOnly = false) {
    const reparto = document.createElement("div");
    reparto.className = "reparto-campo";

    let quantita = typeof countOrPlayers === 'number' ? countOrPlayers : countOrPlayers.length;

    for (let i = 0; i < quantita; i++) {
        const dz = document.createElement("div");
        dz.className = "pos dropzone";
        dz.dataset.ruolo = ruolo;

        if (Array.isArray(countOrPlayers)) {
            const p = countOrPlayers[i];
            if (p) {
                dz.innerHTML = `<div class="marquee-container" style="width:100%;"><span class="marquee-text">${p.nome}</span></div>`;
                dz.classList.add("filled");
            }
        } else {
            const titolariRuolo = schierati.filter(s => s.ruolo === ruolo);
            if (titolariRuolo[i]) {
                dz.innerHTML = `<div class="marquee-container" style="width:100%;"><span class="marquee-text">${titolariRuolo[i].nome}</span></div>`;
                dz.classList.add("filled");
            } else {
                dz.innerText = `+ ${ruolo.substring(0,3)}`;
            }
        }

        if (!isReadOnly) {
            const indexSlot = i;
            dz.onclick = () => apriModaleScelta(ruolo, "campo_indice", indexSlot);
        }

        reparto.appendChild(dz);
    }
    campoContainer.appendChild(reparto);
    refreshAllMarquees();
}

function renderPanchinaGrafica() {
    const container = document.getElementById("panchina-grafica");
    container.innerHTML = "";

    ["Portiere", "Difensore", "Centrocampista", "Attaccante"].forEach(ruolo => {
        const group = document.createElement("div");
        group.className = "panchina-role-group";

        const riserveRuolo = riserveSelezionate[ruolo] || [];

        let html = `
            <div class="panchina-role-header">
                <i class="${roleIcons[ruolo]}"></i> ${ruolo} (${riserveRuolo.length}/2)
            </div>
            <div class="bench-slots-grid">
        `;

        for (let i = 0; i < 2; i++) {
            const p = riserveRuolo[i];
            const isFilled = p !== undefined;
            const textDisplay = isFilled ? `<div class="marquee-container" style="width:100%;"><span class="marquee-text">${p.nome}</span></div>` : `+ R${i+1}`;

            html += `
                <div class="pos bench-pos ${isFilled ? 'filled' : ''}" data-ruolo="${ruolo}" onclick="apriModaleScelta('${ruolo}', ${i})">
                    ${textDisplay}
                </div>
            `;
        }

        html += `</div>`;
        group.innerHTML = html;
        container.appendChild(group);
    });

    refreshAllMarquees();
}

function scrollToPitchOnMobile() {
    if (window.innerWidth > 768) return;
    const pitchEl = document.querySelector("#main-app #campo-panel-container, #main-app .campo-style");
    if (pitchEl) {
        setTimeout(() => {
            pitchEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
    }
}

function scrollToFormationsOnMobile() {
    const formationEl = document.querySelector(
        "#main-app .modulo-selection-card, #main-app .modulo-cards-grid, #recap-screen .modulo-selection-card, #recap-screen .modulo-cards-grid"
    );
    if (formationEl) {
        formationEl.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }
    const activeScreen = document.querySelector("#recap-screen[style*='display: block'], #main-app[style*='display: flex'], #main-app[style*='display: block']");
    if (activeScreen) {
        activeScreen.scrollTo({ top: 0, behavior: "smooth" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function confermaFormazioneDefinitiva() {
    if (schierati.length < 11) {
        mostraNotifica("Formazione Incompleta", "Devi schierare tutti gli <strong>11 titolari</strong> prima di confermare!", "warning");
        return;
    }

    if (!haPanchinaCompleta()) {
        mostraNotifica("Panchina Incompleta", "Devi schierare <strong>tutte le 8 riserve</strong> (2 Portieri, 2 Difensori, 2 Centrocampisti e 2 Attaccanti) prima di confermare!", "warning");
        return;
    }

    if (isTestMode) {
        const squadraTestObj = {
            giornata: ACTIVE_MATCHDAY,
            nomeSquadra: tempNomeSquadra,
            moduloSelezionato: moduloSelezionato,
            schierati: JSON.parse(JSON.stringify(schierati)),
            riserveSelezionate: JSON.parse(JSON.stringify(riserveSelezionate)),
            budget: budget,
            votiGiornata: {},
            punteggioTotale: null,
            isTest: true
        };

        let currentUsername = "Allenatore";
        if (currentUser) {
            try {
                const uDoc = await db.collection("utenti").doc(currentUser.uid).get();
                currentUsername = uDoc.exists ? getRealUsername(uDoc.data(), currentUser) : getRealUsername(null, currentUser);
            } catch (e) {}
        }

        renderRecapScreenReadOnly(squadraTestObj, currentUsername, false);
        return;
    }

    if (!isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Non è più possibile confermare la formazione.", "warning");
        return;
    }

    const ok = await mostraConferma(
        "Conferma Formazione",
        `Confermi la squadra "<strong>${tempNomeSquadra}</strong>" per la Giornata ${ACTIVE_MATCHDAY}? Questa operazione scalerà 1 Gettone ed è definitiva.`,
        "info",
        "Sì, conferma",
        "No"
    );
    if (!ok) return;

    mostraOverlayCaricamento("Controllo nome squadra…");
    try {
        const nomiEsistentiLega = nomiSquadreDaCache(ACTIVE_MATCHDAY)
            || await ottieniNomiSquadreGlobaliGiornata(ACTIVE_MATCHDAY);
        if (nomiEsistentiLega.includes(tempNomeSquadra.toLowerCase().trim())) {
            nascondiOverlayCaricamento();
            mostraNotifica("Nome Già In Uso", `❌ Un altro utente ha già registrato una squadra chiamata "<strong>${tempNomeSquadra}</strong>" per la Giornata ${ACTIVE_MATCHDAY}! Scegli un nome differente.`, "error");
            return;
        }

        const userDocRef = db.collection("utenti").doc(currentUser.uid);

        // Squadre gia' in memoria: niente rilettura del documento.
        let squadreEsistenti = Array.isArray(userSquadre) ? [...userSquadre] : [];

        const squadreGiornataCorrente = squadreEsistenti.filter(s => (s.giornata !== undefined ? s.giornata : 8) === ACTIVE_MATCHDAY);
        if (squadreGiornataCorrente.length >= 3) {
            nascondiOverlayCaricamento();
            mostraNotifica("Gettoni Esauriti", `⚠️ Hai già utilizzato tutti i 3 gettoni disponibili per la <strong>Giornata ${ACTIVE_MATCHDAY}</strong>!`, "warning");
            return;
        }

        const nuovaSquadra = {
            giornata: ACTIVE_MATCHDAY,
            nomeSquadra: tempNomeSquadra,
            rosa: JSON.parse(JSON.stringify(rosa)),
            schierati: JSON.parse(JSON.stringify(schierati)),
            riserveSelezionate: JSON.parse(JSON.stringify(riserveSelezionate)),
            budget: budget,
            moduloSelezionato: moduloSelezionato,
            formazioneBloccata: true,
            votiGiornata: {},
            punteggioTotale: null,
            creataIl: new Date()
        };

        squadreEsistenti.push(nuovaSquadra);
        userSquadre = squadreEsistenti;

        aggiornaOverlayCaricamento("Salvataggio in corso…");
        await userDocRef.set({ squadre: userSquadre }, { merge: true });
        // [249] Conteggio pronto per giornata (richiede regola Firestore).
        try {
            await db.collection("configurazione").doc("conteggi").set(
                { ["giornata" + ACTIVE_MATCHDAY]: firebase.firestore.FieldValue.increment(1) },
                { merge: true });
        } catch (e) {}

        nascondiOverlayCaricamento();
        mostraNotifica("Formazione Salvata!", `🎉 Squadra "<strong>${tempNomeSquadra}</strong>" convalidata e salvata con successo per la Giornata ${ACTIVE_MATCHDAY}!`, "success");
        document.getElementById("new-team-name-input").value = "";
        // Aggiorna cache e conteggio in locale, ricontrollo in background.
        const mioEntry = allUsersSnapshotCache.find(u => u.userId === currentUser.uid);
        if (mioEntry) mioEntry.squadre = userSquadre;
        const badgeTotale = document.getElementById("total-global-teams-count");
        if (badgeTotale) {
            const attuale = parseInt(badgeTotale.innerText, 10);
            if (!isNaN(attuale)) badgeTotale.innerText = attuale + 1;
        }
        renderWelcomeScreen();
        calcolaEVisualizzaTotaleSquadreGlobali(ACTIVE_MATCHDAY);
    } catch (err) {
        nascondiOverlayCaricamento();
        mostraNotifica("Errore Salvataggio", "❌ Errore durante il salvataggio: " + err.message, "error");
    }
}

function parseColumnVal(row, colNames) {
    for (let col of colNames) {
        for (let key in row) {
            if (key.trim().toLowerCase() === col.toLowerCase()) {
                let val = parseFloat(row[key]);
                return isNaN(val) ? 0 : val;
            }
        }
    }
    return 0;
}

async function verificaECalcolaVotiAutomaticamente() {
    try {
        if (!auth.currentUser) return;

        const ultimaGiornataVoti = getUltimaGiornataConVoti();
        const fileName = `voti_ok${ultimaGiornataVoti}.xlsx`;

        const fileResponse = await fetch(fileName, { cache: "no-store" });
        if (!fileResponse.ok) {
            isVotiOkAvailable = false;
            updateHomeStatusBannerState();
            return;
        }

        isVotiOkAvailable = true;
        updateHomeStatusBannerState();

        const arrayBuffer = await fileResponse.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
        const rows = typeof estraiVotiCalcolatiDaWorkbook === "function"
            ? estraiVotiCalcolatiDaWorkbook(workbook)
            : XLSX.utils.sheet_to_json(
                workbook.Sheets[workbook.SheetNames.find(s => s.trim().toLowerCase() === "voti") || workbook.SheetNames[0]]
            );

        let docsDaControllare = [];
        try {
            const snapshot = await getUtentiSnapshotCached();
            // [94] Nuove regole Firestore: un non-admin puo' scrivere
            // solo il proprio documento utenti, un admin tutti.
            // Ruolo letto anche dal proprio documento nello snapshot,
            // cosi' vale anche se controllaRuoloAdmin non e' ancora
            // girato (chiamata da DOMContentLoaded); UID storico
            // admin come nelle regole Firestore/giornate.
            const mioDoc = snapshot.docs.find(d => d.id === auth.currentUser.uid);
            const mioData = mioDoc ? (mioDoc.data() || {}) : {};
            const sonoAdmin = isCurrentUserAdmin
                || (auth.currentUser.uid === "3itvOoqniHVo4pguonYTKLgQjRo1" || auth.currentUser.uid === "Vnw8hhtwOpSRAJAsqIY4y4KANVX2")
                || mioData.role === "admin"
                || mioData.ruolo === "admin"
                || mioData.admin === true
                || mioData.isAdmin === true;
            docsDaControllare = sonoAdmin
                ? snapshot.docs
                : snapshot.docs.filter(d => d.id === auth.currentUser.uid);
        } catch (permErr) {
            console.warn("[Voti Auto] Lettura globale utenti bloccata, provo utente corrente:", permErr.message);
            const ownDoc = await db.collection("utenti").doc(auth.currentUser.uid).get();
            if (ownDoc.exists) docsDaControllare = [ownDoc];
        }

        let haAggiornatoQualcosa = false;

        for (const docUser of docsDaControllare) {
            // [94] Try/catch per documento: un rifiuto Firestore
            // o un documento malformato non blocca gli altri.
            try {
                const uData = docUser.data() || {};
                const squadreArr = Array.isArray(uData.squadre) ? [...uData.squadre] : [];
                let modificato = false;

                squadreArr.forEach(sq => {
                    const giornataSquadra = sq.giornata !== undefined ? Number(sq.giornata) : 8;
                    const senzaPunteggio = sq.punteggioTotale === undefined || sq.punteggioTotale === null;

                    if (giornataSquadra === ultimaGiornataVoti && senzaPunteggio) {
                        const votiObj = {};
                        let totaleSquadra = 0;
                        const riserveGiaSubentrate = new Set();

                        const tutteLeRiserve = Object.values(sq.riserveSelezionate || {}).flat().filter(Boolean);
                        const tuttiGiocatori = [...(sq.schierati || []), ...tutteLeRiserve].filter(p => p && p.nome);

                        tuttiGiocatori.forEach(p => {
                            const matchRow = trovaRigaVotoGiocatore(p.nome, rows);
                            if (matchRow) {
                                const rawVotoPuro = parseColumnVal(matchRow, ["voto", "Voto", "VOTO"]);
                                const rawFanta = parseColumnVal(matchRow, ["fantavoto", "Fantavoto", "FANTAVOTO"]);
                                if (rawVotoPuro > 0) {
                                    votiObj[p.nome] = {
                                        voto: rawVotoPuro,
                                        fantavoto: rawFanta,
                                        sv: false,
                                        gf: parseColumnVal(matchRow, ["gf", "GF"]),
                                        gs: parseColumnVal(matchRow, ["gs", "GS"]),
                                        ass: parseColumnVal(matchRow, ["ass", "Ass"]),
                                        au: parseColumnVal(matchRow, ["au", "Aut", "aut"]),
                                        esp: parseColumnVal(matchRow, ["esp", "Esp"]),
                                        amm: parseColumnVal(matchRow, ["amm", "Amm"]),
                                        rp: parseColumnVal(matchRow, ["rp", "RigP", "Rp"]),
                                        rs: parseColumnVal(matchRow, ["rs", "RigS", "Rs"]),
                                        rf: parseColumnVal(matchRow, ["rf"])
                                    };
                                    return;
                                }
                            }

                            votiObj[p.nome] = {
                                voto: 0, fantavoto: 0, sv: true,
                                gf: 0, gs: 0, ass: 0, au: 0, esp: 0, amm: 0, rp: 0, rs: 0, rf: 0
                            };
                        });

                        (sq.schierati || []).forEach(tit => {
                            const vInfo = votiObj[tit.nome];
                            let eff = vInfo;
                            const isSenzaVoto = !vInfo || vInfo.sv === true || !vInfo.voto || vInfo.voto === 0;

                            if (isSenzaVoto) {
                                const riserveRuolo = (sq.riserveSelezionate || {})[tit.ruolo] || [];
                                let riservaValida = null;

                                for (const ris of riserveRuolo) {
                                    if (!riserveGiaSubentrate.has(ris.nome)) {
                                        const risInfo = votiObj[ris.nome];
                                        if (risInfo && risInfo.sv !== true && risInfo.voto > 0) {
                                            riservaValida = { obj: ris, info: risInfo };
                                            riserveGiaSubentrate.add(ris.nome);
                                            break;
                                        }
                                    }
                                }
                                eff = riservaValida ? riservaValida.info : { voto: 0, fantavoto: 0, sv: true };
                            }
                            totaleSquadra += (eff && !eff.sv ? eff.fantavoto : 0);
                        });

                        sq.votiGiornata = votiObj;
                        sq.punteggioTotale = totaleSquadra;
                        modificato = true;
                    }
                });

                if (modificato) {
                    await db.collection("utenti").doc(docUser.id).update({ squadre: squadreArr });
                    haAggiornatoQualcosa = true;
                }
            } catch (docErr) {
                console.warn("[Voti Auto] Documento saltato (" + docUser.id + "):", docErr && docErr.message ? docErr.message : docErr);
            }
        }

        if (haAggiornatoQualcosa && currentUser) {
            await caricaDatiUtenteCloud();
        }
    } catch (err) {
        console.error("[Voti Auto] Errore:", err);
    }
}

function generaIconeBonusMalus(vInfo) {
    if (!vInfo || vInfo.sv) return `<span style="color:var(--text-muted); font-size:10px;">-</span>`;

    let html = `<div class="bonus-icon-group">`;
    let count = 0;

    if (vInfo.gf > 0) { count++; for (let i = 0; i < vInfo.gf; i++) html += `<img src="icone/gol.png" class="fanta-icon-img" alt="Gol">`; }
    if (vInfo.rf > 0) { count++; for (let i = 0; i < vInfo.rf; i++) html += `<img src="icone/rigore_segnato.png" class="fanta-icon-img" alt="Rigore Segnato">`; }
    if (vInfo.gs > 0) { count++; for (let i = 0; i < vInfo.gs; i++) html += `<img src="icone/gol_subito.png" class="fanta-icon-img" alt="Gol Subito">`; }
    if (vInfo.ass > 0) { count++; for (let i = 0; i < vInfo.ass; i++) html += `<img src="icone/assist.png" class="fanta-icon-img" alt="Assist">`; }
    if (vInfo.au > 0) { count++; for (let i = 0; i < vInfo.au; i++) html += `<img src="icone/autogol.png" class="fanta-icon-img" alt="Autogol">`; }
    if (vInfo.rp > 0) { count++; for (let i = 0; i < vInfo.rp; i++) html += `<img src="icone/rigore_parato.png" class="fanta-icon-img" alt="Rigore Parato">`; }
    if (vInfo.rs > 0) { count++; for (let i = 0; i < vInfo.rs; i++) html += `<img src="icone/rigore_sbagliato.png" class="fanta-icon-img" alt="Rigore Sbagliato">`; }
    if (vInfo.amm === 1) { count++; html += `<img src="icone/ammonizione.png" class="fanta-icon-img" alt="Ammonizione">`; }
    else if (vInfo.amm >= 2) { count++; html += `<img src="icone/doppia_ammonizione.png" class="fanta-icon-img" alt="Doppia Ammonizione">`; }
    if (vInfo.esp > 0) { count++; for (let i = 0; i < vInfo.esp; i++) html += `<img src="icone/espulsione.png" class="fanta-icon-img" alt="Espulsione">`; }

    html += `</div>`;
    return count > 0 ? html : `<span style="color:var(--text-muted); font-size:10px;">-</span>`;
}

function parseVotoNum(val) {
    if (val === undefined || val === null || val === "") return 0;
    const n = parseFloat(String(val).replace(",", "."));
    return Number.isNaN(n) ? 0 : n;
}

function getVotoGiocatore(votiGiornata, nome) {
    if (!votiGiornata || !nome) return null;
    if (votiGiornata[nome]) return votiGiornata[nome];
    const target = nome.trim().toLowerCase();
    const chiaveTrovata = Object.keys(votiGiornata).find(
        k => k.trim().toLowerCase() === target
    );
    return chiaveTrovata ? votiGiornata[chiaveTrovata] : null;
}

function getRiservePerRuolo(sq, ruolo) {
    const raw = sq.riserveSelezionate || sq.riserve || sq.panchina || {};
    if (Array.isArray(raw)) {
        return raw.filter(r => !ruolo || r.ruolo === ruolo);
    }
    if (ruolo && Array.isArray(raw[ruolo])) {
        return raw[ruolo];
    }
    return [];
}

function mostraTabellinoVoti(sq) {
    const container = document.getElementById("tabellino-container");
    let totale = 0;
    let riserveGiaSubentrate = new Set();
    const righe = [];
    const abbr = { Portiere: "POR", Difensore: "DIF", Centrocampista: "CEN", Attaccante: "ATT" };

    (sq.schierati || []).forEach(tit => {
        const vInfo = getVotoGiocatore(sq.votiGiornata, tit.nome);
        const votoTit = vInfo ? parseVotoNum(vInfo.voto) : 0;
        const isSenzaVoto = !vInfo || vInfo.sv === true || votoTit <= 0;
        let eff = vInfo;
        let nomeEff = tit.nome;
        let subentrato = false;
        let senzaVoto = false;

        if (isSenzaVoto) {
            const riserveRuolo = getRiservePerRuolo(sq, tit.ruolo);
            let riservaValida = null;
            for (const ris of riserveRuolo) {
                const nomeRis = ris.nome || ris.calciatore || "";
                if (!nomeRis || riserveGiaSubentrate.has(nomeRis)) continue;
                const risInfo = getVotoGiocatore(sq.votiGiornata, nomeRis);
                const votoRis = risInfo ? parseVotoNum(risInfo.voto) : 0;
                if (risInfo && risInfo.sv !== true && votoRis > 0) {
                    riservaValida = { nome: nomeRis, info: { ...risInfo, voto: votoRis, fantavoto: parseVotoNum(risInfo.fantavoto) } };
                    riserveGiaSubentrate.add(nomeRis);
                    break;
                }
            }
            if (riservaValida) {
                eff = riservaValida.info;
                nomeEff = riservaValida.nome;
                subentrato = true;
            } else {
                senzaVoto = true;
                eff = { voto: 0, fantavoto: 0, sv: true };
            }
        } else {
            eff = { ...vInfo, voto: votoTit, fantavoto: parseVotoNum(vInfo.fantavoto) };
        }

        const fantaEff = eff.sv ? 0 : eff.fantavoto;
        totale += fantaEff;
        const diff = Math.round((fantaEff - eff.voto) * 10) / 10;
        const diffHtml = (!eff.sv && diff !== 0)
            ? `<span class="voti-row-diff ${diff > 0 ? "plus" : "minus"}">${diff > 0 ? "+" : ""}${String(diff).replace(".", ",")}</span>`
            : "";
        righe.push(`
            <div class="voti-row ${subentrato ? "voti-row-sub" : ""} ${senzaVoto ? "voti-row-sv" : ""}">
                <span class="voti-row-role role-${(abbr[tit.ruolo] || "cen").toLowerCase()}">${abbr[tit.ruolo] || "?"}</span>
                <div class="voti-row-who">
                    <b>${nomeEff}</b>
                    <small>${subentrato ? `▲ Subentrato a ${tit.nome}` : (senzaVoto ? "Senza voto" : (tit.squadra || ""))}</small>
                </div>
                <div class="voti-row-icons">${generaIconeBonusMalus(eff)}${diffHtml}</div>
                <div class="voti-row-vote"><b>${eff.sv ? "—" : String(fantaEff).replace(".", ",")}</b><small>${eff.sv ? "sv" : "voto " + String(eff.voto).replace(".", ",")}</small></div>
            </div>`);
    });

    const totaleArrotondato = Math.round(totale * 100) / 100;
    container.innerHTML = `
        <div class="voti-total-banner"><span>TOTALE</span><b>${String(totaleArrotondato).replace(".", ",")}</b></div>
        ${righe.join("")}`;
}

let isEditingExistingTeam = false;
let editingTeamIndex = -1;

function haPanchinaCompleta() {
    return ["Portiere", "Difensore", "Centrocampista", "Attaccante"].every(
        ruolo => Array.isArray(riserveSelezionate[ruolo]) && riserveSelezionate[ruolo].length === 2
    );
}

function avviaModificaFormazioneSalvata() {
    if (!currentRecapSquadraObj || currentRecapSquadraIndex === -1) return;

    const giornataSquadra = currentRecapSquadraObj.giornata !== undefined ? currentRecapSquadraObj.giornata : ACTIVE_MATCHDAY;
    if (!isMarketOpenForMatchday(giornataSquadra)) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Non è più possibile modificare la formazione per questa giornata.", "warning");
        return;
    }

    isTestMode = false;
    isEditingExistingTeam = true;
    editingTeamIndex = currentRecapSquadraIndex;

    const sq = currentRecapSquadraObj;
    tempNomeSquadra = sq.nomeSquadra;
    budget = sq.budget;
    moduloSelezionato = sq.moduloSelezionato;
    rosa = JSON.parse(JSON.stringify(sq.rosa));
    schierati = JSON.parse(JSON.stringify(sq.schierati));
    riserveSelezionate = JSON.parse(JSON.stringify(sq.riserveSelezionate));

    nascondiTutteLeSchermate();
    setActiveFooterNav(null);
    document.getElementById("main-app").style.display = "flex";
    document.getElementById("main-app").scrollTop = 0;

    document.getElementById("current-draft-team-title").innerText = `Modifica Rosa: ${tempNomeSquadra} (Giornata ${giornataSquadra})`;

    const colonnaSinistraDraft = document.querySelector(".desktop-col-left");
    if (colonnaSinistraDraft) colonnaSinistraDraft.style.display = "none";

    const btnCancellaTutto = document.querySelector("#conferma-container button.btn-action-danger");
    if (btnCancellaTutto) btnCancellaTutto.style.display = "none";

    document.getElementById("campo-panel-container").style.display = "block";
    document.getElementById("panchina-panel-container").style.display = "block";

    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();

    const btnConferma = document.getElementById("btn-conferma-formazione");
    btnConferma.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Salva Nuove Modifiche Formazione`;
    btnConferma.onclick = salvaModificheFormazioneCloud;

    const campoPanel = document.getElementById("campo-panel-container");
    let selettoreModuloEdit = document.getElementById("edit-modulo-container");
    if (!selettoreModuloEdit) {
        selettoreModuloEdit = document.createElement("div");
        selettoreModuloEdit.id = "edit-modulo-container";
        selettoreModuloEdit.style = "margin-bottom: 15px; display: flex; align-items: center; justify-content: space-between; background: rgba(15,23,42,0.7); padding: 10px 14px; border-radius: 10px; border: 1px solid var(--card-border); flex-wrap: wrap; gap: 10px;";
        campoPanel.insertBefore(selettoreModuloEdit, campoPanel.firstChild);
    }

    const moduliLista = ["5-4-1", "5-3-2", "4-4-2", "4-3-3", "4-5-1", "3-5-2", "3-4-3"];
    let optHtml = moduliLista.map(m => `<option value="${m}" ${m === moduloSelezionato ? 'selected' : ''}>${m}</option>`).join("");

    selettoreModuloEdit.innerHTML = `
        <span style="font-size:12px; color:#fff; font-weight:700;"><i class="fa-solid fa-chess-board" style="color:var(--accent-blue);"></i> Cambia Modulo Tattico:</span>
        <select id="edit-modulo-select" class="styled-select" style="width: auto; padding: 6px 12px; font-size: 13px;" onchange="setModuloInModifica(this.value)">
            ${optHtml}
        </select>
    `;

    document.getElementById("conferma-container").style.display = "flex";
    scrollToFormationsOnMobile();
}

function setModuloInModifica(nuovoModulo) {
    if (!isMarketOpen()) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Impossibile cambiare modulo.", "warning");
        return;
    }
    moduloSelezionato = nuovoModulo;
    schierati = [];
    riserveSelezionate = { Portiere: [], Difensore: [], Centrocampista: [], Attaccante: [] };

    ripristinaCampoTattico();
    renderSlots();
    renderPanchinaGrafica();
    scrollToPitchOnMobile();
}

async function salvaModificheFormazioneCloud() {
    if (schierati.length < 11) {
        mostraNotifica("Formazione Incompleta", "Devi schierare tutti gli <strong>11 titolari</strong> per salvare le modifiche!", "warning");
        return;
    }

    if (!haPanchinaCompleta()) {
        mostraNotifica("Panchina Incompleta", "Devi schierare <strong>tutte le 8 riserve</strong> (2 Portieri, 2 Difensori, 2 Centrocampisti e 2 Attaccanti) per salvare le modifiche!", "warning");
        return;
    }

    const giornataSquadra = userSquadre[editingTeamIndex].giornata !== undefined ? userSquadre[editingTeamIndex].giornata : ACTIVE_MATCHDAY;
    if (!isMarketOpenForMatchday(giornataSquadra)) {
        mostraNotifica("Mercato Chiuso", "⚠️ Tempo scaduto! Impossibile salvare le modifiche.", "warning");
        return;
    }

    mostraOverlayCaricamento("Salvataggio modifiche…");
    try {
        userSquadre[editingTeamIndex].moduloSelezionato = moduloSelezionato;
        userSquadre[editingTeamIndex].schierati = JSON.parse(JSON.stringify(schierati));
        userSquadre[editingTeamIndex].riserveSelezionate = JSON.parse(JSON.stringify(riserveSelezionate));
        userSquadre[editingTeamIndex].modificataIl = new Date();

        await db.collection("utenti").doc(currentUser.uid).update({ squadre: userSquadre });

        nascondiOverlayCaricamento();
        mostraNotifica("Formazione Aggiornata!", "💾 Modifiche alla formazione salvate con successo nel cloud!", "success");
        const selettoreModuloEdit = document.getElementById("edit-modulo-container");
        if (selettoreModuloEdit) selettoreModuloEdit.remove();

        const btnConferma = document.getElementById("btn-conferma-formazione");
        btnConferma.innerHTML = `<i class="fa-solid fa-lock"></i> Conferma e salva la tua formazione`;
        btnConferma.onclick = confermaFormazioneDefinitiva;

        const colonnaSinistraDraft = document.querySelector(".desktop-col-left");
        if (colonnaSinistraDraft) colonnaSinistraDraft.style.display = "block";

        const btnCancellaTutto = document.querySelector("#conferma-container button.btn-action-danger");
        if (btnCancellaTutto) btnCancellaTutto.style.display = "inline-flex";

        isEditingExistingTeam = false;
        editingTeamIndex = -1;

        await apriRecapSquadraUtenteCorrente(userSquadre.indexOf(userSquadre.find(s => s.nomeSquadra === tempNomeSquadra && (s.giornata !== undefined ? s.giornata : 8) === giornataSquadra)));
    } catch (err) {
        nascondiOverlayCaricamento();
        mostraNotifica("Errore Salvataggio", "❌ Errore durante il salvataggio: " + err.message, "error");
    }
}

function aggiornaAvatarGrafica(base64Url) {
    const navbarImg = document.getElementById("user-avatar-navbar");
    const navbarFallback = document.getElementById("user-icon-fallback");
    const profiloImg = document.getElementById("profilo-avatar-img");

    if (base64Url && base64Url.trim() !== "") {
        if (navbarImg) { navbarImg.src = base64Url; navbarImg.style.display = "block"; }
        if (navbarFallback) navbarFallback.style.display = "none";
        if (profiloImg) profiloImg.src = base64Url;
    } else {
        if (navbarImg) navbarImg.style.display = "none";
        if (navbarFallback) navbarFallback.style.display = "flex";
        if (profiloImg) profiloImg.src = "https://via.placeholder.com/60";
    }
}

async function caricaNuovaFotoProfiloBase64(event) {
    if (!isViewingOwnProfile || !currentUser) return;
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.match(/image\/(jpeg|png|webp)/)) {
        mostraNotifica("Formato Non Valido", "Seleziona un'immagine JPG, PNG o WebP.", "warning");
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = async function() {
            const canvas = document.createElement("canvas");
            const MAX_SIZE = 300;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
            } else {
                if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);

            const compressedBase64 = canvas.toDataURL("image/jpeg", 0.72);
            try {
                await db.collection("utenti").doc(currentUser.uid).set({ photoURL: compressedBase64 }, { merge: true });
                aggiornaAvatarGrafica(compressedBase64);
                mostraNotifica("Foto Aggiornata", "📸 Foto profilo aggiornata con successo!", "success");
            } catch (err) {
                mostraNotifica("Errore Upload", "Errore durante il salvataggio della foto: " + err.message, "error");
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function renderizzaTraguardi(uData) {
    const grid = document.getElementById("badge-grid-container");
    if (!grid) return;

    const traguardi = ottieniListaTraguardi(uData);
    const completate = traguardi.filter(t => t.sbloccato);
    const daCompletare = traguardi.filter(t => !t.sbloccato);

    const countEl = document.getElementById("missioni-completate-count");
    if (countEl) countEl.innerText = `${completate.length}/${traguardi.length}`;

    const cTutte = document.getElementById("count-filter-tutte");
    const cDaComp = document.getElementById("count-filter-da-completare");
    const cComp = document.getElementById("count-filter-completate");
    if (cTutte) cTutte.innerText = traguardi.length;
    if (cDaComp) cDaComp.innerText = daCompletare.length;
    if (cComp) cComp.innerText = completate.length;

    let listaFiltrata = traguardi;
    if (filtroMissioniCorrente === "da_completare") listaFiltrata = daCompletare;
    else if (filtroMissioniCorrente === "completate") listaFiltrata = completate;
    if (filtroRaritaCorrente !== "tutte") {
        listaFiltrata = listaFiltrata.filter(t => raritaMissione(t) === filtroRaritaCorrente);
    }

    grid.innerHTML = "";

    if (listaFiltrata.length === 0) {
        const vuotoMsg = filtroMissioniCorrente === "completate"
            ? "Non hai ancora completato nessuna missione. Continua a giocare!"
            : "Tutte le missioni disponibili sono state completate. Complimenti!";
        grid.innerHTML = `
            <div class="mission-card-box pending missioni-empty-box">
                <div class="mission-card-body">
                    <i class="fa-solid fa-flag-checkered"></i>
                    <p>${vuotoMsg}</p>
                </div>
            </div>
        `;
        return;
    }

    const ordineRarita = { COMUNE: 0, RARA: 1, EPICA: 2, LEGGENDARIA: 3 };
    const titoliRarita = { COMUNE: "Comuni", RARA: "Rare", EPICA: "Epiche", LEGGENDARIA: "Leggendarie" };
    listaFiltrata = [...listaFiltrata].sort((a, b) =>
        (ordineRarita[raritaMissione(a)] ?? 1) - (ordineRarita[raritaMissione(b)] ?? 1)
    );
    let raritaPrecedente = null;

    listaFiltrata.forEach(t => {
        const raritaCorrente = raritaMissione(t);
        if (raritaCorrente !== raritaPrecedente) {
            raritaPrecedente = raritaCorrente;
            const header = document.createElement("div");
            header.className = `missioni-rarita-header rarita-${raritaCorrente.toLowerCase()}`;
            const quante = listaFiltrata.filter(x => raritaMissione(x) === raritaCorrente).length;
            header.textContent = `◆ ${titoliRarita[raritaCorrente]} · ${quante}`;
            grid.appendChild(header);
        }
        const target = Math.max(Number(t.target) || 1, 1);
        const attuale = Math.min(Math.max(Number(t.attuale) || 0, 0), target);
        const percent = Math.min(100, Math.round((attuale / target) * 100));
        const statoClasse = t.sbloccato ? "completed" : "pending";
        const colore = t.colore || "var(--accent-blue)";
        const numeroCarta = traguardi.indexOf(t) + 1;
        const rarita = raritaMissione(t);

        const card = document.createElement("article");
        const isNuova = missioneNuovaInVisitaCorrente(t.id);
        card.className = `mission-card-box collectible-card ${statoClasse} rarita-${rarita.toLowerCase()}${isNuova ? " missione-nuova" : ""}`;
        card.dataset.missioneId = String(t.id || t.titolo || numeroCarta - 1);
        card.style.setProperty("--mission-color", colore);

        card.innerHTML = `
            <div class="collectible-inner">
                ${isNuova ? `<div class="collectible-new-ribbon">NUOVA</div>` : ""}
                ${t.sbloccato ? `<div class="collectible-holo" aria-hidden="true"></div>` : ""}
                <div class="collectible-top">
                    <span class="collectible-num">N° ${String(numeroCarta).padStart(2, "0")}</span>
                </div>
                <div class="collectible-art" aria-hidden="true">
                    <span class="collectible-medal"><i class="${t.icona}"></i></span>
                </div>
                <div class="collectible-title">${t.titolo}</div>
                <div class="collectible-desc">${t.descrizione}</div>
                ${t.sbloccato
                    ? `<div class="collectible-donebar">✓ COMPLETATA</div>`
                    : `<div class="collectible-progress">
                    <div class="mission-progress-track">
                        <div class="mission-progress-fill" style="width:${percent}%;"></div>
                    </div>
                    <div class="collectible-foot">
                        <span>Progresso</span>
                        <span>${attuale}/${target}</span>
                    </div>
                </div>`}
                <div class="collectible-rarity">◆ ${rarita}</div>
            </div>
        `;
        grid.appendChild(card);
    });
}


let alertCallback = null;
let confirmResolveCallback = null;

function mostraNotifica(titolo, messaggio, tipo = "info", onClose = null) {
    const modal = document.getElementById("custom-alert-modal");
    const box = document.getElementById("custom-alert-box");
    const icon = document.getElementById("custom-alert-icon");
    const titleEl = document.getElementById("custom-alert-title");
    const msgEl = document.getElementById("custom-alert-message");

    if (!modal || !box || !icon || !titleEl || !msgEl) {
        alert(`${titolo}\n${messaggio.replace(/<[^>]+>/g, "")}`);
        if (onClose) onClose();
        return;
    }

    box.className = `custom-modal-card alert-type-${tipo}`;
    if (tipo === "success") icon.className = "fa-solid fa-circle-check";
    else if (tipo === "error") icon.className = "fa-solid fa-circle-xmark";
    else if (tipo === "warning") icon.className = "fa-solid fa-triangle-exclamation";
    else icon.className = "fa-solid fa-circle-info";

    titleEl.innerText = titolo;
    msgEl.innerHTML = messaggio;
    alertCallback = onClose;
    modal.style.display = "flex";
}

function chiudiNotificaPersonalizzata() {
    const modal = document.getElementById("custom-alert-modal");
    if (modal) modal.style.display = "none";
    if (typeof alertCallback === "function") {
        const cb = alertCallback;
        alertCallback = null;
        cb();
    }
}

function mostraConferma(titolo, messaggio, tipo = "warning", labelYes = "Sì", labelNo = "No") {
    return new Promise((resolve) => {
        const modal = document.getElementById("custom-confirm-modal");
        const box = document.getElementById("custom-confirm-box");
        const icon = document.getElementById("custom-confirm-icon");
        const titleEl = document.getElementById("custom-confirm-title");
        const msgEl = document.getElementById("custom-confirm-message");
        const btnYes = document.getElementById("custom-confirm-yes");
        const btnNo = document.getElementById("custom-confirm-no");

        if (!modal || !box || !icon || !titleEl || !msgEl || !btnYes || !btnNo) {
            resolve(confirm(messaggio.replace(/<[^>]+>/g, "")));
            return;
        }

        box.className = `custom-modal-card alert-type-${tipo}`;
        if (tipo === "success") icon.className = "fa-solid fa-circle-check";
        else if (tipo === "error") icon.className = "fa-solid fa-circle-xmark";
        else if (tipo === "info") icon.className = "fa-solid fa-circle-info";
        else icon.className = "fa-solid fa-circle-question";

        titleEl.innerText = titolo;
        msgEl.innerHTML = messaggio;
        btnYes.innerHTML = `<i class="fa-solid fa-check"></i> ${labelYes}`;
        btnNo.innerHTML = `<i class="fa-solid fa-xmark"></i> ${labelNo}`;

        confirmResolveCallback = resolve;
        modal.style.display = "flex";
    });
}

function rispondiConferma(accepted) {
    const modal = document.getElementById("custom-confirm-modal");
    if (modal) modal.style.display = "none";
    if (typeof confirmResolveCallback === "function") {
        const cb = confirmResolveCallback;
        confirmResolveCallback = null;
        cb(accepted);
    }
}

let isCurrentUserAdmin = false;

function controllaRuoloAdmin(userData) {
    const btnAdmin = document.getElementById("admin-nav-button");
    isCurrentUserAdmin = !!(userData && (
        userData.role === "admin" ||
        userData.ruolo === "admin" ||
        userData.admin === true ||
        userData.isAdmin === true
    ));
    if (btnAdmin) btnAdmin.style.display = isCurrentUserAdmin ? "flex" : "none";
}

function apriPannelloAdmin() {
    if (!isCurrentUserAdmin) {
        mostraNotifica("Accesso Negato", "Non hai i permessi di Amministratore per accedere a questa sezione.", "error");
        return;
    }
    nascondiTutteLeSchermate();
    setActiveFooterNav(null);
    document.getElementById("admin-screen").style.display = "block";
    document.getElementById("admin-screen").scrollTop = 0;

    const gInput = document.getElementById("admin-input-giornata");
    if (gInput) gInput.value = ACTIVE_MATCHDAY;

    caricaStatisticheAdmin();
    caricaStanzeAdmin();
}

// ===== BACKOFFICE: GESTIONE STANZE =====
let stanzeAdminCache = [];
let stanzaAdminApertaId = null;

async function caricaStanzeAdmin() {
    const box = document.getElementById("admin-stanze-elenco");
    if (!box) return;
    box.innerHTML = '<p style="font-size:12px; color:var(--text-muted);">Caricamento stanze...</p>';
    try {
        const snap = await db.collection("stanze").get();
        stanzeAdminCache = snap.docs.map(doc => Object.assign({ id: doc.id }, doc.data()));
        stanzeAdminCache.sort((a, b) => (b.creataIl || 0) - (a.creataIl || 0));
        renderStanzeAdmin();
    } catch (e) {
        box.innerHTML = '<p style="font-size:12px; color:#f87171;">Errore nel caricamento delle stanze: ' +
            escapeHtmlStanze(e.message) + '</p>';
    }
}

function renderStanzeAdmin() {
    const box = document.getElementById("admin-stanze-elenco");
    if (!box) return;
    const cercaEl = document.getElementById("admin-stanze-cerca");
    const cerca = cercaEl ? cercaEl.value.trim().toLowerCase() : "";
    const lista = stanzeAdminCache.filter(st =>
        !cerca || String(st.nome || "").toLowerCase().includes(cerca) ||
        String(st.codice || "").toLowerCase().includes(cerca));
    if (!lista.length) {
        box.innerHTML = '<p style="font-size:12px; color:var(--text-muted);">' +
            (stanzeAdminCache.length ? "Nessuna stanza corrisponde alla ricerca." : "Nessuna stanza creata finora.") + '</p>';
        return;
    }
    box.innerHTML = lista.map(st => {
        const membri = Array.isArray(st.membri) ? st.membri : [];
        const aperta = stanzaAdminApertaId === st.id;
        const data = st.creataIl ? new Date(st.creataIl).toLocaleDateString("it-IT") : "";
        let html = '<div style="background:rgba(15,23,42,.65); border:1px solid rgba(52,211,153,.3); border-radius:12px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; align-items:flex-start;">' +
            '<div style="min-width:0;">' +
            '<div style="color:#fff; font-weight:900; font-size:15px; overflow-wrap:anywhere;">' + escapeHtmlStanze(st.nome || "Stanza senza nome") + '</div>' +
            '<div style="font-size:12px; color:var(--text-muted); margin-top:3px; line-height:1.5;">' +
            'Codice <strong style="color:#fde68a;">' + escapeHtmlStanze(st.codice || "-") + '</strong>' +
            ' · creata da ' + escapeHtmlStanze(st.creatoreUsername || "-") +
            ' · giornate ' + st.giornataInizio + '–' + st.giornataFine +
            ' · ' + membri.length + (membri.length === 1 ? " partecipante" : " partecipanti") +
            (data ? ' · ' + data : '') + '</div></div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
            '<button type="button" class="btn-action-primary" style="padding:9px 13px; font-size:12px; flex:none;" onclick="toggleStanzaAdmin(\'' + st.id + '\')">' +
            '<i class="fa-solid fa-users"></i> ' + (aperta ? "Chiudi" : "Partecipanti") + '</button>' +
            '<button type="button" class="btn-action-danger" style="padding:9px 13px; font-size:12px; flex:none;" onclick="cancellaStanzaAdmin(\'' + st.id + '\')">' +
            '<i class="fa-solid fa-trash"></i> Cancella stanza</button>' +
            '</div></div>';
        if (aperta) {
            html += '<div style="margin-top:12px; display:flex; flex-direction:column; gap:8px;">';
            if (!membri.length) {
                html += '<p style="font-size:12px; color:var(--text-muted); margin:0;">Nessun partecipante.</p>';
            } else {
                html += membri.map(m =>
                    '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.08); border-radius:10px; padding:9px 12px;">' +
                    '<div style="min-width:0;"><div style="color:#fff; font-weight:800; font-size:14px; overflow-wrap:anywhere;">' +
                    escapeHtmlStanze(m.username || "Utente") +
                    (m.uid === st.creatoreUid ? ' <span style="color:#fde68a; font-size:11px;">(creatore)</span>' : '') + '</div>' +
                    '<div style="font-size:11px; color:var(--text-muted);">uid ' + escapeHtmlStanze(String(m.uid || "").slice(0, 8)) + '…</div></div>' +
                    '<button type="button" class="btn-action-danger" style="padding:8px 12px; font-size:12px; flex:none;" onclick="rimuoviMembroStanzaAdmin(\'' + st.id + '\',\'' + m.uid + '\')">' +
                    '<i class="fa-solid fa-user-minus"></i> Rimuovi</button></div>'
                ).join("");
            }
            html += '</div>';
        }
        return html + '</div>';
    }).join("");
}

function toggleStanzaAdmin(id) {
    stanzaAdminApertaId = stanzaAdminApertaId === id ? null : id;
    renderStanzeAdmin();
}

async function rimuoviMembroStanzaAdmin(stanzaId, uid) {
    const st = stanzeAdminCache.find(x => x.id === stanzaId);
    if (!st) return;
    const membro = (st.membri || []).find(m => m.uid === uid);
    const nomeUtente = membro ? (membro.username || "questo utente") : "questo utente";
    const ok = await mostraConferma("Rimuovere dalla stanza?",
        "Vuoi rimuovere <strong>" + escapeHtmlStanze(nomeUtente) + "</strong> dalla stanza <strong>" +
        escapeHtmlStanze(st.nome || "") + "</strong>?<br><br>Le sue squadre e il suo account NON vengono cancellati: " +
        "esce solo da questa stanza e non comparira' piu' nelle sue classifiche.",
        "warning", "Sì, rimuovi", "Annulla");
    if (!ok) return;
    try {
        const nuoviMembri = (st.membri || []).filter(m => m.uid !== uid);
        const nuoviUids = (st.membriUids || []).filter(u => u !== uid);
        await db.collection("stanze").doc(stanzaId).update({ membri: nuoviMembri, membriUids: nuoviUids });
        st.membri = nuoviMembri; st.membriUids = nuoviUids;
        if (typeof mieStanze !== "undefined") {
            const mia = mieStanze.find(x => x.id === stanzaId);
            if (mia) { mia.membri = nuoviMembri; mia.membriUids = nuoviUids; }
        }
        renderStanzeAdmin();
        mostraNotifica("Utente rimosso", "<strong>" + escapeHtmlStanze(nomeUtente) +
            "</strong> non fa piu' parte della stanza <strong>" + escapeHtmlStanze(st.nome || "") + "</strong>.", "success");
    } catch (e) {
        mostraNotifica("Errore", "Rimozione non riuscita: " + escapeHtmlStanze(e.message), "error");
    }
}

async function cancellaStanzaAdmin(stanzaId) {
    const st = stanzeAdminCache.find(x => x.id === stanzaId);
    if (!st) return;
    const n = (st.membri || []).length;
    const ok = await mostraConferma("Cancellare la stanza?",
        "Vuoi cancellare definitivamente la stanza <strong>" + escapeHtmlStanze(st.nome || "") +
        "</strong> (codice " + escapeHtmlStanze(st.codice || "-") + ", " + n +
        (n === 1 ? " partecipante" : " partecipanti") + ")?<br><br>" +
        "La stanza sparisce per tutti i partecipanti. Le loro squadre e i loro account NON vengono cancellati, " +
        "e la classifica generale non cambia.",
        "error", "Sì, cancella", "Annulla");
    if (!ok) return;
    try {
        await db.collection("stanze").doc(stanzaId).delete();
        stanzeAdminCache = stanzeAdminCache.filter(x => x.id !== stanzaId);
        if (stanzaAdminApertaId === stanzaId) stanzaAdminApertaId = null;
        if (typeof mieStanze !== "undefined") {
            mieStanze = mieStanze.filter(x => x.id !== stanzaId);
            if (typeof aggiornaBoxStanzeHome === "function") aggiornaBoxStanzeHome();
        }
        renderStanzeAdmin();
        mostraNotifica("Stanza cancellata", "La stanza <strong>" + escapeHtmlStanze(st.nome || "") +
            "</strong> e' stata cancellata.", "success");
    } catch (e) {
        mostraNotifica("Errore", "Cancellazione non riuscita: " + escapeHtmlStanze(e.message), "error");
    }
}

async function caricaStatisticheAdmin() {
    try {
        const snapshot = await getUtentiSnapshotCached();
        let utentiCount = snapshot.size;
        let squadreCount = 0;

        snapshot.forEach(doc => {
            const u = doc.data();
            if (u.squadre && Array.isArray(u.squadre)) squadreCount += u.squadre.length;
        });

        const elU = document.getElementById("admin-stat-utenti");
        const elS = document.getElementById("admin-stat-squadre");
        if (elU) elU.innerText = utentiCount;
        if (elS) elS.innerText = squadreCount;
    } catch (e) {}
}

function normalizzaNomeGiocatore(nome) {
    if (!nome) return "";
    return String(nome)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function estraiVotiCalcolatiDaWorkbook(workbook) {
    const votiSheetName = workbook.SheetNames.find(s => s.trim().toLowerCase() === "voti");
    if (votiSheetName) {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[votiSheetName], { defval: "" });
        if (rows.length > 0) return rows;
    }

    const combinedMap = new Map();
    const sheetNames = workbook.SheetNames || [];
    const targetSheets = sheetNames.slice(0, 4);

    targetSheets.forEach(name => {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { defval: "" });
        rows.forEach(r => {
            const nomeRaw = r.Nome || r.nome || r.NOME || r.Giocatore || r.giocatore || r.Calciatore || "";
            const key = normalizzaNomeGiocatore(nomeRaw);
            if (!key) return;

            const votoVal = parseColumnVal(r, ["Voto", "voto", "VOTO", "MediaVoto", "media_voto"]);
            const gf = parseColumnVal(r, ["Gf", "GF", "gf", "Gol", "gol"]);
            const gs = parseColumnVal(r, ["Gs", "GS", "gs", "GolSubiti"]);
            const ass = parseColumnVal(r, ["Ass", "ASS", "ass", "Assist"]);
            const au = parseColumnVal(r, ["Au", "AU", "au", "Aut", "Autogol"]);
            const esp = parseColumnVal(r, ["Esp", "ESP", "esp"]);
            const amm = parseColumnVal(r, ["Amm", "AMM", "amm"]);
            const rp = parseColumnVal(r, ["Rp", "RP", "rp", "RigP"]);
            const rs = parseColumnVal(r, ["Rs", "RS", "rs", "RigS"]);
            const rf = parseColumnVal(r, ["Rf", "RF", "rf", "RigF"]);
            const ruoloRaw = r.Ruolo || r.ruolo || r.RUOLO || "";

            if (!combinedMap.has(key)) {
                combinedMap.set(key, {
                    nome: nomeRaw,
                    ruolo: ruoloRaw,
                    voti: [],
                    gf: 0, gs: 0, ass: 0, au: 0, esp: 0, amm: 0, rp: 0, rs: 0, rf: 0
                });
            }
            const entry = combinedMap.get(key);
            if (votoVal > 0) entry.voti.push(votoVal);
            entry.gf = Math.max(entry.gf, gf);
            entry.gs = Math.max(entry.gs, gs);
            entry.ass = Math.max(entry.ass, ass);
            entry.au = Math.max(entry.au, au);
            entry.esp = Math.max(entry.esp, esp);
            entry.amm = Math.max(entry.amm, amm);
            entry.rp = Math.max(entry.rp, rp);
            entry.rs = Math.max(entry.rs, rs);
            entry.rf = Math.max(entry.rf, rf);
        });
    });

    const calcolati = [];
    combinedMap.forEach(entry => {
        if (entry.voti.length === 0) return;
        const mediaVoto = entry.voti.reduce((a, b) => a + b, 0) / entry.voti.length;
        const votoArrotondato = Math.round(mediaVoto * 100) / 100;

        const isPortiere = String(entry.ruolo).trim().toUpperCase().startsWith("P");
        const bonusGol = isPortiere ? 5 : 3;
        const bonusAssist = 1;
        const bonusRigParato = 3;
        const malusRigSbagliato = -3;
        const malusAmmonizione = -0.5;
        const malusEspulsione = -1;
        const malusAutogol = -2;
        const malusGolSubito = -1;

        const fantavoto = Math.round((
            votoArrotondato +
            (entry.gf * bonusGol) +
            (entry.rf * bonusGol) +
            (entry.ass * bonusAssist) +
            (entry.rp * bonusRigParato) +
            (entry.rs * malusRigSbagliato) +
            (entry.amm * malusAmmonizione) +
            (entry.esp * malusEspulsione) +
            (entry.au * malusAutogol) +
            (entry.gs * malusGolSubito)
        ) * 100) / 100;

        calcolati.push({
            Nome: entry.nome,
            Voto: votoArrotondato,
            Fantavoto: fantavoto,
            GF: entry.gf,
            GS: entry.gs,
            Ass: entry.ass,
            Aut: entry.au,
            Esp: entry.esp,
            Amm: entry.amm,
            RigP: entry.rp,
            RigS: entry.rs,
            Rf: entry.rf
        });
    });

    return calcolati;
}

function trovaRigaVotoGiocatore(nomeGiocatore, rows) {
    const targetNorm = normalizzaNomeGiocatore(nomeGiocatore);
    if (!targetNorm) return null;

    let match = rows.find(r => {
        const n = r.Nome || r.nome || r.NOME || r.Giocatore || r.giocatore || r.Calciatore || "";
        return normalizzaNomeGiocatore(n) === targetNorm;
    });
    if (match) return match;

    const targetTokens = targetNorm.split(" ").filter(t => t.length >= 2);
    if (targetTokens.length === 0) return null;

    const cognomeTarget = targetTokens[targetTokens.length - 1];
    match = rows.find(r => {
        const n = r.Nome || r.nome || r.NOME || r.Giocatore || r.giocatore || r.Calciatore || "";
        const rNorm = normalizzaNomeGiocatore(n);
        if (!rNorm) return false;
        if (rNorm.includes(targetNorm) || targetNorm.includes(rNorm)) return true;
        const rTokens = rNorm.split(" ");
        return rTokens.includes(cognomeTarget) && targetTokens.some(t => t.length === 1 && rTokens.some(rt => rt.startsWith(t)));
    });
    return match || null;
}

async function adminEseguiRicalcoloGiornata() {
    if (!isCurrentUserAdmin) return;
    const gInput = document.getElementById("admin-input-giornata");
    const giornata = parseInt(gInput ? gInput.value : ACTIVE_MATCHDAY, 10);
    if (isNaN(giornata) || giornata < 1) {
        mostraNotifica("Giornata Non Valida", "Inserisci un numero di giornata valido.", "warning");
        return;
    }

    const ok = await mostraConferma(
        "Conferma Ricalcolo Massivo",
        `Vuoi ricalcolare i punteggi di <strong>TUTTE</strong> le squadre per la <strong>Giornata ${giornata}</strong> usando <code>voti_ok${giornata}.xlsx</code>?`,
        "warning",
        "Sì, ricalcola",
        "Annulla"
    );
    if (!ok) return;

    try {
        const fileName = `voti_ok${giornata}.xlsx`;
        const fileResponse = await fetch(fileName, { cache: "no-store" });
        if (!fileResponse.ok) {
            mostraNotifica("File Mancante", `Impossibile trovare <strong>${fileName}</strong> sul server.`, "error");
            return;
        }

        const arrayBuffer = await fileResponse.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
        const rows = estraiVotiCalcolatiDaWorkbook(workbook);

        const snapshot = await getUtentiSnapshotCached();
        let squadreAggiornate = 0;

        for (const docUser of snapshot.docs) {
            const uData = docUser.data();
            const squadreArr = uData.squadre || [];
            let modificato = false;

            squadreArr.forEach(sq => {
                const gSq = sq.giornata !== undefined ? Number(sq.giornata) : 8;
                if (gSq === giornata) {
                    const votiObj = {};
                    let totaleSquadra = 0;
                    const riserveGiaSubentrate = new Set();

                    const tutteLeRiserve = Object.values(sq.riserveSelezionate || {}).flat().filter(Boolean);
                    const tuttiGiocatori = [...(sq.schierati || []), ...tutteLeRiserve].filter(p => p && p.nome);

                    tuttiGiocatori.forEach(p => {
                        const matchRow = trovaRigaVotoGiocatore(p.nome, rows);
                        if (matchRow) {
                            const rawVotoPuro = parseColumnVal(matchRow, ["voto", "Voto", "VOTO"]);
                            const rawFanta = parseColumnVal(matchRow, ["fantavoto", "Fantavoto", "FANTAVOTO"]);
                            if (rawVotoPuro > 0) {
                                votiObj[p.nome] = {
                                    voto: rawVotoPuro,
                                    fantavoto: rawFanta,
                                    sv: false,
                                    gf: parseColumnVal(matchRow, ["gf", "GF"]),
                                    gs: parseColumnVal(matchRow, ["gs", "GS"]),
                                    ass: parseColumnVal(matchRow, ["ass", "Ass"]),
                                    au: parseColumnVal(matchRow, ["au", "Aut", "aut"]),
                                    esp: parseColumnVal(matchRow, ["esp", "Esp"]),
                                    amm: parseColumnVal(matchRow, ["amm", "Amm"]),
                                    rp: parseColumnVal(matchRow, ["rp", "RigP", "Rp"]),
                                    rs: parseColumnVal(matchRow, ["rs", "RigS", "Rs"]),
                                    rf: parseColumnVal(matchRow, ["rf"])
                                };
                                return;
                            }
                        }
                        votiObj[p.nome] = { voto: 0, fantavoto: 0, sv: true, gf: 0, gs: 0, ass: 0, au: 0, esp: 0, amm: 0, rp: 0, rs: 0, rf: 0 };
                    });

                    (sq.schierati || []).forEach(tit => {
                        const vInfo = votiObj[tit.nome];
                        let eff = vInfo;
                        const isSenzaVoto = !vInfo || vInfo.sv === true || !vInfo.voto || vInfo.voto === 0;

                        if (isSenzaVoto) {
                            const riserveRuolo = (sq.riserveSelezionate || {})[tit.ruolo] || [];
                            let riservaValida = null;

                            for (const ris of riserveRuolo) {
                                if (!riserveGiaSubentrate.has(ris.nome)) {
                                    const risInfo = votiObj[ris.nome];
                                    if (risInfo && risInfo.sv !== true && risInfo.voto > 0) {
                                        riservaValida = { obj: ris, info: risInfo };
                                        riserveGiaSubentrate.add(ris.nome);
                                        break;
                                    }
                                }
                            }
                            eff = riservaValida ? riservaValida.info : { voto: 0, fantavoto: 0, sv: true };
                        }
                        totaleSquadra += (eff && !eff.sv ? eff.fantavoto : 0);
                    });

                    sq.votiGiornata = votiObj;
                    sq.punteggioTotale = Math.round(totaleSquadra * 100) / 100;
                    modificato = true;
                    squadreAggiornate++;
                }
            });

            if (modificato) {
                await db.collection("utenti").doc(docUser.id).update({ squadre: squadreArr });
            }
        }

        mostraNotifica("Ricalcolo Completato", `✅ Ricalcolate <strong>${squadreAggiornate}</strong> squadre per la Giornata ${giornata}.`, "success");
        await caricaDatiUtenteCloud();
    } catch (err) {
        mostraNotifica("Errore Ricalcolo", "❌ Errore durante il ricalcolo: " + err.message, "error");
    }
}

async function adminForzaStatoMercato(apri) {
    if (!isCurrentUserAdmin) return;
    try {
        await db.collection("configurazione").doc("mercato").set({
            giornata: ACTIVE_MATCHDAY,
            apertoManualmente: apri,
            aggiornatoIl: new Date()
        }, { merge: true });

        overrideMercato = apri;
        mostraNotifica(
            apri ? "Mercato Riaperto" : "Mercato Chiuso",
            apri ? "🔓 Override attivo: il mercato è stato riaperto." : "🔒 Override attivo: il mercato è stato chiuso.",
            "success"
        );
    } catch (err) {
        mostraNotifica("Errore Override", "❌ Impossibile aggiornare lo stato del mercato: " + err.message, "error");
    }
}

// ===== STANZE CON INVITO =====
// Stanze private tra amici: codice invito, classifica di giornata e
// classifica Mister cumulativa nel periodo della stanza. Tutte le
// squadre create dai membri contano, anche nella classifica generale.
let mieStanze = [];
let stanzaCorrente = null;
let giornataStanzaSelezionata = null;

function escapeHtml(testo) { return escapeHtmlStanze(testo); }
function escapeHtmlStanze(testo) {
    return String(testo == null ? "" : testo)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function usernameCorrenteStanze() {
    if (Array.isArray(allUsersSnapshotCache) && currentUser) {
        const mio = allUsersSnapshotCache.find(u => u.userId === currentUser.uid);
        if (mio && mio.username) return mio.username;
    }
    return getRealUsername(
        (typeof ultimiDatiUtenteMissioni === "object" ? ultimiDatiUtenteMissioni : null),
        currentUser
    );
}

async function assicuraSnapshotUtentiStanze() {
    const fresca = Array.isArray(allUsersSnapshotCache) && allUsersSnapshotCache.length > 0 &&
        (Date.now() - allUsersSnapshotCacheAt) < 120000;
    if (fresca) return;
    const snap = await getUtentiSnapshotCached();
    allUsersSnapshotCache = [];
    snap.forEach(doc => {
        const uData = doc.data();
        allUsersSnapshotCache.push({
            userId: doc.id,
            username: getRealUsername(uData, null),
            photoURL: uData.photoURL || null,
            modaleVotiVistaGiornata: uData.modaleVotiVistaGiornata || 0,
            misterDelMeseAnnuncioVistoMese: uData.misterDelMeseAnnuncioVistoMese || "",
            creatoIl: uData.creatoIl || null,
            onboardingVisto: uData.onboardingVisto === true,
            tourVisto: uData.tourVisto === true,
            squadre: uData.squadre || []
        });
    });
    allUsersSnapshotCacheAt = Date.now();
}

async function caricaStanzeUtente(uid) {
    if (!uid) return [];
    // [232] Le due letture partono insieme (prima erano in fila:
    // query membriUids, poi scansione di TUTTE le stanze per le
    // stanze vecchie senza membriUids) e ognuna ha un timeout:
    // se una resta appesa, si usano i risultati dell'altra invece
    // di bloccare Missioni/Stanze all'infinito.
    const conTimeout = (promessa) => Promise.race([
        promessa,
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))
    ]);
    const [perMembri, tutte] = await Promise.allSettled([
        conTimeout(db.collection("stanze").where("membriUids", "array-contains", uid).get()),
        conTimeout(db.collection("stanze").get())
    ]);
    const perId = {};
    if (perMembri.status === "fulfilled") {
        perMembri.value.docs.forEach(doc => { perId[doc.id] = Object.assign({ id: doc.id }, doc.data()); });
    }
    if (tutte.status === "fulfilled") {
        tutte.value.docs.forEach(doc => {
            const d = doc.data();
            if ((d.membri || []).some(m => m && m.uid === uid)) {
                perId[doc.id] = Object.assign({ id: doc.id }, d);
            }
        });
    }
    const stanze = Object.values(perId);
    stanze.sort((a, b) => (b.creataIl || 0) - (a.creataIl || 0));
    return stanze;
}
async function caricaMieStanze() {
    if (!currentUser) { mieStanze = []; return mieStanze; }
    mieStanze = await caricaStanzeUtente(currentUser.uid);
    // Cache missioni stanze allineata a ogni apertura Home/Stanze.
    stanzeMissioniCachePerUid[currentUser.uid] = {
        uid: currentUser.uid,
        stanze: mieStanze,
        utentiSnapshot: allUsersSnapshotCache,
        ultimaGiornataVoti: getUltimaGiornataConVoti(),
        votiDisponibili: isVotiOkAvailable,
        caricatoIl: Date.now(),
        pronto: true
    };
    delete stanzeMissioniErroriPerUid[currentUser.uid];
    aggiornaInterfacciaMissioniStanze();
    return mieStanze;
}

function squadreMembriStanza(stanza, utentiSnapshot) {
    const snapshot = utentiSnapshot || allUsersSnapshotCache || [];
    const membri = {};
    (stanza.membri || []).forEach(m => { if (m && m.uid) membri[m.uid] = m.username || "Mister"; });
    // Membri presenti solo in membriUids (stanze vecchie/dati parziali):
    // contano nelle classifiche come gli altri, nome dallo snapshot.
    (stanza.membriUids || []).forEach(uid => {
        if (!uid || membri.hasOwnProperty(uid)) return;
        const u = snapshot.find(x => x.userId === uid);
        membri[uid] = (u && u.username) || "Mister";
    });
    const righe = [];
    snapshot.forEach(u => {
        if (!membri.hasOwnProperty(u.userId)) return;
        (u.squadre || []).forEach(sq => {
            if (sq.isTest) return;
            righe.push({
                uid: u.userId,
                username: u.username || membri[u.userId],
                nomeSquadra: sq.nomeSquadra || "Squadra",
                giornata: sq.giornata !== undefined ? Number(sq.giornata) : 8,
                punteggio: (sq.punteggioTotale === null || sq.punteggioTotale === undefined)
                    ? null : Number(sq.punteggioTotale) || 0,
                budgetResiduo: (sq.budget === null || sq.budget === undefined) ? 0 : Number(sq.budget) || 0
            });
        });
    });
    return { membri, righe };
}

function classificaGiornataStanza(stanza, giornata) {
    const { righe } = squadreMembriStanza(stanza);
    const lista = righe.filter(r => r.giornata === giornata);
    lista.sort((a, b) => {
        const pa = a.punteggio === null ? -Infinity : a.punteggio;
        const pb = b.punteggio === null ? -Infinity : b.punteggio;
        if (pb !== pa) return pb - pa;
        if (b.budgetResiduo !== a.budgetResiduo) return b.budgetResiduo - a.budgetResiduo;
        return a.nomeSquadra.localeCompare(b.nomeSquadra);
    });
    lista.forEach((r, i) => { r.rank = i + 1; });
    return lista;
}

function classificaMisterStanza(stanza, utentiSnapshot) {
    const { membri, righe } = squadreMembriStanza(stanza, utentiSnapshot);
    const perMister = {};
    Object.keys(membri).forEach(uid => {
        perMister[uid] = { uid, username: membri[uid], punti: 0, squadre: 0, migliore: null };
    });
    righe.forEach(r => {
        if (r.giornata < stanza.giornataInizio || r.giornata > stanza.giornataFine) return;
        if (r.punteggio === null) return;
        const m = perMister[r.uid];
        if (!m) return;
        m.username = r.username;
        m.punti += r.punteggio;
        m.squadre += 1;
        if (m.migliore === null || r.punteggio > m.migliore) m.migliore = r.punteggio;
    });
    const lista = Object.values(perMister);
    // Come la Classifica Mister generale: a parita' di punti viene prima
    // chi ha schierato meno squadre, poi migliore singola, poi alfabetico.
    lista.sort((a, b) => {
        if (b.punti !== a.punti) return b.punti - a.punti;
        if (a.squadre !== b.squadre) return a.squadre - b.squadre;
        const ma = a.migliore === null ? -Infinity : a.migliore;
        const mb = b.migliore === null ? -Infinity : b.migliore;
        if (mb !== ma) return mb - ma;
        return a.username.localeCompare(b.username);
    });
    lista.forEach((r, i) => { r.rank = i + 1; });
    return lista;
}

// Numero massimo di partecipanti scelto alla creazione (2-50).
// Stanze create prima di questa funzione: nessun limite.
function maxPartecipantiStanza(stanza) {
    const max = Math.floor(Number(stanza && stanza.maxPartecipanti));
    return (Number.isFinite(max) && max >= 2) ? max : null;
}

function numeroPartecipantiStanza(stanza) {
    // Stesso conteggio delle missioni: unione membri + membriUids.
    return numeroMembriStanza(stanza);
}

function stanzaAlCompleto(stanza) {
    const max = maxPartecipantiStanza(stanza);
    return max !== null && numeroPartecipantiStanza(stanza) >= max;
}

function testoPartecipantiStanza(stanza) {
    const n = numeroPartecipantiStanza(stanza);
    const max = maxPartecipantiStanza(stanza);
    if (max !== null) return n + "/" + max + " partecipanti";
    return n + (n === 1 ? " partecipante" : " partecipanti");
}

// Terza classifica: cumulativa "migliore squadra". Per ogni mister e
// per ogni giornata del periodo conta SOLO la sua squadra migliore di
// quella giornata; i punti delle giornate si sommano nel periodo.
function classificaMisterMiglioreStanza(stanza, utentiSnapshot) {
    const { membri, righe } = squadreMembriStanza(stanza, utentiSnapshot);
    const perMister = {};
    Object.keys(membri).forEach(uid => {
        perMister[uid] = { uid, username: membri[uid], punti: 0, giornate: 0, migliore: null, miglioriPerGiornata: {} };
    });
    righe.forEach(r => {
        if (r.giornata < stanza.giornataInizio || r.giornata > stanza.giornataFine) return;
        if (r.punteggio === null) return;
        const m = perMister[r.uid];
        if (!m) return;
        m.username = r.username;
        const attuale = m.miglioriPerGiornata[r.giornata];
        if (attuale === undefined || r.punteggio > attuale) {
            m.miglioriPerGiornata[r.giornata] = r.punteggio;
        }
    });
    const lista = Object.values(perMister).map(m => {
        const valori = Object.values(m.miglioriPerGiornata);
        return {
            uid: m.uid,
            username: m.username,
            punti: valori.reduce((tot, v) => tot + v, 0),
            giornate: valori.length,
            migliore: valori.length ? Math.max.apply(null, valori) : null
        };
    });
    // A parita' di punti: meno giornate conteggiate, poi migliore
    // singola, poi alfabetico (coerente con la Classifica Mister).
    lista.sort((a, b) => {
        if (b.punti !== a.punti) return b.punti - a.punti;
        if (a.giornate !== b.giornate) return a.giornate - b.giornate;
        const ma = a.migliore === null ? -Infinity : a.migliore;
        const mb = b.migliore === null ? -Infinity : b.migliore;
        if (mb !== ma) return mb - ma;
        return a.username.localeCompare(b.username);
    });
    lista.forEach((r, i) => { r.rank = i + 1; });
    return lista;
}

function formattaPuntiStanze(n) {
    return (Math.round(n * 10) / 10).toString().replace(".", ",");
}

async function apriSchermataStanze() {
    nascondiTutteLeSchermate();
    setActiveFooterNav("nav-footer-stanze");
    const screen = document.getElementById("stanze-screen");
    if (screen) { screen.style.display = "block"; screen.scrollTop = 0; }
    tornaElencoStanze();
    const container = document.getElementById("stanze-list-container");
    if (container) container.innerHTML = '<div class="stanze-empty">Caricamento stanze…</div>';
    try {
        await assicuraSnapshotUtentiStanze();
        await caricaMieStanze();
        renderElencoStanze();
    } catch (e) {
        if (container) container.innerHTML = '<div class="stanze-empty">Impossibile caricare le stanze. Controlla la connessione e riprova.</div>';
    }
}

function renderElencoStanze() {
    const container = document.getElementById("stanze-list-container");
    if (!container) return;
    if (!mieStanze.length) {
        container.innerHTML = '<div class="stanze-empty"><i class="fa-solid fa-users" style="font-size:28px; display:block; margin-bottom:10px;"></i>' +
            'Non sei ancora in nessuna stanza.<br>Creane una e invita i tuoi amici, oppure entra in una stanza a cui sei stato invitato.</div>';
        return;
    }
    container.innerHTML = mieStanze.map(stanza => {
        const mister = classificaMisterStanza(stanza);
        const mia = mister.find(m => currentUser && m.uid === currentUser.uid);
        const posHtml = (mia && mia.squadre > 0)
            ? '<span class="stanza-card-pos">Sei ' + mia.rank + '° · ' + formattaPuntiStanze(mia.punti) + ' pt</span>'
            : '<span class="stanza-card-pos">In attesa dei primi voti</span>';
        return '<button type="button" class="stanza-card" onclick="apriDettaglioStanza(\'' + stanza.id + '\')">' +
            '<div class="stanza-card-nome"><i class="fa-solid fa-users"></i> ' + escapeHtmlStanze(stanza.nome) + '</div>' +
            '<div class="stanza-card-meta">Giornate ' + stanza.giornataInizio + '–' + stanza.giornataFine +
            ' · ' + testoPartecipantiStanza(stanza) + '</div>' +
            posHtml + '</button>';
    }).join("");
}

function mostraFormCreaStanza() {
    nascondiFormStanze();
    const form = document.getElementById("stanze-create-form");
    if (form) form.style.display = "block";
    aggiornaNotaDurataStanza();
    const sel = document.getElementById("stanza-durata-select");
    if (sel) { sel.onchange = aggiornaNotaDurataStanza; sel.oninput = aggiornaNotaDurataStanza; }
    const input = document.getElementById("stanza-nome-input");
    if (input) input.focus();
}

function mostraFormEntraStanza() {
    nascondiFormStanze();
    const form = document.getElementById("stanze-join-form");
    if (form) form.style.display = "block";
    const input = document.getElementById("stanza-codice-input");
    if (input) input.focus();
}

function nascondiFormStanze() {
    ["stanze-create-form", "stanze-join-form"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });
}

function aggiornaNotaDurataStanza() {
    const sel = document.getElementById("stanza-durata-select");
    const nota = document.getElementById("stanza-durata-note");
    if (!sel || !nota) return;
    const maxDurata = Math.max(1, 38 - ACTIVE_MATCHDAY + 1);
    sel.max = maxDurata;
    let durata = Math.floor(Number(sel.value)) || 1;
    durata = Math.max(1, Math.min(maxDurata, durata));
    const fine = ACTIVE_MATCHDAY + durata - 1;
    nota.textContent = "Da giornata " + ACTIVE_MATCHDAY + " a giornata " + fine +
        " (" + durata + (durata === 1 ? " giornata" : " giornate") +
        "). Puoi scegliere da 1 a " + maxDurata + ", fino a fine campionato. " +
        "Tutte le squadre che crei in questo periodo contano nella stanza e nella classifica generale.";
}

function generaCodiceStanza() {
    const caratteri = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let codice = "";
    for (let i = 0; i < 6; i++) {
        codice += caratteri[Math.floor(Math.random() * caratteri.length)];
    }
    return codice;
}

async function creaStanza() {
    if (!currentUser) return;
    const nome = (document.getElementById("stanza-nome-input").value || "").trim();
    if (!nome) {
        mostraNotifica("Nome mancante", "Dai un nome alla stanza, es. <strong>Amici del bar</strong>.", "warning");
        return;
    }
    if (nomeNonConsentito(nome)) { avvisaNomeNonConsentito(); return; }
    const maxDurata = Math.max(1, 38 - ACTIVE_MATCHDAY + 1);
    const durata = Math.max(1, Math.min(maxDurata, Math.floor(Number(document.getElementById("stanza-durata-select").value)) || 1));
    const maxPartecipanti = Math.max(2, Math.min(50,
        Math.floor(Number(document.getElementById("stanza-max-partecipanti-input").value)) || 10));
    const btn = document.getElementById("stanza-create-confirm");
    if (btn) btn.disabled = true;
    try {
        let codice = generaCodiceStanza();
        for (let tentativo = 0; tentativo < 8; tentativo++) {
            const esistente = await db.collection("stanze").where("codice", "==", codice).get();
            if (esistente.empty) break;
            codice = generaCodiceStanza();
        }
        const username = usernameCorrenteStanze();
        const stanza = {
            nome: nome,
            codice: codice,
            creatoreUid: currentUser.uid,
            creatoreUsername: username,
            giornataInizio: ACTIVE_MATCHDAY,
            giornataFine: Math.min(38, ACTIVE_MATCHDAY + durata - 1),
            maxPartecipanti: maxPartecipanti,
            membri: [{ uid: currentUser.uid, username: username }],
            membriUids: [currentUser.uid],
            creataIl: Date.now()
        };
        const ref = await db.collection("stanze").add(stanza);
        stanza.id = ref.id;
        mieStanze.unshift(stanza);
        nascondiFormStanze();
        document.getElementById("stanza-nome-input").value = "";
        renderElencoStanze();
        aggiornaBoxStanzeHome();
        const linkInvito = linkInvitoStanza(codice);
        mostraNotifica("Stanza creata!",
            "La stanza <strong>" + escapeHtmlStanze(nome) + "</strong> è pronta.<br>" +
            "Codice: <strong style=\"font-size:20px; letter-spacing:3px;\">" + codice + "</strong><br>" +
            "Link di invito da mandare ai tuoi amici:<br><strong style=\"word-break:break-all;\">" + escapeHtmlStanze(linkInvito) + "</strong><br>" +
            "Partecipanti massimi: <strong>" + maxPartecipanti + "</strong>.<br>" +
            "Codice e link li ritrovi sempre <strong>dentro la stanza</strong>, visibili solo a te che l\'hai creata: gli ospiti non li vedono.",
            "success");
        apriDettaglioStanza(ref.id);
    } catch (e) {
        mostraNotifica("Errore", "Impossibile creare la stanza: " + escapeHtmlStanze(e.message), "error");
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function entraInStanza() {
    const codice = (document.getElementById("stanza-codice-input").value || "").trim().toUpperCase();
    if (!codice) {
        mostraNotifica("Codice mancante", "Inserisci il codice invito che ti hanno dato.", "warning");
        return;
    }
    const btn = document.getElementById("stanza-join-confirm");
    if (btn) btn.disabled = true;
    try { await entraInStanzaConCodice(codice, false); }
    finally { if (btn) btn.disabled = false; }
}

async function entraInStanzaConCodice(codice, daLink) {
    if (!currentUser) return;
    codice = String(codice || "").trim().toUpperCase();
    if (!codice) return;
    try {
        const snap = await db.collection("stanze").where("codice", "==", codice).get();
        if (snap.empty) {
            mostraNotifica("Codice non trovato",
                "Nessuna stanza con codice <strong>" + escapeHtmlStanze(codice) + "</strong>. Controlla di averlo scritto bene.", "error");
            return false;
        }
        const doc = snap.docs[0];
        // Ingresso in transazione: controllo "stanza piena" e scrittura
        // devono essere atomici, altrimenti due persone che entrano
        // insieme per l'ultimo posto superano entrambe il massimo.
        // La transazione rilegge la stanza fresca a ogni tentativo.
        const username = usernameCorrenteStanze();
        const stanzaRef = db.collection("stanze").doc(doc.id);
        let esito = null;
        await db.runTransaction(async (transaction) => {
            const fresco = await transaction.get(stanzaRef);
            if (!fresco.exists) { esito = { tipo: "inesistente" }; return; }
            const stanza = Object.assign({ id: fresco.id }, fresco.data());
            const giaDentro = utenteMembroStanza(stanza, currentUser.uid);
            if (!giaDentro && stanzaAlCompleto(stanza)) {
                esito = { tipo: "completa", stanza: stanza };
                return;
            }
            // Completa anche l'elenco mancante se l'utente risultava
            // solo in membri o solo in membriUids (dati vecchi/parziali).
            const membri = Array.isArray(stanza.membri) ? stanza.membri.slice() : [];
            const membriUids = Array.isArray(stanza.membriUids) ? stanza.membriUids.slice() : [];
            let cambiato = false;
            if (!membri.some(m => m && m.uid === currentUser.uid)) {
                membri.push({ uid: currentUser.uid, username: username });
                cambiato = true;
            }
            if (!membriUids.includes(currentUser.uid)) {
                membriUids.push(currentUser.uid);
                cambiato = true;
            }
            if (cambiato) transaction.update(stanzaRef, { membri: membri, membriUids: membriUids });
            stanza.membri = membri;
            stanza.membriUids = membriUids;
            esito = { tipo: giaDentro ? "gia-dentro" : "entrato", stanza: stanza };
        });
        if (!esito || esito.tipo === "inesistente") {
            mostraNotifica("Codice non trovato",
                "Nessuna stanza con codice <strong>" + escapeHtmlStanze(codice) + "</strong>. Controlla di averlo scritto bene.", "error");
            return false;
        }
        const stanza = esito.stanza;
        if (esito.tipo === "completa") {
            mostraNotifica("Stanza al completo",
                "La stanza <strong>" + escapeHtmlStanze(stanza.nome) + "</strong> ha già raggiunto il numero massimo di partecipanti (" +
                testoPartecipantiStanza(stanza) + ") e non accetta nuovi ingressi.", "warning");
            return false;
        }
        const giaDentro = esito.tipo === "gia-dentro";
        const indiceMia = mieStanze.findIndex(s => s.id === stanza.id);
        if (indiceMia >= 0) mieStanze[indiceMia] = stanza;
        else mieStanze.unshift(stanza);
        nascondiFormStanze();
        document.getElementById("stanza-codice-input").value = "";
        renderElencoStanze();
        aggiornaBoxStanzeHome();
        mostraNotifica(giaDentro ? "Sei già dentro" : "Benvenuto nella stanza!",
            "Stanza <strong>" + escapeHtmlStanze(stanza.nome) + "</strong>, giornate " +
            stanza.giornataInizio + "–" + stanza.giornataFine + "." +
            (daLink ? " Ora scegli il nome della squadra e fai il Draft: varra' per la classifica generale e per la stanza." : ""), "success");
        if (daLink) {
            // Da invito: dritto al Draft in Home, con scelta del nome squadra.
            tornaAllaHome();
            setTimeout(() => {
                const box = document.getElementById("new-team-creation-area");
                const input = document.getElementById("new-team-name-input");
                if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
                if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
            }, 350);
        } else {
            apriDettaglioStanza(stanza.id);
        }
        return true;
    } catch (e) {
        mostraNotifica("Errore", "Impossibile entrare nella stanza: " + escapeHtmlStanze(e.message), "error");
        return false;
    }
}

function tornaElencoStanze() {
    stanzaCorrente = null;
    const lista = document.getElementById("stanze-list-view");
    const dettaglio = document.getElementById("stanze-detail-view");
    if (lista) lista.style.display = "block";
    if (dettaglio) dettaglio.style.display = "none";
}

async function apriDettaglioStanza(stanzaId) {
    let stanza = mieStanze.find(s => s.id === stanzaId) || null;
    // Rilettura fresca a ogni apertura: senza, il dettaglio mostra i
    // partecipanti di quando l'elenco e' stato caricato, chi e' stato
    // rimosso riapre una stanza fantasma e una stanza cancellata
    // sembra ancora esistere. Se la lettura fallisce (offline) si
    // ripiega sulla copia in memoria, come prima.
    try {
        const doc = await db.collection("stanze").doc(stanzaId).get();
        if (!doc.exists) {
            mieStanze = mieStanze.filter(s => s.id !== stanzaId);
            tornaElencoStanze();
            renderElencoStanze();
            mostraNotifica("Stanza non disponibile",
                "Questa stanza non esiste più.", "warning");
            return;
        }
        stanza = Object.assign({ id: doc.id }, doc.data());
        const indice = mieStanze.findIndex(s => s.id === stanzaId);
        if (indice >= 0) mieStanze[indice] = stanza;
        else mieStanze.unshift(stanza);
        if (currentUser && !utenteMembroStanza(stanza, currentUser.uid)) {
            mieStanze = mieStanze.filter(s => s.id !== stanzaId);
            tornaElencoStanze();
            renderElencoStanze();
            mostraNotifica("Non sei più nella stanza",
                "Non fai più parte della stanza <strong>" + escapeHtmlStanze(stanza.nome || "") + "</strong>.", "warning");
            return;
        }
    } catch (e) {
        if (!stanza) return;
    }
    stanzaCorrente = stanza;
    const ultimaConVoti = getUltimaGiornataConVoti();
    giornataStanzaSelezionata = Math.max(stanza.giornataInizio,
        Math.min(stanza.giornataFine, ultimaConVoti));
    const lista = document.getElementById("stanze-list-view");
    const dettaglio = document.getElementById("stanze-detail-view");
    if (lista) lista.style.display = "none";
    if (dettaglio) dettaglio.style.display = "block";
    const screen = document.getElementById("stanze-screen");
    if (screen) screen.scrollTop = 0;
    try { await assicuraSnapshotUtentiStanze(); } catch (e) {}
    renderDettaglioStanza();
}

function linkInvitoStanza(codice) {
    // [104] Dominio definitivo: niente piu' base provvisoria Vercel
    // ne' token _vercel_share nei nuovi link di invito.
    return "https://1di5.it?stanza=" + encodeURIComponent(codice);
}


// Codice stanza arrivato da link (?stanza=CODICE): salvato subito e
// tolto dall'URL, cosi' sopravvive al login e non rientra a ogni ricarica.
// [104] Compatibile anche con i vecchi link
// (?_vercel_share=...&stanza=CODICE): URLSearchParams legge "stanza"
// in entrambi i formati e _vercel_share viene semplicemente ignorato
// (lasciato nell'URL, come prima, per non rompere le ricariche sul
// vecchio sito di prova).
(function catturaCodiceStanzaDaUrl() {
    try {
        const codice = new URLSearchParams(location.search).get("stanza");
        if (codice) {
            sessionStorage.setItem("1di5_stanza_invito", codice.trim().toUpperCase());
            sessionStorage.setItem("1di5_tour_rimandato_invito", "1");
            const url = new URL(location.href);
            url.searchParams.delete("stanza");
            history.replaceState(null, "", url.pathname + url.search + url.hash);
        }
    } catch (e) {}
})();

let invitoStanzaInGestione = false;
let invitoStanzaCorrente = null;

// [106] Se l'utente arriva da un link invito ma su questo
// dominio/browser non ha una sessione attiva (es. app installata
// dal vecchio indirizzo, link aperto in Safari: storage separati),
// la schermata di accesso spiega che l'invito e' in attesa e
// comparira' subito dopo il login, invece di sembrare perso.
function mostraAvvisoInvitoInAttesa() {
    let codice = null;
    try { codice = sessionStorage.getItem("1di5_stanza_invito"); } catch (e) {}
    const tabs = document.getElementById("auth-tabs-header");
    let avviso = document.getElementById("auth-invito-avviso");
    if (!codice) { if (avviso) avviso.remove(); return; }
    if (!tabs) return;
    if (!avviso) {
        avviso = document.createElement("div");
        avviso.id = "auth-invito-avviso";
        avviso.style.cssText = "margin:0 0 14px;padding:12px 14px;border-radius:12px;" +
            "background:rgba(59,130,246,.16);border:1px solid rgba(96,165,250,.55);" +
            "color:#dbeafe;font-size:14px;line-height:1.45;text-align:center;";
        tabs.parentNode.insertBefore(avviso, tabs);
    }
    avviso.innerHTML = "🎟️ Hai un <strong>invito a una stanza</strong> in attesa.<br>" +
        "Accedi o registrati: subito dopo ti mostro l'invito e decidi tu se entrare.";
}

// Invito da link: NIENTE ingresso automatico. L'utente atterra in Home,
// vede chi lo ha invitato e decide lui con la modale. Il codice viene
// tolto da sessionStorage subito: se chiude senza decidere, vale come
// "Non ora" e l'invito non ricompare a ogni ricarica.
async function gestisciInvitoStanzaPendente() {
    if (!currentUser || invitoStanzaInGestione) return;
    let codice = null;
    try { codice = sessionStorage.getItem("1di5_stanza_invito"); } catch (e) {}
    if (!codice) return;
    invitoStanzaInGestione = true;
    try { sessionStorage.removeItem("1di5_stanza_invito"); } catch (e) {}
    try {
        const snap = await db.collection("stanze").where("codice", "==", codice).get();
        if (snap.empty) {
            mostraNotifica("Invito non valido",
                "Nessuna stanza con codice <strong>" + escapeHtmlStanze(codice) +
                "</strong>. Chiedi a chi ti ha invitato di rimandarti il link.", "error");
            if (typeof verificaOnboardingEInstalla === "function") verificaOnboardingEInstalla();
            return;
        }
        const doc = snap.docs[0];
        const stanza = Object.assign({ id: doc.id }, doc.data());
        const giaDentro = utenteMembroStanza(stanza, currentUser.uid);
        if (giaDentro) {
            mostraNotifica("Sei già dentro",
                "Fai già parte della stanza <strong>" + escapeHtmlStanze(stanza.nome) +
                "</strong>: la trovi in Stanze e nel box in fondo alla Home.", "success");
            if (typeof verificaOnboardingEInstalla === "function") verificaOnboardingEInstalla();
            return; // resta in Home
        }
        if (stanzaAlCompleto(stanza)) {
            mostraNotifica("Stanza al completo",
                "La stanza <strong>" + escapeHtmlStanze(stanza.nome) + "</strong> ha già raggiunto il numero massimo di partecipanti (" +
                testoPartecipantiStanza(stanza) + ") e non accetta nuovi ingressi.", "warning");
            if (typeof verificaOnboardingEInstalla === "function") verificaOnboardingEInstalla();
            return;
        }
        invitoStanzaCorrente = stanza;
        // Priorita' nella coda modali: dopo la modale voti/podio (risultato
        // di giornata), prima di missioni/completate. Il tour aspetta la coda.
        if (tipoModaleInCorso !== "invito-stanza" && !codaModali.some(m => m.tipo === "invito-stanza")) {
            const posVoti = codaModali.findIndex(m => m.tipo === "voti");
            const voce = { tipo: "invito-stanza", mostraFn: mostraModaleInvitoStanza };
            if (posVoti >= 0) codaModali.splice(posVoti + 1, 0, voce);
            else codaModali.unshift(voce);
            processaCodaModali();
        }
    } catch (e) {
        mostraNotifica("Errore", "Impossibile verificare l'invito: " + escapeHtmlStanze(e.message), "error");
    } finally {
        invitoStanzaInGestione = false;
    }
}

function mostraModaleInvitoStanza() {
    const stanza = invitoStanzaCorrente;
    const modal = document.getElementById("stanza-invite-modal");
    const text = document.getElementById("stanza-invite-text");
    if (!stanza || !modal || !text) { rilasciaCodaModali(); return; }
    text.innerHTML = "Sei stato invitato nella stanza <strong>" + escapeHtmlStanze(stanza.nome) + "</strong>" +
        (stanza.creatoreUsername ? ", creata da <strong>" + escapeHtmlStanze(stanza.creatoreUsername) + "</strong>" : "") +
        ".<br>Giornate " + stanza.giornataInizio + "\u2013" + stanza.giornataFine +
        " \u00b7 " + testoPartecipantiStanza(stanza) +
        ".<br>Le squadre che crei dalla Home conteranno anche in questa stanza.";
    modal.style.display = "flex";
}

function chiudiModaleInvitoStanza() {
    const modal = document.getElementById("stanza-invite-modal");
    if (modal) modal.style.display = "none";
}

async function accettaInvitoStanza() {
    const stanza = invitoStanzaCorrente;
    invitoStanzaCorrente = null;
    chiudiModaleInvitoStanza();
    // Niente modale installazione in mezzo al percorso invito -> draft:
    // se era in coda, salta questa apertura, tornera' alla prossima.
    codaModali = codaModali.filter(m => m.tipo !== "installa-app");
    // [103] Anche la sequenza onboarding in coda salta il draft:
    // riparte dal passo corrente al prossimo ritorno in Home,
    // mai sopra il draft dell'invito.
    codaModali = codaModali.filter(m =>
        m.tipo !== "onboarding-benvenuto" && m.tipo !== "onboarding-tour");
    onboardingAccodato = false;
    try { sessionStorage.removeItem("1di5_tour_rimandato_invito"); } catch (e) {}
    // Anche le altre modali in coda (nuova missione, completata)
    // aspettano: si va dritti al Draft.
    sospendiModaliPerDraft = true;
    codaModaliInPausa = true;
    rilasciaCodaModali();
    if (stanza) {
        const entrato = await entraInStanzaConCodice(stanza.codice, true);
        if (!entrato) {
            // Es. stanza diventata al completo: niente draft, le modali
            // in coda possono tornare a comparire in Home.
            sospendiModaliPerDraft = false;
            codaModaliInPausa = false;
            processaCodaModali();
            if (typeof verificaOnboardingEInstalla === "function") verificaOnboardingEInstalla();
        }
    }
}

function rifiutaInvitoStanza() {
    invitoStanzaCorrente = null;
    chiudiModaleInvitoStanza();
    rilasciaCodaModali(); // resta in Home, non entra
    // Deciso sull'invito: ora puo' arrivare la sequenza onboarding
    // (benvenuto -> installazione -> tour) o la sola installazione.
    try { sessionStorage.removeItem("1di5_tour_rimandato_invito"); } catch (e) {}
    if (typeof verificaOnboardingEInstalla === "function") verificaOnboardingEInstalla();
}


function selezionaGiornataStanza(giornata) {
    giornataStanzaSelezionata = giornata;
    renderDettaglioStanza();
}

function renderDettaglioStanza() {
    const stanza = stanzaCorrente;
    if (!stanza) return;
    const header = document.getElementById("stanza-detail-header");
    if (header) {
        header.innerHTML =
            '<div class="stanza-detail-card">' +
            '<div class="stanza-card-nome"><i class="fa-solid fa-users"></i> ' + escapeHtmlStanze(stanza.nome) + '</div>' +
            '<div class="stanza-card-meta">Giornate ' + stanza.giornataInizio + '–' + stanza.giornataFine +
            ' · ' + testoPartecipantiStanza(stanza) + ' · creata da ' + escapeHtmlStanze(stanza.creatoreUsername || "") + '</div>' +
            '</div>';
    }
    // Invito (codice + link): SOLO il creatore lo vede dentro la
    // stanza. Gli ospiti non vedono codice, link ne' pulsanti invito.
    const boxInvito = document.getElementById("stanza-invito-creatore");
    if (boxInvito) {
        const sonoCreatoreInvito = currentUser && stanza.creatoreUid === currentUser.uid;
        if (!sonoCreatoreInvito || !stanza.codice) {
            boxInvito.innerHTML = "";
        } else {
            boxInvito.innerHTML =
                '<div class="stanza-invito-creatore-card">' +
                '<h3 class="stanza-rank-title" style="margin-top:0;"><i class="fa-solid fa-paper-plane"></i> Invita nella stanza</h3>' +
                '<p style="font-size:12px; color:var(--text-muted); margin:-4px 0 6px;">Codice e link sono visibili solo a te, creatore della stanza.</p>' +
                '<div class="stanza-invito-codice">' + escapeHtmlStanze(stanza.codice) + '</div>' +
                '<div class="stanza-invito-azioni">' +
                '<button type="button" class="stanze-btn-join" onclick="copiaCodiceStanzaCreatore()"><i class="fa-solid fa-copy"></i> Copia codice</button>' +
                '<button type="button" class="stanze-btn-create" onclick="invitaConLinkStanzaCreatore()"><i class="fa-solid fa-share-nodes"></i> Invita con link</button>' +
                '</div></div>';
        }
    }
    const pills = document.getElementById("stanza-giornata-pills");
    if (pills) {
        let html = "";
        for (let g = stanza.giornataInizio; g <= stanza.giornataFine; g++) {
            html += '<button type="button" class="stanza-pill' + (g === giornataStanzaSelezionata ? " active" : "") +
                '" onclick="selezionaGiornataStanza(' + g + ')">Giornata ' + g + '</button>';
        }
        pills.innerHTML = html;
    }
    const boxGiornata = document.getElementById("stanza-classifica-giornata");
    if (boxGiornata) {
        const lista = classificaGiornataStanza(stanza, giornataStanzaSelezionata);
        let html = '<h3 class="stanza-rank-title"><i class="fa-solid fa-ranking-star"></i> Classifica Giornata ' +
            giornataStanzaSelezionata + '</h3>';
        if (!lista.length) {
            html += '<div class="stanze-empty">Nessuna squadra dei partecipanti per questa giornata.</div>';
        } else {
            html += lista.map(r =>
                '<button type="button" class="stanza-rank-row stanza-rank-click" title="Vedi formazione" aria-label="Vedi formazione di ' + escapeHtmlStanze(r.nomeSquadra) + '" onclick="visualizzaSquadraGenerica(\'' + r.uid + '\', \'' + String(r.nomeSquadra).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;") + '\', ' + giornataStanzaSelezionata + ', \'stanza\')">' +
                '<div class="stanza-rank-pos">' + r.rank + '°</div>' +
                '<div class="stanza-rank-main"><div class="stanza-rank-nome">' + escapeHtmlStanze(r.nomeSquadra) + '</div>' +
                '<div class="stanza-rank-sub">' + escapeHtmlStanze(r.username) + ' · budget residuo ' + r.budgetResiduo + ' cr</div></div>' +
                '<div class="stanza-rank-pts">' + (r.punteggio === null ? "—" : formattaPuntiStanze(r.punteggio)) +
                '<small>' + (r.punteggio === null ? "in attesa di voti" : "punti") + '</small></div>' +
                '<div class="stanza-rank-eye"><i class="fa-solid fa-eye"></i></div></button>'
            ).join("");
        }
        boxGiornata.innerHTML = html;
    }
    const boxMister = document.getElementById("stanza-classifica-mister");
    if (boxMister) {
        const lista = classificaMisterStanza(stanza);
        const nGiornateStanza = stanza.giornataFine - stanza.giornataInizio + 1;
        let html = '<h3 class="stanza-rank-title"><i class="fa-solid fa-crown"></i> Classifica Mister della stanza (tutte le squadre)</h3>' +
            '<p style="font-size:12px; color:var(--text-muted); margin:-4px 0 10px;">Somma tutti i punti delle squadre di ogni allenatore per decretare il vincitore al termine delle giornate (' +
            nGiornateStanza + (nGiornateStanza === 1 ? ' giornata' : ' giornate') +
            '). A parità di punti vincerà l\'allenatore che ha schierato meno squadre.</p>';
        html += lista.map(m =>
            '<div class="stanza-rank-row' + (currentUser && m.uid === currentUser.uid ? " me" : "") + '">' +
            '<div class="stanza-rank-pos">' + m.rank + '°</div>' +
            '<div class="stanza-rank-main"><div class="stanza-rank-nome">' + escapeHtmlStanze(m.username) + '</div>' +
            '<div class="stanza-rank-sub">' + m.squadre + (m.squadre === 1 ? " squadra conteggiata" : " squadre conteggiate") +
            (m.migliore === null ? "" : " · migliore " + formattaPuntiStanze(m.migliore) + " pt") + '</div></div>' +
            '<div class="stanza-rank-pts">' + formattaPuntiStanze(m.punti) + '<small>punti</small></div></div>'
        ).join("");
        boxMister.innerHTML = html;
    }
    const boxMigliore = document.getElementById("stanza-classifica-migliore");
    if (boxMigliore) {
        const lista = classificaMisterMiglioreStanza(stanza);
        const nGiornateStanza = stanza.giornataFine - stanza.giornataInizio + 1;
        let html = '<h3 class="stanza-rank-title"><i class="fa-solid fa-star"></i> Classifica Mister \u2014 migliore squadra</h3>' +
            '<p style="font-size:12px; color:var(--text-muted); margin:-4px 0 10px;">Per ogni giornata conta solo la squadra migliore di ogni allenatore: i punti si sommano nel periodo (' +
            nGiornateStanza + (nGiornateStanza === 1 ? ' giornata' : ' giornate') +
            '). A parità di punti vincerà l\'allenatore con meno giornate conteggiate.</p>';
        html += lista.map(m =>
            '<div class="stanza-rank-row' + (currentUser && m.uid === currentUser.uid ? " me" : "") + '">' +
            '<div class="stanza-rank-pos">' + m.rank + '°</div>' +
            '<div class="stanza-rank-main"><div class="stanza-rank-nome">' + escapeHtmlStanze(m.username) + '</div>' +
            '<div class="stanza-rank-sub">' + m.giornate + (m.giornate === 1 ? " giornata conteggiata" : " giornate conteggiate") +
            (m.migliore === null ? "" : " · migliore " + formattaPuntiStanze(m.migliore) + " pt") + '</div></div>' +
            '<div class="stanza-rank-pts">' + formattaPuntiStanze(m.punti) + '<small>punti</small></div></div>'
        ).join("");
        boxMigliore.innerHTML = html;
    }
    // Gestione partecipanti: SOLO il creatore della stanza.
    const boxPartecipanti = document.getElementById("stanza-partecipanti");
    if (boxPartecipanti) {
        const sonoCreatore = currentUser && stanza.creatoreUid === currentUser.uid;
        if (!sonoCreatore) {
            boxPartecipanti.innerHTML = "";
        } else {
            // Elenco senza doppioni, compresi i membri presenti solo
            // in membriUids (stanze vecchie/dati parziali).
            const membri = [];
            const uidVisti = new Set();
            (Array.isArray(stanza.membri) ? stanza.membri : []).forEach(m => {
                if (m && m.uid && !uidVisti.has(m.uid)) { uidVisti.add(m.uid); membri.push(m); }
            });
            (Array.isArray(stanza.membriUids) ? stanza.membriUids : []).forEach(uid => {
                if (!uid || uidVisti.has(uid)) return;
                uidVisti.add(uid);
                const u = (allUsersSnapshotCache || []).find(x => x.userId === uid);
                membri.push({ uid: uid, username: (u && u.username) || "Utente" });
            });
            let html = '<h3 class="stanza-rank-title"><i class="fa-solid fa-users-gear"></i> Partecipanti</h3>' +
                '<p style="font-size:12px; color:var(--text-muted); margin:-4px 0 10px;">Sei il creatore di questa stanza: puoi rimuovere un partecipante o cancellare la stanza. Le squadre e la classifica generale restano.</p>';
            html += membri.map(m => {
                const isCreatore = m.uid === stanza.creatoreUid;
                return '<div class="stanza-rank-row">' +
                    '<div class="stanza-rank-main"><div class="stanza-rank-nome">' + escapeHtmlStanze(m.username || "Utente") +
                    (isCreatore ? ' <span style="color:#fde68a; font-size:11px;">(creatore)</span>' : '') + '</div></div>' +
                    (isCreatore ? '' :
                        '<button type="button" class="btn-action-danger" style="padding:9px 13px; font-size:12px; flex:none; min-height:44px;" onclick="rimuoviPartecipanteStanza(\'' + m.uid + '\')">' +
                        '<i class="fa-solid fa-user-minus"></i> Rimuovi</button>') +
                    '</div>';
            }).join("");
            // [107] Il creatore puo' anche cancellare la sua stanza.
            html += '<button type="button" class="btn-action-danger" style="width:100%; margin-top:14px; padding:12px; font-size:13px; min-height:48px;" onclick="cancellaStanzaCreatore()">' +
                '<i class="fa-solid fa-trash"></i> Cancella questa stanza</button>';
            boxPartecipanti.innerHTML = html;
        }
    }
}

// Copia/invito dal dettaglio: protette, solo il creatore.
function stanzaInvitoCreatoreProtetta() {
    const stanza = stanzaCorrente;
    if (!stanza || !currentUser || stanza.creatoreUid !== currentUser.uid || !stanza.codice) return null;
    return stanza;
}

async function copiaTestoStanze(testo) {
    try {
        await navigator.clipboard.writeText(testo);
        return true;
    } catch (e) {
        try {
            const ta = document.createElement("textarea");
            ta.value = testo;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(ta);
            return ok;
        } catch (e2) { return false; }
    }
}

async function copiaCodiceStanzaCreatore() {
    const stanza = stanzaInvitoCreatoreProtetta();
    if (!stanza) return;
    const ok = await copiaTestoStanze(stanza.codice);
    mostraNotifica(ok ? "Codice copiato" : "Codice stanza",
        ok ? "Codice <strong>" + escapeHtmlStanze(stanza.codice) + "</strong> copiato: mandalo a chi vuoi invitare."
           : "Il codice della stanza e' <strong>" + escapeHtmlStanze(stanza.codice) + "</strong>.",
        ok ? "success" : "warning");
}

async function invitaConLinkStanzaCreatore() {
    const stanza = stanzaInvitoCreatoreProtetta();
    if (!stanza) return;
    const link = linkInvitoStanza(stanza.codice);
    const testo = "Ti invito nella stanza \u00ab" + (stanza.nome || "") + "\u00bb su 1di5! " +
        "Apri il link, fai login e decidi se entrare: " + link;
    if (navigator.share) {
        try {
            await navigator.share({ title: "Invito stanza 1di5", text: testo, url: link });
            return;
        } catch (e) {
            if (e && e.name === "AbortError") return; // annullato dall'utente
        }
    }
    const ok = await copiaTestoStanze(testo);
    mostraNotifica(ok ? "Link copiato" : "Link di invito",
        ok ? "Link di invito copiato: incollalo dove vuoi per invitare i tuoi amici."
           : "Link di invito:<br><strong style=\"word-break:break-all;\">" + escapeHtmlStanze(link) + "</strong>",
        ok ? "success" : "warning");
}

async function rimuoviPartecipanteStanza(uid) {
    const stanza = stanzaCorrente;
    if (!stanza || !currentUser || stanza.creatoreUid !== currentUser.uid) return;
    if (uid === currentUser.uid) return; // il creatore non rimuove se stesso
    const membro = (stanza.membri || []).find(m => m.uid === uid);
    if (!membro && !(stanza.membriUids || []).includes(uid)) return;
    const nomeUtente = (membro && membro.username) || "questo utente";
    const ok = await mostraConferma("Rimuovere dalla stanza?",
        "Vuoi rimuovere <strong>" + escapeHtmlStanze(nomeUtente) + "</strong> dalla stanza <strong>" +
        escapeHtmlStanze(stanza.nome || "") + "</strong>?<br><br>Esce solo da questa stanza: " +
        "le sue squadre, il suo account e la classifica generale restano.",
        "warning", "Sì, rimuovi", "Annulla");
    if (!ok) return;
    try {
        // Rimozione in transazione sui dati freschi: partire dalla
        // copia a schermo butterebbe fuori anche chi e' entrato dopo
        // l'apertura del dettaglio (o farebbe rientrare chi e' stato
        // rimosso da un'altra schermata).
        const stanzaRef = db.collection("stanze").doc(stanza.id);
        let esito = null;
        await db.runTransaction(async (transaction) => {
            const fresco = await transaction.get(stanzaRef);
            if (!fresco.exists) { esito = { tipo: "inesistente" }; return; }
            const attuale = Object.assign({ id: fresco.id }, fresco.data());
            if (attuale.creatoreUid !== currentUser.uid) { esito = { tipo: "non-creatore", stanza: attuale }; return; }
            if (!utenteMembroStanza(attuale, uid)) { esito = { tipo: "gia-fuori", stanza: attuale }; return; }
            const nuoviMembri = (attuale.membri || []).filter(m => m && m.uid !== uid);
            const nuoviUids = (attuale.membriUids || []).filter(u => u !== uid);
            transaction.update(stanzaRef, { membri: nuoviMembri, membriUids: nuoviUids });
            attuale.membri = nuoviMembri;
            attuale.membriUids = nuoviUids;
            esito = { tipo: "rimosso", stanza: attuale };
        });
        if (!esito || esito.tipo === "inesistente") {
            mieStanze = mieStanze.filter(x => x.id !== stanza.id);
            tornaElencoStanze();
            renderElencoStanze();
            mostraNotifica("Stanza non disponibile", "Questa stanza non esiste più.", "warning");
            return;
        }
        // Allinea copia a schermo ed elenco alla stanza fresca.
        Object.assign(stanza, esito.stanza);
        const mia = mieStanze.find(x => x.id === stanza.id);
        if (mia && mia !== stanza) Object.assign(mia, esito.stanza);
        renderDettaglioStanza();
        if (esito.tipo !== "rimosso") {
            mostraNotifica("Partecipante già fuori",
                "<strong>" + escapeHtmlStanze(nomeUtente) + "</strong> non faceva già più parte della stanza.", "warning");
            return;
        }
        if (typeof aggiornaInterfacciaMissioniStanze === "function") aggiornaInterfacciaMissioniStanze();
        mostraNotifica("Partecipante rimosso", "<strong>" + escapeHtmlStanze(nomeUtente) +
            "</strong> non fa più parte della stanza <strong>" + escapeHtmlStanze(stanza.nome || "") + "</strong>.", "success");
    } catch (e) {
        mostraNotifica("Errore", "Rimozione non riuscita: " + escapeHtmlStanze(e.message), "error");
    }
}

// [107] Cancellazione stanza da parte del creatore: conferma forte,
// controllo creatore sui dati freschi in transazione, poi delete.
// Squadre, account e classifica generale dei partecipanti restano.
async function cancellaStanzaCreatore() {
    const stanza = stanzaCorrente;
    if (!stanza || !currentUser || stanza.creatoreUid !== currentUser.uid) return;
    const n = numeroPartecipantiStanza(stanza);
    const ok = await mostraConferma("Cancellare la stanza?",
        "Vuoi cancellare definitivamente la stanza <strong>" + escapeHtmlStanze(stanza.nome || "") +
        "</strong> (" + n + (n === 1 ? " partecipante" : " partecipanti") + ")?<br><br>" +
        "La stanza sparisce per tutti e <strong>non si può recuperare</strong>: codice e link di invito smettono di funzionare. " +
        "Le squadre, gli account e la classifica generale NON vengono cancellati.",
        "error", "Sì, cancella la stanza", "Annulla");
    if (!ok) return;
    try {
        const stanzaRef = db.collection("stanze").doc(stanza.id);
        let esito = null;
        await db.runTransaction(async (transaction) => {
            const fresco = await transaction.get(stanzaRef);
            if (!fresco.exists) { esito = "inesistente"; return; }
            if (fresco.data().creatoreUid !== currentUser.uid) { esito = "non-creatore"; return; }
            transaction.delete(stanzaRef);
            esito = "cancellata";
        });
        if (esito === "non-creatore") {
            mostraNotifica("Non consentito", "Solo il creatore può cancellare questa stanza.", "error");
            return;
        }
        mieStanze = mieStanze.filter(x => x.id !== stanza.id);
        stanzaCorrente = null;
        tornaElencoStanze();
        renderElencoStanze();
        if (typeof aggiornaBoxStanzeHome === "function") aggiornaBoxStanzeHome();
        if (typeof aggiornaInterfacciaMissioniStanze === "function") aggiornaInterfacciaMissioniStanze();
        mostraNotifica("Stanza cancellata", "La stanza <strong>" + escapeHtmlStanze(stanza.nome || "") +
            "</strong> è stata cancellata.", "success");
    } catch (e) {
        mostraNotifica("Errore", "Cancellazione non riuscita: " + escapeHtmlStanze(e.message), "error");
    }
}

async function aggiornaBoxStanzeHome() {
    const box = document.getElementById("home-stanze-box");
    const lista = document.getElementById("home-stanze-list");
    if (!box || !lista || !currentUser) return;
    try {
        await caricaMieStanze();
        if (!mieStanze.length) { box.style.display = "none"; aggiornaInterfacciaMissioniStanze(); return; }
        try { await assicuraSnapshotUtentiStanze(); } catch (e) {}
        aggiornaInterfacciaMissioniStanze();
        lista.innerHTML = mieStanze.slice(0, 3).map(stanza => {
            const mister = classificaMisterStanza(stanza);
            const mia = mister.find(m => m.uid === currentUser.uid);
            const pos = (mia && mia.squadre > 0) ? mia.rank + "° · " + formattaPuntiStanze(mia.punti) + " pt" : "—";
            return '<button type="button" class="home-stanza-row" onclick="apriStanzaDaHome(\'' + stanza.id + '\')">' +
                '<b>' + escapeHtmlStanze(stanza.nome) + '</b><span>' + pos + '</span></button>';
        }).join("");
        box.style.display = "block";
    } catch (e) {
        box.style.display = "none";
    }
}

async function apriStanzaDaHome(stanzaId) {
    await apriSchermataStanze();
    apriDettaglioStanza(stanzaId);
}


// ============================================================
// [103] ONBOARDING NUOVO UTENTE + TOUR GUIDATO RIVISTO
// Problema: un nuovo utente registrato entrava senza nessuna
// modale e senza tour. Cause: il tour era segnato visto con una
// chiave localStorage globale (non per account: sullo stesso
// browser un secondo account non lo vedeva mai) e partiva fuori
// dalla coda modali, in concorrenza con installazione/missioni.
// Ora, solo per i nuovi account, una sequenza in coda modali,
// una alla volta: 1) benvenuto, 2) installazione app esistente
// (snooze 2 giorni invariato; saltata se gia' installata, su
// desktop o rimandata, senza bloccare la sequenza), 3) proposta
// tour guidato (avvia/salta). Stato visto per account su
// localStorage + Firestore (onboardingVisto / tourVisto).
// Invito stanza: la sequenza non va mai sopra il draft, aspetta
// la decisione sull'invito e il ritorno in Home.
// ============================================================
const STORAGE_KEY_TOUR_VISTO = "1di5_tour_visto"; // legacy globale
const ONBOARDING_GIORNI_NUOVO_ACCOUNT = 30;
const ONBOARDING_ORE_NUOVO_CON_SQUADRE = 48;

function chiaveOnboardingVisto(uid) {
    return "1di5_onboarding_visto_" + (uid || "anon");
}
function chiaveTourVisto(uid) {
    return "1di5_tour_visto_" + (uid || "anon");
}
function datiUtenteOnboarding(uid) {
    if (typeof ultimiDatiUtenteMissioni === "object" &&
        ultimiDatiUtenteMissioni && ultimiDatiUtenteMissioni.uid === uid) {
        return ultimiDatiUtenteMissioni;
    }
    return {};
}
function flagVistoAccount(uid, campo, chiave) {
    try { if (localStorage.getItem(chiave) === "1") return true; } catch (e) {}
    if (datiUtenteOnboarding(uid)[campo] === true) return true;
    if (Array.isArray(allUsersSnapshotCache)) {
        const mioDoc = allUsersSnapshotCache.find(u => u.userId === uid);
        if (mioDoc && mioDoc[campo] === true) return true;
    }
    return false;
}
function onboardingGiaVisto(uid) {
    return flagVistoAccount(uid, "onboardingVisto", chiaveOnboardingVisto(uid));
}
function tourGiaVisto(uid) {
    return flagVistoAccount(uid, "tourVisto", chiaveTourVisto(uid));
}
function segnaFlagVistoAccount(campo, chiave) {
    if (!currentUser) return;
    const uid = currentUser.uid;
    try { localStorage.setItem(chiave, "1"); } catch (e) {}
    const dati = datiUtenteOnboarding(uid);
    if (dati && dati.uid === uid) dati[campo] = true;
    if (Array.isArray(allUsersSnapshotCache)) {
        const mioDoc = allUsersSnapshotCache.find(u => u.userId === uid);
        if (mioDoc) mioDoc[campo] = true;
    }
    if (typeof db !== "undefined") {
        const aggiornamento = {};
        aggiornamento[campo] = true;
        aggiornamento[campo + "Il"] = new Date();
        db.collection("utenti").doc(uid).update(aggiornamento).catch(() => {});
    }
}
function segnaOnboardingVisto() {
    segnaFlagVistoAccount("onboardingVisto", chiaveOnboardingVisto(
        currentUser ? currentUser.uid : null));
}
function segnaTourVisto() {
    // Chiave per account + legacy globale (compatibilita'), Firestore.
    try { localStorage.setItem(STORAGE_KEY_TOUR_VISTO, "1"); } catch (e) {}
    segnaFlagVistoAccount("tourVisto", chiaveTourVisto(
        currentUser ? currentUser.uid : null));
}

// Chi e' "nuovo"? Solo la prima volta per account, mai benvenuto
// retroattivo in massa agli esistenti senza flag:
// - flag onboarding visto: mai piu'.
// - account creato da piu' di 30 giorni (creatoIl o creationTime
//   auth): esistente, flag segnato in silenzio.
// - squadre gia' presenti e account non freschissimo (oltre 48
//   ore) o senza data di creazione: esistente (ha gia' giocato),
//   flag in silenzio. Le 48 ore coprono chi si registra da un
//   invito stanza, fa subito il draft e torna in Home: la
//   sequenza gli arriva dopo, come le altre modali.
// - altrimenti nuovo: account recente senza squadre (anche se
//   rientra giorni dopo la registrazione), account freschissimo
//   con squadre da invito, oppure nessuna data e nessuna squadra.
function valutaOnboardingNuovoUtente(opzioni) {
    const o = opzioni || {};
    if (o.flagVisto) return { mostra: false, motivo: "gia-visto", segnaSilenzioso: false };
    const adesso = o.adesso instanceof Date ? o.adesso : new Date();
    const creato = dataIscrizioneAccount(o.creatoIl) ||
        dataIscrizioneAccount(o.creationTime);
    const etaMs = creato ? Math.max(0, adesso.getTime() - creato.getTime()) : null;
    const numSquadre = Number(o.numSquadre) || 0;
    if (etaMs !== null &&
        etaMs > ONBOARDING_GIORNI_NUOVO_ACCOUNT * 24 * 60 * 60 * 1000) {
        return { mostra: false, motivo: "account-vecchio", segnaSilenzioso: true };
    }
    if (numSquadre > 0 &&
        (etaMs === null ||
         etaMs > ONBOARDING_ORE_NUOVO_CON_SQUADRE * 60 * 60 * 1000)) {
        return { mostra: false, motivo: "ha-gia-squadre", segnaSilenzioso: true };
    }
    return { mostra: true, motivo: "nuovo", segnaSilenzioso: false };
}

function invitoStanzaBloccaOnboarding() {
    if (sospendiModaliPerDraft) return true;
    if (typeof invitoStanzaInGestione !== "undefined" && invitoStanzaInGestione) return true;
    if (typeof invitoStanzaCorrente !== "undefined" && invitoStanzaCorrente) return true;
    if (tipoModaleInCorso === "invito-stanza") return true;
    if (codaModali.some(m => m.tipo === "invito-stanza")) return true;
    try { if (sessionStorage.getItem("1di5_stanza_invito")) return true; } catch (e) {}
    return false;
}

function verificaOnboardingNuovoUtente() {
    if (!currentUser || tourAttivo || tourInAvvio) return false;
    const uid = currentUser.uid;
    if (onboardingUidCorrente !== uid) {
        onboardingUidCorrente = uid;
        onboardingPassoCorrente = null;
        onboardingAccodato = false;
        onboardingCompletatoSessione = false;
    }
    if (onboardingCompletatoSessione || onboardingAccodato) return false;
    if (codaModaliInPausa) return false; // es. appena tornato dal draft invito
    if (invitoStanzaBloccaOnboarding()) return false;
    // Lettura Firestore fallita: non decidere alla cieca (rischio
    // benvenuto retroattivo), riprova alla prossima Home.
    if (!datiUtenteCloudCaricati) return false;
    const dati = datiUtenteOnboarding(uid);
    if (!dati || dati.uid !== uid) return false;
    const numSquadre = Array.isArray(userSquadre) ? userSquadre.length :
        (Array.isArray(dati.squadre) ? dati.squadre.length : 0);
    const esito = valutaOnboardingNuovoUtente({
        flagVisto: onboardingGiaVisto(uid),
        creatoIl: dati.creatoIl,
        creationTime: currentUser.metadata &&
            currentUser.metadata.creationTime,
        numSquadre
    });
    if (esito.segnaSilenzioso) {
        segnaOnboardingVisto();
        onboardingCompletatoSessione = true;
        return false;
    }
    if (!esito.mostra) {
        onboardingCompletatoSessione = true;
        return false;
    }
    if (!onboardingPassoCorrente) onboardingPassoCorrente = "benvenuto";
    accodaPassoOnboarding();
    return true;
}

// Dopo la decisione sull'invito stanza: prima l'onboarding (che
// contiene il passo installazione), altrimenti la sola modale
// installazione come prima.
function verificaOnboardingEInstalla() {
    const accodato = verificaOnboardingNuovoUtente();
    if (!accodato && typeof verificaModaleInstallaApp === "function") {
        verificaModaleInstallaApp();
    }
    return accodato;
}

function accodaPassoOnboarding() {
    let voce = null;
    if (onboardingPassoCorrente === "benvenuto") {
        voce = { tipo: "onboarding-benvenuto", mostraFn: mostraModaleBenvenutoOnboarding };
    } else if (onboardingPassoCorrente === "installa") {
        voce = { tipo: "installa-app", mostraFn: mostraModaleInstallaApp };
        modaleInstallaAccodata = true;
    } else if (onboardingPassoCorrente === "tour") {
        voce = { tipo: "onboarding-tour", mostraFn: mostraModaleTourOnboarding };
    }
    if (!voce) return;
    onboardingAccodato = true;
    if (tipoModaleInCorso === voce.tipo ||
        codaModali.some(m => m.tipo === voce.tipo)) return;
    // Davanti alle altre modali di apertura (voti, missioni...),
    // ma mai davanti a un invito stanza in coda.
    let pos = 0;
    codaModali.forEach((m, i) => {
        if (m.tipo === "invito-stanza") pos = i + 1;
    });
    codaModali.splice(pos, 0, voce);
    processaCodaModali();
}

function nomeMisterOnboarding() {
    const nome = getRealUsername(
        datiUtenteOnboarding(currentUser ? currentUser.uid : null),
        currentUser);
    return (!nome || nome === "Utente") ? "Mister" : nome;
}

function mostraModaleBenvenutoOnboarding() {
    const modal = document.getElementById("onboarding-benvenuto-modal");
    const title = document.getElementById("onboarding-benvenuto-title");
    const text = document.getElementById("onboarding-benvenuto-text");
    if (!modal || !title || !text) {
        onboardingPassoCorrente = "tour";
        accodaPassoOnboarding();
        rilasciaCodaModali();
        return;
    }
    const nome = nomeMisterOnboarding();
    title.textContent = nome === "Mister"
        ? "Benvenuto Mister"
        : "Benvenuto Mister " + nome;
    text.textContent = "Grazie per giocare a 1di5, il gioco basato sul " +
        "draft del fantacalcio dove puoi creare squadre sempre più " +
        "forti e competere con tutti gli altri Mister.";
    modal.style.display = "flex";
}

function onboardingInstallaDaMostrare() {
    return typeof appGiaInstallata === "function" &&
        !appGiaInstallata() && !installaRimandata() &&
        !!tipoPropostaInstallazione();
}

function continuaOnboardingBenvenuto() {
    const modal = document.getElementById("onboarding-benvenuto-modal");
    if (modal) modal.style.display = "none";
    // Passo 2: installazione esistente, solo se proponibile ora
    // (gia' installata/desktop/rimandata: si salta senza bloccare).
    onboardingPassoCorrente = onboardingInstallaDaMostrare()
        ? "installa" : "tour";
    accodaPassoOnboarding();
    rilasciaCodaModali();
}

// Chiusa (in qualunque modo) la modale installazione del passo 2:
// si passa alla proposta tour, in testa alla coda.
function avanzaOnboardingDopoInstalla() {
    if (onboardingPassoCorrente !== "installa") return;
    onboardingPassoCorrente = "tour";
    accodaPassoOnboarding();
}

function mostraModaleTourOnboarding() {
    const modal = document.getElementById("onboarding-tour-modal");
    if (!modal) {
        segnaOnboardingVisto();
        onboardingPassoCorrente = null;
        onboardingAccodato = false;
        onboardingCompletatoSessione = true;
        rilasciaCodaModali();
        return;
    }
    modal.style.display = "flex";
}

function chiudiSequenzaOnboarding() {
    segnaOnboardingVisto();
    onboardingPassoCorrente = null;
    onboardingAccodato = false;
    onboardingCompletatoSessione = true;
}

function saltaTourOnboarding() {
    const modal = document.getElementById("onboarding-tour-modal");
    if (modal) modal.style.display = "none";
    chiudiSequenzaOnboarding();
    segnaTourVisto();
    rilasciaCodaModali();
}

function avviaTourDaOnboarding() {
    const modal = document.getElementById("onboarding-tour-modal");
    if (modal) modal.style.display = "none";
    chiudiSequenzaOnboarding();
    // Il tour parte subito: le modali in coda dietro la sequenza
    // aspettano la fine del tour (coda in pausa in avviaTourGuidato).
    modaleInCorso = false;
    tipoModaleInCorso = null;
    avviaTourGuidato(true);
}

// TOUR GUIDATO: 12 passi. Passi draft in Allenati (niente gettoni
// consumati, niente squadre salvate, draftTentati non incrementato),
// poi Classifiche (voce + pagina, senza segnare i voti visti),
// Statistiche, Missioni, Stanze, Allenati e chiusura in Home.
const TAPPE_TOUR = [
    { schermata: "home", sel: "#new-team-creation-area", selFallback: ".hero-draft-card", titolo: "Dai un nome alla tua squadra", testo: "Dai un nome alla tua squadra e tocca INIZIA IL DRAFT. Ogni giornata di campionato hai 3 gettoni per schierare altrettante squadre, ma non ti preoccupare: i draft sono infiniti... fin quando non trovi la tua formazione ideale puoi rifarlo quante volte vuoi senza salvare." },
    { schermata: "allenati", sel: "#budget-card-row", titolo: "Il budget: 800 crediti", testo: "Hai 800 crediti per costruire la tua rosa da 24 giocatori. A fine giornata, a parità di punteggio tra squadre vince chi ha conservato più crediti residui: spendi bene, ma non buttare via i crediti." },
    { schermata: "allenati", sel: "#players", titolo: "Scegli 1 carta su 5", testo: "A ogni scelta ti vengono proposte 5 carte: tocca il giocatore che vuoi. Nome, squadra, ruolo, prossima partita e costo in crediti sono sulla carta." },
    { schermata: "allenati", sel: "#draft-side-skip", selFallback: ".skip-bar", titolo: "Le stelline skip", testo: "Ad ogni draft avrai 3 stelline a disposizione: se i 5 giocatori proposti non ti piacciono puoi sostituirli, ti costerà una stellina." },
    { schermata: "allenati", sel: "#btn-draft-reset", selFallback: "#draft-bottom-actions", titolo: "Reset del draft", testo: "Se la tua rosa non ti soddisfa puoi annullarla e rifarla a qualsiasi punto del draft. Salva solo la tua squadra ideale." },
    { schermata: "home", sel: "#nav-footer-classifica", titolo: "Classifiche", testo: "Clicca su Classifiche per vedere come sta andando la giornata." },
    { schermata: "classifica", sel: ".classifica-view-tabs", selFallback: ".classifica-header", titolo: "Le classifiche", testo: "Qui trovi le classifiche e il tuo posto in confronto agli altri Mister." },
    { schermata: "home", sel: "#nav-footer-statistiche", titolo: "Statistiche", testo: "Tutte le curiosità sul Mister: podi conquistati, punti e album delle missioni da completare." },
    { schermata: "home", sel: "#nav-footer-missioni", titolo: "Missioni da collezionare", testo: "Qui trovi gli obiettivi: completali per sbloccare carte Comuni, Rare, Epiche e Leggendarie." },
    { schermata: "home", sel: "#nav-footer-stanze", titolo: "Stanze con gli amici", testo: "Crea una stanza, manda il codice ai tuoi amici e sfidali in una classifica tutta vostra, in un mini campionato della durata che desideri." },
    { schermata: "home", sel: "#nav-footer-allenati", titolo: "Allenati", testo: "Qui puoi affinare le tue strategie per creare le squadre. Nessun credito consumato e draft aperti anche durante la giornata di campionato in corso." },
    { schermata: "home", sel: "#new-team-creation-area", selFallback: ".hero-draft-card", titolo: "Pronto a giocare?", testo: "Ora tocca a te, Mister: dai un nome alla tua squadra e tocca INIZIA IL DRAFT. Buon draft!" }
];

let schermataTourCorrente = null;

function avviaTourGuidato(forzato) {
    if (tourAttivo || tourInAvvio) return;
    if (!forzato) {
        // Niente piu' tour automatico fuori sequenza: per i nuovi
        // utenti lo propone l'onboarding, per gli altri resta il
        // replay da Regolamento/Istruzioni.
        verificaOnboardingNuovoUtente();
        return;
    }
    if (modaleInCorso && tipoModaleInCorso !== "tour-guidato") {
        // Replay chiesto con una modale aperta: il tour aspetta in
        // coda invece di sovrapporsi (e non si annulla col primo run).
        accodaModale("tour-guidato", () => avviaTourGuidato(true));
        return;
    }
    if (tipoModaleInCorso === "tour-guidato") {
        // E' il turno in coda del tour stesso: libera la coda, che
        // resta in pausa per tutta la durata del tour.
        modaleInCorso = false;
        tipoModaleInCorso = null;
    }
    tourInAvvio = true;
    tourAttivo = true;
    segnaTourVisto(); // visto dall'inizio, anche se poi salta
    const overlay = document.getElementById("tour-overlay");
    const spot = document.getElementById("tour-spotlight");
    if (spot) spot.style.display = "none";
    if (overlay) overlay.style.display = "block";
    tornaAllaHome();
    schermataTourCorrente = "home";
    codaModaliInPausa = true; // le altre modali aspettano il tour
    tappaTourCorrente = 0;
    tourInAvvio = false;
    mostraTappaTour();
}

function elementoTappaTour(tappa) {
    const candidati = [tappa.sel, tappa.selFallback].filter(Boolean);
    for (const sel of candidati) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return el;
    }
    return document.querySelector(tappa.sel);
}

// Spotlight sull'elemento, fumetto nello spazio libero sopra o
// sotto senza coprirlo (su mobile le voci del footer stanno in
// basso: fumetto sopra; budget in alto: fumetto sotto).
function posizionaTourSuElemento(el) {
    const spot = document.getElementById("tour-spotlight");
    const bubble = document.getElementById("tour-bubble");
    if (!spot || !bubble) return;
    const r = el ? el.getBoundingClientRect() : null;
    if (!r || r.width === 0 || r.height === 0) {
        spot.style.display = "none";
        bubble.style.top = "auto";
        bubble.style.bottom = "118px";
        return;
    }
    spot.style.display = "block";
    spot.style.left = (r.left - 6) + "px";
    spot.style.top = (r.top - 6) + "px";
    spot.style.width = (r.width + 12) + "px";
    spot.style.height = (r.height + 12) + "px";
    const bubbleH = bubble.offsetHeight || 220;
    const spazioSopra = r.top - 18;
    const spazioSotto = window.innerHeight - r.bottom - 18;
    let top;
    if (bubbleH <= spazioSopra) {
        top = r.top - bubbleH - 18;
    } else if (bubbleH <= spazioSotto) {
        top = r.bottom + 18;
    } else if (spazioSopra >= spazioSotto) {
        top = r.top - bubbleH - 18;
    } else {
        top = r.bottom + 18;
    }
    top = Math.max(8, Math.min(top, window.innerHeight - bubbleH - 8));
    bubble.style.top = top + "px";
    bubble.style.bottom = "auto";
}

function mostraTappaTour() {
    const tappa = TAPPE_TOUR[tappaTourCorrente];
    if (!tappa) { chiudiTourGuidato(); return; }
    const indice = tappaTourCorrente;
    // Naviga solo al cambio di schermata (avanti/indietro/resize
    // sulla stessa tappa non ricaricano la pagina).
    if (tappa.schermata !== schermataTourCorrente) {
        if (tappa.schermata === "allenati") {
            if (!isTestMode) avviaTestDraft({ dalTour: true });
        } else if (tappa.schermata === "classifica") {
            apriSchermataClassifica(undefined, { dalTour: true });
        } else {
            tornaAllaHome();
        }
        schermataTourCorrente = tappa.schermata;
    }
    const label = document.getElementById("tour-step-label");
    const title = document.getElementById("tour-title");
    const text = document.getElementById("tour-text");
    const back = document.getElementById("tour-back");
    const next = document.getElementById("tour-next");
    if (label) label.textContent = `TOUR · TAPPA ${indice + 1} DI ${TAPPE_TOUR.length}`;
    if (title) title.textContent = tappa.titolo;
    if (text) text.textContent = tappa.testo;
    if (back) back.style.visibility = indice === 0 ? "hidden" : "visible";
    if (next) next.textContent = indice === TAPPE_TOUR.length - 1
        ? "Inizia a giocare!" : "Avanti →";
    const spot = document.getElementById("tour-spotlight");
    if (spot) spot.style.display = "none"; // niente highlight stantio in navigazione
    const el = elementoTappaTour(tappa);
    if (el && tappa.sel.indexOf("#nav-footer") !== 0) {
        try { el.scrollIntoView({ block: "center", behavior: "auto" }); } catch (e) {}
    }
    const posiziona = () => {
        if (!tourAttivo || tappaTourCorrente !== indice) return;
        posizionaTourSuElemento(elementoTappaTour(tappa));
    };
    if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => requestAnimationFrame(posiziona));
    } else {
        posiziona();
    }
    // Riallinea a scroll/layout assestati (Android in particolare:
    // dati classifiche/font possono spostare l'elemento dopo il
    // primo posizionamento, tagliando l'inquadratura).
    [380, 900, 1600].forEach(ms => setTimeout(posiziona, ms));
}

function tourAvanti() {
    if (tappaTourCorrente >= TAPPE_TOUR.length - 1) { chiudiTourGuidato(); return; }
    tappaTourCorrente++;
    mostraTappaTour();
}

function tourIndietro() {
    if (tappaTourCorrente <= 0) return;
    tappaTourCorrente--;
    mostraTappaTour();
}

function chiudiTourGuidato() {
    const overlay = document.getElementById("tour-overlay");
    if (overlay) overlay.style.display = "none";
    if (!tourAttivo) return;
    tourAttivo = false;
    schermataTourCorrente = null;
    segnaTourVisto();
    // Uscita pulita in Home anche saltando da Allenati/Classifiche:
    // niente draft di allenamento residuo, niente gettoni consumati.
    tornaAllaHome();
    codaModaliInPausa = false;
    processaCodaModali();
}

window.addEventListener("resize", () => {
    if (tourAttivo) mostraTappaTour();
});
// [110] Se la pagina scorre o il layout si sposta durante una
// tappa, spotlight e fumetto seguono l'elemento evidenziato.
let tourScrollRaf = null;
window.addEventListener("scroll", () => {
    if (!tourAttivo || tourScrollRaf) return;
    tourScrollRaf = requestAnimationFrame(() => {
        tourScrollRaf = null;
        if (!tourAttivo) return;
        const tappa = TAPPE_TOUR[tappaTourCorrente];
        if (tappa) posizionaTourSuElemento(elementoTappaTour(tappa));
    });
}, { passive: true });



// ===== PWA: service worker + installazione =====
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
    });
}
let promptInstallazionePWA = null;
let modaleInstallaAccodata = false; // una sola volta per apertura
const GIORNI_RINVIO_INSTALLA = 2; // "Non ora" rimanda di 2 giorni
function appGiaInstallata() {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;
    if (standalone) {
        try { localStorage.setItem("1di5_app_installata", "1"); } catch (e) {}
        return true;
    }
    try { return localStorage.getItem("1di5_app_installata") === "1"; } catch (e) { return false; }
}
function installaRimandata() {
    try {
        const nascostoFinoA = parseInt(localStorage.getItem("1di5_installa_nascosto") || "0", 10);
        return nascostoFinoA > Date.now();
    } catch (e) { return false; }
}
function rimandaInstallazione() {
    try { localStorage.setItem("1di5_installa_nascosto", String(Date.now() + GIORNI_RINVIO_INSTALLA * 24 * 60 * 60 * 1000)); } catch (e) {}
}
// Tipo di proposta per questo dispositivo, null se non va proposta:
// "prompt" (Android/Chrome installabile), "ios" (istruzioni Safari),
// "browser-interno" (WhatsApp/Instagram/Facebook/Telegram).
// Desktop escluso: la modale e' pensata per il telefono.
function tipoPropostaInstallazione() {
    const ua = navigator.userAgent || "";
    const isIOS = /iphone|ipad|ipod/i.test(ua);
    const isMobile = isIOS || /android/i.test(ua) ||
        (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
    if (!isMobile) return null;
    if (/FBAN|FBAV|Instagram|WhatsApp|Telegram|Messenger|Line\//i.test(ua)) return "browser-interno";
    if (promptInstallazionePWA) return "prompt";
    if (isIOS) return "ios";
    return null; // Android senza prompt (gia' installata o non installabile)
}
function invitoStanzaInSospeso() {
    if (typeof invitoStanzaCorrente !== "undefined" && invitoStanzaCorrente) return true;
    if (typeof invitoStanzaInGestione !== "undefined" && invitoStanzaInGestione) return true;
    try { return !!sessionStorage.getItem("1di5_stanza_invito"); } catch (e) { return false; }
}
// Modale di apertura in coda: voti -> invito stanza -> installa app ->
// missioni/completate -> tour (che aspetta la coda vuota).
function verificaModaleInstallaApp() {
    if (modaleInstallaAccodata || !currentUser) return;
    // [103] Sequenza onboarding in corso: il passo installazione
    // lo gestisce lei, in ordine dopo il benvenuto. Un prompt
    // arrivato tardi resta salvato e viene rivalutato li'.
    if (onboardingAccodato) return;
    if (appGiaInstallata() || installaRimandata()) return;
    // Chi arriva da un invito stanza decide prima sull'invito: la modale
    // installazione viene riproposta dopo il rifiuto, o alla prossima
    // apertura se accetta e va dritto al draft.
    if (invitoStanzaInSospeso()) return;
    // Tour gia' partito (prompt arrivato tardi): niente sovrapposizioni,
    // la modale tornera' alla prossima apertura.
    const tour = document.getElementById("tour-overlay");
    if (tour && tour.style.display !== "none" && tour.style.display !== "") return;
    if (!tipoPropostaInstallazione()) return;
    if (tipoModaleInCorso === "installa-app" || codaModali.some(m => m.tipo === "installa-app")) return;
    modaleInstallaAccodata = true;
    const voce = { tipo: "installa-app", mostraFn: mostraModaleInstallaApp };
    // Inserita dopo voti/invito stanza, prima di missioni/completate
    // anche se quelle sono state accodate prima (prompt tardivo).
    let pos = 0;
    codaModali.forEach((m, i) => {
        if (m.tipo === "voti" || m.tipo === "invito-stanza" || m.tipo === "mister-mese" ||
            m.tipo === "onboarding-benvenuto") pos = i + 1;
    });
    codaModali.splice(pos, 0, voce);
    processaCodaModali();
}
function mostraModaleInstallaApp() {
    const modal = document.getElementById("installa-app-modal");
    const testo = document.getElementById("installa-app-modal-text");
    const btn = document.getElementById("installa-app-modal-go");
    const tipo = tipoPropostaInstallazione();
    if (!modal || !testo || !btn || !tipo || appGiaInstallata() || installaRimandata()) {
        // [103] Passo installazione non proponibile al momento di
        // mostrarlo: la sequenza passa alla proposta tour.
        avanzaOnboardingDopoInstalla();
        rilasciaCodaModali();
        return;
    }
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || "");
    if (tipo === "browser-interno") {
        testo.innerHTML = "Per installare 1di5 apri prima questa pagina in <strong>" +
            (isIOS ? "Safari" : "Chrome") + "</strong> (menu <strong>\u22ef</strong> in alto, " +
            "<strong>Apri nel browser</strong>): da WhatsApp e dalle altre app l'installazione non funziona. " +
            "Poi 1di5 si aprira' a tutto schermo, come un'app vera.";
        btn.textContent = "Ho capito";
    } else if (tipo === "ios") {
        testo.innerHTML = "Aggiungi <span class='nome-app-blu'>1di5</span> sulla home del tuo telefono: clicca <strong>Condividi</strong> " +
            "(il quadrato con la freccia) e poi <strong>Aggiungi</strong> alla schermata <strong>Home</strong>. " +
            "L'icona di <span class='nome-app-blu'>1di5</span> sara' sul tuo telefono e si aprira' a tutto schermo. Grazie per giocare con noi!";
        btn.textContent = "Ho capito";
    } else {
        testo.innerHTML = "Aggiungi <span class='nome-app-blu'>1di5</span> sulla home del tuo telefono: l'icona di <span class='nome-app-blu'>1di5</span> sara' sul tuo telefono e si aprira' a tutto schermo. Grazie per giocare con noi!";
        btn.innerHTML = '<i class="fa-solid fa-download"></i> Installa l\'app';
    }
    modal.style.display = "flex";
}
function chiudiModaleInstallaApp() {
    const modal = document.getElementById("installa-app-modal");
    if (modal) modal.style.display = "none";
    // [103] Fine passo installazione dell'onboarding (tranne mentre
    // il prompt nativo Android e' in attesa di risposta).
    if (!onboardingInstallaInAttesaPrompt) avanzaOnboardingDopoInstalla();
    rilasciaCodaModali();
}
function rimandaModaleInstallaApp() {
    rimandaInstallazione(); // "Non ora": tra 2 giorni
    chiudiModaleInstallaApp();
}
async function installaApp1di5() {
    // iOS / browser interno: il pulsante e' "Ho capito", chiude e
    // rimanda di 2 giorni (l'installazione manuale resta possibile).
    if (!promptInstallazionePWA) {
        rimandaInstallazione();
        chiudiModaleInstallaApp();
        return;
    }
    const prompt = promptInstallazionePWA;
    promptInstallazionePWA = null;
    // [103] Nell'onboarding la proposta tour aspetta la risposta al
    // prompt nativo, con la coda in pausa (niente modali in mezzo).
    onboardingInstallaInAttesaPrompt = onboardingPassoCorrente === "installa";
    if (onboardingInstallaInAttesaPrompt) codaModaliInPausa = true;
    chiudiModaleInstallaApp();
    prompt.prompt();
    try {
        const scelta = await prompt.userChoice;
        if (scelta && scelta.outcome === "accepted") {
            try { localStorage.setItem("1di5_app_installata", "1"); } catch (e) {}
        } else {
            rimandaInstallazione(); // rifiutata dal prompt nativo: tra 2 giorni
        }
    } catch (e) { rimandaInstallazione(); }
    if (onboardingInstallaInAttesaPrompt) {
        onboardingInstallaInAttesaPrompt = false;
        avanzaOnboardingDopoInstalla();
        codaModaliInPausa = false;
        processaCodaModali();
    }
}
window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptInstallazionePWA = e;
    // Prompt arrivato dopo il render Home: accoda la modale ora,
    // solo se siamo in Home (niente pop-up in mezzo a un draft).
    const welcome = document.getElementById("welcome-screen");
    if (currentUser && welcome && welcome.style.display !== "none") verificaModaleInstallaApp();
});
window.addEventListener("appinstalled", () => {
    promptInstallazionePWA = null;
    try { localStorage.setItem("1di5_app_installata", "1"); } catch (e) {}
    codaModali = codaModali.filter(m => m.tipo !== "installa-app");
    const modal = document.getElementById("installa-app-modal");
    if (modal && modal.style.display !== "none") chiudiModaleInstallaApp();
    else if (onboardingPassoCorrente === "installa") {
        // [103] Installata mentre il passo era in coda: si prosegue.
        avanzaOnboardingDopoInstalla();
        processaCodaModali();
    }
});

// [216] Schermata caricamento con percentuale
(function(){
  let pct=0; const el=()=>document.getElementById("app-loading-pct");
  const bar=()=>document.getElementById("app-loading-bar-fill");
  const t=setInterval(()=>{ pct=Math.min(92,pct+Math.random()*14); if(el())el().innerText=Math.floor(pct)+"%"; if(bar())bar().style.width=pct+"%"; },220);
  window.__nascondiCaricamento=function(){ clearInterval(t); if(el())el().innerText="100%"; if(bar())bar().style.width="100%";
    setTimeout(()=>{ const o=document.getElementById("app-loading-overlay"); if(o)o.style.display="none"; },250); };
  setTimeout(()=>window.__nascondiCaricamento(),5000);
})();

// [217] Cache utenti: una lettura sola riusata da tutte le pagine
let __utentiCache=null, __utentiCacheAt=0, __utentiPromise=null;
async function getUtentiSnapshotCached(force=false){
  const now=Date.now();
  if(false) return __utentiCache; // [245] dati sempre freschi: gettoni, squadre, classifiche, statistiche, missioni, stanze
  if(__utentiPromise) return __utentiPromise;
  __utentiPromise=Promise.race([db.collection("utenti").get(),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),6000))]).then(s=>{__utentiCache=s;__utentiCacheAt=Date.now();__utentiPromise=null;return s;})
    .catch(e=>{__utentiPromise=null;throw e;});
  return __utentiPromise;
}

// [224] Condivisione squadra/podio con immagine generata.
// Logo corretto: 1 bianco, DI azzurro unito, 5 bianco.
// Nei pallini dorati il RUOLO (POR/DIF/CEN/ATT), non lettere a caso.
function abbreviazioneRuoloCondivisione(ruolo) {
    return { Portiere: "P", Difensore: "D", Centrocampista: "C", Attaccante: "A" }[ruolo] || "";
}
async function disegnaImmagineSquadraCondivisione(sq) {
    const W = 1080, H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#071126"); grad.addColorStop(0.55, "#0a1f45"); grad.addColorStop(1, "#071126");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // [240] Sfondo stadio generato una volta, dati disegnati sopra.
    try {
        const sfondo = await new Promise((res, rej) => {
            const im = new Image(); im.onload = () => res(im); im.onerror = rej;
            im.src = "condivisione-sfondo.jpg";
        });
        ctx.drawImage(sfondo, 0, 0, W, H);
    } catch (e) {}
    // Riflettori stadio
    [[70, 330], [1010, 330]].forEach(([x, y]) => {
        const g = ctx.createRadialGradient(x, y, 10, x, y, 360);
        g.addColorStop(0, "rgba(125,211,252,0.85)"); g.addColorStop(1, "rgba(125,211,252,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 360, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e0f2fe";
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
            ctx.beginPath(); ctx.arc(x + (c - 1.5) * 26, y + (r - 1) * 26, 9, 0, Math.PI * 2); ctx.fill();
        }
    });
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    // Logo 1DI5 corretto: 1 bianco, DI azzurro, 5 bianco
    ctx.font = "italic 900 118px 'Barlow Condensed', Arial, sans-serif";
    const w1 = ctx.measureText("1").width, wDI = ctx.measureText("DI").width, w5 = ctx.measureText("5").width;
    let lx = W / 2 - (w1 + wDI + w5) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff"; ctx.fillText("1", lx, 92); lx += w1;
    ctx.fillStyle = "#38bdf8"; ctx.fillText("DI", lx, 92); lx += wDI;
    ctx.fillStyle = "#ffffff"; ctx.fillText("5", lx, 92);
    ctx.textAlign = "center";
    ctx.fillStyle = "#93c5fd"; ctx.font = "700 34px 'Barlow Condensed', Arial, sans-serif";
    ctx.fillText("U N O   D I   C I N Q U E", W / 2, 168);
    const giornata = sq.giornata !== undefined ? sq.giornata : ACTIVE_MATCHDAY;
    // [241] Nome squadra in giallo, sotto la giornata.
    ctx.fillStyle = "#facc15"; ctx.font = "italic 900 76px 'Barlow Condensed', Arial, sans-serif";
    ctx.fillText("LA MIA SQUADRA", W / 2, 238);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 40px 'Barlow', Arial, sans-serif";
    ctx.fillText("Giornata " + giornata, W / 2, 300);
    // Campo in prospettiva
    const pitch = [[150, 390], [930, 390], [1000, 1080], [80, 1080]];
    const pg = ctx.createLinearGradient(0, 370, 0, 1130);
    pg.addColorStop(0, "#166534"); pg.addColorStop(1, "#14532d");
    ctx.beginPath(); pitch.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(115, 735); ctx.lineTo(965, 735); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(W / 2, 735, 100, 95, 0, 0, Math.PI * 2); ctx.stroke();
    const reparti = ["Portiere", "Difensore", "Centrocampista", "Attaccante"];
    const ys = [455, 610, 780, 970];
    reparti.forEach((ruolo, ri) => {
        const giocatori = (sq.schierati || []).filter(p => p && p.ruolo === ruolo);
        const n = giocatori.length || 1;
        giocatori.forEach((p, i) => {
            const x = W / 2 + (i - (n - 1) / 2) * (820 / Math.max(n, 1));
            const y = ys[ri];
            const coloreRuolo = { Portiere: "#facc15", Difensore: "#38bdf8", Centrocampista: "#4ade80", Attaccante: "#f87171" }[ruolo] || "#facc15";
            ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2);
            const bg = coloreRuolo;
            ctx.fillStyle = bg; ctx.fill();
            ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.stroke();
            ctx.fillStyle = "#0a1428"; ctx.font = "900 34px 'Barlow Condensed', Arial, sans-serif";
            ctx.fillText(abbreviazioneRuoloCondivisione(ruolo), x, y + 2);
            const nome = String(p.nome || "");
            let fs = 40; ctx.font = "700 " + fs + "px 'Barlow', Arial, sans-serif";
            const maxW = Math.min(230, 860 / Math.max(n, 1) - 14);
            while (ctx.measureText(nome).width > maxW - 24 && fs > 18) { fs -= 2; ctx.font = "700 " + fs + "px 'Barlow', Arial, sans-serif"; }
            const bw = Math.min(maxW, ctx.measureText(nome).width + 34);
            ctx.fillStyle = "rgba(7,17,38,0.94)";
            ctx.beginPath(); ctx.roundRect(x - bw / 2, y + 42, bw, 56, 14); ctx.fill();
            ctx.strokeStyle = "rgba(56,189,248,0.8)"; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "#ffffff"; ctx.fillText(nome, x, y + 71);
        });
    });
    ctx.fillStyle = "#ffffff"; ctx.font = "italic 900 58px 'Barlow Condensed', Arial, sans-serif";
    ctx.fillText("Riesci a battermi?", W / 2, 1195);
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.roundRect(290, 1245, 500, 72, 18); ctx.fill();
    ctx.fillStyle = "#0a1428"; ctx.font = "800 40px 'Barlow', Arial, sans-serif";
    ctx.fillText("Gioca su 1di5.it", W / 2, 1283);
    return canvas;
}
async function condividiSquadraRecap() {
    const sq = currentRecapSquadraObj;
    if (!sq) return;
    const giornata = sq.giornata !== undefined ? sq.giornata : ACTIVE_MATCHDAY;
    const testo = "Guarda la mia squadra *" + (sq.nomeSquadra || "") +
        "* per la giornata " + giornata + " su 1di5: riesci a battermi? Gioca su 1di5.it";
    try {
        const canvas = await disegnaImmagineSquadraCondivisione(sq);
        const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
        const file = new File([blob], "squadra-1di5.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "La mia squadra su 1di5", text: testo, files: [file] });
            return;
        }
        if (navigator.share) { await navigator.share({ title: "La mia squadra su 1di5", text: testo, url: "https://1di5.it" }); return; }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "squadra-1di5.png"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        if (typeof copiaTestoStanze === "function") await copiaTestoStanze(testo);
        mostraNotifica("Immagine pronta", "Immagine della squadra scaricata e testo copiato: mandali a chi vuoi sfidare.", "success");
    } catch (e) {
        if (e && e.name === "AbortError") return;
        mostraNotifica("Condivisione non riuscita", "Prova a fare uno screenshot della squadra e mandalo ai tuoi amici.", "warning");
    }
}
async function condividiPodio() {
    const p = window.__podioDaCondividere;
    if (!p) return;
    const testo = "Sono arrivato " + p.rank + "° su 1di5 con " + p.nomeSquadra +
        " (" + p.punteggio + " pt, giornata " + p.giornata + ")! Riesci a battermi? Gioca su https://1di5.it";
    try {
        if (navigator.share) { await navigator.share({ title: "Podio 1di5", text: testo, url: "https://1di5.it" }); return; }
        if (typeof copiaTestoStanze === "function") await copiaTestoStanze(testo);
        mostraNotifica("Testo copiato", "Testo del podio copiato: incollalo dove vuoi.", "success");
    } catch (e) { if (!e || e.name !== "AbortError") mostraNotifica("Condivisione non riuscita", "Riprova tra un attimo.", "warning"); }
}

// [225] Loghi social diretti: WhatsApp, Instagram, Facebook, Telegram.
async function condividiSquadraSuSocial(rete) {
    const sq = currentRecapSquadraObj;
    if (!sq) return;
    const giornata = sq.giornata !== undefined ? sq.giornata : ACTIVE_MATCHDAY;
    const testo = "Guarda la mia squadra *" + (sq.nomeSquadra || "") +
        "* per la giornata " + giornata + " su 1di5: riesci a battermi? Gioca su 1di5.it";
    const url = "https://1di5.it";
    // Prima proviamo a mandare l'IMMAGINE della formazione con la
    // condivisione del telefono (WhatsApp/Telegram/Instagram/Facebook
    // la ricevono come foto). Solo se non e' possibile, link di testo.
    try {
        const canvas0 = await disegnaImmagineSquadraCondivisione(sq);
        const blob0 = await new Promise(res => canvas0.toBlob(res, "image/png"));
        const file0 = new File([blob0], "squadra-1di5.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file0] })) {
            await navigator.share({ title: "La mia squadra su 1di5", text: testo, files: [file0] });
            return;
        }
    } catch (e) { if (e && e.name === "AbortError") return; }
    if (rete === "whatsapp") { window.open("https://wa.me/?text=" + encodeURIComponent(testo), "_blank"); return; }
    if (rete === "telegram") { window.open("https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(testo), "_blank"); return; }
    if (rete === "facebook") { window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url) + "&quote=" + encodeURIComponent(testo), "_blank"); return; }
    if (rete === "instagram") {
        // Instagram da browser non accetta testo/immagine gia' pronti:
        // proviamo la condivisione nativa con immagine, altrimenti scarichiamo.
        try {
            const canvas = await disegnaImmagineSquadraCondivisione(sq);
            const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
            const file = new File([blob], "squadra-1di5.png", { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ title: "La mia squadra su 1di5", text: testo, files: [file] });
                return;
            }
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob); a.download = "squadra-1di5.png"; a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            if (typeof copiaTestoStanze === "function") await copiaTestoStanze(testo);
            mostraNotifica("Pronta per Instagram", "Immagine scaricata e testo copiato: caricala su Instagram e incolla il testo.", "success");
        } catch (e) { if (!e || e.name !== "AbortError") mostraNotifica("Condivisione non riuscita", "Riprova tra un attimo.", "warning"); }
    }
}

// [228] Indicatore di caricamento: compare se un'apertura
// ci mette piu' di un attimo, cosi' si capisce che sta lavorando.
let __caricamentoTimer = null, __caricamentoAttivi = 0;
function mostraCaricamento() {
    __caricamentoAttivi++;
    if (__caricamentoTimer) return;
    __caricamentoTimer = setTimeout(() => {
        const o = document.getElementById("caricamento-overlay");
        if (o && __caricamentoAttivi > 0) o.style.display = "flex";
    }, 250);
    setTimeout(() => { // [231] sicurezza: mai bloccato
        __caricamentoAttivi = 0;
        const o = document.getElementById("caricamento-overlay");
        if (o) o.style.display = "none";
    }, 10000);
}
function nascondiCaricamento() {
    __caricamentoAttivi = Math.max(0, __caricamentoAttivi - 1);
    if (__caricamentoAttivi > 0) return;
    if (__caricamentoTimer) { clearTimeout(__caricamentoTimer); __caricamentoTimer = null; }
    const o = document.getElementById("caricamento-overlay");
    if (o) o.style.display = "none";
}
(function () {
    ["apriSchermataClassifica", "apriSchermataMissioni", "apriSchermataStanze",
     "apriDettaglioStanza", "apriProfiloUtente", "visualizzaSquadraGenerica",
     "caricaMieStanze"].forEach(nome => {
        const orig = window[nome];
        if (typeof orig !== "function" || orig.__conCaricamento) return;
        const wrapped = async function (...args) {
            mostraCaricamento();
            try { return await orig.apply(this, args); }
            finally { nascondiCaricamento(); }
        };
        wrapped.__conCaricamento = true;
        window[nome] = wrapped;
    });
})();
