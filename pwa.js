const INSTALL_DISMISSED_KEY = "limiar_pwa_install_dismissed_v1";
let deferredInstallPrompt = null;

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function createInstallPrompt() {
  if (document.getElementById("pwa-install-prompt")) return;
  const bar = document.createElement("aside");
  bar.id = "pwa-install-prompt";
  bar.className = "pwa-install-prompt";
  bar.setAttribute("aria-label", "Instalar aplicativo Limiar Assimilação");
  bar.hidden = true;
  bar.innerHTML = `
    <div class="pwa-install-copy">
      <strong>Instale o Limiar Assimilação</strong>
      <span class="pwa-install-message">Acesse sua ficha direto pela tela inicial.</span>
    </div>
    <button type="button" class="pwa-install-action">Instalar</button>
    <button type="button" class="pwa-dismiss" aria-label="Fechar aviso">&times;</button>
  `;
  document.body.appendChild(bar);

  const action = bar.querySelector(".pwa-install-action");
  const message = bar.querySelector(".pwa-install-message");
  const dismiss = () => {
    bar.hidden = true;
    try { sessionStorage.setItem(INSTALL_DISMISSED_KEY, "1"); } catch (_) {}
  };
  bar.querySelector(".pwa-dismiss").addEventListener("click", dismiss);

  action.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice?.outcome === "accepted") bar.hidden = true;
      else action.textContent = "Tentar novamente";
      return;
    }
    if (isIOS()) {
      message.textContent = "No Safari: toque em Compartilhar e depois em “Adicionar à Tela de Início”.";
      action.textContent = "Entendi";
      action.addEventListener("click", dismiss, { once: true });
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (!isStandalone() && !sessionStorage.getItem(INSTALL_DISMISSED_KEY)) {
      message.textContent = "Instale no celular para abrir em tela cheia.";
      bar.hidden = false;
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    bar.hidden = true;
  });

  if (isIOS() && !isStandalone() && !sessionStorage.getItem(INSTALL_DISMISSED_KEY)) {
    message.textContent = "No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.";
    action.textContent = "Como instalar";
    bar.hidden = false;
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
  try {
    const registration = await navigator.serviceWorker.register("./service-worker.js", { scope: "./" });
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          window.dispatchEvent(new CustomEvent("limiar-pwa-update-ready"));
        }
      });
    });
  } catch (error) {
    console.warn("[PWA] Não foi possível registrar o modo instalável:", error);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", createInstallPrompt, { once: true });
} else {
  createInstallPrompt();
}
registerServiceWorker();
