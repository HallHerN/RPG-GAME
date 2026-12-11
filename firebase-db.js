/**
 * Limiar Assimilação - Resilient Database & Auth Manager (Firestore & LocalStorage)
 * Syncs characters in real time and enforces strict DB registration access control.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  getRedirectResult, sendEmailVerification,
  linkWithCredential
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, onSnapshot, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { defaultCharacter, sampleCharactersList, sampleUsers } from "./data-defaults.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyC6JWNs5sLIwJTY6tcNJpHxa1oNawzI9sU",
  authDomain: "ollert-645b9.firebaseapp.com",
  projectId: "ollert-645b9",
  storageBucket: "ollert-645b9.firebasestorage.app",
  messagingSenderId: "725381904566",
  appId: "1:725381904566:web:87fb46174756898f51ce17"
};

let db = null;
let auth = null;
let useFirebase = false;

// List of emails with Master (GM) permissions
export const MESTRE_EMAILS = [
  "diegonatan2017@gmail.com",
  "marco.stelladasilva@gmail.com"
];

export function isMestreUserEmail(email) {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return MESTRE_EMAILS.some(e => e.toLowerCase() === clean);
}

// Callbacks
let authStateCallback = null;
let characterSyncCallback = null;
let characterListCallback = null;
const allCharactersCache = new Map();
// Invalidates pending async work whenever Firebase reports a new auth state.
let authStateVersion = 0;

let activeCharacterUnsubscribe = null;
let characterListUnsubscribe = null;
let campaignUnsubscribe = null;
const CAMPAIGN_ID = "main";

const LOCAL_STORAGE_KEY_CHARS = "rpg_characters_v2";
const LOCAL_STORAGE_KEY_USER = "rpg_current_user_v2";

// Initialize Storage Defaults if empty or missing new sample characters
function initializeLocalStorage() {
  try {
    const existingStr = localStorage.getItem(LOCAL_STORAGE_KEY_CHARS);
    if (!existingStr) {
      localStorage.setItem(LOCAL_STORAGE_KEY_CHARS, JSON.stringify([]));
    } else {
      let existing = JSON.parse(existingStr);
      // Clean up previous test characters
      const testIds = ["char_ryan_default", "char_elena", "char_kaelen"];
      existing = existing.filter(c => !testIds.includes(c.id));
      localStorage.setItem(LOCAL_STORAGE_KEY_CHARS, JSON.stringify(existing));
    }
  } catch (e) {
    localStorage.setItem(LOCAL_STORAGE_KEY_CHARS, JSON.stringify([]));
  }
}

initializeLocalStorage();

export function getLocalCharacters() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY_CHARS)) || [];
  } catch (e) {
    return [];
  }
}

export function saveLocalCharacter(characterData) {
  const chars = getLocalCharacters();
  const index = chars.findIndex(c => c.id === characterData.id);
  if (index >= 0) {
    chars[index] = { ...chars[index], ...characterData, updatedAt: Date.now() };
  } else {
    chars.push({ ...characterData, updatedAt: Date.now() });
  }
  localStorage.setItem(LOCAL_STORAGE_KEY_CHARS, JSON.stringify(chars));
  if (!useFirebase && characterListCallback) {
    characterListCallback(chars);
  }
}

/**
 * Check if an email is registered in the database list
 */
function findRegisteredUserByEmail(email) {
  if (!email) return null;
  const clean = email.trim().toLowerCase();
  const sampleMatch = sampleUsers.find(u => u.email.toLowerCase() === clean);
  if (sampleMatch) return sampleMatch;
  try {
    const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
    return localUsers.find(u => u.email.toLowerCase() === clean) || null;
  } catch (e) {
    return null;
  }
}

export async function checkUserExistsByEmail(email) {
  // A verificação global da coleção users foi removida: usuários comuns não
  // podem enumerar contas alheias. O Firebase Authentication é a fonte de
  // verdade e rejeita e-mails duplicados durante createUserWithEmailAndPassword.
  return false;
}

/**
 * Resolve an existing player's account by email. This lookup is restricted
 * to a verified Mestre; regular users cannot enumerate the users collection.
 */
export async function findPlayerByEmail(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Informe um e-mail válido do jogador.");
  }
  if (!useFirebase || !db || !auth?.currentUser) {
    throw new Error("Conecte-se ao Firebase com a conta de Mestre para localizar o jogador.");
  }

  const master = auth.currentUser;
  await master.reload();
  await master.getIdToken(true);
  if (master.emailVerified !== true || !isMestreUserEmail(master.email)) {
    throw new Error("Somente um Mestre autorizado e com e-mail verificado pode vincular personagens por e-mail.");
  }

  const matches = await getDocs(query(collection(db, "users"), where("email", "==", cleanEmail)));
  if (matches.empty) {
    throw new Error("Não encontramos uma conta cadastrada com esse e-mail. Peça ao jogador que crie a conta e tente novamente.");
  }

  const playerDoc = matches.docs[0];
  const player = playerDoc.data();
  if (player.role === "mestre") {
    throw new Error("Esse e-mail pertence a uma conta de Mestre. Informe o e-mail de um jogador.");
  }

  return {
    id: playerDoc.id,
    email: cleanEmail,
    name: player.name || cleanEmail.split("@")[0]
  };
}

function saveRegisteredUserLocal(userData) {
  if (!userData || !userData.email) return;
  try {
    const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
    const index = localUsers.findIndex(u => u.email.toLowerCase() === userData.email.toLowerCase());
    if (index >= 0) {
      localUsers[index] = { ...localUsers[index], ...userData };
    } else {
      localUsers.push(userData);
    }
    localStorage.setItem("rpg_registered_users_v2", JSON.stringify(localUsers));
  } catch (e) {
    console.warn("Failed saving user to local storage list:", e);
  }
}

// Reuse one profile bootstrap per UID so registration and the auth observer
// never race to create/update the same Firestore document.
const userProfileTasks = new Map();
// Keep a Google credential only for the active page session. It is consumed
// after the user proves ownership of the existing email/password account.
let pendingGoogleCredential = null;

async function finishFirebaseLogin(firebaseUser) {
  const userData = await ensureUserProfile(firebaseUser);
  saveRegisteredUserLocal(userData);
  localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(userData));
  if (authStateCallback) authStateCallback(userData);
  return userData;
}

async function ensureUserProfile(firebaseUser) {
  const uid = firebaseUser?.uid;
  if (!uid) throw new Error("A sessão do Firebase não contém um UID válido.");

  const pending = userProfileTasks.get(uid);
  if (pending) return pending;

  const task = (async () => {
    const isGoogleAccount = firebaseUser.providerData?.some(provider => provider.providerId === "google.com");
    const initialEmail = (firebaseUser.email || "").trim().toLowerCase();
    if (isGoogleAccount && !initialEmail) {
      throw new Error("O Google não retornou um endereço de e-mail. Escolha uma conta Google com e-mail disponível e tente novamente.");
    }
    // Refresh verification claims only for the two reserved Mestre accounts.
    // Regular players do not need an extra network round-trip at every login.
    if (isMestreUserEmail(initialEmail)) {
      await firebaseUser.reload();
      await firebaseUser.getIdToken(true);
    }

    const cleanEmail = (firebaseUser.email || "").trim().toLowerCase();
    const verifiedMaster = firebaseUser.emailVerified === true && isMestreUserEmail(cleanEmail);
    const role = verifiedMaster ? "mestre" : "jogador";
    const permissions = verifiedMaster ? ["mestre", "admin", "all"] : ["jogador", "edit_character"];
    const knownUser = findRegisteredUserByEmail(cleanEmail);
    const rawName = firebaseUser.displayName || knownUser?.name ||
      (cleanEmail ? cleanEmail.split("@")[0] : "Usuário");
    const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
    const userRef = doc(db, "users", uid);
    let snapshot;
    try {
      snapshot = await getDoc(userRef);
    } catch (error) {
      error.profileOperation = "users/read";
      throw error;
    }

    if (snapshot.exists()) {
      const existing = snapshot.data();
      const updates = {};
      if (existing.role !== role) updates.role = role;
      if (JSON.stringify(existing.permissoes || []) !== JSON.stringify(permissions)) {
        updates.permissoes = permissions;
      }
      if (!existing.name && formattedName) updates.name = formattedName;
      if (existing.email !== cleanEmail && cleanEmail) updates.email = cleanEmail;

      if (Object.keys(updates).length) {
        try {
          await updateDoc(userRef, updates);
        } catch (error) {
          error.profileOperation = "users/update";
          throw error;
        }
      }

      return {
        ...existing,
        ...updates,
        id: uid,
        email: cleanEmail,
        name: existing.name || formattedName,
        role,
        permissoes: permissions,
        isExistingUser: true
      };
    }

    // Stable creation time avoids a second auth observer turning a concurrent
    // profile bootstrap into a conflicting update.
    const createdAt = Date.parse(firebaseUser.metadata?.creationTime || "") || Date.now();
    const userData = {
      id: uid,
      email: cleanEmail,
      name: formattedName,
      role,
      permissoes: permissions,
      characterId: null,
      createdAt
    };
    try {
      await setDoc(userRef, userData);
    } catch (error) {
      error.profileOperation = "users/create";
      throw error;
    }
    return { ...userData, isExistingUser: false };
  })();

  userProfileTasks.set(uid, task);
  try {
    return await task;
  } finally {
    if (userProfileTasks.get(uid) === task) userProfileTasks.delete(uid);
  }
}

// Initialize Database connection
export async function initDatabase(onStatusUpdate) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    useFirebase = true;

    if (onStatusUpdate) onStatusUpdate("firebase", "Conectado ao Firebase Firestore (Tempo Real)");

    onAuthStateChanged(auth, async (user) => {
      const eventVersion = ++authStateVersion;
      const isCurrentAuthEvent = () =>
        eventVersion === authStateVersion &&
        (!user || auth?.currentUser?.uid === user.uid);

      if (!user) {
        localStorage.removeItem(LOCAL_STORAGE_KEY_USER);
        if (authStateCallback) authStateCallback(null);
        if (characterListCallback) subscribeToCharacterList(characterListCallback);
        return;
      }

      try {
        const userData = await ensureUserProfile(user);
        if (!isCurrentAuthEvent()) return;

        saveRegisteredUserLocal(userData);
        localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(userData));
        if (authStateCallback) authStateCallback(userData);
        if (characterListCallback) subscribeToCharacterList(characterListCallback);
      } catch (error) {
        if (!isCurrentAuthEvent()) return;
        console.error("Não foi possível sincronizar o perfil do usuário:", {
          code: error?.code || "unknown",
          message: error?.message || String(error),
          uid: user.uid,
          projectId: firebaseConfig.projectId
        });
        if (authStateCallback) {
          authStateCallback({
            error: error?.message || "Sua conta foi autenticada, mas o perfil não pôde ser preparado no Firestore. Saia, entre novamente e, se o erro continuar, avise o Mestre.",
            authUid: user.uid
          });
        }
      }
    });

    // Mobile browsers may close/block OAuth popups. Complete redirect-based
    // Google sign-in here, while sharing the same UID-based profile bootstrap.
    try {
      const redirectResult = await getRedirectResult(auth);
      if (redirectResult?.user) await finishFirebaseLogin(redirectResult.user);
    } catch (error) {
      console.error("Falha ao concluir o retorno do login Google:", {
        code: error?.code || "unknown",
        message: error?.message || String(error),
        projectId: firebaseConfig.projectId
      });
      let message = `Não foi possível concluir o login Google (${error?.code || "erro"}). Tente novamente.`;
      if (error?.code === "auth/account-exists-with-different-credential") {
        const credential = GoogleAuthProvider.credentialFromError(error);
        const email = String(error?.customData?.email || "").trim().toLowerCase();
        if (credential && email) {
          pendingGoogleCredential = { credential, email };
          message = `Já existe uma conta para ${email}. Entre primeiro com esse e-mail e a senha cadastrada; depois do login, o Google será vinculado à mesma conta sem trocar o UID.`;
        }
      }
      if (authStateCallback) {
        authStateCallback({
          error: message,
          authUid: auth?.currentUser?.uid || null
        });
      }
    }

  } catch (err) {
    console.warn("Firebase execution failed, utilizing LocalStorage Mode.", err);
    useFirebase = false;
    if (onStatusUpdate) onStatusUpdate("local", "Modo Offline / LocalStorage Ativo");

    // Load user from local storage (null if not logged in)
    const localUser = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY_USER)) || null;
    if (authStateCallback) authStateCallback(localUser);
  }
}

// Listen to Auth State
export function onUserChange(callback) {
  authStateCallback = callback;
}

// Subscribe to list of all characters (for Mestre & Character Switcher)
export function subscribeToCharacterList(callback) {
  characterListCallback = callback;

  if (characterListUnsubscribe) {
    characterListUnsubscribe();
    characterListUnsubscribe = null;
  }

  const user = auth?.currentUser;
  if (!useFirebase || !db) {
    callback(getLocalCharacters());
    return;
  }
  if (!user) {
    callback([]);
    return;
  }

  const isVerifiedMaster = isMestreUserEmail(user.email) && user.emailVerified === true;
  // Jogadores consultam apenas os próprios personagens. Mestres verificados
  // podem consultar a coleção completa, conforme as regras do Firestore.
  // Todos os usuários autenticados podem listar fichas para visualização.
  const charactersQuery = collection(db, "characters");

  characterListUnsubscribe = onSnapshot(charactersQuery, (snapshot) => {
    const list = [];
    snapshot.forEach(docSnap => {
      const character = { ...docSnap.data(), id: docSnap.id };
      list.push(character);
      allCharactersCache.set(docSnap.id, character);
    });
    callback(list);
  }, (err) => {
    console.error("Erro ao carregar personagens do Firestore:", err);
    // Pass the actual failure separately; an empty list is not the same as
    // a successful query that returned zero characters.
    callback([], err);
  });
}

// Subscribe to a specific character's live data
export function subscribeToCharacter(characterId, callback) {
  characterSyncCallback = callback;

  if (activeCharacterUnsubscribe) {
    activeCharacterUnsubscribe();
    activeCharacterUnsubscribe = null;
  }

  if (!characterId) {
    callback(null);
    return;
  }

  if (useFirebase && db) {

    const charRef = doc(db, "characters", characterId);
    activeCharacterUnsubscribe = onSnapshot(charRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ ...docSnap.data(), id: docSnap.id });
      } else {
        callback(null);
      }
    }, (err) => {
      console.error("Sem permissão para acessar este personagem:", err);
      callback(null);
    });
  } else {
    const chars = getLocalCharacters();
    const local = chars.find(c => c.id === characterId) || null;
    callback(local);
  }
}

// Campaign ambience is shared by all authenticated users in real time.
export function subscribeToCampaign(callback) {
  if (campaignUnsubscribe) campaignUnsubscribe();
  if (useFirebase && db) {
    campaignUnsubscribe = onSnapshot(doc(db, "campaigns", CAMPAIGN_ID), (snap) => {
      callback(snap.exists() ? snap.data() : { period: "dia", weather: "limpo" });
    }, (error) => {
      console.error("Erro ao sincronizar ambientação:", error);
      callback({ period: "dia", weather: "limpo" });
    });
  } else {
    let local = {};
    try { local = JSON.parse(localStorage.getItem("rpg_campaign_ambience") || "{}"); } catch (_) {}
    callback({ period: local.period || "dia", weather: local.weather || "limpo" });
  }
}

export async function updateCampaignAmbience(ambience) {
  const user = auth?.currentUser;
  if (!user) throw new Error("Faça login com a conta de Mestre antes de alterar a ambientação.");

  // Firebase caches ID tokens. Refresh the user and token so Firestore Rules
  // evaluate the latest email_verified claim after email verification.
  await user.reload();
  const refreshedUser = auth?.currentUser || user;
  await refreshedUser.getIdToken(true);

  const authorized = Boolean(
    refreshedUser.emailVerified === true && isMestreUserEmail(refreshedUser.email)
  );
  if (!authorized) {
    throw new Error("A conta precisa usar um e-mail de Mestre autorizado e estar verificada.");
  }

  const safe = {
    period: ["dia", "noite", "amanhecer", "anoitecer"].includes(ambience?.period) ? ambience.period : "dia",
    weather: ["limpo", "chuva", "tempestade", "neve", "neblina"].includes(ambience?.weather) ? ambience.weather : "chuva",
    mode: ["normal", "pesadelo"].includes(ambience?.mode) ? ambience.mode : "normal",
    updatedAt: Date.now(), updatedBy: refreshedUser.uid
  };
  if (!useFirebase || !db) throw new Error("A ambientação compartilhada exige conexão com o Firebase.");

  try {
    await setDoc(doc(db, "campaigns", CAMPAIGN_ID), safe, { merge: true });
  } catch (error) {
    if (error?.code === "permission-denied") {
      throw new Error(
        `O Firestore do projeto "${firebaseConfig.projectId}" recusou a alteração. Confirme se as regras foram publicadas nesse mesmo projeto e se elas autorizam o e-mail de Mestre verificado usado nesta sessão.`
      );
    }
    throw error;
  }

  return safe;
}

export async function setCharacterDeathState(characterId, isDead, restoreLevel = 10) {
  if (!useFirebase || !db) throw new Error("A revivificação exige conexão com o Firebase.");
  if (!characterId) throw new Error("Personagem inválido.");

  // Atualiza o estado e o token antes de validar a conta: PWAs podem manter
  // uma sessão aberta enquanto a verificação de e-mail/token muda no servidor.
  let user = auth?.currentUser;
  if (!user) throw new Error("Sua sessão expirou. Entre novamente como Mestre.");
  try {
    await user.reload();
    user = auth?.currentUser || user;
    await user.getIdToken(true);
  } catch (authError) {
    console.error("Não foi possível atualizar a sessão do Mestre:", authError);
    throw new Error("Não foi possível validar sua sessão com o Firebase. Feche e entre novamente na conta de Mestre.");
  }

  const authorized = Boolean(user.emailVerified === true && isMestreUserEmail(user.email));
  if (!authorized) throw new Error("Apenas uma conta de Mestre autorizada e com e-mail verificado pode reviver personagens.");

  const ref = doc(db, "characters", characterId);
  let snap;
  try {
    snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("Personagem não encontrado.");
    const char = snap.data();
    const parsedLevel = Number(restoreLevel);
    const totalBlood = Number.isInteger(parsedLevel) ? Math.max(1, Math.min(60, parsedLevel)) : 60;
    const bloodTracks = ["saudavel","escoriacao","laceracao","ferimentos","debilitacao","incapacitacao"];
    // A deterioração ocorre de 6 para 1. Ao restaurar, preenche-se de 1 para 6:
    // 50 gotas = níveis 1–5 completos e nível 6 vazio; 60 = todos completos.
    const restoredTracks = Object.fromEntries(bloodTracks.map((key, index) => {
      const levelNumber = 6 - index;
      const drops = Math.max(0, Math.min(10, totalBlood - ((levelNumber - 1) * 10)));
      return [key, drops];
    }));
    const now = Date.now();
    const event = isDead
      ? { type: "death", at: now, by: user.uid }
      : { type: "revival", at: now, by: user.uid, restoredHealth: totalBlood };
    const history = Array.isArray(char.deathHistory) ? char.deathHistory : [];
    const updates = {
      death: { isDead: Boolean(isDead), ...(isDead ? { diedAt: now, diedBy: user.uid } : { revivedAt: now, revivedBy: user.uid }) },
      deathHistory: [...history, event], updatedAt: now
    };
    if (!isDead) {
      updates.saude = restoredTracks;
      updates.saudeModelo = 3;
      updates.determinacaoAssimilacao = {
        ...(char.determinacaoAssimilacao || {}),
        determinacao: 10,
        assimilacao: 0
      };
    }
    await updateDoc(ref, updates);
    return { ...char, ...updates };
  } catch (error) {
    console.error("Erro Firestore ao alterar estado de morte:", {
      code: error?.code || "unknown",
      message: error?.message || String(error),
      characterId,
      projectId: firebaseConfig.projectId
    });
    if (error?.code === "permission-denied") {
      throw new Error(`O Firestore recusou a revivificação no projeto "${firebaseConfig.projectId}". As regras precisam permitir que a conta de Mestre verificada atualize o documento characters/${characterId}.`);
    }
    throw error;
  }
}

// Save/Update Character Data
export async function updateCharacterData(characterData) {
  if (!characterData || !characterData.id) return;

  // A validação ocorre antes de qualquer gravação, inclusive no cache local.
  // No Firebase, a identidade vem exclusivamente da sessão autenticada.
  if (useFirebase && db) {
    const user = auth?.currentUser;
    if (!user) throw new Error("Entre novamente para editar a ficha.");
    const master = user.emailVerified === true && isMestreUserEmail(user.email);
    const target = allCharactersCache.get(characterData.id);
    if (!master && (!target || target.userId !== user.uid || characterData.userId !== user.uid)) {
      throw new Error("Você pode visualizar esta ficha, mas somente o dono ou o Mestre pode modificá-la.");
    }
  } else {
    let localUser = null;
    try { localUser = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY_USER) || "null"); } catch (_) {}
    const master = Boolean(localUser?.email && isMestreUserEmail(localUser.email));
    if (!master && (!localUser?.id || characterData.userId !== localUser.id)) {
      throw new Error("Você pode visualizar esta ficha, mas somente o dono ou o Mestre pode modificá-la.");
    }
  }

  saveLocalCharacter(characterData);

  if (useFirebase && db) {
    try {
      const charRef = doc(db, "characters", characterData.id);
      const existingSnap = await getDoc(charRef);
      const existing = existingSnap.exists() ? existingSnap.data() : {};
      const healthKeys = ["saudavel", "escoriacao", "laceracao", "ferimentos", "debilitacao", "incapacitacao"];
      const allBloodLost = healthKeys.every(key => Number(characterData.saude?.[key] ?? 10) <= 0);
      const allHealthFull = healthKeys.every(key => Number(characterData.saude?.[key] ?? 10) >= 10);
      const determination = Number(characterData.determinacaoAssimilacao?.determinacao ?? 5);
      const assimilation = Number(characterData.determinacaoAssimilacao?.assimilacao ?? (10 - determination));
      const assimilationComplete = assimilation >= 10;
      const deathCause = assimilationComplete ? "assimilacao" : "sangue";
      const mustDie = allBloodLost || assimilationComplete;
      const wasDead = existing.death?.isDead === true;
      const nextData = { ...characterData };

      // O Firestore mantém a morte e o histórico como fonte de verdade.
      // Após uma revivificação, os mesmos limites voltam a valer normalmente.
      const isLegacyFalseDeath = wasDead
        && existing.death?.cause === "sangue"
        && allHealthFull
        && !assimilationComplete;

      if (isLegacyFalseDeath) {
        // Remove o falso positivo que confundiu 10 gotas restantes com sangue esgotado.
        nextData.death = { isDead: false, correctedAt: Date.now(), correctionReason: "false-positive-full-health" };
        if (Array.isArray(existing.deathHistory)) {
          nextData.deathHistory = [
            ...existing.deathHistory,
            { type: "death-correction", at: Date.now(), reason: "false-positive-full-health" }
          ];
        }
      } else if (wasDead) {
        nextData.death = existing.death;
        if (Array.isArray(existing.deathHistory)) nextData.deathHistory = existing.deathHistory;
      } else if (mustDie) {
        nextData.death = {
          isDead: true,
          diedAt: Date.now(),
          diedBy: auth?.currentUser?.uid || null,
          cause: deathCause
        };
        nextData.deathHistory = [
          ...(Array.isArray(existing.deathHistory) ? existing.deathHistory : []),
          { type: "death", at: Date.now(), by: auth?.currentUser?.uid || null, cause: deathCause }
        ];
      } else {
        if (Object.prototype.hasOwnProperty.call(existing, "death")) nextData.death = existing.death;
        else delete nextData.death;
        if (Array.isArray(existing.deathHistory)) nextData.deathHistory = existing.deathHistory;
        else delete nextData.deathHistory;
      }

      await setDoc(charRef, nextData, { merge: true });
    } catch (e) {
      console.error("Firestore update failed:", e);
      throw e;
    }
  }
}

// Update User's assigned Character ID
export async function updateUserCharacterId(userId, characterId) {
  if (!userId) return;
  try {
    const localUserStr = localStorage.getItem(LOCAL_STORAGE_KEY_USER);
    if (localUserStr) {
      const localUser = JSON.parse(localUserStr);
      if (localUser.id === userId) {
        localUser.characterId = characterId;
        localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(localUser));
      }
    }
  } catch (e) { }

  try {
    const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
    const idx = localUsers.findIndex(u => u.id === userId);
    if (idx >= 0) {
      localUsers[idx].characterId = characterId;
      localStorage.setItem("rpg_registered_users_v2", JSON.stringify(localUsers));
    }
  } catch (e) { }

  if (useFirebase && db) {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { characterId });
    } catch (e) {
      console.warn("Failed to update user characterId in Firestore:", e);
    }
  }
}

// Create new character
export async function createNewCharacter(name, userId, details = {}) {
  const newId = "char_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const characterDefaults = JSON.parse(JSON.stringify(defaultCharacter));
  const signedInUser = auth?.currentUser || null;
  const requestedOwnerId = String(userId || "");
  const isUnassignedNpc = requestedOwnerId.startsWith("npc_unassigned_");

  if (details.playerEmail && (!useFirebase || !db)) {
    throw new Error("A vinculação por e-mail exige conexão ativa com o Firebase. Nenhum personagem foi criado.");
  }

  if (useFirebase && db && !signedInUser) {
    throw new Error("Sua sessão expirou. Entre novamente antes de criar o personagem.");
  }

  let ownerId = requestedOwnerId || ("user_" + Date.now());
  let ownerName = details.ownerName || "";
  if (useFirebase && db) {
    const isVerifiedMaster = signedInUser?.emailVerified === true &&
      isMestreUserEmail(signedInUser?.email);

    if (details.playerEmail) {
      if (!isVerifiedMaster) {
        throw new Error("Somente um Mestre autorizado pode atribuir uma ficha pelo e-mail do jogador.");
      }
      const player = await findPlayerByEmail(details.playerEmail);
      ownerId = player.id;
      ownerName = player.name;
      const existingCharacters = await getDocs(query(
        collection(db, "characters"),
        where("userId", "==", ownerId)
      ));
      if (!existingCharacters.empty) {
        throw new Error("Esse jogador já possui um personagem vinculado. Para evitar fichas duplicadas, não foi criada outra.");
      }
    } else if (isUnassignedNpc) {
      if (!isVerifiedMaster) {
        throw new Error("Somente um Mestre com e-mail verificado pode criar personagens independentes.");
      }
    } else {
      // Players can only create a character for their own Firebase UID.
      ownerId = signedInUser.uid;
    }
  }

  const newChar = {
    ...characterDefaults,
    id: newId,
    userId: ownerId,
    userName: ownerName || (isUnassignedNpc ? "NPC independente" : name),
    saude: { ...characterDefaults.saude },
    saudeModelo: 3,
    determinacaoAssimilacao: { ...characterDefaults.determinacaoAssimilacao },
    death: { isDead: false },
    deathHistory: [],
    header: {
      ...characterDefaults.header,
      characterName: name,
      ocupacao: details.ocupacao || defaultCharacter.header.ocupacao,
      eventoMarcante: details.eventoMarcante || defaultCharacter.header.eventoMarcante,
      geracao: details.geracao || defaultCharacter.header.geracao,
      propositosPessoais: details.propositosPessoais || defaultCharacter.header.propositosPessoais,
      propositosColetivos: details.propositosColetivos || defaultCharacter.header.propositosColetivos,
      bannerUrl: details.bannerUrl || defaultCharacter.header.bannerUrl,
      photoUrl: details.photoUrl || defaultCharacter.header.photoUrl || ""
    },
    mutacoes: [],
    pressaoAcumulada: 0,
    testesAssimilacao: [],
    assimilacoes: JSON.parse(JSON.stringify(characterDefaults.assimilacoes)),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  if (useFirebase && db) {
    try {
      // Player list is queried by characters.userId. A separate write to
      // users/{uid}.characterId is not required and cannot block this save.
      await setDoc(doc(db, "characters", newId), newChar);
    } catch (error) {
      console.error("Falha ao criar documento do personagem:", {
        stage: "characters/create",
        code: error?.code || "unknown",
        message: error?.message || String(error),
        authUid: signedInUser.uid,
        requestedOwnerId,
        actualOwnerId: ownerId,
        projectId: firebaseConfig.projectId
      });
      if (error?.code === "permission-denied") {
        throw new Error("O Firebase recusou a criação da ficha. A sessão ativa não corresponde ao proprietário ou as regras de criação de personagens ainda não estão publicadas no projeto ollert-645b9.");
      }
      throw new Error("Não foi possível gravar a ficha no Firestore. Verifique a conexão e tente novamente.");
    }
  }

  saveLocalCharacter(newChar);

  if (ownerId && (!isUnassignedNpc || Boolean(details.playerEmail))) {
    try {
      const localUserStr = localStorage.getItem(LOCAL_STORAGE_KEY_USER);
      if (localUserStr) {
        const localUser = JSON.parse(localUserStr);
        if (localUser.id === ownerId) {
          localUser.characterId = newId;
          localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(localUser));
        }
      }
      const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
      const index = localUsers.findIndex(user => user.id === ownerId);
      if (index >= 0) {
        localUsers[index].characterId = newId;
        localStorage.setItem("rpg_registered_users_v2", JSON.stringify(localUsers));
      }
    } catch (error) {
      console.warn("Não foi possível atualizar o cache local do usuário:", error);
    }
  }

  return newChar;
}

// Register User with Email/Password as Jogador
export async function registerUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) throw new Error("Informe um e-mail válido.");
  if (!password || password.length < 6) throw new Error("A senha deve conter no mínimo 6 caracteres.");

  if (!useFirebase || !auth || !db) {
    throw new Error("O Firebase não está conectado. O cadastro não foi salvo; atualize a página e tente novamente.");
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const user = credential.user;

    // Shares the same profile setup as onAuthStateChanged, avoiding concurrent
    // setDoc writes to users/{uid} during a brand-new registration.
    const userData = await ensureUserProfile(user);
    saveRegisteredUserLocal(userData);
    localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(userData));
    if (authStateCallback) authStateCallback(userData);

    try {
      await sendEmailVerification(user);
      userData.verificationEmailSent = true;
    } catch (verificationError) {
      console.warn("Conta criada, mas o e-mail de verificação não foi enviado:", verificationError);
      userData.verificationEmailSent = false;
      userData.verificationEmailError = verificationError?.code || "verification-email-failed";
    }

    return userData;
  } catch (error) {
    const code = error?.code || "unknown";
    console.error("Falha no cadastro Firebase:", {
      code,
      message: error?.message || String(error),
      projectId: firebaseConfig.projectId,
      currentUid: auth?.currentUser?.uid || null
    });

    if (code === "auth/email-already-in-use") {
      throw new Error("Este e-mail já possui uma conta no Firebase. Tente entrar com a senha cadastrada ou use a recuperação de senha. Se o cadastro anterior foi interrompido, entrar novamente permite tentar concluir o perfil.");
    }
    if (code === "auth/weak-password") {
      throw new Error("A senha deve conter no mínimo 6 caracteres.");
    }
    if (code === "auth/invalid-email") {
      throw new Error("Formato de e-mail inválido.");
    }
    if (code === "auth/operation-not-allowed" || code === "auth/admin-restricted-operation") {
      throw new Error("O Firebase está bloqueando novos cadastros: ative o provedor E-mail/senha em Authentication > Sign-in method no projeto ollert-645b9.");
    }
    if (code === "auth/network-request-failed") {
      throw new Error("Não foi possível conectar ao Firebase. Verifique a internet, desative bloqueadores/VPN e tente novamente.");
    }
    if (code === "auth/too-many-requests") {
      throw new Error("O Firebase bloqueou temporariamente novas tentativas. Aguarde alguns minutos e tente novamente.");
    }
    if (code === "permission-denied" || code === "firestore/permission-denied") {
      throw new Error("A conta pode ter sido criada no Authentication, mas o Firestore recusou o perfil. Entre com esse mesmo e-mail e senha para tentar sincronizar novamente; se persistir, publique as regras de users no projeto ollert-645b9.");
    }
    throw new Error(`Erro ao criar conta no Firebase (${code}): ${error?.message || "falha desconhecida"}`);
  }
}

// Standard Login with Email/Password
export async function loginUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  if (useFirebase && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      let user = cred.user;
      if (pendingGoogleCredential) {
        const pending = pendingGoogleCredential;
        const signedInEmail = (user.email || "").trim().toLowerCase();
        if (signedInEmail !== pending.email) {
          throw new Error(`Entre com ${pending.email} para vincular a conta Google pendente.`);
        }
        try {
          const linked = await linkWithCredential(user, pending.credential);
          user = linked.user;
          pendingGoogleCredential = null;
        } catch (linkError) {
          if (linkError?.code === "auth/credential-already-in-use" ||
              linkError?.code === "auth/email-already-in-use") {
            pendingGoogleCredential = null;
            throw new Error("Esta conta Google já está vinculada a outra conta Firebase. Nenhuma conta foi mesclada; entre em contato com o Mestre para revisar os perfis antes de tentar novamente.");
          }
          throw linkError;
        }
      }
      return await finishFirebaseLogin(user);
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        throw new Error("E-mail ou senha incorretos. Verifique suas credenciais ou crie uma conta.");
      } else if (err.code === 'auth/invalid-email') {
        throw new Error("Formato de e-mail inválido.");
      }
      throw new Error(`Falha no login: ${err.message}`);
    }
  } else {
    // Local mode check
    const matched = findRegisteredUserByEmail(cleanEmail);
    if (!matched) {
      throw new Error(`Acesso Negado: O e-mail (${cleanEmail}) não está cadastrado no banco de dados.`);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(matched));
    if (authStateCallback) authStateCallback(matched);
    return matched;
  }
}

// Google Login
export async function loginWithGoogle() {
  if (useFirebase && auth) {
    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && window.matchMedia("(max-width: 900px)").matches);
      if (isMobile) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      const result = await signInWithPopup(auth, provider);
      pendingGoogleCredential = null;
      if (!result.user.email) {
        throw new Error("O Google não retornou um endereço de e-mail para esta conta. Escolha uma conta Google com e-mail disponível e tente novamente.");
      }
      return await finishFirebaseLogin(result.user);
    } catch (error) {
      if (error?.code === "auth/account-exists-with-different-credential") {
        const credential = GoogleAuthProvider.credentialFromError(error);
        const email = String(error?.customData?.email || "").trim().toLowerCase();
        if (!credential || !email) {
          throw new Error("Este e-mail já possui outra forma de acesso. Entre primeiro com a conta existente e tente vincular o Google novamente.");
        }
        pendingGoogleCredential = { credential, email };
        throw new Error(`Já existe uma conta para ${email}. Entre com esse e-mail e a senha cadastrada; depois do login, o Google será vinculado à mesma conta sem trocar o UID.`);
      }
      if (error?.code === "auth/popup-closed-by-user" || error?.code === "auth/cancelled-popup-request") {
        throw new Error("A janela de login Google foi fechada antes da conclusão.");
      }
      if (error?.code === "auth/popup-blocked") {
        throw new Error("O navegador bloqueou a janela de login Google. Permita pop-ups para este site e tente novamente.");
      }
      if (error?.code === "permission-denied") {
        console.error("O Firestore recusou a preparação do perfil após login Google:", {
          code: error.code,
          operation: error.profileOperation || "profile-bootstrap",
          projectId: firebaseConfig.projectId,
          uid: auth?.currentUser?.uid || null
        });
        throw new Error(`O login Google foi concluído, mas o Firestore recusou ${error.profileOperation || "o perfil"}. Confirme se as regras atualizadas foram publicadas no projeto ollert-645b9.`);
      }
      throw new Error(`Falha no login com Google (${error?.code || "unknown"}): ${error?.message || "falha desconhecida"}`);
    }
  } else {
    throw new Error("O Login com Google requer uma conexão ativa com o Firebase.");
  }
}

export async function logoutUser() {
  if (useFirebase && auth) {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Signout error:", e);
    }
  }
  localStorage.removeItem(LOCAL_STORAGE_KEY_USER);
  if (authStateCallback) authStateCallback(null);
}

// Delete character (Master permission ONLY)
export async function deleteCharacter(characterId) {
  const authenticatedUser = auth?.currentUser;
  const isMestre = Boolean(
    authenticatedUser &&
    authenticatedUser.emailVerified === true &&
    isMestreUserEmail(authenticatedUser.email)
  );

  if (!isMestre) {
    throw new Error("Apenas os Mestres autorizados, com e-mail verificado, podem excluir personagens.");
  }

  if (!characterId) {
    throw new Error("Não foi informado um personagem válido para exclusão.");
  }

  if (!useFirebase || !db) {
    throw new Error("Não foi possível confirmar a conexão com o Firestore. O personagem não foi excluído.");
  }

  // O Firestore é a fonte de verdade: só atualizamos o cache local
  // depois que a exclusão remota for concluída com sucesso.
  const charRef = doc(db, "characters", characterId);
  await deleteDoc(charRef);

  const chars = getLocalCharacters().filter(c => c.id !== characterId);
  localStorage.setItem(LOCAL_STORAGE_KEY_CHARS, JSON.stringify(chars));
  if (!useFirebase && characterListCallback) {
    characterListCallback(chars);
  }

  return true;
}


