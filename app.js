/**
 * Limiar Assimilação - Application Orchestrator & UI Renderer
 * Handles Login Portal, Database Auth Verification, Google Sign-in, Character Redirection, Master View & Character Deletion.
 */

import {
  initDatabase, onUserChange, subscribeToCharacterList, subscribeToCharacter,
  updateCharacterData, createNewCharacter, deleteCharacter, loginUser, registerUser, loginWithGoogle, logoutUser, checkUserExistsByEmail,
  subscribeToCampaign, updateCampaignAmbience, setCharacterDeathState, isMestreUserEmail
} from "./firebase-db.js";
import { defaultCharacter } from "./data-defaults.js";
import {
  rollTesteAssimilacao, calculateTotalPressao, MUTACOES_CATALOG, D10_FACES, D12_FACES,
  getMutationById, filterMutacoes
} from "./mutacoes-data.js";

// Global Application State
let currentCharacter = { ...defaultCharacter };
let currentUser = null; // { id, email, name, role: 'mestre'|'editor'|'jogador', characterId: string }
let initialScreenReady = false;
let allCharacters = [];
let characterListLoadError = null;
let activeCharacterId = defaultCharacter.id;
let activeCharacterSubscriptionId = null;
let lastRenderedCharacterSignature = null;
let isSaving = false;
let currentAuthMode = "login"; // "login" | "register"
let justRegistered = false;
let authActionInProgress = false;
let characterCreationInProgress = false;
let currentMutFilterCat = "";
let pendingPhotoDataUrl = null;
let selectedDieSides = 12;
let isCustomDieSides = false;
let symbolDiceMode = true;
let lastSymbolDiceRoll = null;
let dicePool = [];
let diceHistory = [];
let campaignAmbience = { period: "dia", weather: "limpo", mode: "normal" };
let ambienceEffectsEnabled = true;
try {
  ambienceEffectsEnabled = localStorage.getItem("ambienceEffectsEnabled") !== "false";
} catch (error) {
  // Keep effects enabled when local storage is unavailable.
}

// DOM Elements
const DOM = {
  // Screens
  loginScreen: document.getElementById("login-screen"),
  creationScreen: document.getElementById("character-creation-screen"),
  appScreen: document.getElementById("app-screen"),

  // Dedicated Creation Screen Elements
  creationForm: document.getElementById("creation-form"),
  pageNewCharName: document.getElementById("page-new-char-name"),
  pageNewCharOcupacao: document.getElementById("page-new-char-ocupacao"),
  pageNewCharEvento: document.getElementById("page-new-char-evento"),
  pageNewCharGeracao: document.getElementById("page-new-char-geracao"),
  pageNewCharPropositoPessoal: document.getElementById("page-new-char-proposito-pessoal"),
  pageNewCharPropositoColetivo: document.getElementById("page-new-char-proposito-coletivo"),
  pageNewCharBanner: document.getElementById("page-new-char-banner"),
  pageNewCharPhoto: document.getElementById("page-new-char-photo"),
  pageNewCharPlayerEmail: document.getElementById("page-new-char-player-email"),
  gmPlayerAssignment: document.getElementById("gm-player-assignment"),
  btnSubmitPageCreation: document.getElementById("btn-submit-page-creation"),
  btnCancelCreation: document.getElementById("btn-cancel-creation"),
  gmNpcCreationNotice: document.getElementById("gm-npc-creation-notice"),
  creationErrorMsg: document.getElementById("creation-error-msg"),

  // Login Screen Elements
  tabLogin: document.getElementById("tab-login"),
  tabRegister: document.getElementById("tab-register"),
  loginSubtitle: document.getElementById("login-subtitle"),
  loginForm: document.getElementById("login-form"),
  loginEmailInput: document.getElementById("login-email-input"),
  loginPasswordInput: document.getElementById("login-password-input"),
  chkRememberLogin: document.getElementById("chk-remember-login"),
  btnLoginSubmit: document.getElementById("btn-login-submit"),
  btnGoogleLogin: document.getElementById("btn-google-login"),
  googleLoginText: document.getElementById("google-login-text"),
  loginErrorMsg: document.getElementById("login-error-msg"),
  loginDbStatusDot: document.getElementById("login-db-status-dot"),
  loginDbStatusText: document.getElementById("login-db-status-text"),

  // Top Navbar Elements
  mestreBadgeContainer: document.getElementById("mestre-badge-container"),
  gmSelectorContainer: document.getElementById("gm-selector-container"),
  characterSelect: document.getElementById("character-select"),
  btnOpenMestrePanel: document.getElementById("btn-open-mestre-panel"),
  btnCreateCharacter: document.getElementById("btn-create-character"),
  btnDeleteCharacter: document.getElementById("btn-delete-character"),
  userDisplayName: document.getElementById("user-display-name"),
  btnTopLogout: document.getElementById("btn-top-logout"),
  dbStatusDot: document.getElementById("db-status-dot"),
  dbStatusText: document.getElementById("db-status-text"),

  // Identity Header
  bannerImg: document.getElementById("banner-img"),
  btnEditBanner: document.getElementById("btn-edit-banner"),
  characterPhotoCard: document.getElementById("character-photo-card"),
  characterPhotoImg: document.getElementById("character-photo-img"),
  characterPhotoPlaceholder: document.getElementById("character-photo-placeholder"),
  btnEditPhoto: document.getElementById("btn-edit-photo"),
  displayCharacterName: document.getElementById("display-character-name"),
  characterLifeMeter: document.getElementById("character-life-meter"),
  characterLifeCurrent: document.getElementById("character-life-current"),
  characterLifeMax: document.getElementById("character-life-max"),
  characterLifeBarFill: document.getElementById("character-life-bar-fill"),
  characterProtectionMeter: document.getElementById("character-protection-meter"),
  characterProtectionItems: document.getElementById("character-protection-items"),
  inputCharacterName: document.getElementById("input-character-name"),
  characterBioInput: document.getElementById("character-bio-input"),

  // Grid Containers
  gridInstintos: document.getElementById("grid-instintos"),
  gridConhecimentos: document.getElementById("grid-conhecimentos"),
  gridPraticas: document.getElementById("grid-praticas"),
  saudeFormulaVal: document.getElementById("saude-formula-val"),
  saudeLevelsStack: document.getElementById("saude-levels-stack"),

  // Determinação & Assimilação
  valDeterminacao: document.getElementById("val-determinacao"),
  btnDetMinus: document.getElementById("btn-det-minus"),
  btnDetPlus: document.getElementById("btn-det-plus"),
  valAssimilacao: document.getElementById("val-assimilacao"),
  btnAssMinus: document.getElementById("btn-ass-minus"),
  btnAssPlus: document.getElementById("btn-ass-plus"),
  bowtieTrack: document.getElementById("bowtie-track"),

  // Master Panel Modal
  mestrePanelModal: document.getElementById("mestre-panel-modal"),
  btnCloseMestrePanel: document.getElementById("btn-close-mestre-panel"),
  mestrePanelGrid: document.getElementById("mestre-panel-grid"),
  ambiencePeriod: document.getElementById("ambience-period"),
  ambienceWeather: document.getElementById("ambience-weather"),
  ambienceMode: document.getElementById("ambience-mode"),
  ambienceSave: document.getElementById("ambience-save"),
  ambienceEffectsToggle: document.getElementById("ambience-effects-toggle"),
  ambienceStatus: document.getElementById("ambience-status"),
  deathOverlay: document.getElementById("character-death-overlay"),
  deathLogout: document.getElementById("btn-death-logout"),

  // Create & Banner Modals
  createCharModal: document.getElementById("create-char-modal"),
  createCharWelcomeMsg: document.getElementById("create-char-welcome-msg"),
  btnCloseCreateChar: document.getElementById("btn-close-create-char"),
  newCharNameInput: document.getElementById("new-char-name-input"),
  btnSubmitCreateChar: document.getElementById("btn-submit-create-char"),

  bannerModal: document.getElementById("banner-modal"),
  btnCloseBannerModal: document.getElementById("btn-close-banner-modal"),
  bannerUrlInput: document.getElementById("banner-url-input"),
  btnSubmitBannerUrl: document.getElementById("btn-submit-banner-url"),

  photoModal: document.getElementById("photo-modal"),
  btnClosePhotoModal: document.getElementById("btn-close-photo-modal"),
  photoModalPreview: document.getElementById("photo-modal-preview"),
  photoModalPreviewEmpty: document.getElementById("photo-modal-preview-empty"),
  photoZoom: document.getElementById("photo-zoom"),
  photoZoomValue: document.getElementById("photo-zoom-value"),
  photoPositionX: document.getElementById("photo-position-x"),
  photoPositionXValue: document.getElementById("photo-position-x-value"),
  photoPositionY: document.getElementById("photo-position-y"),
  photoPositionYValue: document.getElementById("photo-position-y-value"),
  btnResetPhotoFraming: document.getElementById("btn-reset-photo-framing"),
  photoUrlInput: document.getElementById("photo-url-input"),
  photoFileInput: document.getElementById("photo-file-input"),
  btnRemovePhoto: document.getElementById("btn-remove-photo"),
  btnSubmitPhotoUrl: document.getElementById("btn-submit-photo-url"),

  // Action Buttons
  btnOpenCaracteristicas: document.getElementById("btn-open-caracteristicas"),
  btnOpenAnotacoes: document.getElementById("btn-open-anotacoes"),
  btnOpenAssimilacoes: document.getElementById("btn-open-assimilacoes"),
  sheetPressureBadge: document.getElementById("sheet-pressure-badge"),
  btnOpenInventario: document.getElementById("btn-open-inventario"),

  // Inventário Modal
  inventarioModal: document.getElementById("inventario-modal"),
  inventarioContent: document.getElementById("inventario-content"),
  btnCloseInventario: document.getElementById("btn-close-inventario"),

  // Item Picker Modal
  itemPickerModal: document.getElementById("item-picker-modal"),
  btnCloseItemPicker: document.getElementById("btn-close-item-picker"),
  itemPickerSearch: document.getElementById("item-picker-search"),
  itemPickerGrid: document.getElementById("item-picker-grid"),
  itemPickerLocal: document.getElementById("item-picker-local"),

  // Características Modal
  caracteristicasModal: document.getElementById("caracteristicas-modal"),
  btnCloseCaracteristicas: document.getElementById("btn-close-caracteristicas"),
  btnSaveCaracteristicas: document.getElementById("btn-save-caracteristicas"),
  caractEventoMarcante: document.getElementById("caract-evento-marcante"),
  caractOcupacao: document.getElementById("caract-ocupacao"),
  caractGeracao: document.getElementById("caract-geracao"),
  caractPropositosPessoais: document.getElementById("caract-propositos-pessoais"),
  caractPropositosColetivos: document.getElementById("caract-propositos-coletivos"),
  caractVirtude: document.getElementById("caract-virtude"),
  caractVicio: document.getElementById("caract-vicio"),
  caractAparencia: document.getElementById("caract-aparencia"),
  caractPersonalidade: document.getElementById("caract-personalidade"),
  caractHistorico: document.getElementById("caract-historico"),
  caractLigacao: document.getElementById("caract-ligacao"),
  caractSegredo: document.getElementById("caract-segredo"),

  // Anotações Modal
  anotacoesModal: document.getElementById("anotacoes-modal"),
  btnCloseAnotacoes: document.getElementById("btn-close-anotacoes"),
  btnSaveAnotacoes: document.getElementById("btn-save-anotacoes"),
  anotacoesSavedIndicator: document.getElementById("anotacoes-saved-indicator"),
  anotacaoSessao: document.getElementById("anotacao-sessao"),
  anotacaoPessoais: document.getElementById("anotacao-pessoais"),
  anotacaoMissoes: document.getElementById("anotacao-missoes"),

  // Assimilações Modal & Testes
  assimilacoesModal: document.getElementById("assimilacoes-modal"),
  btnCloseAssimilacoes: document.getElementById("btn-close-assimilacoes"),
  btnSaveAssimilacoes: document.getElementById("btn-save-assimilacoes"),
  assimModalVal: document.getElementById("assim-modal-val"),
  assimLevelLabel: document.getElementById("assim-level-label"),
  assimLevelDesc: document.getElementById("assim-level-desc"),
  assimHabilidades: document.getElementById("assim-habilidades"),
  pressureCounterVal: document.getElementById("pressure-counter-val"),
  pressureTrackPips: document.getElementById("pressure-track-pips"),
  pressureBreakdownText: document.getElementById("pressure-breakdown-text"),
  btnPressureMinus: document.getElementById("btn-pressure-minus"),
  btnPressurePlus: document.getElementById("btn-pressure-plus"),
  btnPressureReset: document.getElementById("btn-pressure-reset"),
  assimCriticoAlert: document.getElementById("assim-critico-alert"),
  rollerFormulaTag: document.getElementById("roller-formula-tag"),
  rollAssimDiceCount: document.getElementById("roll-assim-dice-count"),
  btnRollAssimilacao: document.getElementById("btn-roll-assimilacao"),
  btnClarezaAnular: document.getElementById("btn-clareza-anular"),
  assimRollResultPanel: document.getElementById("assim-roll-result-panel"),
  rollResTotalA: document.getElementById("roll-res-total-a"),
  rollResTotalB: document.getElementById("roll-res-total-b"),
  rollResTotalC: document.getElementById("roll-res-total-c"),
  rollDiceChipsTray: document.getElementById("roll-dice-chips-tray"),
  activeMutacoesCount: document.getElementById("active-mutacoes-count"),
  listaMutacoesAtivas: document.getElementById("lista-mutacoes-ativas"),
  btnOpenMutacoesPicker: document.getElementById("btn-open-mutacoes-picker"),

  // Catálogo Picker Modal
  mutacoesPickerModal: document.getElementById("mutacoes-picker-modal"),
  btnCloseMutacoesPicker: document.getElementById("btn-close-mutacoes-picker"),
  mutSearchInput: document.getElementById("mut-search-input"),
  mutLevelSelect: document.getElementById("mut-level-select"),
  mutacoesCatalogGrid: document.getElementById("mutacoes-catalog-grid"),

  // Floating Dice Balloon
  diceBalloonWidget: document.getElementById("dice-balloon-widget"),
  diceBalloonPopover: document.getElementById("dice-balloon-popover"),
  btnToggleDiceBalloon: document.getElementById("btn-toggle-dice-balloon"),
  btnCloseDiceBalloon: document.getElementById("btn-close-dice-balloon"),
  diceTypeGrid: document.getElementById("dice-type-grid"),
  diceCustomSidesRow: document.getElementById("dice-custom-sides-row"),
  diceCustomSidesInput: document.getElementById("dice-custom-sides-input"),
  btnDiceQtyMinus: document.getElementById("btn-dice-qty-minus"),
  diceQtyInput: document.getElementById("dice-qty-input"),
  btnDiceQtyPlus: document.getElementById("btn-dice-qty-plus"),
  btnDiceModMinus: document.getElementById("btn-dice-mod-minus"),
  diceModInput: document.getElementById("dice-mod-input"),
  btnDiceModPlus: document.getElementById("btn-dice-mod-plus"),
  dicePoolRow: document.getElementById("dice-pool-row"),
  dicePoolChips: document.getElementById("dice-pool-chips"),
  btnClearDicePool: document.getElementById("btn-clear-dice-pool"),
  btnAddDicePool: document.getElementById("btn-add-dice-pool"),
  btnRollCustomDice: document.getElementById("btn-roll-custom-dice"),
  diceRollBtnLabel: document.getElementById("dice-roll-btn-label"),
  diceResultBox: document.getElementById("dice-result-box"),
  diceResultFormula: document.getElementById("dice-result-formula"),
  diceResultSub: document.getElementById("dice-result-sub"),
  diceResultTotal: document.getElementById("dice-result-total"),
  diceResultChips: document.getElementById("dice-result-chips"),
  diceSymbolMode: document.getElementById("dice-symbol-mode"),
  diceSymbolModeHelp: document.getElementById("dice-symbol-mode-help"),
  diceSymbolHealthPreview: document.getElementById("dice-symbol-health-preview"),
  diceKeepCount: document.getElementById("dice-keep-count"),
  diceSymbolModA: document.getElementById("dice-symbol-mod-a"),
  diceSymbolModB: document.getElementById("dice-symbol-mod-b"),
  diceSymbolModC: document.getElementById("dice-symbol-mod-c"),
  diceSymbolTotals: document.getElementById("dice-symbol-totals"),
  diceSymbolTotalA: document.getElementById("dice-symbol-total-a"),
  diceSymbolTotalB: document.getElementById("dice-symbol-total-b"),
  diceSymbolTotalC: document.getElementById("dice-symbol-total-c"),
  diceSymbolHealthNote: document.getElementById("dice-symbol-health-note"),
  diceHistorySection: document.getElementById("dice-history-section"),
  diceHistoryList: document.getElementById("dice-history-list"),
  btnClearDiceHistory: document.getElementById("btn-clear-dice-history")
};

// Attribute & Skill Metadata Configs
const INSTINTOS_CONFIG = [
  { key: "influencia", name: "Influência" },
  { key: "percepcao", name: "Percepção" },
  { key: "potencia", name: "Potência" },
  { key: "reacao", name: "Reação" },
  { key: "resolucao", name: "Resolução" },
  { key: "sagacidade", name: "Sagacidade" }
];

const CONHECIMENTOS_CONFIG = [
  { key: "biologia", name: "Biologia" },
  { key: "erudicao", name: "Erudição" },
  { key: "engenharia", name: "Engenharia" },
  { key: "geografia", name: "Geografia" },
  { key: "medicina", name: "Medicina" },
  { key: "seguranca", name: "Segurança" }
];

const PRATICAS_CONFIG = [
  { key: "armas", name: "Armas" },
  { key: "atletismo", name: "Atletismo" },
  { key: "expressao", name: "Expressão" },
  { key: "furtividade", name: "Furtividade" },
  { key: "manufaturas", name: "Manufaturas" },
  { key: "sobrevivencia", name: "Sobrevivência" }
];

const SAUDE_LEVELS_CONFIG = [
  { key: "saudavel", level: 6, title: "Saudável", subtext: "Ativa a Recuperação após cada repouso completo" },
  { key: "escoriacao", level: 5, title: "Escoriação", subtext: "" },
  { key: "laceracao", level: 4, title: "Laceração", subtext: "−1 Sucesso em todos os testes · Recuperação semanal" },
  { key: "ferimentos", level: 3, title: "Ferimentos", subtext: "−1 Sucesso em todos os testes · Recuperação semanal" },
  { key: "debilitacao", level: 2, title: "Debilitado", subtext: "−2 Sucessos em todos os testes · requer tratamento médico" },
  { key: "incapacitacao", level: 1, title: "Incapacitação", subtext: "Inconsciente · precisa investir 2 Adaptações para agir e de tratamento médico para se recuperar" }
];

// Desktop navbar auto-hide. On touch/mobile devices keep the header in
// normal flow so it cannot compete with the browser's native scroll gesture.
let lastScrollY = window.scrollY;
let scrollFramePending = false;
let navbarHidden = false;
const topNavbar = document.querySelector('.top-navbar');
const mobileViewportQuery = window.matchMedia('(max-width: 768px)');

function updateNavbarForScroll() {
  scrollFramePending = false;
  if (!topNavbar) return;

  const currentY = window.scrollY;
  if (mobileViewportQuery.matches) {
    if (navbarHidden) topNavbar.classList.remove('hidden');
    navbarHidden = false;
    lastScrollY = currentY;
    return;
  }

  const delta = currentY - lastScrollY;
  if (currentY < 80 || delta < -8) {
    if (navbarHidden) topNavbar.classList.remove('hidden');
    navbarHidden = false;
  } else if (currentY > 120 && delta > 8) {
    if (!navbarHidden) topNavbar.classList.add('hidden');
    navbarHidden = true;
  }

  lastScrollY = currentY;
}

window.addEventListener('scroll', () => {
  if (scrollFramePending) return;
  scrollFramePending = true;
  window.requestAnimationFrame(updateNavbarForScroll);
}, { passive: true });

mobileViewportQuery.addEventListener?.('change', () => {
  if (!topNavbar) return;
  topNavbar.classList.remove('hidden');
  navbarHidden = false;
  lastScrollY = window.scrollY;
});


function showScreen(screenName) {
  const isMestre = Boolean(currentUser && (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email)));

  if (screenName === "create-char") {
    if (DOM.gmNpcCreationNotice) {
      DOM.gmNpcCreationNotice.style.display = isMestre ? "flex" : "none";
    }
    if (DOM.gmPlayerAssignment) {
      DOM.gmPlayerAssignment.style.display = isMestre ? "block" : "none";
    }
    if (DOM.btnCancelCreation) {
      const canReturnToSheet = isMestre || Boolean(currentCharacter && currentCharacter.id);
      DOM.btnCancelCreation.style.display = "inline-flex";
      DOM.btnCancelCreation.innerHTML = canReturnToSheet
        ? '<i class="fa-solid fa-arrow-left"></i> Voltar para a Ficha'
        : '<i class="fa-solid fa-right-from-bracket"></i> Sair e voltar ao Login';
    }
  }

  document.body.classList.toggle("login-screen-active", screenName === "login");
  if (DOM.loginScreen) DOM.loginScreen.style.display = screenName === "login" ? "flex" : "none";
  if (DOM.creationScreen) DOM.creationScreen.style.display = screenName === "create-char" ? "flex" : "none";
  if (DOM.appScreen) DOM.appScreen.style.display = screenName === "app" ? "block" : "none";
  applyCampaignAmbience();
  // The dice widget is portaled to body, so mirror the active screen explicitly.
  if (DOM.diceBalloonWidget) DOM.diceBalloonWidget.style.display = screenName === "app" ? "flex" : "none";
  if (screenName !== "app") setDiceBalloonOpen(false);
}

// INITIALIZATION
window.addEventListener("DOMContentLoaded", async () => {
  setupEventListeners();

  // Restore saved login email if present
  try {
    const savedEmail = localStorage.getItem("rpg_saved_login_email");
    if (savedEmail && DOM.loginEmailInput) {
      DOM.loginEmailInput.value = savedEmail;
      if (DOM.chkRememberLogin) DOM.chkRememberLogin.checked = true;
    }
  } catch (e) { }

  onUserChange((user) => {
    currentUser = user;
    handleUserSessionState();

    // Keep the launch screen stable until auth and initial character data are ready.
    if (user?.error) revealInitialScreen();

    if (user) {
      subscribeToCampaign((data) => {
        campaignAmbience = { period: data?.period || "dia", weather: data?.weather || "limpo", mode: data?.mode || "normal" };
        applyCampaignAmbience();
      });
    } else {
      campaignAmbience = { period: "dia", weather: "limpo", mode: "normal" };
      applyCampaignAmbience();
    }
  });

  await initDatabase((type, statusMessage) => {
    const statusClass = type === "firebase" ? "" : "local";
    if (DOM.dbStatusDot) DOM.dbStatusDot.className = `status-dot ${statusClass}`;
    if (DOM.dbStatusText) DOM.dbStatusText.textContent = statusMessage;
    if (DOM.loginDbStatusDot) DOM.loginDbStatusDot.className = `status-dot ${statusClass}`;
    if (DOM.loginDbStatusText) DOM.loginDbStatusText.textContent = statusMessage;
  });

  subscribeToCharacterList((list, error = null) => {
    if (error) {
      // Keep the last successful list visible instead of replacing it with an
      // empty state when Firestore reports a permission or network failure.
      characterListLoadError = error;
      console.error("Falha ao carregar a lista de personagens:", error);
    } else {
      allCharacters = Array.isArray(list) ? list : [];
      characterListLoadError = null;
    }
    if (currentUser) {
      handleUserSessionState();
    }
    if (!currentUser || currentUser.error || !activeCharacterId) revealInitialScreen();
    if (DOM.mestrePanelModal.classList.contains("active")) {
      renderMestrePanel();
    }
  });
});

let initialScreenRevealPromise = null;

async function revealInitialScreen() {
  if (initialScreenReady || initialScreenRevealPromise) return initialScreenRevealPromise;
  initialScreenRevealPromise = (async () => {
    // Let browser fonts settle before exposing the page to avoid text reflow.
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready.catch(() => {}),
        new Promise(resolve => window.setTimeout(resolve, 900))
      ]);
    }

    // Decode only images already participating in the visible character screen.
    const visibleImages = [...document.querySelectorAll("#app-screen img")]
      .filter(img => img.getAttribute("src") && img.getBoundingClientRect().width > 0);
    await Promise.race([
      Promise.all(visibleImages.map(img => {
        if (img.complete) return Promise.resolve();
        if (typeof img.decode === "function") return img.decode().catch(() => {});
        return new Promise(resolve => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      })),
      new Promise(resolve => window.setTimeout(resolve, 1100))
    ]);

    // Two paint frames allow CSS, font metrics and decoded images to settle.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    initialScreenReady = true;
    document.documentElement.classList.remove("auth-pending");
    document.documentElement.classList.add("app-layout-ready");
  })().catch(error => {
    console.warn("[UI] Não foi possível aguardar todos os recursos visuais:", error);
    initialScreenReady = true;
    document.documentElement.classList.remove("auth-pending");
    document.documentElement.classList.add("app-layout-ready");
  });
  return initialScreenRevealPromise;
}

// UI & AUTHENTICATION SESSION STATE MANAGEMENT
function handleUserSessionState() {
  if (currentUser && currentUser.error) {
    loadActiveCharacter(null);
    showScreen("login");
    if (DOM.loginErrorMsg) {
      DOM.loginErrorMsg.textContent = currentUser.error;
      DOM.loginErrorMsg.style.display = "block";
    }
    return;
  }

  if (!currentUser) {
    loadActiveCharacter(null);
    showScreen("login");
    if (DOM.loginErrorMsg) DOM.loginErrorMsg.style.display = "none";
    return;
  }

  const isMestre = currentUser.role === "mestre" || isMestreUserEmail(currentUser.email);
  const roleLabel = isMestre ? "Mestre" : "Jogador";

  // Update navbar user profile badge
  if (DOM.userDisplayName) {
    DOM.userDisplayName.textContent = `${currentUser.name} (${roleLabel})`;
  }

  // Mestre vs Player UI permissions
  if (DOM.mestreBadgeContainer) DOM.mestreBadgeContainer.style.display = isMestre ? "block" : "none";
  if (DOM.btnOpenMestrePanel) DOM.btnOpenMestrePanel.style.display = isMestre ? "inline-flex" : "none";

  if (isMestre) {
    if (DOM.gmSelectorContainer) DOM.gmSelectorContainer.style.display = "flex";
    if (DOM.btnCreateCharacter) DOM.btnCreateCharacter.style.display = "inline-flex";

    if (allCharacters && allCharacters.length > 0) {
      if (!activeCharacterId || !allCharacters.some(c => c.id === activeCharacterId)) {
        activeCharacterId = allCharacters[0].id;
      }
    } else {
      activeCharacterId = null;
    }
    showScreen("app");
    renderCharacterDropdown();
    loadActiveCharacter(activeCharacterId);
  } else {
    // Regular Player logic:
    // Jogadores podem selecionar outras fichas, mas em modo somente leitura.
    if (DOM.gmSelectorContainer) DOM.gmSelectorContainer.style.display = allCharacters.length ? "flex" : "none";
    if (DOM.btnCreateCharacter) DOM.btnCreateCharacter.style.display = "none";

    // Find character strictly belonging to this user
    const userChar = allCharacters.find(c => c.userId === currentUser.id || c.id === currentUser.characterId);

    if (userChar) {
      activeCharacterId = userChar.id;
      showScreen("app");
      renderCharacterDropdown();
      loadActiveCharacter(activeCharacterId);
    } else {
      // A conta recém-cadastrada precisa criar sua própria ficha, mesmo que
      // a campanha já tenha personagens de outros jogadores ou NPCs.
      activeCharacterId = null;
      loadActiveCharacter(null);
      showScreen("create-char");
    }
  }
}

function loadActiveCharacter(charId) {
  const nextCharacterId = charId || null;
  if (activeCharacterSubscriptionId === nextCharacterId && (nextCharacterId || currentCharacter === null)) return;

  activeCharacterId = nextCharacterId;
  activeCharacterSubscriptionId = nextCharacterId;
  lastRenderedCharacterSignature = null;

  if (!nextCharacterId) {
    currentCharacter = null;
    subscribeToCharacter(null, () => {});
    renderAll();
    return;
  }

  subscribeToCharacter(nextCharacterId, (data) => {
    if (activeCharacterId !== nextCharacterId) return;

    // Firestore can emit an initial cached snapshot followed by an identical
    // server snapshot. Avoid rebuilding the whole sheet when nothing changed.
    let nextSignature;
    try {
      nextSignature = JSON.stringify(data || null);
    } catch (error) {
      nextSignature = null;
    }
    if (nextSignature !== null && nextSignature === lastRenderedCharacterSignature) return;

    lastRenderedCharacterSignature = nextSignature;
    currentCharacter = data || null;
    renderAll();
    revealInitialScreen();
  });
}

function renderCharacterDropdown() {
  if (!DOM.characterSelect) return;
  DOM.characterSelect.innerHTML = "";

  const isMestre = currentUser && (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email));
  if (DOM.gmSelectorContainer) DOM.gmSelectorContainer.style.display = allCharacters?.length ? "flex" : "none";

  if (!allCharacters || allCharacters.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "-- Nenhum Personagem Cadastrado --";
    DOM.characterSelect.appendChild(opt);
    return;
  }

  allCharacters.forEach((char) => {
    const opt = document.createElement("option");
    opt.value = char.id;
    opt.textContent = `${char.header?.characterName || 'Sem Nome'} (${char.userName || 'Jogador'})`;
    if (char.id === activeCharacterId) opt.selected = true;
    DOM.characterSelect.appendChild(opt);
  });
}

// MASTER PANEL VIEW (Visão Geral de Todos os Personagens)
function renderMestrePanel() {
  if (!DOM.mestrePanelGrid) return;
  DOM.mestrePanelGrid.replaceChildren();

  if (characterListLoadError) {
    const warning = document.createElement("p");
    warning.className = "mestre-list-error";
    warning.textContent = characterListLoadError.code === "permission-denied"
      ? "O Firestore negou a leitura da lista de personagens. Verifique as regras de leitura da coleção characters para a conta de Mestre."
      : "Não foi possível atualizar a lista de personagens. Verifique a conexão e tente novamente.";
    DOM.mestrePanelGrid.appendChild(warning);
  }

  if (!Array.isArray(allCharacters) || allCharacters.length === 0) {
    if (!characterListLoadError) {
      const empty = document.createElement("p");
      empty.className = "mestre-empty-state";
      empty.textContent = "Nenhum personagem cadastrado no momento.";
      DOM.mestrePanelGrid.appendChild(empty);
    }
    return;
  }

  const isMestre = Boolean(currentUser &&
    (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email)));
  const healthKeys = ["saudavel", "escoriacao", "laceracao", "ferimentos", "debilitacao", "incapacitacao"];

  allCharacters.forEach((char) => {
    const card = document.createElement("article");
    const isCurrent = char.id === activeCharacterId;
    card.className = "mestre-char-card" + (isCurrent ? " active-selected" : "");

    const header = char.header || {};
    const name = header.characterName || "Sem Nome";
    const ocupacao = header.ocupacao || "Sem ocupação registrada";
    const owner = char.userName || (String(char.userId || "").startsWith("npc_unassigned_") ? "NPC independente" : "Jogador");
    const imgUrl = header.bannerUrl || defaultCharacter.header.bannerUrl;
    const photoUrl = header.photoUrl || "";
    const inst = char.instintos || {};
    const potencia = Number(inst.potencia || 0);
    const percepcao = Number(inst.percepcao || 0);
    const resolucao = Number(inst.resolucao || 0);
    const baseHealth = 1 + potencia + resolucao;
    const determinacao = Number(char.determinacaoAssimilacao?.determinacao ?? 5);
    const assimilacao = Number(char.determinacaoAssimilacao?.assimilacao ?? (10 - determinacao));
    const pressaoStatus = calculateTotalPressao(char);
    const allBloodLost = healthKeys.every(key => Number(char.saude?.[key] ?? 10) <= 0);
    const isDead = char.death?.isDead === true || allBloodLost || assimilacao >= 10;

    const thumb = document.createElement("div");
    thumb.className = "mestre-card-thumb";
    const banner = document.createElement("img");
    banner.src = imgUrl;
    banner.alt = "Banner de " + name;
    banner.loading = "lazy";
    thumb.appendChild(banner);

    if (photoUrl) {
      const avatar = document.createElement("div");
      avatar.className = "mestre-card-avatar";
      const portrait = document.createElement("img");
      portrait.src = photoUrl;
      portrait.alt = "Retrato de " + name;
      portrait.loading = "lazy";
      avatar.appendChild(portrait);
      thumb.appendChild(avatar);
    }

    if (isCurrent) {
      const currentBadge = document.createElement("span");
      currentBadge.className = "mestre-card-badge";
      currentBadge.innerHTML = '<i class="fa-solid fa-eye" aria-hidden="true"></i> Em Exibição';
      thumb.appendChild(currentBadge);
    }
    card.appendChild(thumb);

    const body = document.createElement("div");
    body.className = "mestre-card-body";

    const title = document.createElement("div");
    title.className = "mestre-card-title";
    title.append(document.createTextNode(name));
    if (isDead) {
      const deadBadge = document.createElement("span");
      deadBadge.className = "death-status-pill";
      deadBadge.textContent = "MORTO";
      title.appendChild(deadBadge);
    }
    body.appendChild(title);

    const subtitle = document.createElement("div");
    subtitle.className = "mestre-card-sub";
    subtitle.textContent = owner + " • " + ocupacao;
    body.appendChild(subtitle);

    const stats = document.createElement("div");
    stats.className = "mestre-stats-pill-group";
    const statItems = [
      ["Potência", "💪 Pot: " + potencia],
      ["Percepção", "👁️ Per: " + percepcao],
      ["Saúde Base", "❤️ Saúde: " + baseHealth],
      ["Determinação", "⚡ Det: " + determinacao],
      ["Assimilação", "🩸 Ass: " + assimilacao],
      ["Pressão Acumulada", "⚠️ Pressão: " + pressaoStatus.totalC + "/10 C"]
    ];
    statItems.forEach(([label, value], index) => {
      const pill = document.createElement("span");
      pill.className = "mestre-stat-pill" + (index === 3 ? " mestre-stat-determination" : "") +
        (index === 4 ? " mestre-stat-assimilation" : "") +
        (index === 5 ? " mestre-stat-pressure" : "");
      pill.title = label;
      pill.textContent = value;
      stats.appendChild(pill);
    });
    body.appendChild(stats);

    const actions = document.createElement("div");
    actions.className = "mestre-card-actions " +
      (!isMestre ? "mestre-card-actions--single" :
        (isDead ? "mestre-card-actions--with-revive" : "mestre-card-actions--two"));

    const addAction = (className, iconName, label, ariaLabel) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className + " mestre-action-btn";
      button.dataset.charId = char.id;
      if (ariaLabel) button.setAttribute("aria-label", ariaLabel);
      const icon = document.createElement("i");
      icon.className = iconName;
      icon.setAttribute("aria-hidden", "true");
      button.append(icon, document.createTextNode(label));
      actions.appendChild(button);
      return button;
    };

    addAction("btn-gold btn-mestre-view-char", "fa-solid fa-id-card", "Visualizar", "Visualizar " + name);

    if (isDead && isMestre) {
      const revive = addAction("btn-revive-character", "fa-solid fa-heart-pulse", "Reviver",
        "Reviver " + name + " — escolher 01 a 60 gotas");
      revive.dataset.charName = name;
      revive.dataset.restoreLevel = "60";
    }

    if (isMestre) {
      const remove = addAction("btn-danger btn-mestre-delete-char", "fa-solid fa-trash-can", "Apagar",
        "Apagar " + name);
      remove.dataset.charName = name;
      remove.title = "Apagar personagem";
    }

    body.appendChild(actions);
    card.appendChild(body);
    DOM.mestrePanelGrid.appendChild(card);
  });
}

function updateStormLightning() {
  const shouldShow = campaignAmbience.weather === "tempestade" && ambienceEffectsEnabled;
  let lightning = document.getElementById("storm-lightning-effect");

  if (!shouldShow) {
    lightning?.remove();
    return;
  }
  if (lightning) return;

  lightning = document.createElement("div");
  lightning.id = "storm-lightning-effect";
  lightning.className = "storm-lightning-effect";
  lightning.setAttribute("aria-hidden", "true");

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 400 800");
  svg.setAttribute("preserveAspectRatio", "xMidYMin meet");
  svg.setAttribute("focusable", "false");

  const bolt = document.createElementNS(svgNS, "path");
  bolt.setAttribute("class", "storm-lightning-bolt");
  bolt.setAttribute("d", "M248 -20 L188 166 L235 151 L125 354 L177 331 L92 535 L205 365 L158 386 L270 190 L221 207 L300 -20 Z");
  svg.appendChild(bolt);

  const branch = document.createElementNS(svgNS, "path");
  branch.setAttribute("class", "storm-lightning-branch");
  branch.setAttribute("d", "M174 326 L104 287 L143 343 L87 381");
  svg.appendChild(branch);
  lightning.appendChild(svg);
  document.body.appendChild(lightning);
}

function applyCampaignAmbience() {
  if (document.body.classList.contains("login-screen-active")) {
    delete document.body.dataset.period;
    delete document.body.dataset.weather;
    delete document.body.dataset.ambienceEffects;
    delete document.body.dataset.ambienceMode;
    document.getElementById("storm-lightning-effect")?.remove();
    return;
  }

  document.body.dataset.period = campaignAmbience.period || "dia";
  document.body.dataset.weather = campaignAmbience.weather || "limpo";
  document.body.dataset.ambienceEffects = ambienceEffectsEnabled ? "on" : "off";
  document.body.dataset.ambienceMode = campaignAmbience.mode || "normal";
  updateStormLightning();
  if (DOM.ambiencePeriod) DOM.ambiencePeriod.value = campaignAmbience.period || "dia";
  if (DOM.ambienceWeather) DOM.ambienceWeather.value = campaignAmbience.weather || "limpo";
  if (DOM.ambienceMode) DOM.ambienceMode.value = campaignAmbience.mode || "normal";
  if (DOM.ambienceEffectsToggle) {
    DOM.ambienceEffectsToggle.setAttribute("aria-pressed", String(ambienceEffectsEnabled));
    DOM.ambienceEffectsToggle.innerHTML = ambienceEffectsEnabled
      ? '<i class="fa-solid fa-pause"></i> Pausar efeitos da ambientação'
      : '<i class="fa-solid fa-play"></i> Ativar efeitos da ambientação';
  }
}

function previewCampaignAmbience() {
  if (!DOM.ambiencePeriod || !DOM.ambienceWeather || !DOM.ambienceMode) return;
  campaignAmbience = {
    period: DOM.ambiencePeriod.value,
    weather: DOM.ambienceWeather.value,
    mode: DOM.ambienceMode.value
  };
  applyCampaignAmbience();
  if (DOM.ambienceStatus) {
    DOM.ambienceStatus.textContent = "Prévia local — clique em Aplicar ambientação para compartilhar com a campanha.";
  }
}

function characterIsDead(character = currentCharacter) {
  return character?.death?.isDead === true;
}

function updateDeathOverlay() {
  const dead = characterIsDead();
  const isMaster = Boolean(currentUser &&
    (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email)));
  const ownsCharacter = Boolean(currentUser && currentCharacter &&
    (currentCharacter.userId === currentUser.id || currentCharacter.id === currentUser.characterId));
  const showOverlay = Boolean(dead && !isMaster && ownsCharacter);
  if (DOM.deathOverlay) {
    DOM.deathOverlay.classList.toggle("active", showOverlay);
    DOM.deathOverlay.setAttribute("aria-hidden", showOverlay ? "false" : "true");
  }
  document.body.classList.toggle("character-is-dead", showOverlay);

  // O Mestre sempre vê o estado atual do personagem junto ao nome.
  const nameBox = DOM.displayCharacterName?.closest(".character-name-box");
  if (nameBox) {
    let badge = nameBox.querySelector(".profile-death-status");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "profile-death-status";
      badge.setAttribute("role", "status");
      nameBox.appendChild(badge);
    }
    badge.textContent = dead ? "PERSONAGEM MORTO" : "PERSONAGEM VIVO";
    badge.classList.toggle("is-dead", dead);
    badge.classList.toggle("is-alive", !dead);
    badge.hidden = !isMaster;
    badge.setAttribute("aria-label", dead ? "Personagem morto" : "Personagem vivo");
  }
}

function requestRevivalHealth(charName) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay active revival-health-dialog";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "revival-health-title");
    overlay.innerHTML = `
      <div class="modal-card revival-health-card">
        <div class="modal-title">
          <span id="revival-health-title">Reviver personagem</span>
        </div>
        <p>Escolha a quantidade de gotas de sangue que o personagem receberá.</p>
        <label for="revival-health-input">Vida para restaurar (01 a 60)</label>
        <input id="revival-health-input" class="form-control" type="number" inputmode="numeric" min="1" max="60" step="1" value="60" />
        <p class="revival-health-help">60 = todas as camadas completas. 50 = cinco camadas completas.</p>
        <div class="revival-health-actions">
          <button type="button" class="btn-dark" data-revival-cancel>Cancelar</button>
          <button type="button" class="btn-gold" data-revival-confirm>Confirmar revivificação</button>
        </div>
      </div>`;
    const title = overlay.querySelector("#revival-health-title");
    if (title) title.textContent = `Reviver ${String(charName || "personagem")}`;
    const input = overlay.querySelector("#revival-health-input");
    const finish = (value) => {
      overlay.remove();
      resolve(value);
    };
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay || event.target.closest("[data-revival-cancel]")) finish(null);
      if (event.target.closest("[data-revival-confirm]")) {
        const raw = input?.value.trim() || "";
        input?.setCustomValidity("");
        if (!/^\d{1,2}$/.test(raw) || Number(raw) < 1 || Number(raw) > 60) {
          input?.setCustomValidity("Informe um número inteiro entre 01 e 60.");
          input?.reportValidity();
          return;
        }
        finish(Number(raw));
      }
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") finish(null);
      if (event.key === "Enter") {
        event.preventDefault();
        overlay.querySelector("[data-revival-confirm]")?.click();
      }
    });
    document.body.appendChild(overlay);
    input?.focus();
    input?.select();
  });
}

function checkAndMarkDeath() {
  if (!currentCharacter) return false;

  const healthKeys = ["saudavel", "escoriacao", "laceracao", "ferimentos", "debilitacao", "incapacitacao"];
  // Cada trilho começa com 10 gotas restantes. A hierarquia vai de Saudável
  // (nível 6) até Incapacitação (nível 1); só morre por sangue quando TODOS
  // os seis trilhos chegam a zero.
  const allBloodLost = healthKeys.every(key => Number(currentCharacter.saude?.[key] ?? 10) <= 0);
  const determination = Number(currentCharacter.determinacaoAssimilacao?.determinacao ?? 5);
  const assimilation = Number(currentCharacter.determinacaoAssimilacao?.assimilacao ?? (10 - determination));
  const assimilationComplete = assimilation >= 10;

  // Corrige fichas novas marcadas incorretamente pela versão que confundia
  // 10 gotas restantes (vida cheia) com perda total de sangue.
  if (characterIsDead() && currentCharacter.death?.cause === "sangue" && !allBloodLost && !assimilationComplete) {
    currentCharacter.death = { isDead: false, correctedAt: Date.now(), correctionReason: "false-positive-full-health" };
    updateDeathOverlay();
    return true;
  }
  if (characterIsDead()) return false;

  if (allBloodLost || assimilationComplete) {
    currentCharacter.death = {
      isDead: true,
      diedAt: Date.now(),
      diedBy: currentUser?.id || null,
      cause: assimilationComplete ? "assimilacao" : "sangue"
    };
    updateDeathOverlay();
    return true;
  }
  return false;
}

async function saveCampaignAmbience() {
  if (currentUser?.role !== "mestre") return;
  try {
    campaignAmbience = await updateCampaignAmbience({
      period: DOM.ambiencePeriod.value,
      weather: DOM.ambienceWeather.value,
      mode: DOM.ambienceMode.value
    });
    applyCampaignAmbience();
    if (DOM.ambienceStatus) DOM.ambienceStatus.textContent = "Ambientação atualizada para todos os jogadores.";
  } catch (error) {
    if (DOM.ambienceStatus) DOM.ambienceStatus.textContent = error.message;
  }
}

// MAIN RENDER METHOD
function renderAll() {
  // Also clear the death screen when the player logs out or has no active
  // character; otherwise the fixed overlay can remain above the login screen.
  updateDeathOverlay();
  const isMestre = currentUser && (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email));
  const ownsActiveCharacter = Boolean(currentUser && currentCharacter && currentCharacter.userId === currentUser.id);
  const readOnlyView = Boolean(currentUser && !isMestre && currentCharacter && !ownsActiveCharacter);
  DOM.appScreen?.classList.toggle("is-readonly-character", readOnlyView);
  document.body.classList.toggle("is-readonly-character", readOnlyView);
  // Desabilita todos os campos de edição da ficha e dos modais ao visualizar
  // personagem alheio. O seletor de personagem e a busca de itens continuam ativos.
  document.querySelectorAll([
    "#app-screen input:not(#character-select):not([type='search'])",
    "#app-screen textarea",
    "#app-screen select:not(#character-select)",
    ".modal-overlay input:not(#item-picker-search):not([type='search'])",
    ".modal-overlay textarea",
    ".modal-overlay select"
  ].join(",")).forEach(control => {
    control.disabled = readOnlyView;
  });
  if (DOM.btnCreateCharacter) {
    DOM.btnCreateCharacter.style.display = isMestre ? "inline-flex" : "none";
  }
  if (DOM.btnDeleteCharacter) {
    DOM.btnDeleteCharacter.style.display = (isMestre && activeCharacterId && currentCharacter) ? "inline-flex" : "none";
  }

  if (!currentCharacter) {
    DOM.bannerImg.src = defaultCharacter.header.bannerUrl;
    renderCharacterPhoto("");
    DOM.displayCharacterName.textContent = "Nenhum Personagem";
    DOM.inputCharacterName.value = "";
    if (DOM.characterLifeMeter) {
      DOM.characterLifeMeter.classList.remove("is-critical", "is-wounded");
      if (DOM.characterLifeCurrent) DOM.characterLifeCurrent.textContent = "—";
      if (DOM.characterLifeMax) DOM.characterLifeMax.textContent = "60";
      DOM.characterLifeMeter.title = "Nenhum personagem selecionado";
    }

    DOM.gridInstintos.innerHTML = "<p style='color:#888; font-size:0.85rem;'>Nenhum personagem cadastrado ou selecionado.</p>";
    DOM.gridConhecimentos.innerHTML = "<p style='color:#888; font-size:0.85rem;'>Nenhum personagem cadastrado ou selecionado.</p>";
    DOM.gridPraticas.innerHTML = "<p style='color:#888; font-size:0.85rem;'>Nenhum personagem cadastrado ou selecionado.</p>";
    DOM.saudeFormulaVal.textContent = "Base: 0";
    DOM.saudeLevelsStack.innerHTML = "<p style='color:#888; font-size:0.85rem;'>Sem dados de saúde.</p>";
    DOM.valDeterminacao.textContent = "0";
    DOM.valAssimilacao.textContent = "0";
    DOM.bowtieTrack.innerHTML = "";
    if (DOM.sheetPressureBadge) DOM.sheetPressureBadge.style.display = "none";
    return;
  }

  renderIdentityHeader();
  renderInstintos();
  renderConhecimentos();
  renderPraticas();
  renderSaude();
  if (checkAndMarkDeath()) saveCharacterChanges();
  // Reaplica após a checagem: a morte pode ter sido detectada durante este render.
  updateDeathOverlay();
  renderDeterminacaoAssimilacao();
  renderSheetPressureBadge();
  if (DOM.assimilacoesModal && DOM.assimilacoesModal.classList.contains("active")) {
    renderPressureMeter();
    renderActiveMutacoes();
  }
}

function applyPhotoFraming(image, framing = {}) {
  if (!image) return;
  const numericScale = Number(framing.photoScale);
  const numericX = Number(framing.photoPositionX);
  const numericY = Number(framing.photoPositionY);
  const scale = Number.isFinite(numericScale) ? Math.min(240, Math.max(100, numericScale)) : 100;
  const x = Number.isFinite(numericX) ? Math.min(100, Math.max(0, numericX)) : 50;
  const y = Number.isFinite(numericY) ? Math.min(100, Math.max(0, numericY)) : 50;
  image.style.objectPosition = `${x}% ${y}%`;
  image.style.transformOrigin = `${x}% ${y}%`;
  image.style.transform = `scale(${scale / 100})`;
}

function renderCharacterPhoto(photoUrl, framing = currentCharacter?.header || {}) {
  const cleanUrl = (photoUrl || "").trim();
  if (!DOM.characterPhotoImg || !DOM.characterPhotoPlaceholder) return;

  if (cleanUrl) {
    DOM.characterPhotoImg.src = cleanUrl;
    applyPhotoFraming(DOM.characterPhotoImg, framing);
    DOM.characterPhotoImg.style.display = "block";
    DOM.characterPhotoPlaceholder.style.display = "none";
  } else {
    DOM.characterPhotoImg.removeAttribute("src");
    DOM.characterPhotoImg.style.display = "none";
    DOM.characterPhotoPlaceholder.style.display = "flex";
  }
}

// 1. RENDER IDENTITY HEADER
function renderCharacterLifeMeter() {
  if (!DOM.characterLifeMeter) return;
  const healthKeys = SAUDE_LEVELS_CONFIG.map(({ key }) => key);
  const maxHealth = healthKeys.length * 10;
  const health = currentCharacter?.saude || {};
  const currentHealth = currentCharacter?.death?.isDead === true
    ? 0
    : healthKeys.reduce((total, key) => {
        const value = Number(health[key] ?? 10);
        return total + (Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 10);
      }, 0);

  if (DOM.characterLifeCurrent) DOM.characterLifeCurrent.textContent = String(currentHealth);
  if (DOM.characterLifeMax) DOM.characterLifeMax.textContent = String(maxHealth);
  if (DOM.characterLifeBarFill) DOM.characterLifeBarFill.style.width = `${(currentHealth / maxHealth) * 100}%`;
  DOM.characterLifeMeter.classList.toggle("is-critical", currentHealth <= 10);
  DOM.characterLifeMeter.classList.toggle("is-wounded", currentHealth > 10 && currentHealth < maxHealth);
  DOM.characterLifeMeter.title = `Vida atual: ${currentHealth} de ${maxHealth}`;
  DOM.characterLifeMeter.setAttribute("aria-label", `Vida atual: ${currentHealth} de ${maxHealth}`);
}

function renderCharacterProtection() {
  const meter = DOM.characterProtectionMeter;
  const itemsContainer = DOM.characterProtectionItems;
  if (!meter || !itemsContainer) return;

  const equippedProtection = (currentCharacter?.inventario || [])
    .filter(item => item?.local === "corpo" && item?.tipo === "protecao");

  itemsContainer.replaceChildren();
  if (equippedProtection.length === 0) {
    meter.hidden = true;
    return;
  }

  equippedProtection.forEach((item, index) => {
    if (index > 0) {
      const separator = document.createElement("span");
      separator.className = "character-protection-separator";
      separator.textContent = "•";
      itemsContainer.appendChild(separator);
    }
    const name = document.createElement("span");
    name.className = "character-protection-name";
    name.textContent = item.nome || "Proteção";
    itemsContainer.appendChild(name);
  });

  meter.hidden = false;
  meter.setAttribute("aria-label", `Proteção equipada: ${equippedProtection.map(item => item.nome || "Proteção").join(", ")}`);
}

function renderIdentityHeader() {
  const h = currentCharacter.header || {};
  DOM.bannerImg.src = h.bannerUrl || defaultCharacter.header.bannerUrl;
  renderCharacterPhoto(h.photoUrl || "", h);
  DOM.displayCharacterName.textContent = h.characterName || "Sem Nome";
  DOM.inputCharacterName.value = h.characterName || "Sem Nome";
  DOM.characterBioInput.value = h.shortBio || "";
  renderCharacterLifeMeter();
  renderCharacterProtection();

}

// 2. RENDER INSTINTOS (Square icons)
function renderInstintos() {
  DOM.gridInstintos.innerHTML = "";
  const inst = currentCharacter.instintos || {};

  INSTINTOS_CONFIG.forEach(({ key, name }) => {
    const val = inst[key] !== undefined ? inst[key] : 0;
    const card = document.createElement("div");
    card.className = "attribute-card";

    let squaresHtml = "";
    for (let i = 1; i <= 5; i++) {
      const activeClass = i <= val ? "active" : "";
      squaresHtml += `<div class="rating-square ${activeClass}" data-key="${key}" data-val="${i}"></div>`;
    }

    card.innerHTML = `
      <div class="attribute-name">${name}</div>
      <div class="shape-rating-row">${squaresHtml}</div>
      <div class="attribute-controls">
        <button class="btn-mini-step btn-inst-minus" data-key="${key}">-</button>
        <span class="val-counter">${val}</span>
        <button class="btn-mini-step btn-inst-plus" data-key="${key}">+</button>
      </div>
    `;

    DOM.gridInstintos.appendChild(card);
  });
}

// 3. RENDER CONHECIMENTOS (Diamond icons)
function renderConhecimentos() {
  DOM.gridConhecimentos.innerHTML = "";
  const con = currentCharacter.conhecimentos || {};

  CONHECIMENTOS_CONFIG.forEach(({ key, name }) => {
    const val = con[key] !== undefined ? con[key] : 0;
    const card = document.createElement("div");
    card.className = "attribute-card";

    let diamondsHtml = "";
    for (let i = 1; i <= 5; i++) {
      const activeClass = i <= val ? "active" : "";
      diamondsHtml += `<div class="rating-diamond ${activeClass}" data-section="conhecimentos" data-key="${key}" data-val="${i}"></div>`;
    }

    card.innerHTML = `
      <div class="attribute-name">${name}</div>
      <div class="shape-rating-row">${diamondsHtml}</div>
      <div class="attribute-controls">
        <button class="btn-mini-step btn-con-minus" data-key="${key}">-</button>
        <span class="val-counter">${val}</span>
        <button class="btn-mini-step btn-con-plus" data-key="${key}">+</button>
      </div>
    `;

    DOM.gridConhecimentos.appendChild(card);
  });
}

// 4. RENDER PRÁTICAS (Diamond icons)
function renderPraticas() {
  DOM.gridPraticas.innerHTML = "";
  const prat = currentCharacter.praticas || {};

  PRATICAS_CONFIG.forEach(({ key, name }) => {
    const val = prat[key] !== undefined ? prat[key] : 0;
    const card = document.createElement("div");
    card.className = "attribute-card";

    let diamondsHtml = "";
    for (let i = 1; i <= 5; i++) {
      const activeClass = i <= val ? "active" : "";
      diamondsHtml += `<div class="rating-diamond ${activeClass}" data-section="praticas" data-key="${key}" data-val="${i}"></div>`;
    }

    card.innerHTML = `
      <div class="attribute-name">${name}</div>
      <div class="shape-rating-row">${diamondsHtml}</div>
      <div class="attribute-controls">
        <button class="btn-mini-step btn-prat-minus" data-key="${key}">-</button>
        <span class="val-counter">${val}</span>
        <button class="btn-mini-step btn-prat-plus" data-key="${key}">+</button>
      </div>
    `;

    DOM.gridPraticas.appendChild(card);
  });
}

// 5. RENDER SAÚDE SYSTEM (Drop icons & severity levels)
function ensureRemainingHealthModel() {
  if (!currentCharacter) return false;
  const previousModel = Number(currentCharacter.saudeModelo) || 1;
  const oldHealth = currentCharacter.saude || {};
  const remainingHealth = {};
  let changed = previousModel !== 3 || !currentCharacter.saude;

  SAUDE_LEVELS_CONFIG.forEach(({ key }) => {
    const hasValue = Object.prototype.hasOwnProperty.call(oldHealth, key)
      && oldHealth[key] !== null && oldHealth[key] !== "";
    const rawValue = hasValue ? Number(oldHealth[key]) : NaN;
    let value;

    if (!Number.isFinite(rawValue)) {
      // Missing tracks on an otherwise current sheet are full, not empty.
      value = 10;
      changed = true;
    } else if (previousModel === 2) {
      // Expand the old 5-point track to 10 while preserving prior damage.
      value = Math.min(10, Math.max(0, rawValue) + 5);
    } else if (previousModel === 3) {
      value = Math.max(0, Math.min(10, rawValue));
    } else {
      // Older records stored damage taken instead of remaining health.
      value = Math.max(0, 10 - Math.min(10, Math.max(0, rawValue)));
    }

    remainingHealth[key] = value;
    if (hasValue && value !== rawValue && previousModel === 3) changed = true;
  });

  // Mantém os trilhos em uma única sequência contínua: níveis já
  // atravessados ficam zerados, o nível atual pode ser parcial e os
  // níveis menos graves permanecem completos. Preserva o total de gotas.
  const normalizedHealth = normalizeHealthHierarchy(remainingHealth);
  if (normalizedHealth.changed) changed = true;

  currentCharacter.saude = normalizedHealth.health;
  currentCharacter.saudeModelo = 3;
  return changed;
}

function normalizeHealthHierarchy(healthData) {
  const keys = SAUDE_LEVELS_CONFIG.map(({ key }) => key);
  const totalRemaining = keys.reduce((total, key) => {
    const raw = Number(healthData?.[key] ?? 10);
    const value = Number.isFinite(raw) ? Math.max(0, Math.min(10, Math.round(raw))) : 10;
    return total + value;
  }, 0);

  const normalized = {};
  let changed = false;
  keys.forEach((key, index) => {
    const lowerTracks = keys.length - index - 1;
    const value = Math.max(0, Math.min(10, totalRemaining - lowerTracks * 10));
    normalized[key] = value;
    if (Number(healthData?.[key] ?? 10) !== value) changed = true;
  });

  return { health: normalized, changed };
}

function getCurrentDamageHealthLevel() {
  if (!currentCharacter) return null;
  return SAUDE_LEVELS_CONFIG.find(({ key }) => {
    const value = Number(currentCharacter.saude?.[key] ?? 10);
    return Number.isFinite(value) && value > 0;
  }) || null;
}

function getCurrentRecoveryHealthLevel() {
  if (!currentCharacter) return null;
  const values = SAUDE_LEVELS_CONFIG.map(({ key }) =>
    Math.max(0, Math.min(10, Number(currentCharacter.saude?.[key] ?? 10)))
  );

  // Se há um trilho parcial, a recuperação continua nele primeiro.
  const partialIndex = values.findIndex(value => value > 0 && value < 10);
  if (partialIndex >= 0) return SAUDE_LEVELS_CONFIG[partialIndex];

  // Em uma fronteira entre etapas, recupera o último trilho zerado
  // imediatamente antes da primeira etapa completa.
  const firstFullIndex = values.findIndex(value => value === 10);
  if (firstFullIndex <= 0) return null;
  return SAUDE_LEVELS_CONFIG[firstFullIndex - 1];
}

function renderSaude() {
  const migratedHealth = ensureRemainingHealthModel();
  const inst = currentCharacter.instintos || {};
  const potencia = inst.potencia || 0;
  const resolucao = inst.resolucao || 0;
  const baseHealth = 1 + potencia + resolucao;

  DOM.saudeFormulaVal.textContent = "10 gotas por etapa · dano: 6 → 5 → 4 → 3 → 2 → 1 · morre quando todas zeram";

  DOM.saudeLevelsStack.innerHTML = "";
  const saudeData = currentCharacter.saude || {};
  renderCharacterLifeMeter();
  renderActionHealthHint();

  SAUDE_LEVELS_CONFIG.forEach(({ key, level, title, subtext }) => {
    const activeDrops = saudeData[key] || 0;
    const item = document.createElement("div");
    item.className = `saude-level-item level-${level}`;

    let dropsHtml = "";
    for (let i = 1; i <= 10; i++) {
      const activeClass = i <= activeDrops ? "active" : "";
      dropsHtml += `<i class="fa-solid fa-droplet health-drop ${activeClass}" data-key="${key}" data-val="${i}"></i>`;
    }

    item.innerHTML = `
      <div class="level-banner">
        <div>
          <span class="level-num">${level}</span> ${title}
        </div>
        ${subtext ? `<span class="level-subinfo">${subtext}</span>` : ""}
      </div>
      <div class="drops-container-row">
        <div class="drops-list">${dropsHtml}</div>
        <div class="level-controls">
          <button class="btn-mini-step btn-saude-minus" data-key="${key}">-</button>
          <span class="level-counter">${activeDrops}</span>
          <button class="btn-mini-step btn-saude-plus" data-key="${key}">+</button>
        </div>
      </div>
    `;

    DOM.saudeLevelsStack.appendChild(item);
  });
  if (migratedHealth) saveCharacterChanges();
}

// 6. RENDER DETERMINAÇÃO & ASSIMILAÇÃO TRACK
function renderDeterminacaoAssimilacao() {
  if (!currentCharacter) return;
  if (!currentCharacter.determinacaoAssimilacao) {
    currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
  }
  const detAss = currentCharacter.determinacaoAssimilacao;

  // Garante limites [0, 10] e soma exatamente 10
  let det = typeof detAss.determinacao === "number" ? detAss.determinacao : 5;
  det = Math.max(0, Math.min(10, det));
  detAss.determinacao = det;
  detAss.assimilacao = 10 - det;

  DOM.valDeterminacao.textContent = detAss.determinacao;
  DOM.valAssimilacao.textContent = detAss.assimilacao;

  DOM.bowtieTrack.innerHTML = "";

  // 10 nós totais: de 1 a det pintados de azul (determinação), det+1 a 10 pintados de vermelho (assimilação)
  for (let i = 1; i <= 10; i++) {
    const node = document.createElement("div");
    const isDet = i <= det;
    node.className = `bowtie-node ${isDet ? "node-det" : "node-ass"}`;
    node.setAttribute("data-step", i);
    node.setAttribute(
      "title",
      isDet
        ? `Determinação (Azul): nó ${i} de ${det}`
        : `Assimilação (Vermelho): nó ${i - det} de ${10 - det}`
    );
    node.innerHTML = "⧖";
    DOM.bowtieTrack.appendChild(node);
  }
  if (checkAndMarkDeath()) saveCharacterChanges();
}

// SAVE & MUTATION HELPERS
function canEditActiveCharacter() {
  if (!currentUser || !currentCharacter) return false;
  // A permissão de Mestre é determinada pelo e-mail reservado, nunca pelo
  // campo role armazenado no cliente, que não é uma fonte confiável.
  const isMaster = isMestreUserEmail(currentUser.email);
  const ownerId = String(currentCharacter.userId || "");
  const userId = String(currentUser.id || "");
  return isMaster || Boolean(ownerId && userId && ownerId === userId);
}

function saveCharacterChanges() {
  // Defesa central: nenhuma alteração de ficha de terceiro pode ser salva
  // por um jogador, mesmo se algum controle escapar do bloqueio visual.
  if (!canEditActiveCharacter()) return;
  if (isSaving) return;
  isSaving = true;

  updateCharacterData(currentCharacter).then(() => {
    isSaving = false;
  }).catch(() => {
    isSaving = false;
  });
}

// SETUP EVENT LISTENERS
function setupEventListeners() {
  // Bloqueia interações de edição na ficha alheia antes dos handlers locais.
  // A autorização definitiva da gravação também é validada no Firebase Rules.
  // Captura no document (e não apenas dentro da ficha), pois os modais
  // ficam fora de #app-screen no HTML. Assim os handlers dos modais também
  // ficam protegidos antes de serem executados.
  document.addEventListener("click", (event) => {
    if (canEditActiveCharacter()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const editingControl = target.closest([
      ".btn-mini-step", ".rating-square", ".health-control button",
      ".bowtie-node", '[data-editable="true"]', ".btn-save",
      ".btn-edit-photo", "#btn-edit-banner", "#btn-delete-character",
      "#btn-det-minus", "#btn-det-plus", "#btn-ass-minus", "#btn-ass-plus",
      "#btn-pressure-minus", "#btn-pressure-plus", "#btn-pressure-reset",
      "#btn-save-caracteristicas", "#btn-save-anotacoes", "#btn-save-assimilacoes",
      "#btn-submit-photo-url", "#btn-remove-photo", "#btn-submit-banner-url",
      "#btn-add-item", "#btn-remove-item", ".inventory-add", ".inventory-remove",
      ".btn-inventory-action", ".btn-edit-character"
    ].join(","));
    const modalMutation = target.closest(
      "#photo-modal, #banner-modal, #caracteristicas-modal, #anotacoes-modal, #assimilacoes-modal, #inventario-modal, #item-picker-modal"
    );
    const closeControl = target.closest(
      '[id^="btn-close-"], .modal-close, [data-dismiss="modal"], [aria-label="Fechar"]'
    );
    if (editingControl || (modalMutation && !closeControl && target.closest("button"))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("beforeinput", (event) => {
    if (canEditActiveCharacter()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const editableField = target.closest([
      "#input-character-name", "#character-bio-input",
      "#photo-modal input", "#photo-modal textarea", "#photo-modal select",
      "#banner-modal input", "#banner-modal textarea",
      "#caracteristicas-modal input", "#caracteristicas-modal textarea", "#caracteristicas-modal select",
      "#anotacoes-modal input", "#anotacoes-modal textarea", "#anotacoes-modal select",
      "#assimilacoes-modal input", "#assimilacoes-modal textarea", "#assimilacoes-modal select",
      "#inventario-modal input:not(#item-picker-search)", "#inventario-modal textarea"
    ].join(","));
    if (editableField) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("change", (event) => {
    if (canEditActiveCharacter()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.matches("#photo-file-input, #photo-url-input, #banner-url-input")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Always provide a safe way out of the mandatory first-character screen.
  if (DOM.btnCancelCreation) {
    DOM.btnCancelCreation.addEventListener("click", async () => {
      if (currentUser?.role === "mestre" || currentCharacter?.id) {
        showScreen("app");
      } else {
        await logoutUser();
      }
    });
  }

  // Dedicated Character Creation Form Listener
  if (DOM.creationForm) {
    DOM.creationForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (characterCreationInProgress || !currentUser) return;

      const name = DOM.pageNewCharName ? DOM.pageNewCharName.value.trim() : "";
      if (!name) {
        if (DOM.creationErrorMsg) {
          DOM.creationErrorMsg.textContent = "Por favor digite um nome para o personagem.";
          DOM.creationErrorMsg.style.display = "block";
        }
        return;
      }

      if (DOM.creationErrorMsg) DOM.creationErrorMsg.style.display = "none";
      characterCreationInProgress = true;
      if (DOM.btnSubmitPageCreation) {
        DOM.btnSubmitPageCreation.disabled = true;
        DOM.btnSubmitPageCreation.dataset.originalText = DOM.btnSubmitPageCreation.textContent;
        DOM.btnSubmitPageCreation.textContent = "Salvando personagem...";
      }

      try {
        const details = {
          ocupacao: DOM.pageNewCharOcupacao ? DOM.pageNewCharOcupacao.value.trim() : "",
          eventoMarcante: DOM.pageNewCharEvento ? DOM.pageNewCharEvento.value.trim() : "",
          geracao: DOM.pageNewCharGeracao ? DOM.pageNewCharGeracao.value.trim() : "",
          propositosPessoais: DOM.pageNewCharPropositoPessoal ? DOM.pageNewCharPropositoPessoal.value.trim() : "",
          propositosColetivos: DOM.pageNewCharPropositoColetivo ? DOM.pageNewCharPropositoColetivo.value.trim() : "",
          bannerUrl: DOM.pageNewCharBanner ? DOM.pageNewCharBanner.value.trim() : "",
          photoUrl: DOM.pageNewCharPhoto ? DOM.pageNewCharPhoto.value.trim() : ""
        };

        const isMestre = currentUser && (currentUser.role === "mestre" || isMestreUserEmail(currentUser.email));
        const playerEmail = isMestre && DOM.pageNewCharPlayerEmail
          ? DOM.pageNewCharPlayerEmail.value.trim().toLowerCase()
          : "";
        if (playerEmail) details.playerEmail = playerEmail;
        if (!isMestre) details.ownerName = currentUser.name || currentUser.email;
        const ownerUserId = isMestre ? ("npc_unassigned_" + Date.now()) : currentUser.id;

        const newChar = await createNewCharacter(name, ownerUserId, details);

        if (!isMestre) {
          currentUser.characterId = newChar.id;
          justRegistered = false;
        }

        activeCharacterId = newChar.id;

        // Reset creation inputs
        if (DOM.pageNewCharName) DOM.pageNewCharName.value = "";
        if (DOM.pageNewCharOcupacao) DOM.pageNewCharOcupacao.value = "";
        if (DOM.pageNewCharEvento) DOM.pageNewCharEvento.value = "";
        if (DOM.pageNewCharGeracao) DOM.pageNewCharGeracao.value = "";
        if (DOM.pageNewCharPropositoPessoal) DOM.pageNewCharPropositoPessoal.value = "";
        if (DOM.pageNewCharPropositoColetivo) DOM.pageNewCharPropositoColetivo.value = "";
        if (DOM.pageNewCharBanner) DOM.pageNewCharBanner.value = "";
        if (DOM.pageNewCharPhoto) DOM.pageNewCharPhoto.value = "";
        if (DOM.pageNewCharPlayerEmail) DOM.pageNewCharPlayerEmail.value = "";

        // Render the confirmed saved character immediately while the live
        // Firestore subscription initializes, then leave the creation screen.
        currentCharacter = newChar;
        loadActiveCharacter(newChar.id);
        renderAll();
        showScreen("app");
      } catch (err) {
        if (DOM.creationErrorMsg) {
          DOM.creationErrorMsg.textContent = err.message || "Erro ao criar personagem.";
          DOM.creationErrorMsg.style.display = "block";
        }
      } finally {
        characterCreationInProgress = false;
        if (DOM.btnSubmitPageCreation) {
          DOM.btnSubmitPageCreation.disabled = false;
          DOM.btnSubmitPageCreation.textContent = DOM.btnSubmitPageCreation.dataset.originalText || "Criar Personagem";
        }
      }
    });
  }

  // Auth Tab Switching (Entrar vs Criar Conta)
  if (DOM.tabLogin && DOM.tabRegister) {
    DOM.tabLogin.addEventListener("click", () => {
      currentAuthMode = "login";
      DOM.tabLogin.classList.add("active");
      DOM.tabRegister.classList.remove("active");
      if (DOM.loginSubtitle) DOM.loginSubtitle.textContent = "Portal de Autenticação de Personagens";
      if (DOM.btnLoginSubmit) DOM.btnLoginSubmit.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Entrar com E-mail e Senha';
      if (DOM.googleLoginText) DOM.googleLoginText.textContent = "Entrar com o Google";
      if (DOM.loginErrorMsg) DOM.loginErrorMsg.style.display = "none";
    });

    DOM.tabRegister.addEventListener("click", () => {
      currentAuthMode = "register";
      DOM.tabRegister.classList.add("active");
      DOM.tabLogin.classList.remove("active");
      if (DOM.loginSubtitle) DOM.loginSubtitle.textContent = "Cadastro de Novo Usuário";
      if (DOM.btnLoginSubmit) DOM.btnLoginSubmit.innerHTML = '<i class="fa-solid fa-user-plus"></i> Criar Conta';
      if (DOM.googleLoginText) DOM.googleLoginText.textContent = "Criar Conta com o Google";
      if (DOM.loginErrorMsg) DOM.loginErrorMsg.style.display = "none";
    });
  }

  // Login / Register Form Submission
  DOM.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (authActionInProgress) return;

    const email = DOM.loginEmailInput.value.trim();
    const pass = DOM.loginPasswordInput.value;
    if (!email || !pass) return;

    try {
      if (DOM.chkRememberLogin && DOM.chkRememberLogin.checked) {
        localStorage.setItem("rpg_saved_login_email", email);
      } else {
        localStorage.removeItem("rpg_saved_login_email");
      }
    } catch (e) { }

    if (DOM.loginErrorMsg) DOM.loginErrorMsg.style.display = "none";
    authActionInProgress = true;
    if (DOM.btnLoginSubmit) {
      DOM.btnLoginSubmit.disabled = true;
      DOM.btnLoginSubmit.textContent = "Aguarde...";
    }
    if (DOM.btnGoogleLogin) DOM.btnGoogleLogin.disabled = true;

    try {
      if (currentAuthMode === "register") {
        justRegistered = true;
        const userData = await registerUser(email, pass);
        if (DOM.loginErrorMsg) {
          DOM.loginErrorMsg.textContent = userData?.verificationEmailSent === false
            ? "Conta criada e salva! Porém, o e-mail de verificação não foi enviado. Você ainda pode entrar, mas confirme o endereço para liberar as permissões especiais."
            : "Conta criada e salva! Enviamos um link de verificação. Confirme o endereço e entre novamente para atualizar suas permissões.";
          DOM.loginErrorMsg.style.display = "block";
        }
      } else {
        justRegistered = false;
        await loginUser(email, pass);
      }
    } catch (err) {
      justRegistered = false;
      if (DOM.loginErrorMsg) {
        DOM.loginErrorMsg.textContent = err.message;
        DOM.loginErrorMsg.style.display = "block";
      } else {
        alert(err.message);
      }
    } finally {
      authActionInProgress = false;
      if (DOM.btnLoginSubmit) {
        DOM.btnLoginSubmit.disabled = false;
        DOM.btnLoginSubmit.innerHTML = currentAuthMode === "register"
          ? '<i class="fa-solid fa-user-plus"></i> Criar Conta'
          : '<i class="fa-solid fa-right-to-bracket"></i> Entrar com E-mail e Senha';
      }
      if (DOM.btnGoogleLogin) DOM.btnGoogleLogin.disabled = false;
    }
  });

  // Google Login / Registration Button Listener
  if (DOM.btnGoogleLogin) {
    DOM.btnGoogleLogin.addEventListener("click", async () => {
      if (authActionInProgress) return;
      authActionInProgress = true;
      if (DOM.loginErrorMsg) DOM.loginErrorMsg.style.display = "none";
      if (DOM.btnGoogleLogin) DOM.btnGoogleLogin.disabled = true;
      if (DOM.btnLoginSubmit) DOM.btnLoginSubmit.disabled = true;

      try {
        justRegistered = currentAuthMode === "register";
        await loginWithGoogle();
      } catch (err) {
        justRegistered = false;
        if (DOM.loginErrorMsg) {
          DOM.loginErrorMsg.textContent = err.message;
          DOM.loginErrorMsg.style.display = "block";
        }
      } finally {
        authActionInProgress = false;
        if (DOM.btnGoogleLogin) DOM.btnGoogleLogin.disabled = false;
        if (DOM.btnLoginSubmit) DOM.btnLoginSubmit.disabled = false;
      }
    });
  }

  // Top Logout Button
  DOM.btnTopLogout.addEventListener("click", async () => {
    await logoutUser();
  });

  // Character Switcher Dropdown
  if (DOM.characterSelect) {
    DOM.characterSelect.addEventListener("change", (e) => {
      loadActiveCharacter(e.target.value);
    });
  }

  // Delete Character Button (Top Navbar - Mestre Only)
  if (DOM.btnDeleteCharacter) {
    DOM.btnDeleteCharacter.addEventListener("click", async () => {
      if (!currentCharacter || !activeCharacterId) return;
      const charName = currentCharacter.header?.characterName || "este personagem";
      if (confirm(`Tem certeza que deseja apagar permanentemente o personagem "${charName}"?\n\nEsta ação não poderá ser desfeita.`)) {
        try {
          const idToDelete = activeCharacterId;
          await deleteCharacter(idToDelete);
          const remaining = allCharacters.filter(c => c.id !== idToDelete);
          if (remaining.length > 0) {
            loadActiveCharacter(remaining[0].id);
          } else {
            loadActiveCharacter(null);
          }
        } catch (err) {
          alert(err.message);
        }
      }
    });
  }

  if (DOM.deathLogout) DOM.deathLogout.addEventListener("click", () => logoutUser());

  // Master Panel Modal Listeners
  DOM.btnOpenMestrePanel.addEventListener("click", () => {
    renderMestrePanel();
    DOM.mestrePanelModal.classList.add("active");
  });

  DOM.btnCloseMestrePanel.addEventListener("click", () => {
    DOM.mestrePanelModal.classList.remove("active");
  });

  if (DOM.ambienceSave) DOM.ambienceSave.addEventListener("click", saveCampaignAmbience);
  if (DOM.ambienceEffectsToggle) {
    DOM.ambienceEffectsToggle.addEventListener("click", () => {
      ambienceEffectsEnabled = !ambienceEffectsEnabled;
      try {
        localStorage.setItem("ambienceEffectsEnabled", String(ambienceEffectsEnabled));
      } catch (error) {
        // The toggle still works for this session without local storage.
      }
      applyCampaignAmbience();
      if (DOM.ambienceStatus) {
        DOM.ambienceStatus.textContent = ambienceEffectsEnabled
          ? "Efeitos climáticos ativados neste dispositivo."
          : "Efeitos climáticos pausados neste dispositivo.";
      }
    });
  }
  if (DOM.ambiencePeriod) DOM.ambiencePeriod.addEventListener("change", previewCampaignAmbience);
  if (DOM.ambienceWeather) DOM.ambienceWeather.addEventListener("change", previewCampaignAmbience);
  if (DOM.ambienceMode) DOM.ambienceMode.addEventListener("change", previewCampaignAmbience);

  DOM.mestrePanelGrid.addEventListener("click", async (e) => {
    const target = e.target instanceof Element ? e.target : e.target?.parentElement;
    const reviveBtn = target?.closest(".btn-revive-character");
    if (reviveBtn) {
      const charId = reviveBtn.getAttribute("data-char-id");
      if (!charId || reviveBtn.disabled) return;
      const charName = reviveBtn.getAttribute("data-char-name") || "personagem";
      const restoreLevel = await requestRevivalHealth(charName);
      if (restoreLevel === null) return;
      reviveBtn.disabled = true;
      reviveBtn.setAttribute("aria-busy", "true");
      const originalLabel = reviveBtn.innerHTML;
      reviveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Revivendo...';
      try {
        const revivedCharacter = await setCharacterDeathState(charId, false, restoreLevel);
        allCharacters = allCharacters.map(character =>
          character.id === charId ? revivedCharacter : character
        );
        if (activeCharacterId === charId) {
          currentCharacter = revivedCharacter;
          lastRenderedCharacterSignature = JSON.stringify(revivedCharacter);
          renderAll();
        }
        renderMestrePanel();
      } catch (error) {
        console.error("Falha ao reviver personagem pelo painel do Mestre:", error);
        reviveBtn.disabled = false;
        reviveBtn.removeAttribute("aria-busy");
        reviveBtn.innerHTML = originalLabel;
        alert(`Não foi possível reviver ${charName}. ${error.message || "Verifique sua conexão e as permissões do Firebase."}`);
      }
      return;
    }
    const viewBtn = target?.closest(".btn-mestre-view-char");
    if (viewBtn) {
      const charId = viewBtn.getAttribute("data-char-id");
      loadActiveCharacter(charId);
      DOM.mestrePanelModal.classList.remove("active");
      return;
    }

    const deleteBtn = target?.closest(".btn-mestre-delete-char");
    if (deleteBtn) {
      const charId = deleteBtn.getAttribute("data-char-id");
      const charName = deleteBtn.getAttribute("data-char-name") || "este personagem";

      if (confirm(`Tem certeza que deseja apagar permanentemente o personagem "${charName}"?\n\nEsta ação não poderá ser desfeita.`)) {
        try {
          await deleteCharacter(charId);
          if (activeCharacterId === charId) {
            const remaining = allCharacters.filter(c => c.id !== charId);
            if (remaining.length > 0) {
              loadActiveCharacter(remaining[0].id);
            }
          }
          renderMestrePanel();
          renderCharacterDropdown();
        } catch (err) {
          alert(err.message);
        }
      }
    }
  });

  // Name Editing (Click to edit name)
  DOM.displayCharacterName.addEventListener("click", () => {
    DOM.displayCharacterName.style.display = "none";
    DOM.inputCharacterName.style.display = "block";
    DOM.inputCharacterName.focus();
  });

  DOM.inputCharacterName.addEventListener("blur", () => {
    const newName = DOM.inputCharacterName.value.trim() || "Sem Nome";
    currentCharacter.header.characterName = newName;
    DOM.displayCharacterName.textContent = newName;
    DOM.inputCharacterName.style.display = "none";
    DOM.displayCharacterName.style.display = "block";
    saveCharacterChanges();
  });

  DOM.characterBioInput.addEventListener("blur", () => {
    if (!currentCharacter) return;
    const shortBio = DOM.characterBioInput.value.trim().slice(0, 600);
    if (!currentCharacter.header) currentCharacter.header = {};
    if ((currentCharacter.header.shortBio || "") === shortBio) return;
    currentCharacter.header.shortBio = shortBio;
    saveCharacterChanges();
  });

  DOM.inputCharacterName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") DOM.inputCharacterName.blur();
  });

  // Instintos Clicks & Controls
  DOM.gridInstintos.addEventListener("click", (e) => {
    const sq = e.target.closest(".rating-square");
    if (sq) {
      const key = sq.getAttribute("data-key");
      const val = parseInt(sq.getAttribute("data-val"));
      currentCharacter.instintos[key] = currentCharacter.instintos[key] === val ? val - 1 : val;
      renderInstintos();
      renderSaude();
      checkAndMarkDeath();
      saveCharacterChanges();
      return;
    }

    const btnMinus = e.target.closest(".btn-inst-minus");
    if (btnMinus) {
      const key = btnMinus.getAttribute("data-key");
      currentCharacter.instintos[key] = Math.max(0, (currentCharacter.instintos[key] || 0) - 1);
      renderInstintos();
      renderSaude();
      saveCharacterChanges();
      return;
    }

    const btnPlus = e.target.closest(".btn-inst-plus");
    if (btnPlus) {
      const key = btnPlus.getAttribute("data-key");
      currentCharacter.instintos[key] = Math.min(5, (currentCharacter.instintos[key] || 0) + 1);
      renderInstintos();
      renderSaude();
      saveCharacterChanges();
      return;
    }
  });

  // Conhecimentos Clicks & Controls
  DOM.gridConhecimentos.addEventListener("click", (e) => {
    const dia = e.target.closest(".rating-diamond");
    if (dia) {
      const key = dia.getAttribute("data-key");
      const val = parseInt(dia.getAttribute("data-val"));
      currentCharacter.conhecimentos[key] = currentCharacter.conhecimentos[key] === val ? val - 1 : val;
      renderConhecimentos();
      saveCharacterChanges();
      return;
    }

    const btnMinus = e.target.closest(".btn-con-minus");
    if (btnMinus) {
      const key = btnMinus.getAttribute("data-key");
      currentCharacter.conhecimentos[key] = Math.max(0, (currentCharacter.conhecimentos[key] || 0) - 1);
      renderConhecimentos();
      saveCharacterChanges();
      return;
    }

    const btnPlus = e.target.closest(".btn-con-plus");
    if (btnPlus) {
      const key = btnPlus.getAttribute("data-key");
      currentCharacter.conhecimentos[key] = Math.min(5, (currentCharacter.conhecimentos[key] || 0) + 1);
      renderConhecimentos();
      saveCharacterChanges();
      return;
    }
  });

  // Práticas Clicks & Controls
  DOM.gridPraticas.addEventListener("click", (e) => {
    const dia = e.target.closest(".rating-diamond");
    if (dia) {
      const key = dia.getAttribute("data-key");
      const val = parseInt(dia.getAttribute("data-val"));
      currentCharacter.praticas[key] = currentCharacter.praticas[key] === val ? val - 1 : val;
      renderPraticas();
      saveCharacterChanges();
      return;
    }

    const btnMinus = e.target.closest(".btn-prat-minus");
    if (btnMinus) {
      const key = btnMinus.getAttribute("data-key");
      currentCharacter.praticas[key] = Math.max(0, (currentCharacter.praticas[key] || 0) - 1);
      renderPraticas();
      saveCharacterChanges();
      return;
    }

    const btnPlus = e.target.closest(".btn-prat-plus");
    if (btnPlus) {
      const key = btnPlus.getAttribute("data-key");
      currentCharacter.praticas[key] = Math.min(5, (currentCharacter.praticas[key] || 0) + 1);
      renderPraticas();
      saveCharacterChanges();
      return;
    }
  });

  // Saúde: dano sempre consome exatamente uma gota do primeiro nível disponível (6 → 1).
  DOM.saudeLevelsStack.addEventListener("click", (e) => {
    const drop = e.target.closest(".health-drop");
    const btnMinus = e.target.closest(".btn-saude-minus");
    const btnPlus = e.target.closest(".btn-saude-plus");

    if (!currentCharacter || (!drop && !btnMinus && !btnPlus)) return;
    if (!currentCharacter.saude) currentCharacter.saude = {};

    if (drop || btnMinus) {
      const key = (drop || btnMinus).getAttribute("data-key");
      const currentValue = Math.max(0, Math.min(10, Number(currentCharacter.saude[key] ?? 10)));
      const damageLevel = getCurrentDamageHealthLevel();
      if (!damageLevel || damageLevel.key !== key || currentValue <= 0) return;

      // Tocar em qualquer gota ativa causa apenas 1 ponto de dano;
      // não permite saltar diretamente para a quantidade indicada pelo ícone.
      if (drop && Number(drop.getAttribute("data-val")) > currentValue) return;
      currentCharacter.saude[key] = currentValue - 1;
    } else {
      const key = btnPlus.getAttribute("data-key");
      const recoveryLevel = getCurrentRecoveryHealthLevel();
      if (!recoveryLevel || recoveryLevel.key !== key) return;
      const currentValue = Math.max(0, Math.min(10, Number(currentCharacter.saude[key] ?? 10)));
      if (currentValue >= 10) return;
      currentCharacter.saude[key] = currentValue + 1;
    }

    currentCharacter.saude = normalizeHealthHierarchy(currentCharacter.saude).health;
    renderSaude();
    checkAndMarkDeath();
    saveCharacterChanges();
  });

  // Determinação & Assimilação Track Listeners (Soma sempre 10)
  DOM.btnDetMinus.addEventListener("click", () => {
    if (!currentCharacter) return;
    if (!currentCharacter.determinacaoAssimilacao) {
      currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
    }
    const curDet = Math.max(0, Math.min(10, currentCharacter.determinacaoAssimilacao.determinacao ?? 5));
    const newDet = Math.max(0, curDet - 1);
    currentCharacter.determinacaoAssimilacao.determinacao = newDet;
    currentCharacter.determinacaoAssimilacao.assimilacao = 10 - newDet;
    renderDeterminacaoAssimilacao();
    saveCharacterChanges();
  });

  DOM.btnDetPlus.addEventListener("click", () => {
    if (!currentCharacter) return;
    if (!currentCharacter.determinacaoAssimilacao) {
      currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
    }
    const curDet = Math.max(0, Math.min(10, currentCharacter.determinacaoAssimilacao.determinacao ?? 5));
    const newDet = Math.min(10, curDet + 1);
    currentCharacter.determinacaoAssimilacao.determinacao = newDet;
    currentCharacter.determinacaoAssimilacao.assimilacao = 10 - newDet;
    renderDeterminacaoAssimilacao();
    saveCharacterChanges();
  });

  DOM.btnAssMinus.addEventListener("click", () => {
    if (!currentCharacter) return;
    if (!currentCharacter.determinacaoAssimilacao) {
      currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
    }
    const curAss = Math.max(0, Math.min(10, currentCharacter.determinacaoAssimilacao.assimilacao ?? 5));
    const newAss = Math.max(0, curAss - 1);
    currentCharacter.determinacaoAssimilacao.assimilacao = newAss;
    currentCharacter.determinacaoAssimilacao.determinacao = 10 - newAss;
    renderDeterminacaoAssimilacao();
    saveCharacterChanges();
  });

  DOM.btnAssPlus.addEventListener("click", () => {
    if (!currentCharacter) return;
    if (!currentCharacter.determinacaoAssimilacao) {
      currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
    }
    const curAss = Math.max(0, Math.min(10, currentCharacter.determinacaoAssimilacao.assimilacao ?? 5));
    const newAss = Math.min(10, curAss + 1);
    currentCharacter.determinacaoAssimilacao.assimilacao = newAss;
    currentCharacter.determinacaoAssimilacao.determinacao = 10 - newAss;
    renderDeterminacaoAssimilacao();
    saveCharacterChanges();
  });

  DOM.bowtieTrack.addEventListener("click", (e) => {
    const node = e.target.closest(".bowtie-node");
    if (!node || !currentCharacter) return;

    if (!currentCharacter.determinacaoAssimilacao) {
      currentCharacter.determinacaoAssimilacao = { determinacao: 5, assimilacao: 5 };
    }

    const step = parseInt(node.getAttribute("data-step"), 10);
    const curDet = Math.max(0, Math.min(10, currentCharacter.determinacaoAssimilacao.determinacao ?? 5));

    // Se clicar exatamente no nó da ponta de determinação, permite reduzir em 1 (ou zerar)
    if (curDet === step) {
      currentCharacter.determinacaoAssimilacao.determinacao = step - 1;
    } else {
      currentCharacter.determinacaoAssimilacao.determinacao = step;
    }

    currentCharacter.determinacaoAssimilacao.assimilacao = 10 - currentCharacter.determinacaoAssimilacao.determinacao;
    renderDeterminacaoAssimilacao();
    saveCharacterChanges();
  });

  // Create Character (Header Button for Mestre -> Direct to dedicated Creation Screen)
  if (DOM.btnCreateCharacter) {
    DOM.btnCreateCharacter.addEventListener("click", () => {
      showScreen("create-char");
    });
  }

  DOM.btnCloseCreateChar.addEventListener("click", () => {
    DOM.createCharModal.classList.remove("active");
  });

  DOM.btnSubmitCreateChar.addEventListener("click", async () => {
    const isMestre = currentUser && currentUser.role === "mestre";
    if (!isMestre && !justRegistered) {
      alert("Usuários já cadastrados não têm permissão para criar novos personagens.");
      DOM.createCharModal.classList.remove("active");
      return;
    }

    const name = DOM.newCharNameInput.value.trim();
    if (!name) return alert("Por favor digite um nome para o personagem.");

    const newChar = await createNewCharacter(name, currentUser ? currentUser.id : "user_guest");
    if (currentUser) {
      currentUser.characterId = newChar.id;
    }
    DOM.createCharModal.classList.remove("active");
    if (DOM.createCharWelcomeMsg) DOM.createCharWelcomeMsg.style.display = "none";
    DOM.newCharNameInput.value = "";
    renderAll();
    loadActiveCharacter(newChar.id);
  });

  // Banner Modal
  DOM.btnEditBanner.addEventListener("click", () => {
    DOM.bannerUrlInput.value = currentCharacter.header.bannerUrl || "";
    DOM.bannerModal.classList.add("active");
  });

  DOM.btnCloseBannerModal.addEventListener("click", () => {
    DOM.bannerModal.classList.remove("active");
  });

  DOM.btnSubmitBannerUrl.addEventListener("click", () => {
    const url = DOM.bannerUrlInput.value.trim();
    if (url) {
      currentCharacter.header.bannerUrl = url;
      DOM.bannerImg.src = url;
      saveCharacterChanges();
    }
    DOM.bannerModal.classList.remove("active");
  });

  // Character Photo Modal & Fallback
  if (DOM.characterPhotoImg) {
    DOM.characterPhotoImg.addEventListener("error", () => {
      DOM.characterPhotoImg.style.display = "none";
      if (DOM.characterPhotoPlaceholder) DOM.characterPhotoPlaceholder.style.display = "flex";
    });
  }

  const getPhotoFramingFromControls = () => ({
    photoScale: DOM.photoZoom?.value ?? 100,
    photoPositionX: DOM.photoPositionX?.value ?? 50,
    photoPositionY: DOM.photoPositionY?.value ?? 50
  });

  const updatePhotoPreview = (url) => {
    const clean = (url || "").trim();
    if (DOM.photoModalPreview && DOM.photoModalPreviewEmpty) {
      if (clean) {
        DOM.photoModalPreview.src = clean;
        DOM.photoModalPreview.style.display = "block";
        DOM.photoModalPreviewEmpty.style.display = "none";
        applyPhotoFraming(DOM.photoModalPreview, getPhotoFramingFromControls());
      } else {
        DOM.photoModalPreview.removeAttribute("src");
        DOM.photoModalPreview.style.display = "none";
        DOM.photoModalPreviewEmpty.style.display = "flex";
      }
    }
    if (DOM.photoZoomValue) DOM.photoZoomValue.value = `${DOM.photoZoom?.value || 100}%`;
    if (DOM.photoPositionXValue) DOM.photoPositionXValue.value = `${DOM.photoPositionX?.value || 50}%`;
    if (DOM.photoPositionYValue) DOM.photoPositionYValue.value = `${DOM.photoPositionY?.value || 50}%`;
    if (DOM.btnRemovePhoto) DOM.btnRemovePhoto.style.display = clean ? "inline-flex" : "none";
  };

  if (DOM.photoModalPreview) {
    DOM.photoModalPreview.addEventListener("error", () => {
      DOM.photoModalPreview.style.display = "none";
      if (DOM.photoModalPreviewEmpty) DOM.photoModalPreviewEmpty.style.display = "flex";
    });
  }

  const openPhotoModal = () => {
    if (!currentCharacter || !DOM.photoModal) return;
    const header = currentCharacter.header || {};
    const currentUrl = header.photoUrl || "";
    pendingPhotoDataUrl = null;
    if (DOM.photoZoom) DOM.photoZoom.value = header.photoScale ?? 100;
    if (DOM.photoPositionX) DOM.photoPositionX.value = header.photoPositionX ?? 50;
    if (DOM.photoPositionY) DOM.photoPositionY.value = header.photoPositionY ?? 50;
    if (DOM.photoFileInput) DOM.photoFileInput.value = "";
    if (DOM.photoUrlInput) {
      DOM.photoUrlInput.value = currentUrl.startsWith("data:") ? "" : currentUrl;
    }
    updatePhotoPreview(currentUrl);
    DOM.photoModal.classList.add("active");
  };

  if (DOM.characterPhotoCard) {
    DOM.characterPhotoCard.addEventListener("click", openPhotoModal);
  }
  if (DOM.btnEditPhoto) {
    DOM.btnEditPhoto.addEventListener("click", (e) => {
      e.stopPropagation();
      openPhotoModal();
    });
  }
  if (DOM.btnClosePhotoModal) {
    DOM.btnClosePhotoModal.addEventListener("click", () => {
      DOM.photoModal.classList.remove("active");
    });
  }
  if (DOM.photoModal) {
    DOM.photoModal.addEventListener("click", (e) => {
      if (e.target === DOM.photoModal) DOM.photoModal.classList.remove("active");
    });
  }
  if (DOM.photoUrlInput) {
    DOM.photoUrlInput.addEventListener("input", () => {
      pendingPhotoDataUrl = null;
      if (DOM.photoFileInput) DOM.photoFileInput.value = "";
      updatePhotoPreview(DOM.photoUrlInput.value);
    });
  }
  if (DOM.photoFileInput) {
    DOM.photoFileInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressedUrl = await compressImageFileToDataUrl(file, 400, 0.82);
        pendingPhotoDataUrl = compressedUrl;
        if (DOM.photoUrlInput) DOM.photoUrlInput.value = "";
        updatePhotoPreview(compressedUrl);
      } catch (err) {
        alert("Não foi possível processar esta imagem. Tente outro arquivo ou informe uma URL.");
      }
    });
  }
  if (DOM.btnSubmitPhotoUrl) {
    DOM.btnSubmitPhotoUrl.addEventListener("click", () => {
      if (!currentCharacter) return;
      if (!currentCharacter.header) currentCharacter.header = {};
      const inputUrl = DOM.photoUrlInput ? DOM.photoUrlInput.value.trim() : "";
      const nextUrl = pendingPhotoDataUrl || inputUrl || currentCharacter.header.photoUrl || "";
      if (nextUrl) currentCharacter.header.photoUrl = nextUrl;
      Object.assign(currentCharacter.header, getPhotoFramingFromControls());
      renderCharacterPhoto(nextUrl, currentCharacter.header);
      saveCharacterChanges();
      pendingPhotoDataUrl = null;
      DOM.photoModal.classList.remove("active");
    });
  }
  const resetPhotoFramingControls = () => {
    if (DOM.photoZoom) DOM.photoZoom.value = 100;
    if (DOM.photoPositionX) DOM.photoPositionX.value = 50;
    if (DOM.photoPositionY) DOM.photoPositionY.value = 50;
  };
  const refreshPhotoPreview = () => {
    const url = pendingPhotoDataUrl || DOM.photoUrlInput?.value.trim() || currentCharacter?.header?.photoUrl || "";
    updatePhotoPreview(url);
  };
  [DOM.photoZoom, DOM.photoPositionX, DOM.photoPositionY].forEach((control) => {
    if (control) control.addEventListener("input", refreshPhotoPreview);
  });
  if (DOM.btnResetPhotoFraming) {
    DOM.btnResetPhotoFraming.addEventListener("click", () => {
      resetPhotoFramingControls();
      refreshPhotoPreview();
    });
  }

  if (DOM.btnRemovePhoto) {
    DOM.btnRemovePhoto.addEventListener("click", () => {
      if (!currentCharacter) return;
      if (!currentCharacter.header) currentCharacter.header = {};
      currentCharacter.header.photoUrl = "";
      currentCharacter.header.photoScale = 100;
      currentCharacter.header.photoPositionX = 50;
      currentCharacter.header.photoPositionY = 50;
      resetPhotoFramingControls();
      pendingPhotoDataUrl = null;
      if (DOM.photoUrlInput) DOM.photoUrlInput.value = "";
      if (DOM.photoFileInput) DOM.photoFileInput.value = "";
      renderCharacterPhoto("");
      saveCharacterChanges();
      DOM.photoModal.classList.remove("active");
    });
  }

  // =====================================================
  // CARACTERÍSTICAS MODAL
  // =====================================================
  if (DOM.btnOpenCaracteristicas) {
    DOM.btnOpenCaracteristicas.addEventListener("click", () => {
      if (!currentCharacter) return;
      const c = currentCharacter.caracteristicas || {};
      const h = currentCharacter.header || {};
      if (DOM.caractEventoMarcante) DOM.caractEventoMarcante.value = c.eventoMarcante ?? h.eventoMarcante ?? "";
      if (DOM.caractOcupacao) DOM.caractOcupacao.value = c.ocupacao ?? h.ocupacao ?? "";
      if (DOM.caractGeracao) DOM.caractGeracao.value = c.geracao ?? h.geracao ?? "";
      if (DOM.caractPropositosPessoais) DOM.caractPropositosPessoais.value = c.propositosPessoais ?? h.propositosPessoais ?? "";
      if (DOM.caractPropositosColetivos) DOM.caractPropositosColetivos.value = c.propositosColetivos ?? h.propositosColetivos ?? "";
      if (DOM.caractVirtude) DOM.caractVirtude.value = c.virtude || "";
      if (DOM.caractVicio) DOM.caractVicio.value = c.vicio || "";
      if (DOM.caractAparencia) DOM.caractAparencia.value = c.aparencia || "";
      if (DOM.caractPersonalidade) DOM.caractPersonalidade.value = c.personalidade || "";
      if (DOM.caractHistorico) DOM.caractHistorico.value = c.historico || "";
      if (DOM.caractLigacao) DOM.caractLigacao.value = c.ligacao || "";
      if (DOM.caractSegredo) DOM.caractSegredo.value = c.segredo || "";
      DOM.caracteristicasModal.classList.add("active");
    });
  }

  if (DOM.btnCloseCaracteristicas) {
    DOM.btnCloseCaracteristicas.addEventListener("click", () => {
      DOM.caracteristicasModal.classList.remove("active");
    });
  }

  if (DOM.btnSaveCaracteristicas) {
    DOM.btnSaveCaracteristicas.addEventListener("click", () => {
      if (!currentCharacter) return;
      if (!currentCharacter.caracteristicas) currentCharacter.caracteristicas = {};
      currentCharacter.caracteristicas.eventoMarcante = DOM.caractEventoMarcante?.value.trim() || "";
      currentCharacter.caracteristicas.ocupacao = DOM.caractOcupacao?.value.trim() || "";
      currentCharacter.caracteristicas.geracao = DOM.caractGeracao?.value.trim() || "";
      currentCharacter.caracteristicas.propositosPessoais = DOM.caractPropositosPessoais?.value.trim() || "";
      currentCharacter.caracteristicas.propositosColetivos = DOM.caractPropositosColetivos?.value.trim() || "";
      if (currentCharacter.header) {
        delete currentCharacter.header.eventoMarcante;
        delete currentCharacter.header.ocupacao;
        delete currentCharacter.header.geracao;
        delete currentCharacter.header.propositosPessoais;
        delete currentCharacter.header.propositosColetivos;
      }
      currentCharacter.caracteristicas.virtude = DOM.caractVirtude?.value.trim() || "";
      currentCharacter.caracteristicas.vicio = DOM.caractVicio?.value.trim() || "";
      currentCharacter.caracteristicas.aparencia = DOM.caractAparencia?.value.trim() || "";
      currentCharacter.caracteristicas.personalidade = DOM.caractPersonalidade?.value.trim() || "";
      currentCharacter.caracteristicas.historico = DOM.caractHistorico?.value.trim() || "";
      currentCharacter.caracteristicas.ligacao = DOM.caractLigacao?.value.trim() || "";
      currentCharacter.caracteristicas.segredo = DOM.caractSegredo?.value.trim() || "";
      saveCharacterChanges();
      DOM.caracteristicasModal.classList.remove("active");
    });
  }

  // Click outside to close Características
  if (DOM.caracteristicasModal) {
    DOM.caracteristicasModal.addEventListener("click", (e) => {
      if (e.target === DOM.caracteristicasModal) DOM.caracteristicasModal.classList.remove("active");
    });
  }

  // =====================================================
  // ANOTAÇÕES MODAL — with tab switching
  // =====================================================
  if (DOM.btnOpenAnotacoes) {
    DOM.btnOpenAnotacoes.addEventListener("click", () => {
      if (!currentCharacter) return;
      const a = currentCharacter.anotacoes || {};
      if (DOM.anotacaoSessao) DOM.anotacaoSessao.value = a.sessao || "";
      if (DOM.anotacaoPessoais) DOM.anotacaoPessoais.value = a.pessoais || "";
      if (DOM.anotacaoMissoes) DOM.anotacaoMissoes.value = a.missoes || "";
      DOM.anotacoesModal.classList.add("active");
    });
  }

  if (DOM.btnCloseAnotacoes) {
    DOM.btnCloseAnotacoes.addEventListener("click", () => {
      DOM.anotacoesModal.classList.remove("active");
    });
  }

  // Tab switching inside Anotações
  if (DOM.anotacoesModal) {
    DOM.anotacoesModal.addEventListener("click", (e) => {
      const tab = e.target.closest(".anotacao-tab");
      if (tab) {
        const target = tab.getAttribute("data-tab");
        // Update active tab
        DOM.anotacoesModal.querySelectorAll(".anotacao-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        // Show/hide panels
        DOM.anotacoesModal.querySelectorAll(".anotacao-panel").forEach(p => p.style.display = "none");
        const panel = document.getElementById(`anotacao-panel-${target}`);
        if (panel) panel.style.display = "block";
        return;
      }
      // Click outside to close
      if (e.target === DOM.anotacoesModal) DOM.anotacoesModal.classList.remove("active");
    });
  }

  if (DOM.btnSaveAnotacoes) {
    DOM.btnSaveAnotacoes.addEventListener("click", () => {
      if (!currentCharacter) return;
      if (!currentCharacter.anotacoes) currentCharacter.anotacoes = {};
      currentCharacter.anotacoes.sessao = DOM.anotacaoSessao?.value || "";
      currentCharacter.anotacoes.pessoais = DOM.anotacaoPessoais?.value || "";
      currentCharacter.anotacoes.missoes = DOM.anotacaoMissoes?.value || "";
      saveCharacterChanges();
      // Show "Salvo!" indicator
      if (DOM.anotacoesSavedIndicator) {
        DOM.anotacoesSavedIndicator.style.display = "inline-flex";
        DOM.anotacoesSavedIndicator.style.animation = "none";
        // Force reflow to restart animation
        void DOM.anotacoesSavedIndicator.offsetWidth;
        DOM.anotacoesSavedIndicator.style.animation = "";
        setTimeout(() => {
          if (DOM.anotacoesSavedIndicator) DOM.anotacoesSavedIndicator.style.display = "none";
        }, 2600);
      }
    });
  }

  // =====================================================
  // ASSIMILAÇÕES MODAL
  // =====================================================
  if (DOM.btnOpenAssimilacoes) {
    DOM.btnOpenAssimilacoes.addEventListener("click", () => {
      if (!currentCharacter) return;
      renderAssimilacoesModal();
      DOM.assimilacoesModal.classList.add("active");
    });
  }

  if (DOM.btnCloseAssimilacoes) {
    DOM.btnCloseAssimilacoes.addEventListener("click", () => {
      DOM.assimilacoesModal.classList.remove("active");
    });
  }

  if (DOM.assimilacoesModal) {
    DOM.assimilacoesModal.addEventListener("click", (e) => {
      if (e.target === DOM.assimilacoesModal) DOM.assimilacoesModal.classList.remove("active");
    });
  }

  if (DOM.btnSaveAssimilacoes) {
    DOM.btnSaveAssimilacoes.addEventListener("click", () => {
      if (!currentCharacter) return;
      if (!currentCharacter.assimilacoes) currentCharacter.assimilacoes = {};
      currentCharacter.assimilacoes.habilidades = DOM.assimHabilidades?.value || "";
      saveCharacterChanges();
      DOM.assimilacoesModal.classList.remove("active");
    });
  }

  // Teste de Assimilação Roller
  if (DOM.btnRollAssimilacao) {
    DOM.btnRollAssimilacao.addEventListener("click", handleRollTesteAssimilacao);
  }

  if (DOM.btnClarezaAnular) {
    DOM.btnClarezaAnular.addEventListener("click", handleClarezaAnularRollC);
  }

  if (DOM.btnPressureMinus) {
    DOM.btnPressureMinus.addEventListener("click", () => handleAdjustPressaoAcumulada(-1));
  }
  if (DOM.btnPressurePlus) {
    DOM.btnPressurePlus.addEventListener("click", () => handleAdjustPressaoAcumulada(1));
  }
  if (DOM.btnPressureReset) {
    DOM.btnPressureReset.addEventListener("click", handleResetPressaoAcumulada);
  }

  // Catálogo Picker Modal Events
  if (DOM.btnOpenMutacoesPicker) {
    DOM.btnOpenMutacoesPicker.addEventListener("click", () => {
      if (!DOM.mutacoesPickerModal) return;
      renderMutacoesPicker();
      DOM.mutacoesPickerModal.classList.add("active");
    });
  }

  if (DOM.btnCloseMutacoesPicker) {
    DOM.btnCloseMutacoesPicker.addEventListener("click", () => {
      if (DOM.mutacoesPickerModal) DOM.mutacoesPickerModal.classList.remove("active");
    });
  }

  if (DOM.mutacoesPickerModal) {
    DOM.mutacoesPickerModal.addEventListener("click", (e) => {
      if (e.target === DOM.mutacoesPickerModal) DOM.mutacoesPickerModal.classList.remove("active");
    });
  }

  if (DOM.mutSearchInput) {
    DOM.mutSearchInput.addEventListener("input", () => {
      renderMutacoesPicker();
    });
  }

  if (DOM.mutLevelSelect) {
    DOM.mutLevelSelect.addEventListener("change", () => {
      renderMutacoesPicker();
    });
  }

  // Category tab filters
  const mutCatTabs = document.querySelectorAll(".mut-tab-btn");
  mutCatTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      mutCatTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentMutFilterCat = tab.getAttribute("data-cat") || "";
      renderMutacoesPicker();
    });
  });

  // =====================================================
  // INVENTÁRIO MODAL
  // =====================================================
  if (DOM.btnOpenInventario) {
    DOM.btnOpenInventario.addEventListener("click", () => {
      if (!currentCharacter) return;
      renderInventarioModal();
      DOM.inventarioModal.classList.add("active");
    });
  }
  if (DOM.btnCloseInventario) {
    DOM.btnCloseInventario.addEventListener("click", () => {
      DOM.inventarioModal.classList.remove("active");
    });
  }
  if (DOM.inventarioModal) {
    DOM.inventarioModal.addEventListener("click", (e) => {
      if (e.target === DOM.inventarioModal) DOM.inventarioModal.classList.remove("active");
    });
  }

  // Item Picker Modal
  if (DOM.btnCloseItemPicker) {
    DOM.btnCloseItemPicker.addEventListener("click", () => {
      DOM.itemPickerModal.classList.remove("active");
    });
  }
  if (DOM.itemPickerModal) {
    DOM.itemPickerModal.addEventListener("click", (e) => {
      if (e.target === DOM.itemPickerModal) DOM.itemPickerModal.classList.remove("active");
    });
  }
  if (DOM.itemPickerSearch) {
    DOM.itemPickerSearch.addEventListener("input", () => renderItemPicker());
  }

  // Filter buttons
  document.querySelectorAll(".inv-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".inv-filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderItemPicker();
    });
  });

  setupDiceBalloonListeners();
}

// =====================================================
// ITEM CATALOG — Full RPG item database
// =====================================================
const ITEM_CATALOG = [
  // Escassez 0 — Abundante
  { id: "taco_pregos", nome: "Taco c/ Pregos", tipo: "arma", escassez: 0, espacos: 1, icon: "fa-baseball-bat-ball", caracteristicas: ["Improvisado", "Letal"], qualidadeBase: 2, usos: null },
  { id: "escudo_barril", nome: "Escudo de Barril", tipo: "protecao", escassez: 0, espacos: 1, icon: "fa-shield", caracteristicas: ["Frágil", "Protetivo"], qualidadeBase: 2, usos: null },
  { id: "pedra", nome: "Pedra / Tijolo", tipo: "arma", escassez: 0, espacos: 1, icon: "fa-circle", caracteristicas: ["Improvisado", "Uso Único"], qualidadeBase: 1, usos: 1 },
  // Escassez 1 — Corriqueiro
  { id: "faca", nome: "Faca", tipo: "arma", escassez: 1, espacos: 1, icon: "fa-knife", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "lanca", nome: "Lança", tipo: "arma", escassez: 1, espacos: 1, icon: "fa-location-arrow", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "cano", nome: "Cano Metálico", tipo: "arma", escassez: 1, espacos: 1, icon: "fa-pipe-section", caracteristicas: ["Improvisado"], qualidadeBase: 2, usos: null },
  { id: "corda", nome: "Corda 15m", tipo: "ferramenta", escassez: 1, espacos: 1, icon: "fa-link", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "rede_dormir", nome: "Rede de Dormir", tipo: "sobrevivencia", escassez: 1, espacos: 1, icon: "fa-bed", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "rede_pesca", nome: "Rede de Pesca", tipo: "ferramenta", escassez: 1, espacos: 1, icon: "fa-fish", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "amuleto", nome: "Amuleto", tipo: "documento", escassez: 1, espacos: 0, icon: "fa-gem", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "barras_nutrientes", nome: "Barras de Nutrientes", tipo: "consumivel", escassez: 1, espacos: 1, icon: "fa-bread-slice", caracteristicas: ["Restaurador"], qualidadeBase: 3, usos: 6 },
  { id: "escudo_anti", nome: "Escudo Anti-tumulto", tipo: "protecao", escassez: 1, espacos: 1, icon: "fa-shield-halved", caracteristicas: ["Protetivo"], qualidadeBase: 3, usos: null },
  { id: "faca_combate", nome: "Faca de Combate", tipo: "arma", escassez: 1, espacos: 1, icon: "fa-knife", caracteristicas: ["Ágil"], qualidadeBase: 3, usos: null },
  { id: "machado_guerra", nome: "Machado de Guerra", tipo: "arma", escassez: 1, espacos: 1, icon: "fa-axe", caracteristicas: ["Letal"], qualidadeBase: 3, usos: null },
  // Escassez 2 — Comum
  { id: "facao", nome: "Facão", tipo: "arma", escassez: 2, espacos: 1, icon: "fa-knife", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "machado", nome: "Machado", tipo: "arma", escassez: 2, espacos: 1, icon: "fa-axe", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "pe_cabra", nome: "Pé de Cabra", tipo: "ferramenta", escassez: 2, espacos: 1, icon: "fa-wrench", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "caderno", nome: "Caderno de Notas", tipo: "documento", escassez: 2, espacos: 0, icon: "fa-book", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "velas", nome: "Caixa de Velas", tipo: "ferramenta", escassez: 2, espacos: 1, icon: "fa-fire-flame-simple", caracteristicas: ["Iluminador"], qualidadeBase: 2, usos: 6 },
  { id: "curativos", nome: "Curativos", tipo: "medico", escassez: 2, espacos: 1, icon: "fa-bandage", caracteristicas: ["Restaurador"], qualidadeBase: 3, usos: 3 },
  { id: "ferramentas", nome: "Ferramentas", tipo: "ferramenta", escassez: 2, espacos: 1, icon: "fa-screwdriver-wrench", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "gazuas", nome: "Gazuas", tipo: "ferramenta", escassez: 2, espacos: 0, icon: "fa-key", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "saco_dormir", nome: "Saco de Dormir", tipo: "sobrevivencia", escassez: 2, espacos: 1, icon: "fa-bed", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "cota_malha", nome: "Cota de Malha Longa", tipo: "protecao", escassez: 2, espacos: 2, icon: "fa-shield", caracteristicas: ["Armadura", "Pesado"], qualidadeBase: 3, usos: null },
  { id: "lanterna", nome: "Lanterna", tipo: "ferramenta", escassez: 2, espacos: 0, icon: "fa-lightbulb", caracteristicas: ["Iluminador", "Discreto"], qualidadeBase: 3, usos: null },
  { id: "mochila_camp", nome: "Mochila de Acampamento", tipo: "utensilio", escassez: 2, espacos: 0, icon: "fa-backpack", caracteristicas: ["Espaçoso", "Espaçoso"], qualidadeBase: 3, usos: null },
  { id: "kit_escrita", nome: "Kit de Escrita", tipo: "documento", escassez: 2, espacos: 0, icon: "fa-pen-nib", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "aljava", nome: "Aljava c/ 10 Flechas", tipo: "arma", escassez: 2, espacos: 1, icon: "fa-bow-arrow", caracteristicas: [], qualidadeBase: 3, usos: 10 },
  // Escassez 3 — Incomum
  { id: "bussola", nome: "Bússola", tipo: "ferramenta", escassez: 3, espacos: 0, icon: "fa-compass", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "arco", nome: "Arco", tipo: "arma", escassez: 3, espacos: 1, icon: "fa-bullseye", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "livros", nome: "Livros", tipo: "documento", escassez: 3, espacos: 0, icon: "fa-book-open", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "mapas", nome: "Mapas", tipo: "documento", escassez: 3, espacos: 0, icon: "fa-map", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "sinalizador", nome: "Sinalizador", tipo: "ferramenta", escassez: 3, espacos: 1, icon: "fa-fire", caracteristicas: ["Uso Único", "Inflamável"], qualidadeBase: 3, usos: 1 },
  { id: "tenda", nome: "Tenda Desmontável", tipo: "sobrevivencia", escassez: 3, espacos: 1, icon: "fa-tent", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "abaco", nome: "Ábaco", tipo: "documento", escassez: 3, espacos: 0, icon: "fa-calculator", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "espelho", nome: "Espelho", tipo: "ferramenta", escassez: 3, espacos: 0, icon: "fa-circle", caracteristicas: ["Discreto"], qualidadeBase: 3, usos: null },
  { id: "espada", nome: "Espada", tipo: "arma", escassez: 3, espacos: 1, icon: "fa-swords", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "caneta_adren", nome: "Caneta de Adrenalina", tipo: "medico", escassez: 3, espacos: 0, icon: "fa-syringe", caracteristicas: ["Adrenalina", "Discreto"], qualidadeBase: 3, usos: 6 },
  { id: "colete_tatico", nome: "Colete Tático", tipo: "protecao", escassez: 3, espacos: 1, icon: "fa-vest", caracteristicas: ["Armadura"], qualidadeBase: 3, usos: null },
  { id: "escudo_tatico", nome: "Escudo Tático", tipo: "protecao", escassez: 3, espacos: 1, icon: "fa-shield-halved", caracteristicas: ["Protetivo", "Durável"], qualidadeBase: 3, usos: null },
  { id: "katana", nome: "Katana", tipo: "arma", escassez: 3, espacos: 1, icon: "fa-swords", caracteristicas: ["Ágil", "Eficiente"], qualidadeBase: 3, usos: null },
  { id: "kit_socorros", nome: "Kit de Primeiros Socorros", tipo: "medico", escassez: 3, espacos: 1, icon: "fa-kit-medical", caracteristicas: ["Uso Único", "Medicinal"], qualidadeBase: 3, usos: 1 },
  { id: "revolver", nome: "Revólver", tipo: "arma", escassez: 3, espacos: 1, icon: "fa-gun", caracteristicas: ["Letal", "Eficiente"], qualidadeBase: 3, usos: null },
  // Escassez 4 — Atípico
  { id: "manto_camuflado", nome: "Manto Camuflado", tipo: "utensilio", escassez: 4, espacos: 1, icon: "fa-user-secret", caracteristicas: [], qualidadeBase: 3, usos: null },
  { id: "canivete", nome: "Canivete", tipo: "arma", escassez: 4, espacos: 0, icon: "fa-knife", caracteristicas: ["Ágil", "Discreto"], qualidadeBase: 3, usos: null },
  { id: "granada", nome: "Granada", tipo: "arma", escassez: 4, espacos: 0, icon: "fa-bomb", caracteristicas: ["Explosivo", "Uso Único", "Discreto"], qualidadeBase: 3, usos: 1 },
  { id: "lanca_chamas", nome: "Lança-chamas", tipo: "arma", escassez: 4, espacos: 2, icon: "fa-fire", caracteristicas: ["Inflamável", "Pesado"], qualidadeBase: 3, usos: null },
  { id: "mala_medico", nome: "Mala de Médico de Combate", tipo: "medico", escassez: 4, espacos: 1, icon: "fa-briefcase-medical", caracteristicas: ["Medicinal"], qualidadeBase: 3, usos: 6 },
  // Escassez 5 — Raro
  { id: "kit_cirurgia", nome: "Kit Completo de Cirurgia", tipo: "medico", escassez: 5, espacos: 2, icon: "fa-briefcase-medical", caracteristicas: ["Medicinal", "Pesado"], qualidadeBase: 3, usos: 10 },
  { id: "equip_militar", nome: "Equipamento Militar", tipo: "protecao", escassez: 5, espacos: 2, icon: "fa-shield", caracteristicas: ["Armadura", "Pesado", "Durável"], qualidadeBase: 4, usos: null },
];

// Quality labels
const QUALIDADE_LABELS = ["Quebrado", "Defeituoso", "Comprometido", "Padrão", "Reforçado", "Superior", "Obra-Prima"];
const QUALIDADE_COLORS = ["#5a5a5a", "#c82036", "#c87020", "#8c8c50", "#4a9060", "#2a60a8", "#8020b8"];
const ESCASSEZ_LABELS = ["Abundante", "Corriqueiro", "Comum", "Incomum", "Atípico", "Raro", "Quase Extinto"];

// Capacidade padrão
const CAP_CORPO = 3;
const CAP_MOCHILA = 6;

function itemTemCaracteristica(item, nome) {
  return Array.isArray(item?.caracteristicas) && item.caracteristicas.includes(nome);
}

// Discreto não ocupa espaço; Pesado ocupa dois. O fallback preserva
// inventários antigos que ainda não tenham o campo espacos preenchido.
function espacosDoItem(item) {
  if (itemTemCaracteristica(item, "Discreto")) return 0;
  if (itemTemCaracteristica(item, "Pesado")) return 2;
  const valor = Number(item?.espacos);
  return Number.isFinite(valor) && valor >= 0 ? valor : 1;
}

function capacidadeMochila(itens) {
  const bonusEspacoso = (itens || []).reduce((total, item) => {
    const qtd = (item?.caracteristicas || []).filter(c => c === "Espaçoso").length;
    return total + (qtd * 2);
  }, 0);
  return CAP_MOCHILA + bonusEspacoso;
}

function calcEspacos(itens, local) {
  return (itens || []).filter(i => i.local === local)
    .reduce((acc, item) => acc + espacosDoItem(item), 0);
}

// =====================================================
// RENDER INVENTÁRIO MODAL — visual backpack layout
// =====================================================
function renderInventarioModal() {
  const el = DOM.inventarioContent;
  if (!el || !currentCharacter) return;

  renderCharacterProtection();
  const itens = currentCharacter.inventario || [];
  const corpItens = itens.filter(i => i.local === "corpo");
  const mochItens = itens.filter(i => i.local === "mochila");
  const usadoCorpo = calcEspacos(itens, "corpo");
  const usadoMoch = calcEspacos(itens, "mochila");
  const capCorpo = CAP_CORPO;
  const capMochila = capacidadeMochila(itens);

  const renderItem = (item, idx) => {
    const qLabel = QUALIDADE_LABELS[item.qualidade] || "Padrão";
    const qColor = QUALIDADE_COLORS[item.qualidade] || QUALIDADE_COLORS[3];
    const tags = (item.caracteristicas || []).map(c => `<span class="inv-tag">${c}</span>`).join("");
    const usosHtml = item.usos != null
      ? `<span class="inv-usos"><i class="fa-solid fa-rotate-left"></i> ${item.usos} usos</span>`
      : "";
    const escHtml = `<span class="inv-esc">Esc. ${item.escassez ?? "?"}</span>`;
    const badgePesado = itemTemCaracteristica(item, "Pesado") ? `<span class="inv-badge-pesado">Pesado (2 esp.)</span>` :
      itemTemCaracteristica(item, "Discreto") ? `<span class="inv-badge-pesado">Discreto (0 esp.)</span>` : "";

    return `
      <tr class="inv-row" data-idx="${idx}">
        <td class="inv-col-icon">
          <div class="inv-item-icon-wrap inv-tipo-${item.tipo || 'utensilio'}">
            <i class="fa-solid ${item.icon || 'fa-box'}"></i>
          </div>
        </td>
        <td class="inv-col-nome">
          <div class="inv-item-nome-row">
            <span class="inv-item-nome">${item.nome}</span>
            ${badgePesado}
          </div>
          <div class="inv-item-tags">${tags}${escHtml}${usosHtml}</div>
        </td>
        <td class="inv-col-qualidade">
          <div class="inv-qual-bar">
            ${[0, 1, 2, 3, 4, 5, 6].map(q => `<span class="inv-qual-pip ${q <= item.qualidade ? 'active' : ''}" data-idx="${idx}" data-q="${q}" title="${QUALIDADE_LABELS[q]}" style="${q <= item.qualidade ? 'background:' + qColor : ''}"></span>`).join("")}
          </div>
          <span class="inv-qual-label" style="color:${qColor}">${qLabel}</span>
        </td>
        <td class="inv-col-local">
          <button class="inv-btn-move" data-idx="${idx}" title="${item.local === 'corpo' ? 'Mover para Mochila' : 'Mover para Corpo'}">
            ${item.local === 'corpo'
        ? '<i class="fa-solid fa-arrow-down"></i> Mochila'
        : '<i class="fa-solid fa-arrow-up"></i> Corpo'}
          </button>
        </td>
        <td class="inv-col-usos">
          ${item.usos != null ? `
            <div class="inv-usos-ctrl">
              <button class="inv-btn-uso-minus" data-idx="${idx}">−</button>
              <span>${item.usos}</span>
              <button class="inv-btn-uso-plus" data-idx="${idx}">+</button>
            </div>` : '<span class="inv-col-na">—</span>'}
        </td>
        <td class="inv-col-del">
          <button class="inv-btn-del" data-idx="${idx}" title="Remover item"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
  };

  const renderSection = (label, icon, used, cap, sectionItens, startIdx) => {
    const full = used >= cap;
    const pct = Math.min(100, Math.round((used / cap) * 100));
    const rows = sectionItens.map((item, i) => renderItem(item, startIdx + i)).join("");

    return `
      <div class="inv-section">
        <div class="inv-section-header">
          <span class="inv-section-title"><i class="fa-solid ${icon}"></i> ${label}</span>
          <div class="inv-capacity-bar-wrap">
            <div class="inv-capacity-bar" style="width:${pct}%;background:${full ? '#c82036' : '#4a9060'}"></div>
          </div>
          <span class="inv-capacity-label ${full ? 'full' : ''}">${used}/${cap} espaços${full ? ' ⚠️' : ''}</span>
        </div>
        ${sectionItens.length === 0
        ? `<p class="inventario-vazio"><i class="fa-solid fa-box-open"></i> Nenhum item aqui.</p>`
        : `<table class="inv-table">
              <thead><tr>
                <th></th><th>Item</th><th>Qualidade</th><th>Local</th><th>Usos</th><th></th>
              </tr></thead>
              <tbody>${rows}</tbody>
             </table>`}
      </div>`;
  };

  const totalUsado = usadoCorpo + usadoMoch;
  const totalCap = capCorpo + capMochila;

  el.innerHTML = `
    <div class="inv-summary-bar">
      <span><i class="fa-solid fa-weight-hanging"></i> Total: <strong>${totalUsado}/${totalCap}</strong> espaços</span>
      <button id="btn-inv-add-item" class="btn-gold btn-sm">
        <i class="fa-solid fa-plus"></i> Adicionar Item
      </button>
    </div>
    ${renderSection("Corpo", "fa-person", usadoCorpo, capCorpo, corpItens, 0)}
    ${renderSection("Mochila", "fa-backpack", usadoMoch, capMochila, mochItens, corpItens.length)}
    <p class="inv-footnote"><i class="fa-solid fa-circle-info"></i> Vestuário, cantil e mochila não contam espaço. Itens Discretos: 0 esp. | Itens Pesados: 2 esp. | cada Espaçoso: +2 espaços na mochila.</p>
  `;

  // Bind quality pip clicks
  el.querySelectorAll(".inv-qual-pip").forEach(pip => {
    pip.addEventListener("click", () => {
      const idx = parseInt(pip.dataset.idx, 10);
      const q = parseInt(pip.dataset.q, 10);
      currentCharacter.inventario[idx].qualidade = q;
      saveCharacterChanges();
      renderInventarioModal();
    });
  });

  // Bind move buttons
  el.querySelectorAll(".inv-btn-move").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const item = currentCharacter.inventario[idx];
      const dest = item.local === "corpo" ? "mochila" : "corpo";
      const capDest = dest === "corpo" ? capCorpo : capMochila;
      const usedDest = calcEspacos(currentCharacter.inventario, dest);
      if (usedDest + espacosDoItem(item) > capDest) {
        alert(`Sem espaço em ${dest === "corpo" ? "Corpo" : "Mochila"}!`);
        return;
      }
      item.local = dest;
      saveCharacterChanges();
      renderInventarioModal();
    });
  });

  // Bind usos controls
  el.querySelectorAll(".inv-btn-uso-minus").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const item = currentCharacter.inventario[idx];
      if (item && Number.isFinite(Number(item.usos)) && item.usos > 0) {
        item.usos--;
        if (item.usos === 0 && itemTemCaracteristica(item, "Uso Único")) {
          currentCharacter.inventario.splice(idx, 1);
        }
      }
      saveCharacterChanges();
      renderInventarioModal();
    });
  });
  el.querySelectorAll(".inv-btn-uso-plus").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const item = currentCharacter.inventario[idx];
      if (!item || !Number.isFinite(Number(item.usos))) return;
      item.usos++;
      saveCharacterChanges();
      renderInventarioModal();
    });
  });

  // Bind delete
  el.querySelectorAll(".inv-btn-del").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.idx, 10);
      if (confirm(`Remover "${currentCharacter.inventario[idx].nome}"?`)) {
        currentCharacter.inventario.splice(idx, 1);
        saveCharacterChanges();
        renderInventarioModal();
      }
    });
  });

  // Add item button
  const addBtn = el.querySelector("#btn-inv-add-item");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      openItemPicker();
    });
  }
}

// =====================================================
// ITEM PICKER
// =====================================================
function openItemPicker() {
  if (!DOM.itemPickerModal) return;
  if (DOM.itemPickerSearch) DOM.itemPickerSearch.value = "";
  if (DOM.itemPickerLocal) DOM.itemPickerLocal.value = "mochila";
  document.querySelectorAll(".inv-filter-btn").forEach(b => b.classList.remove("active"));
  const all = document.querySelector(".inv-filter-btn[data-tipo='']");
  if (all) all.classList.add("active");
  renderItemPicker();
  DOM.itemPickerModal.classList.add("active");
}

function renderItemPicker() {
  if (!DOM.itemPickerGrid) return;
  const search = (DOM.itemPickerSearch?.value || "").toLowerCase();
  const activeFilter = document.querySelector(".inv-filter-btn.active")?.dataset.tipo || "";

  const filtered = ITEM_CATALOG.filter(item => {
    const matchSearch = !search || item.nome.toLowerCase().includes(search) || (item.tipo || "").toLowerCase().includes(search);
    const matchFilter = !activeFilter || item.tipo === activeFilter;
    return matchSearch && matchFilter;
  });

  if (filtered.length === 0) {
    DOM.itemPickerGrid.innerHTML = `<p class="inventario-vazio">Nenhum item encontrado.</p>`;
    return;
  }

  DOM.itemPickerGrid.innerHTML = filtered.map(item => {
    const tags = item.caracteristicas.map(c => `<span class="inv-tag">${c}</span>`).join("");
    const escLabel = ESCASSEZ_LABELS[item.escassez] || "";
    return `
      <div class="item-picker-card" data-id="${item.id}">
        <div class="item-picker-icon inv-tipo-${item.tipo}">
          <i class="fa-solid ${item.icon || 'fa-box'}"></i>
        </div>
        <div class="item-picker-info">
          <div class="item-picker-nome">${item.nome}</div>
          <div class="item-picker-meta">
            <span class="inv-esc">Esc.${item.escassez} ${escLabel}</span>
            <span class="inv-esc">${item.espacos === 0 ? '0 esp. (Discreto)' : item.espacos === 2 ? '2 esp. (Pesado)' : '1 esp.'}</span>
            ${item.usos ? `<span class="inv-esc">${item.usos} usos</span>` : ""}
          </div>
          <div class="item-picker-tags">${tags}</div>
        </div>
        <button class="btn-gold btn-sm item-picker-add" data-id="${item.id}">
          <i class="fa-solid fa-plus"></i>
        </button>
      </div>`;
  }).join("");

  DOM.itemPickerGrid.querySelectorAll(".item-picker-add").forEach(btn => {
    btn.addEventListener("click", () => {
      const catItem = ITEM_CATALOG.find(i => i.id === btn.dataset.id);
      if (!catItem) return;
      const local = DOM.itemPickerLocal?.value || "mochila";
      const capDest = local === "corpo" ? CAP_CORPO : capacidadeMochila(currentCharacter.inventario || []);
      if (!currentCharacter.inventario) currentCharacter.inventario = [];
      const usedDest = calcEspacos(currentCharacter.inventario, local);
      if (usedDest + espacosDoItem(catItem) > capDest) {
        alert(`Sem espaço em ${local === "corpo" ? "Corpo" : "Mochila"}! (${usedDest}/${capDest} espaços usados)`);
        return;
      }
      currentCharacter.inventario.push({
        id: Date.now(),
        catalogId: catItem.id,
        nome: catItem.nome,
        tipo: catItem.tipo,
        escassez: catItem.escassez,
        espacos: espacosDoItem(catItem),
        icon: catItem.icon,
        caracteristicas: [...catItem.caracteristicas],
        qualidade: catItem.qualidadeBase,
        usos: catItem.usos,
        local
      });
      saveCharacterChanges();
      DOM.itemPickerModal.classList.remove("active");
      renderInventarioModal();
    });
  });
}
// =====================================================
// ASSIMILAÇÃO & TESTES DE ASSIMILAÇÃO (REGRAS OFICIAIS)
// =====================================================

function compressImageFileToDataUrl(file, maxSize = 400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderSheetPressureBadge() {
  if (!DOM.sheetPressureBadge) return;
  if (!currentCharacter) {
    DOM.sheetPressureBadge.style.display = "none";
    return;
  }

  const status = calculateTotalPressao(currentCharacter);
  if (status.totalC > 0) {
    DOM.sheetPressureBadge.textContent = `${status.totalC}/${status.limite} C`;
    DOM.sheetPressureBadge.style.display = "inline-flex";
    DOM.sheetPressureBadge.classList.toggle("is-critical", status.sucumbiu);
  } else {
    DOM.sheetPressureBadge.style.display = "none";
    DOM.sheetPressureBadge.classList.remove("is-critical");
  }
}

function renderLastRollResult(rollResult) {
  if (!rollResult) {
    if (DOM.assimRollResultPanel) DOM.assimRollResultPanel.style.display = "none";
    if (DOM.btnClarezaAnular) DOM.btnClarezaAnular.style.display = "none";
    return;
  }

  if (DOM.assimRollResultPanel) {
    DOM.assimRollResultPanel.style.display = "block";
  }
  if (DOM.rollResTotalA) DOM.rollResTotalA.textContent = rollResult.totals?.A ?? 0;
  if (DOM.rollResTotalB) DOM.rollResTotalB.textContent = rollResult.totals?.B ?? 0;

  if (DOM.rollResTotalC) {
    const rawC = Number(rollResult.totals?.C || 0);
    if (rollResult.anulado && rawC > 0) {
      DOM.rollResTotalC.innerHTML = `<del style="opacity:0.6;">${rawC}</del> 0 <span style="font-size:0.75rem; color:#5ce1e6;">(Anulado)</span>`;
    } else {
      DOM.rollResTotalC.textContent = rawC;
    }
  }

  if (DOM.rollDiceChipsTray) {
    DOM.rollDiceChipsTray.innerHTML = "";

    if (rollResult.d10) {
      const d10Chip = document.createElement("div");
      d10Chip.className = "die-chip chip-d10";
      d10Chip.innerHTML = `<span class="die-tag">d10</span> <span class="die-val">${rollResult.d10.face}</span> <span class="die-syms">${rollResult.d10.label}</span>`;
      DOM.rollDiceChipsTray.appendChild(d10Chip);
    }

    (rollResult.d12s || []).forEach((d, idx) => {
      const d12Chip = document.createElement("div");
      d12Chip.className = "die-chip chip-d12";
      d12Chip.innerHTML = `<span class="die-tag">d12 #${idx + 1}</span> <span class="die-val">${d.face}</span> <span class="die-syms">${d.label}</span>`;
      DOM.rollDiceChipsTray.appendChild(d12Chip);
    });
  }

  if (DOM.btnClarezaAnular) {
    const canNullify = Number(rollResult.unneutralizedC || 0) > 0;
    DOM.btnClarezaAnular.style.display = canNullify ? "inline-flex" : "none";
  }
}

function renderAssimilacoesModal() {
  if (!currentCharacter) return;

  // Initialize arrays and counters if missing
  if (!Array.isArray(currentCharacter.mutacoes)) {
    currentCharacter.mutacoes = [];
  }
  if (!Array.isArray(currentCharacter.testesAssimilacao)) {
    currentCharacter.testesAssimilacao = [];
  }
  if (typeof currentCharacter.pressaoAcumulada !== "number" || Number.isNaN(currentCharacter.pressaoAcumulada)) {
    currentCharacter.pressaoAcumulada = Math.max(0, Number(currentCharacter.pressaoAcumulada) || 0);
  }

  const detAss = currentCharacter.determinacaoAssimilacao || { determinacao: 5, assimilacao: 5 };
  const detVal = Number.isFinite(Number(detAss.determinacao)) ? Number(detAss.determinacao) : 5;
  const assVal = Number.isFinite(Number(detAss.assimilacao)) ? Number(detAss.assimilacao) : 10 - detVal;

  if (DOM.assimModalVal) DOM.assimModalVal.textContent = assVal;
  if (DOM.assimLevelLabel) DOM.assimLevelLabel.textContent = `Determinação ${detVal} · Assimilação ${assVal}`;
  if (DOM.assimLevelDesc) {
    DOM.assimLevelDesc.textContent = "O Cabo de Guerra soma sempre 10 níveis. Cada recuo da Determinação exige um Teste de Assimilação oficial.";
  }

  if (DOM.rollAssimDiceCount) {
    DOM.rollAssimDiceCount.textContent = assVal;
  }
  if (DOM.rollerFormulaTag) {
    DOM.rollerFormulaTag.innerHTML = `Fórmula: <strong>1 d10 + ${assVal} d12</strong> (mantém todos os dados)`;
  }

  // Medidor de Pressão C
  renderPressureMeter();

  // Exibe último teste salvo do personagem (se houver)
  renderLastRollResult(currentCharacter.testesAssimilacao[0] || null);

  // Mutações Ativas
  renderActiveMutacoes();

  // Texto narrativo salvo
  const saved = currentCharacter.assimilacoes || {};
  if (DOM.assimHabilidades) DOM.assimHabilidades.value = saved.habilidades || "";
}

function renderPressureMeter() {
  if (!currentCharacter) return;

  const status = calculateTotalPressao(currentCharacter);

  if (DOM.pressureCounterVal) {
    DOM.pressureCounterVal.textContent = `${status.totalC} / ${status.limite} C`;
    if (status.sucumbiu) {
      DOM.pressureCounterVal.style.color = "#ff2244";
    } else if (status.totalC >= 7) {
      DOM.pressureCounterVal.style.color = "#ff8595";
    } else {
      DOM.pressureCounterVal.style.color = "var(--color-gold)";
    }
  }

  if (DOM.pressureBreakdownText) {
    DOM.pressureBreakdownText.textContent = `Testes: ${status.pressaoTestes} C · Inoportunas: ${status.pressaoMutacoes} C`;
  }

  // Render 10 pips
  if (DOM.pressureTrackPips) {
    DOM.pressureTrackPips.innerHTML = "";
    for (let i = 1; i <= 10; i++) {
      const pip = document.createElement("div");
      pip.className = "pressure-pip";
      if (i <= status.totalC) {
        pip.classList.add(status.sucumbiu ? "pip-critical" : "pip-filled");
      }
      pip.title = `Ponto de Pressão ${i}/10`;
      DOM.pressureTrackPips.appendChild(pip);
    }
  }

  // Alerta de Limiar Crítico
  if (DOM.assimCriticoAlert) {
    DOM.assimCriticoAlert.style.display = status.sucumbiu ? "flex" : "none";
  }

  renderSheetPressureBadge();
}

function handleRollTesteAssimilacao() {
  if (!currentCharacter) return;

  const detAss = currentCharacter.determinacaoAssimilacao || { determinacao: 5, assimilacao: 5 };
  const assVal = Math.max(0, Math.min(10, Number(detAss.assimilacao) || 1));

  // Executa rolagem oficial
  const rollResult = rollTesteAssimilacao(assVal);
  const rolledC = Number(rollResult.totals?.C || 0);
  rollResult.unneutralizedC = rolledC;
  rollResult.anulado = false;

  // Acumula a pressão C obtida no teste de assimilação
  const prevPressao = Math.max(0, Number(currentCharacter.pressaoAcumulada) || 0);
  currentCharacter.pressaoAcumulada = prevPressao + rolledC;

  // Salva no histórico do personagem
  if (!Array.isArray(currentCharacter.testesAssimilacao)) {
    currentCharacter.testesAssimilacao = [];
  }
  currentCharacter.testesAssimilacao.unshift(rollResult);
  if (currentCharacter.testesAssimilacao.length > 20) {
    currentCharacter.testesAssimilacao.pop();
  }

  // Atualiza painel de resultados e medidor de pressão acumulado
  renderLastRollResult(rollResult);
  renderPressureMeter();
  saveCharacterChanges();
}

function handleClarezaAnularRollC() {
  if (!currentCharacter || !Array.isArray(currentCharacter.testesAssimilacao)) return;
  const latestRoll = currentCharacter.testesAssimilacao[0];
  if (!latestRoll || !(latestRoll.unneutralizedC > 0)) return;

  const prevPressao = Math.max(0, Number(currentCharacter.pressaoAcumulada) || 0);
  currentCharacter.pressaoAcumulada = Math.max(0, prevPressao - Number(latestRoll.unneutralizedC || 0));
  latestRoll.unneutralizedC = 0;
  latestRoll.anulado = true;

  renderLastRollResult(latestRoll);
  renderPressureMeter();
  saveCharacterChanges();
}

function handleAdjustPressaoAcumulada(delta) {
  if (!currentCharacter) return;
  const prevPressao = Math.max(0, Number(currentCharacter.pressaoAcumulada) || 0);
  currentCharacter.pressaoAcumulada = Math.max(0, prevPressao + delta);
  renderPressureMeter();
  saveCharacterChanges();
}

function handleResetPressaoAcumulada() {
  if (!currentCharacter) return;
  currentCharacter.pressaoAcumulada = 0;
  if (Array.isArray(currentCharacter.testesAssimilacao)) {
    currentCharacter.testesAssimilacao.forEach(t => {
      if (t) t.unneutralizedC = 0;
    });
    if (currentCharacter.testesAssimilacao[0]) {
      renderLastRollResult(currentCharacter.testesAssimilacao[0]);
    }
  }
  renderPressureMeter();
  saveCharacterChanges();
}

function renderActiveMutacoes() {
  if (!currentCharacter) return;

  const mutacoes = Array.isArray(currentCharacter.mutacoes) ? currentCharacter.mutacoes : [];
  if (DOM.activeMutacoesCount) {
    DOM.activeMutacoesCount.textContent = mutacoes.length;
  }

  if (!DOM.listaMutacoesAtivas) return;

  if (mutacoes.length === 0) {
    DOM.listaMutacoesAtivas.innerHTML = `
      <div class="mut-empty-state">
        <i class="fa-solid fa-dna" style="font-size: 1.6rem; color: rgba(255,255,255,0.2); margin-bottom: 8px; display:block;"></i>
        Nenhuma mutação ativa registrada. Utilize o <strong>Catálogo de Mutações</strong> acima para adquirir novas capacidades biológicas com os pontos obtidos no Teste de Assimilação.
      </div>
    `;
    return;
  }

  DOM.listaMutacoesAtivas.innerHTML = "";
  mutacoes.forEach(m => {
    const cardEl = document.createElement("div");
    cardEl.className = `mutacao-active-card cat-${m.categoria || "Evolutivas"}`;

    const suitClass = m.naipe ? `suit-${m.naipe}` : "suit-copas";
    const isInoportuna = m.categoria === "Inoportunas";
    const isNeutralizada = Boolean(m.neutralizada);

    cardEl.innerHTML = `
      <div class="mut-card-top">
        <div class="mut-title-group">
          <span class="mut-suit-icon ${suitClass}">${m.suitIcon || "♥"}</span>
          <span class="mut-name">${m.nome}</span>
          <span class="mut-card-source">(${m.carta || "Carta"})</span>
        </div>
        <div class="mut-badges-group">
          <span class="badge-cost">Custo: ${m.custo || "A"}</span>
          <span class="badge-level">Nível ${m.minAssimilacao || 1}+</span>
          ${isInoportuna ? `<span class="badge-cost" style="color:${isNeutralizada ? "#5ce1e6" : "#ff5e72"};">${isNeutralizada ? "0 C (Neutralizada)" : `+${m.pressao || m.custoSimbolos?.C || 1} C`}</span>` : ""}
        </div>
      </div>
      <div class="mut-effect-text">${m.efeito || ""}</div>
      <div class="mut-card-actions">
        ${isInoportuna && !isNeutralizada ? `
          <button class="btn-clareza-neutralizar" data-action="neutralizar" data-id="${m.id}" title="Neutralizar 1 C desta inoportuna com Clareza de Propósito">
            <i class="fa-solid fa-sparkles"></i> Clareza: Neutralizar 1 C
          </button>
        ` : ""}
        <button class="btn-remove-mut" data-action="remover" data-id="${m.id}" title="Remover mutação do personagem">
          <i class="fa-solid fa-trash-can"></i> Remover
        </button>
      </div>
    `;

    DOM.listaMutacoesAtivas.appendChild(cardEl);
  });

  // Attach card action handlers
  DOM.listaMutacoesAtivas.querySelectorAll("button[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const action = btn.getAttribute("data-action");
      const mutId = btn.getAttribute("data-id");
      if (action === "remover") {
        handleRemoverMutacao(mutId);
      } else if (action === "neutralizar") {
        handleNeutralizarPressao(mutId);
      }
    });
  });
}

function handleRemoverMutacao(mutId) {
  if (!currentCharacter || !Array.isArray(currentCharacter.mutacoes)) return;
  currentCharacter.mutacoes = currentCharacter.mutacoes.filter(m => m.id !== mutId);
  renderActiveMutacoes();
  renderPressureMeter();
  saveCharacterChanges();
}

function handleNeutralizarPressao(mutId) {
  if (!currentCharacter || !Array.isArray(currentCharacter.mutacoes)) return;
  const mut = currentCharacter.mutacoes.find(m => m.id === mutId);
  if (mut) {
    mut.neutralizada = true;
    renderActiveMutacoes();
    renderPressureMeter();
    saveCharacterChanges();
  }
}

function handleAdquirirMutacao(mutId) {
  if (!currentCharacter) return;
  if (!Array.isArray(currentCharacter.mutacoes)) currentCharacter.mutacoes = [];

  // Check if already acquired
  if (currentCharacter.mutacoes.some(m => m.id === mutId)) {
    return;
  }

  const mut = getMutationById(mutId);
  if (!mut) return;

  currentCharacter.mutacoes.push({
    id: mut.id,
    nome: mut.nome,
    carta: mut.carta,
    categoria: mut.categoria,
    naipe: mut.naipe,
    suitIcon: mut.suitIcon,
    custo: mut.custo,
    custoSimbolos: mut.custoSimbolos,
    minAssimilacao: mut.minAssimilacao,
    pressao: mut.categoria === "Inoportunas" ? (mut.custoSimbolos?.C || 1) : 0,
    efeito: mut.efeito,
    neutralizada: false,
    acquiredAt: new Date().toISOString()
  });

  renderActiveMutacoes();
  renderPressureMeter();
  renderMutacoesPicker(); // update button state
  saveCharacterChanges();
}

function renderMutacoesPicker() {
  if (!DOM.mutacoesCatalogGrid) return;

  const searchQuery = DOM.mutSearchInput?.value || "";
  const minLevelVal = DOM.mutLevelSelect?.value ? Number(DOM.mutLevelSelect.value) : null;

  const filtered = filterMutacoes({
    search: searchQuery,
    categoria: currentMutFilterCat,
    minAssimilacao: minLevelVal
  });

  DOM.mutacoesCatalogGrid.innerHTML = "";

  if (filtered.length === 0) {
    DOM.mutacoesCatalogGrid.innerHTML = `
      <div class="mut-empty-state" style="grid-column: 1 / -1;">
        <i class="fa-solid fa-magnifying-glass" style="font-size: 1.5rem; color: rgba(255,255,255,0.2); margin-bottom: 8px; display:block;"></i>
        Nenhuma mutação encontrada com os filtros selecionados.
      </div>
    `;
    return;
  }

  const activeIds = new Set((currentCharacter?.mutacoes || []).map(m => m.id));

  filtered.forEach(m => {
    const cardEl = document.createElement("div");
    cardEl.className = `catalog-mut-card cat-${m.categoria}`;

    const isAcquired = activeIds.has(m.id);
    const suitClass = m.naipe ? `suit-${m.naipe}` : "suit-copas";

    cardEl.innerHTML = `
      <div class="catalog-card-header">
        <div>
          <div class="catalog-card-title">${m.nome}</div>
          <div class="catalog-card-subtitle">${m.carta} · ${m.categoria}</div>
        </div>
        <span class="mut-suit-icon ${suitClass}">${m.suitIcon || "♥"}</span>
      </div>
      <div class="catalog-card-tags">
        <span class="badge-cost">Custo: ${m.custo}</span>
        <span class="badge-level">Requer Nível ${m.minAssimilacao}+</span>
        ${m.categoria === "Inoportunas" ? `<span class="badge-cost" style="color:#ff5e72;">+${m.custoSimbolos?.C || 1} Pressão C</span>` : ""}
      </div>
      <div class="catalog-card-effect">${m.efeito}</div>
      <div class="catalog-card-footer">
        <button class="btn-adquirir-mut ${isAcquired ? "adquirida" : ""}" data-id="${m.id}" ${isAcquired ? "disabled" : ""}>
          ${isAcquired ? `<i class="fa-solid fa-check"></i> Adquirida` : `<i class="fa-solid fa-plus"></i> Adquirir`}
        </button>
      </div>
    `;

    DOM.mutacoesCatalogGrid.appendChild(cardEl);
  });

  // Attach acquisition click handlers
  DOM.mutacoesCatalogGrid.querySelectorAll(".btn-adquirir-mut:not(.adquirida)").forEach(btn => {
    btn.addEventListener("click", () => {
      const mutId = btn.getAttribute("data-id");
      handleAdquirirMutacao(mutId);
    });
  });
}

// =====================================================
// FLOATING DICE ROLLER BALLOON (Balão de Dados)
// =====================================================
function clampInt(value, min, max, fallback) {
  const num = parseInt(value, 10);
  if (Number.isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function getSecureRandomDie(sides) {
  if (window.crypto && typeof window.crypto.getRandomValues === "function") {
    const maxUnbiased = Math.floor(0x100000000 / sides) * sides;
    const arr = new Uint32Array(1);
    let rand;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= maxUnbiased);
    return (rand % sides) + 1;
  }
  return Math.floor(Math.random() * sides) + 1;
}

function getEffectiveDieSides() {
  if (isCustomDieSides) {
    return clampInt(DOM.diceCustomSidesInput?.value, 2, 10000, 30);
  }
  return clampInt(selectedDieSides, 2, 10000, 12);
}

function getEffectiveDiceQty() {
  return clampInt(DOM.diceQtyInput?.value, 1, 100, 1);
}

function getEffectiveDiceMod() {
  return clampInt(DOM.diceModInput?.value, -999, 999, 0);
}

function formatDiceFormula(groups, mod = 0) {
  const base = groups.map(g => `${g.count}d${g.sides}`).join(" + ");
  if (mod > 0) return `${base} + ${mod}`;
  if (mod < 0) return `${base} - ${Math.abs(mod)}`;
  return base;
}

function updateDiceRollButtonLabel() {
  if (!DOM.diceRollBtnLabel) return;
  const mod = symbolDiceMode ? 0 : getEffectiveDiceMod();
  const groups = dicePool.length > 0
    ? dicePool
    : [{ sides: getEffectiveDieSides(), count: getEffectiveDiceQty() }];
  DOM.diceRollBtnLabel.textContent = `Rolar ${formatDiceFormula(groups, mod)}${symbolDiceMode ? " (símbolos)" : ""}`;
}

function renderDicePool() {
  if (!DOM.dicePoolRow || !DOM.dicePoolChips) return;
  if (dicePool.length === 0) {
    DOM.dicePoolRow.style.display = "none";
    DOM.dicePoolChips.innerHTML = "";
    updateDiceRollButtonLabel();
    return;
  }

  DOM.dicePoolRow.style.display = "flex";
  DOM.dicePoolChips.innerHTML = "";

  dicePool.forEach((group, index) => {
    const chip = document.createElement("span");
    chip.className = "dice-pool-chip";
    chip.innerHTML = `<span>${group.count}d${group.sides}</span><button type="button" title="Remover" aria-label="Remover ${group.count}d${group.sides}">&times;</button>`;
    chip.querySelector("button").addEventListener("click", (e) => {
      e.stopPropagation();
      dicePool.splice(index, 1);
      renderDicePool();
    });
    DOM.dicePoolChips.appendChild(chip);
  });

  updateDiceRollButtonLabel();
}

function renderDiceHistory() {
  if (!DOM.diceHistorySection || !DOM.diceHistoryList) return;
  if (diceHistory.length === 0) {
    DOM.diceHistorySection.style.display = "none";
    DOM.diceHistoryList.innerHTML = "";
    return;
  }

  DOM.diceHistorySection.style.display = "flex";
  DOM.diceHistoryList.innerHTML = "";

  diceHistory.forEach((entry) => {
    const row = document.createElement("div");
    row.className = "dice-history-item";
    const summarySpan = document.createElement("span");
    summarySpan.textContent = `${entry.formula} (${entry.valuesText})`;
    const totalStrong = document.createElement("strong");
    totalStrong.textContent = String(entry.total);
    row.appendChild(summarySpan);
    row.appendChild(totalStrong);
    DOM.diceHistoryList.appendChild(row);
  });
}

function getActionHealthRule() {
  const health = currentCharacter?.saude || {};
  const currentLevel = SAUDE_LEVELS_CONFIG.find(({ key }) => Number(health[key]) > 0)?.key;
  if (currentLevel === "incapacitacao") {
    return { successPenalty: 0, requiredB: 2, label: "Incapacitação: é preciso investir 2 Adaptações para agir." };
  }
  if (currentLevel === "debilitacao") {
    return { successPenalty: -2, requiredB: 0, label: "Debilitado: −2 Sucessos." };
  }
  if (currentLevel === "ferimentos" || currentLevel === "laceracao") {
    const level = currentLevel === "ferimentos" ? "Ferimentos" : "Laceração";
    return { successPenalty: -1, requiredB: 0, label: `${level}: −1 Sucesso.` };
  }
  return { successPenalty: 0, requiredB: 0, label: "Sem penalidade de Saúde." };
}

function renderActionHealthHint() {
  const rule = getActionHealthRule();
  if (DOM.diceSymbolHealthPreview) {
    DOM.diceSymbolHealthPreview.textContent = `Saúde aplicada nesta rolagem: ${rule.label}`;
    DOM.diceSymbolHealthPreview.classList.toggle("has-health-penalty", rule.successPenalty < 0 || rule.requiredB > 0);
  }
}

function getSymbolFace(sides, face) {
  if (sides === 6) {
    if (face === 3 || face === 4) return { A: 0, B: 0, C: 1 };
    if (face === 5) return { A: 0, B: 1, C: 1 };
    if (face === 6) return { A: 1, B: 0, C: 0 };
    return { A: 0, B: 0, C: 0 };
  }
  const table = sides === 10 ? D10_FACES : D12_FACES;
  const result = table[face];
  return result ? { A: result.a || 0, B: result.b || 0, C: result.c || 0 } : { A: 0, B: 0, C: 0 };
}

function getSymbolDiceGroups() {
  return (dicePool.length ? dicePool : [{ sides: getEffectiveDieSides(), count: getEffectiveDiceQty() }])
    .map(group => ({ sides: Number(group.sides), count: Number(group.count) }));
}

function renderSymbolDiceRoll() {
  const roll = lastSymbolDiceRoll;
  if (!roll || !DOM.diceResultChips) return;
  const selectedDie = roll.dice.find(die => die.kept) || null;
  const raw = selectedDie ? selectedDie.symbols : { A: 0, B: 0, C: 0 };
  const A = selectedDie ? Math.max(0, raw.A + roll.health.successPenalty + roll.modifiers.A) : 0;
  const BBeforeCost = selectedDie ? Math.max(0, raw.B + roll.modifiers.B) : 0;
  const B = selectedDie ? Math.max(0, BBeforeCost - roll.health.requiredB) : 0;
  const C = selectedDie ? Math.max(0, raw.C + roll.modifiers.C) : 0;

  DOM.diceResultChips.innerHTML = "";
  roll.dice.forEach((die, index) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `dice-res-chip symbol-die-chip ${die.kept ? "is-kept" : ""}`;
    chip.setAttribute("aria-pressed", die.kept ? "true" : "false");
    chip.title = die.kept ? "Resultado escolhido" : "Clique para escolher este resultado";
    const badges = [
      die.symbols.A ? `🐞 ${die.symbols.A}` : "",
      die.symbols.B ? `🫎 ${die.symbols.B}` : "",
      die.symbols.C ? `🦉 ${die.symbols.C}` : ""
    ].filter(Boolean).join(" ");
    chip.innerHTML = `<span class="res-die-type">d${die.sides}</span><span class="res-die-val">${die.face}</span><span class="res-die-symbols">${badges || "—"}</span><span class="symbol-keep-state">${die.kept ? "Escolhido" : "Escolher resultado"}</span>`;
    chip.addEventListener("click", () => {
      if (die.kept) return;
      roll.dice.forEach(result => { result.kept = false; });
      die.kept = true;
      renderSymbolDiceRoll();
    });
    DOM.diceResultChips.appendChild(chip);
  });

  if (DOM.diceResultBox) DOM.diceResultBox.style.display = "flex";
  if (DOM.diceResultFormula) DOM.diceResultFormula.textContent = roll.formula + " · escolha 1 resultado";
  if (DOM.diceResultTotal) DOM.diceResultTotal.textContent = selectedDie ? `d${selectedDie.sides} · ${selectedDie.face}` : "Escolha";
  if (DOM.diceResultSub) DOM.diceResultSub.textContent = selectedDie ? "Símbolos do único dado escolhido; nenhum dado é somado." : "Escolha um dos resultados rolados.";
  if (DOM.diceSymbolTotals) DOM.diceSymbolTotals.hidden = false;
  if (DOM.diceSymbolTotalA) DOM.diceSymbolTotalA.textContent = A;
  if (DOM.diceSymbolTotalB) DOM.diceSymbolTotalB.textContent = B;
  if (DOM.diceSymbolTotalC) DOM.diceSymbolTotalC.textContent = C;
  if (DOM.diceSymbolHealthNote) {
    const notes = [roll.health.label];
    if (roll.modifiers.A || roll.modifiers.B || roll.modifiers.C) {
      notes.push(`Ajustes de mutações: A ${roll.modifiers.A >= 0 ? "+" : ""}${roll.modifiers.A}, B ${roll.modifiers.B >= 0 ? "+" : ""}${roll.modifiers.B}, C ${roll.modifiers.C >= 0 ? "+" : ""}${roll.modifiers.C}.`);
    }
    if (roll.health.requiredB) {
      notes.push(BBeforeCost >= roll.health.requiredB
        ? "O custo de 2 B da Incapacitação foi pago."
        : `Faltam ${roll.health.requiredB - BBeforeCost} B para conseguir agir.`);
    }
    DOM.diceSymbolHealthNote.textContent = notes.join(" ");
  }
  if (roll.historyEntry) {
    const keptDice = roll.dice.filter(die => die.kept);
    roll.historyEntry.total = selectedDie ? `${A}A · ${B}B · ${C}C` : "—";
    roll.historyEntry.valuesText = roll.dice.map(die => `${die.sides}:${die.face}${die.kept ? " ✓" : ""}`).join(", ");
    renderDiceHistory();
  }
}

function rollAssimilationActionDice() {
  const groups = getSymbolDiceGroups();
  const valid = groups.length > 0 && groups.every(group => [6, 10, 12].includes(group.sides));
  if (!valid) {
    if (DOM.diceSymbolModeHelp) DOM.diceSymbolModeHelp.textContent = "O modo simbólico aceita apenas d6, d10 e d12. Remova os outros dados da combinação ou escolha um deles.";
    return;
  }

  const dice = [];
  groups.forEach(group => {
    for (let i = 0; i < group.count; i++) {
      const face = getSecureRandomDie(group.sides);
      dice.push({ sides: group.sides, face, symbols: getSymbolFace(group.sides, face), kept: false });
    }
  });
  if (!dice.length) return;
  const keepCount = 1;
  // O jogador escolhe os dados mantidos após ver todos os resultados.
  const health = getActionHealthRule();
  const modifiers = {
    A: clampInt(DOM.diceSymbolModA?.value, -20, 20, 0),
    B: clampInt(DOM.diceSymbolModB?.value, -20, 20, 0),
    C: clampInt(DOM.diceSymbolModC?.value, -20, 20, 0)
  };
  lastSymbolDiceRoll = {
    dice, keepCount, health, modifiers,
    formula: groups.map(group => `${group.count}d${group.sides}`).join(" + ")
  };
  if (DOM.diceResultBox) {
    DOM.diceResultBox.classList.remove("is-rolling");
    void DOM.diceResultBox.offsetWidth;
    DOM.diceResultBox.classList.add("is-rolling");
  }
  if (DOM.diceSymbolModeHelp) DOM.diceSymbolModeHelp.textContent = "Escolha um dos resultados. A tabela converte somente esse dado em A, B e C.";
  const historyEntry = { formula: lastSymbolDiceRoll.formula, total: "—", valuesText: "Escolha 1 resultado entre os dados rolados" };
  lastSymbolDiceRoll.historyEntry = historyEntry;
  diceHistory.unshift(historyEntry);
  if (diceHistory.length > 8) diceHistory.pop();
  renderSymbolDiceRoll();
}

function rollBalloonDice() {
  if (symbolDiceMode) {
    rollAssimilationActionDice();
    return;
  }
  const mod = getEffectiveDiceMod();
  const groups = dicePool.length > 0
    ? dicePool.map(g => ({ ...g }))
    : [{ sides: getEffectiveDieSides(), count: getEffectiveDiceQty() }];

  const rolls = [];
  let diceSum = 0;

  groups.forEach((group) => {
    for (let i = 0; i < group.count; i++) {
      const value = getSecureRandomDie(group.sides);
      diceSum += value;
      rolls.push({ sides: group.sides, value });
    }
  });

  const total = diceSum + mod;
  const formula = formatDiceFormula(groups, mod);

  if (DOM.diceResultBox) {
    DOM.diceResultBox.style.display = "flex";
    DOM.diceResultBox.classList.remove("is-rolling");
    void DOM.diceResultBox.offsetWidth;
    DOM.diceResultBox.classList.add("is-rolling");
  }

  if (DOM.diceResultFormula) {
    DOM.diceResultFormula.textContent = formula;
  }

  if (DOM.diceResultSub) {
    if (mod !== 0) {
      const modSign = mod > 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`;
      DOM.diceResultSub.textContent = `Dados: ${diceSum} ${modSign}`;
    } else if (rolls.length === 1) {
      DOM.diceResultSub.textContent = "Resultado do dado";
    } else {
      DOM.diceResultSub.textContent = `Soma de ${rolls.length} dados`;
    }
  }

  if (DOM.diceResultTotal) {
    DOM.diceResultTotal.textContent = String(total);
  }

  if (DOM.diceResultChips) {
    DOM.diceResultChips.innerHTML = "";
    rolls.forEach((roll) => {
      const chip = document.createElement("div");
      chip.className = "dice-res-chip";
      if (roll.value === roll.sides) chip.classList.add("is-max");
      else if (roll.value === 1) chip.classList.add("is-min");
      chip.innerHTML = `<span class="res-die-type">d${roll.sides}</span><span class="res-die-val">${roll.value}</span>`;
      DOM.diceResultChips.appendChild(chip);
    });
  }

  const valuesText = rolls.length <= 6
    ? rolls.map(r => r.value).join(", ")
    : `${rolls.slice(0, 5).map(r => r.value).join(", ")}...`;

  diceHistory.unshift({ formula, total, valuesText });
  if (diceHistory.length > 8) {
    diceHistory.pop();
  }
  renderDiceHistory();
}

function setDiceBalloonOpen(open) {
  if (!DOM.diceBalloonPopover || !DOM.btnToggleDiceBalloon) return;
  DOM.diceBalloonPopover.classList.toggle("open", open);
  DOM.diceBalloonPopover.setAttribute("aria-hidden", open ? "false" : "true");
  DOM.btnToggleDiceBalloon.classList.toggle("is-open", open);
  DOM.btnToggleDiceBalloon.setAttribute("aria-expanded", open ? "true" : "false");
}

function setupDiceBalloonListeners() {
  if (!DOM.diceBalloonWidget || !DOM.btnToggleDiceBalloon) return;
  renderActionHealthHint();

  // A fixed element is already removed from flex flow. Append it directly
  // to body: a fixed-inside-fixed wrapper breaks viewport anchoring on Android.
  if (DOM.diceBalloonWidget.parentElement !== document.body) {
    document.body.appendChild(DOM.diceBalloonWidget);
  }

  DOM.btnToggleDiceBalloon.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = DOM.diceBalloonPopover?.classList.contains("open");
    setDiceBalloonOpen(!isOpen);
  });

  if (DOM.btnCloseDiceBalloon) {
    DOM.btnCloseDiceBalloon.addEventListener("click", () => {
      setDiceBalloonOpen(false);
    });
  }

  document.addEventListener("click", (e) => {
    if (!DOM.diceBalloonPopover?.classList.contains("open")) return;
    if (!DOM.diceBalloonWidget.contains(e.target)) {
      setDiceBalloonOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && DOM.diceBalloonPopover?.classList.contains("open")) {
      setDiceBalloonOpen(false);
    }
  });

  // Die type buttons
  if (DOM.diceTypeGrid) {
    const typeBtns = DOM.diceTypeGrid.querySelectorAll(".dice-type-btn");
    typeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        typeBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const val = btn.getAttribute("data-sides");
        if (val === "custom") {
          isCustomDieSides = true;
          if (DOM.diceCustomSidesRow) DOM.diceCustomSidesRow.style.display = "flex";
          if (DOM.diceCustomSidesInput) DOM.diceCustomSidesInput.focus();
        } else {
          isCustomDieSides = false;
          selectedDieSides = clampInt(val, 2, 10000, 12);
          if (DOM.diceCustomSidesRow) DOM.diceCustomSidesRow.style.display = "none";
        }
        updateDiceRollButtonLabel();
      });
    });
  }

  if (DOM.diceCustomSidesInput) {
    DOM.diceCustomSidesInput.addEventListener("input", updateDiceRollButtonLabel);
    DOM.diceCustomSidesInput.addEventListener("blur", () => {
      DOM.diceCustomSidesInput.value = String(getEffectiveDieSides());
      updateDiceRollButtonLabel();
    });
    DOM.diceCustomSidesInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") rollBalloonDice();
    });
  }

  // Quantity controls
  if (DOM.btnDiceQtyMinus && DOM.diceQtyInput) {
    DOM.btnDiceQtyMinus.addEventListener("click", () => {
      DOM.diceQtyInput.value = String(clampInt(Number(DOM.diceQtyInput.value) - 1, 1, 100, 1));
      updateDiceRollButtonLabel();
    });
  }
  if (DOM.btnDiceQtyPlus && DOM.diceQtyInput) {
    DOM.btnDiceQtyPlus.addEventListener("click", () => {
      DOM.diceQtyInput.value = String(clampInt(Number(DOM.diceQtyInput.value) + 1, 1, 100, 1));
      updateDiceRollButtonLabel();
    });
  }
  if (DOM.diceQtyInput) {
    DOM.diceQtyInput.addEventListener("input", updateDiceRollButtonLabel);
    DOM.diceQtyInput.addEventListener("blur", () => {
      DOM.diceQtyInput.value = String(getEffectiveDiceQty());
      updateDiceRollButtonLabel();
    });
    DOM.diceQtyInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") rollBalloonDice();
    });
  }

  // Modifier controls
  if (DOM.btnDiceModMinus && DOM.diceModInput) {
    DOM.btnDiceModMinus.addEventListener("click", () => {
      DOM.diceModInput.value = String(clampInt(Number(DOM.diceModInput.value) - 1, -999, 999, 0));
      updateDiceRollButtonLabel();
    });
  }
  if (DOM.btnDiceModPlus && DOM.diceModInput) {
    DOM.btnDiceModPlus.addEventListener("click", () => {
      DOM.diceModInput.value = String(clampInt(Number(DOM.diceModInput.value) + 1, -999, 999, 0));
      updateDiceRollButtonLabel();
    });
  }
  if (DOM.diceModInput) {
    DOM.diceModInput.addEventListener("input", updateDiceRollButtonLabel);
    DOM.diceModInput.addEventListener("blur", () => {
      DOM.diceModInput.value = String(getEffectiveDiceMod());
      updateDiceRollButtonLabel();
    });
    DOM.diceModInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") rollBalloonDice();
    });
  }

  // Combine dice pool
  if (DOM.btnAddDicePool) {
    DOM.btnAddDicePool.addEventListener("click", () => {
      const sides = getEffectiveDieSides();
      const count = getEffectiveDiceQty();
      const existing = dicePool.find(g => g.sides === sides);
      if (existing) {
        existing.count = Math.min(100, existing.count + count);
      } else {
        dicePool.push({ sides, count });
      }
      renderDicePool();
    });
  }

  if (DOM.btnClearDicePool) {
    DOM.btnClearDicePool.addEventListener("click", () => {
      dicePool = [];
      renderDicePool();
    });
  }

  if (DOM.btnRollCustomDice) {
    DOM.btnRollCustomDice.addEventListener("click", rollBalloonDice);
  }

  if (DOM.btnClearDiceHistory) {
    DOM.btnClearDiceHistory.addEventListener("click", () => {
      diceHistory = [];
      renderDiceHistory();
    });
  }

  if (DOM.diceSymbolMode) {
    DOM.diceSymbolMode.addEventListener("change", () => {
      symbolDiceMode = DOM.diceSymbolMode.checked;
      if (DOM.diceSymbolTotals) DOM.diceSymbolTotals.hidden = !symbolDiceMode;
      if (DOM.diceSymbolModeHelp) DOM.diceSymbolModeHelp.textContent = symbolDiceMode
        ? "Rolagem por símbolos ativa. Use somente d6, d10 e d12."
        : "Converte d6, d10 e d12 em 🐞 Sucessos, 🫎 Adaptações e 🦉 Pressões.";
      updateDiceRollButtonLabel();
    });
  }
  if (DOM.diceKeepCount) {
    DOM.diceKeepCount.addEventListener("input", () => {
      DOM.diceKeepCount.value = String(clampInt(DOM.diceKeepCount.value, 1, 4, 1));
    });
  }
  [DOM.diceSymbolModA, DOM.diceSymbolModB, DOM.diceSymbolModC].forEach(input => {
    if (input) input.addEventListener("change", () => {
      input.value = String(clampInt(input.value, -20, 20, 0));
    });
  });

  updateDiceRollButtonLabel();
}

