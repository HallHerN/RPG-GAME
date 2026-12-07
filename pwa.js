const INSTALL_DISMISSED_KEY = "limiar_pwa_install_dismissed_v2";
let deferredInstallPrompt = null;
let installBar = null;

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}
function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isAndroid() { return /android/i.test(navigator.userAgent); }

function showInstallHelp(message, actionLabel = "Como instalar") {
  if (!installBar) return;
  installBar.querySelector(".pwa-install-message").textContent = message;
  const action = installBar.querySelector(".pwa-install-action");
  action.textContent = actionLabel;
  action.onclick = () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(() => {
        deferredInstallPrompt = null;
        installBar.hidden = true;
      }).catch(() => {});
      return;
    }
    if (isIOS()) {
      installBar.querySelector(".pwa-install-message").textContent =
        "No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.";
    } else if (isAndroid()) {
      installBar.querySelector(".pwa-install-message").textContent =
        "No Chrome, abra o menu ⋮ e toque em “Instalar app” ou “Adicionar à tela inicial”. Se não aparecer, atualize a página e tente novamente.";
    } else {
      installBar.querySelector(".pwa-install-message").textContent =
        "Abra este site no Chrome (Android) ou Safari (iPhone) para adicioná-lo à tela inicial.";
    }
  };
}
function createInstallPrompt() {
  if (document.getElementById("pwa-install-prompt")) return;
  installBar = document.createElement("aside");
  installBar.id = "pwa-install-prompt";
  installBar.className = "pwa-install-prompt";
  installBar.setAttribute("aria-label", "Instalar aplicativo Limiar Assimilação");
  installBar.hidden = true;
  installBar.innerHTML = `
    <div class="pwa-install-copy">
      <strong>Aplicativo Limiar Assimilação</strong>
      <span class="pwa-install-message">Adicione o RPG à tela inicial do celular.</span>
    </div>
    <button type="button" class="pwa-install-action">Instalar</button>
    <button type="button" class="pwa-dismiss" aria-label="Fechar aviso">&times;</button>`;
  document.body.appendChild(installBar);

  installBar.querySelector(".pwa-dismiss").addEventListener("click", () => {
    installBar.hidden = true;
    try { sessionStorage.setItem(INSTALL_DISMISSED_KEY, "1"); } catch (_) {}
  });

  if (isStandalone()) return;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(INSTALL_DISMISSED_KEY) === "1"; } catch (_) {}
  if (!dismissed) {
    if (isIOS()) showInstallHelp("No Safari: Compartilhar → Adicionar à Tela de Início.", "Como instalar");
    else if (isAndroid()) showInstallHelp("Instale para abrir em tela cheia e acessar pela tela inicial.", "Instalar");
    else showInstallHelp("Abra no Chrome ou Safari do celular para adicionar à tela inicial.", "Como instalar");
    installBar.hidden = false;
  }
}
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (installBar && !isStandalone()) {
    installBar.hidden = false;
    showInstallHelp("Instale no celular para abrir em tela cheia.", "Instalar");
  }
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  if (installBar) installBar.hidden = true;
});
async function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
  try {
    const registration = await navigator.serviceWorker.register("./service-worker.js", { scope: "./", updateViaCache: "none" });
    // Check for a new release without blocking the current screen from opening.
    registration.update().catch(() => {});
  } catch (error) {
    console.warn("[PWA] Falha ao registrar Service Worker:", error);
  }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", createInstallPrompt, { once: true });
} else createInstallPrompt();
registerServiceWorker();
