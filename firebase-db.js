/**
 * Limiar Assimilação - Resilient Database & Auth Manager (Firestore & LocalStorage)
 * Syncs characters in real time and enforces strict DB registration access control.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, sendEmailVerification
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, onSnapshot, query, where, writeBatch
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

// Initialize Database connection
export async function initDatabase(onStatusUpdate) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    useFirebase = true;

    if (onStatusUpdate) onStatusUpdate("firebase", "Conectado ao Firebase Firestore (Tempo Real)");

    onAuthStateChanged(auth, async (user) => {
      // Firestore reads/writes below are asynchronous. A newer auth event
      // (logout or account switch) must invalidate this callback so an older
      // session can never overwrite the current user's local state.
      const eventVersion = ++authStateVersion;

      if (user) {
        const isCurrentAuthEvent = () =>
          eventVersion === authStateVersion &&
          auth?.currentUser?.uid === user.uid;

        const userDocRef = doc(db, "users", user.uid);
        let userSnap = null;
        try {
          userSnap = await getDoc(userDocRef);
        } catch (e) {
          console.warn("Error checking user doc:", e);
        }

        // Do not continue processing data fetched for a previous account.
        if (!isCurrentAuthEvent()) return;

        let userData = null;
        const userEmailClean = user.email ? user.email.toLowerCase() : "";
        // O papel de Mestre só é concedido após verificação do e-mail e
        // quando o endereço pertence à lista fixa de Mestres autorizados.
        const isMestreEmail = isMestreUserEmail(userEmailClean) && user.emailVerified === true;
        const matchedSample = findRegisteredUserByEmail(userEmailClean);
        const permissoesList = isMestreEmail ? ["mestre", "admin", "all"] : ["jogador", "edit_character"];

        if (userSnap && userSnap.exists()) {
          userData = userSnap.data();
          userData.isExistingUser = true;
          let needsUpdate = false;
          const updates = {};

          const expectedRole = isMestreEmail ? "mestre" : "jogador";
          if (userData.role !== expectedRole) {
            userData.role = expectedRole;
            updates.role = expectedRole;
            needsUpdate = true;
          }
          if (JSON.stringify(userData.permissoes || []) !== JSON.stringify(permissoesList)) {
            userData.permissoes = permissoesList;
            updates.permissoes = permissoesList;
            needsUpdate = true;
          }
          if (!userData.email && userEmailClean) {
            userData.email = userEmailClean;
            updates.email = userEmailClean;
            needsUpdate = true;
          }
          if (needsUpdate) {
            if (!isCurrentAuthEvent()) return;
            try {
              await updateDoc(userDocRef, updates);
            } catch (e) {
              console.error("Error updating user doc:", e);
            }
            if (!isCurrentAuthEvent()) return;
          }
        } else {
          // Automatic DB registration for Google Login or authenticated Firebase users
          const rawName = user.displayName || (matchedSample ? matchedSample.name : (userEmailClean ? userEmailClean.split('@')[0] : "Usuário"));
          const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

          userData = {
            id: user.uid,
            email: userEmailClean,
            name: formattedName,
            role: isMestreEmail ? "mestre" : "jogador",
            permissoes: permissoesList,
            characterId: matchedSample ? matchedSample.characterId : null,
            createdAt: Date.now(),
            isExistingUser: false
          };

          try {
            await setDoc(userDocRef, userData, { merge: true });
          } catch (e) {
            console.error("Error creating user doc in Firestore:", e);
          }
          if (!isCurrentAuthEvent()) return;
        }

        // Final guard also protects localStorage and UI callbacks from stale
        // auth events that completed after logout or another account login.
        if (!isCurrentAuthEvent()) return;
        saveRegisteredUserLocal(userData);
        localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(userData));
        if (authStateCallback) authStateCallback(userData);
        if (characterListCallback) subscribeToCharacterList(characterListCallback);
      } else {
        localStorage.removeItem(LOCAL_STORAGE_KEY_USER);
        if (authStateCallback) authStateCallback(null);
        if (characterListCallback) subscribeToCharacterList(characterListCallback);
      }
    });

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
  const charactersQuery = isVerifiedMaster
    ? collection(db, "characters")
    : query(collection(db, "characters"), where("userId", "==", user.uid));

  characterListUnsubscribe = onSnapshot(charactersQuery, (snapshot) => {
    const list = [];
    snapshot.forEach(docSnap => list.push(docSnap.data()));
    callback(list);
  }, (err) => {
    console.error("Erro ao carregar personagens do Firestore:", err);
    callback([]);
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
        callback(docSnap.data());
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
      callback(snap.exists() ? snap.data() : { period: "dia", weather: "chuva" });
    }, (error) => {
      console.error("Erro ao sincronizar ambientação:", error);
      callback({ period: "dia", weather: "chuva" });
    });
  } else {
    let local = {};
    try { local = JSON.parse(localStorage.getItem("rpg_campaign_ambience") || "{}"); } catch (_) {}
    callback({ period: local.period || "dia", weather: local.weather || "chuva" });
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

export async function setCharacterDeathState(characterId, isDead, restoreLevel = 0) {
  const user = auth?.currentUser;
  const authorized = Boolean(user && user.emailVerified === true && isMestreUserEmail(user.email));
  if (!authorized) throw new Error("Apenas um Mestre autorizado pode reviver personagens.");
  if (!useFirebase || !db) throw new Error("A revivificação exige conexão com o Firebase.");
  if (!characterId) throw new Error("Personagem inválido.");
  const ref = doc(db, "characters", characterId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Personagem não encontrado.");
  const char = snap.data();
  const level = Math.max(0, Math.min(9, Number(restoreLevel) || 0));
  const event = isDead
    ? { type: "death", at: Date.now(), by: user.uid }
    : { type: "revival", at: Date.now(), by: user.uid, restoredHealth: level };
  const history = Array.isArray(char.deathHistory) ? char.deathHistory : [];
  const updates = {
    death: { isDead: Boolean(isDead), ...(isDead ? { diedAt: Date.now(), diedBy: user.uid } : { revivedAt: Date.now(), revivedBy: user.uid }) },
    deathHistory: [...history, event], updatedAt: Date.now()
  };
  if (!isDead) {
    updates.saude = Object.fromEntries(["saudavel","escoriacao","laceracao","ferimentos","debilitacao","incapacitacao"].map(key => [key, level]));
  }
  await updateDoc(ref, updates);
  return true;
}

// Save/Update Character Data
export async function updateCharacterData(characterData) {
  if (!characterData || !characterData.id) return;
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
  const newId = "char_" + Date.now();
  const characterDefaults = JSON.parse(JSON.stringify(defaultCharacter));
  const newChar = {
    ...characterDefaults,
    id: newId,
    userId: userId || "user_" + Date.now(),
    userName: name,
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
    assimilacoes: { ...characterDefaults.assimilacoes },
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  // Do not report success or write a local "ghost" character until the
  // Firestore write (and the user-character link, when applicable) commits.
  if (useFirebase && db) {
    if (!auth?.currentUser) {
      throw new Error("Sua sessão expirou. Entre novamente antes de criar o personagem.");
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "characters", newId), newChar);

      // NPCs created by the Mestre are intentionally left unassigned.
      if (userId && !String(userId).startsWith("npc_unassigned_")) {
        // Firestore rules permit players to update only characterId on
        // their own user profile. Do not include updatedAt here: that extra
        // field makes the entire atomic batch fail with permission-denied.
        batch.set(doc(db, "users", userId), {
          characterId: newId
        }, { merge: true });
      }

      await batch.commit();
    } catch (error) {
      console.error("Failed creating character in Firestore:", {
        code: error?.code || "unknown",
        message: error?.message || String(error),
        userId,
        projectId: firebaseConfig.projectId
      });
      if (error?.code === "permission-denied") {
        throw new Error("O Firestore recusou a gravação. A conta pode não ter um perfil de usuário válido ou as regras publicadas ainda não permitem vincular o personagem. Entre novamente e, se persistir, avise o Mestre.");
      }
      throw new Error("Não foi possível salvar o personagem no banco de dados. Verifique sua conexão e tente novamente.");
    }
  }

  // Local cache is updated only after the remote transaction succeeds.
  saveLocalCharacter(newChar);

  if (userId) {
    try {
      const localUserStr = localStorage.getItem(LOCAL_STORAGE_KEY_USER);
      if (localUserStr) {
        const localUser = JSON.parse(localUserStr);
        if (localUser.id === userId) {
          localUser.characterId = newId;
          localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(localUser));
        }
      }
      const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
      const index = localUsers.findIndex(user => user.id === userId);
      if (index >= 0) {
        localUsers[index].characterId = newId;
        localStorage.setItem("rpg_registered_users_v2", JSON.stringify(localUsers));
      }
    } catch (error) {
      console.warn("Could not update local user cache:", error);
    }
  }

  return newChar;
}

// Register User with Email/Password as Jogador
export async function registerUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  const exists = await checkUserExistsByEmail(cleanEmail);
  if (exists) {
    throw new Error("Já existe uma conta vinculada a este e-mail. Por favor, acesse a aba 'Entrar' para fazer login.");
  }

  // Durante o cadastro o e-mail ainda não está verificado; portanto,
  // nenhuma conta recebe privilégios de Mestre neste momento.
  const isMestreEmail = false;
  const permissoesList = ["jogador", "edit_character"];

  if (useFirebase && auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const user = cred.user;
      const userName = cleanEmail.split('@')[0];
      const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
      const userData = {
        id: user.uid,
        email: cleanEmail,
        name: formattedName,
        role: isMestreEmail ? "mestre" : "jogador",
        permissoes: permissoesList,
        characterId: null,
        createdAt: Date.now(),
        isExistingUser: false
      };

      // Persist the account profile before sending verification. Email delivery
      // can fail or be rate-limited; that must not leave a valid Auth account
      // without the Firestore profile required by the game.
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, userData, { merge: true });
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
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        throw new Error("Já existe uma conta vinculada a este e-mail. Por favor, acesse a aba 'Entrar' para fazer login.");
      } else if (err.code === 'auth/weak-password') {
        throw new Error("A senha deve conter no mínimo 6 caracteres.");
      } else if (err.code === 'auth/invalid-email') {
        throw new Error("Formato de e-mail inválido.");
      }
      throw new Error(`Erro ao criar conta: ${err.message}`);
    }
  } else {
    // Local mode registration fallback
    const localUsers = JSON.parse(localStorage.getItem("rpg_registered_users_v2")) || [];
    const existing = localUsers.find(u => u.email.toLowerCase() === cleanEmail) || findRegisteredUserByEmail(cleanEmail);
    if (existing) {
      throw new Error("Este e-mail já está cadastrado no sistema.");
    }
    const newUid = "user_jogador_" + Date.now();
    const userName = cleanEmail.split('@')[0];
    const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
    const userData = {
      id: newUid,
      email: cleanEmail,
      name: formattedName,
      role: isMestreEmail ? "mestre" : "jogador",
      permissoes: permissoesList,
      characterId: null,
      createdAt: Date.now()
    };
    saveRegisteredUserLocal(userData);
    localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(userData));
    if (authStateCallback) authStateCallback(userData);
    return userData;
  }
}

// Standard Login with Email/Password
export async function loginUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  if (useFirebase && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      return cred.user;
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
    const result = await signInWithPopup(auth, provider);
    return result.user;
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


