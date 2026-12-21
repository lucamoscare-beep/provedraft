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
    19: { inizio: new Date("2027-01-09T15:00:00"), fine: new Date("2027-01-11T23:00:00") }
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
let classificaDataCache = {
    giornata: null,
    esistonoVoti: false,
    righe: []
};

let classificaActiveView = "squadre"; // "squadre" | "mister"
let misterRankingMode = "generale";   // "generale" | "giornata"
let misterCurrentPage = 1;
let allUsersSnapshotCache = [];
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

function getDraftControlsBarHtml(isAllenamento = false) {
    const hasSkips = draftSkipsLeft > 0;
    const skipText = hasSkips ? "SKIP: cambia giocatore" : "SKIP esauriti";
    const resetLabel = isAllenamento
        ? "RESET ALLENAMENTO: ricomincia da capo"
        : "RESET DRAFT: ricomincia da capo";

    return `
        <div id="draft-bottom-actions" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:14px;">
            <button type="button" id="btn-draft-skip" onclick="usaSkipDraft()" title="${hasSkips ? "Usa una stellina per cambiare le 5 opzioni" : "Skip esauriti"}" ${hasSkips ? "" : "disabled"} style="display:flex; align-items:center; justify-content:center; gap:8px; min-height:46px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:800; cursor:${hasSkips ? "pointer" : "not-allowed"}; background:${hasSkips ? "rgba(251,191,36,0.14)" : "rgba(148,163,184,0.08)"}; border:1px solid ${hasSkips ? "rgba(251,191,36,0.5)" : "rgba(148,163,184,0.22)"}; color:${hasSkips ? "#fbbf24" : "#64748b"}; width:100%;">
                <span id="draft-skip-label">${skipText}</span>
                <span id="draft-skip-stars" style="display:inline-flex; gap:3px; font-size:12px;">${getStarsHtml()}</span>
            </button>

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
            <span style="font-size:11px; color:var(--accent-blue); font-weight:600;">${subtitle}</span>
        </div>
        <div id="players" class="players-container"></div>
        ${getDraftControlsBarHtml(isAllenamento)}
    `;
}

function renderSkipStars() {
    const hasSkips = draftSkipsLeft > 0;
    const btn = document.getElementById("btn-draft-skip");
    const labelEl = document.getElementById("draft-skip-label");
    const starsContainer = document.getElementById("draft-skip-stars");

    if (labelEl) labelEl.textContent = hasSkips ? "SKIP: cambia giocatore" : "SKIP esauriti";
    if (starsContainer) starsContainer.innerHTML = getStarsHtml();

    if (btn) {
        btn.disabled = !hasSkips;
        btn.title = hasSkips ? "Usa una stellina per cambiare le 5 opzioni" : "Skip esauriti";
        btn.style.background = hasSkips ? "rgba(251,191,36,0.14)" : "rgba(148,163,184,0.08)";
        btn.style.borderColor = hasSkips ? "rgba(251,191,36,0.5)" : "rgba(148,163,184,0.22)";
        btn.style.color = hasSkips ? "#fbbf24" : "#64748b";
        btn.style.cursor = hasSkips ? "pointer" : "not-allowed";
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

function getIdMissioniAttuali(uData) {
    if (typeof ottieniListaTraguardi !== "function") return [];
    const baseData = uData || (typeof ultimiDatiUtenteMissioni === "object" ? ultimiDatiUtenteMissioni : {});
    return ottieniListaTraguardi(baseData).map((m, idx) => String(m.id || m.titolo || idx));
}

function getMissioniVisteSalvati() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_MISSIONI_VISTE);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
        return [];
    }
}

function salvaMissioniViste(ids) {
    try {
        localStorage.setItem(STORAGE_KEY_MISSIONI_VISTE, JSON.stringify([...new Set(ids.map(String))]));
    } catch (e) {}
}

function ciSonoNuoveMissioni(uData) {
    const attuali = getIdMissioniAttuali(uData);
    if (!attuali.length) return false;

    const viste = getMissioniVisteSalvati();

    if (localStorage.getItem(STORAGE_KEY_MISSIONI_VISTE) === null) {
        salvaMissioniViste(attuali);
        return false;
    }

    return attuali.some(id => !viste.includes(id));
}

const STORAGE_KEY_MISSIONE_MODAL_RIMANDATA = "1di5_missione_modal_rimandata_session";
let newMissionModalEventsBound = false;

function isNewMissionModalDismissedInSession() {
    try {
        return sessionStorage.getItem(STORAGE_KEY_MISSIONE_MODAL_RIMANDATA) === "1";
    } catch (e) {
        return false;
    }
}

function setNewMissionModalDismissedInSession(dismissed) {
    try {
        if (dismissed) {
            sessionStorage.setItem(STORAGE_KEY_MISSIONE_MODAL_RIMANDATA, "1");
        } else {
            sessionStorage.removeItem(STORAGE_KEY_MISSIONE_MODAL_RIMANDATA);
        }
    } catch (e) {}
}

function chiudiModaleNuovaMissione(rimandaInSessione = false) {
    if (rimandaInSessione) {
        setNewMissionModalDismissedInSession(true);
    }
    const modal = document.getElementById("new-mission-modal");
    if (modal) {
        modal.hidden = true;
        modal.style.display = "none";
    }
}

function bindNewMissionModalEvents() {
    if (newMissionModalEventsBound) return;
    newMissionModalEventsBound = true;

    const modal = document.getElementById("new-mission-modal");
    const goBtn = document.getElementById("new-mission-go-btn");
    const laterBtn = document.getElementById("new-mission-later-btn");

    goBtn?.addEventListener("click", () => {
        setNewMissionModalDismissedInSession(false);
        chiudiModaleNuovaMissione(false);
        apriSchermataMissioniDaHome();
    });

    laterBtn?.addEventListener("click", () => {
        chiudiModaleNuovaMissione(true);
    });

    modal?.addEventListener("click", (event) => {
        if (event.target === modal) {
            chiudiModaleNuovaMissione(true);
        }
    });
}

function updateHomeNewMissionButton(uData) {
    const container = document.getElementById("home-new-mission-container");
    if (container) container.style.display = "none";

    bindNewMissionModalEvents();

    const modal = document.getElementById("new-mission-modal");
    if (!modal) return;

    const hasNew = ciSonoNuoveMissioni(uData);
    const isHomeVisible = (() => {
        const welcome = document.getElementById("welcome-screen");
        return !welcome || welcome.style.display !== "none";
    })();

    const shouldShow = hasNew && isHomeVisible && !isNewMissionModalDismissedInSession();
    modal.hidden = !shouldShow;
    modal.style.display = shouldShow ? "grid" : "none";
}

function segnaMissioniComeViste(uData) {
    salvaMissioniViste(getIdMissioniAttuali(uData));
    setNewMissionModalDismissedInSession(false);
    updateHomeNewMissionButton(uData);
}

function apriSchermataMissioniDaHome() {
    segnaMissioniComeViste();
    apriSchermataMissioni();
}