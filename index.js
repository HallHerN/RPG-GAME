// Servidor web do Limiar Assimilação.
// O Firestore é acessado diretamente pelo frontend via Firebase SDK.

const express = require("express");
const path = require("path");

const app = express();
app.disable("x-powered-by");

// Somente arquivos públicos necessários à aplicação são servidos pela raiz.
// Configurações, regras do Firebase e arquivos internos permanecem privados.
const PUBLIC_FILES = new Set([
  "app.js",
  "firebase-db.js",
  "data-defaults.js",
  "mutacoes-data.js",
  "styles.css",
  "responsive.css",
  "mobile-app.css",
  "pwa.css",
  "pwa.js",
  "service-worker.js",
  "manifest.json"
]);

const PUBLIC_ICONS = new Set(["icon.svg", "icon-192.svg", "icon-512.svg"]);

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "limiar-assimilacao" });
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/icons/:icon", (req, res, next) => {
  const icon = req.params.icon;
  if (!PUBLIC_ICONS.has(icon)) return next();
  return res.sendFile(path.join(__dirname, "icons", icon));
});

app.get("/assets/:asset", (req, res, next) => {
  const allowedAssets = new Set(["nightmare-blood.webp", "nightmare-blood.jpg"]);
  const asset = req.params.asset;
  if (!allowedAssets.has(asset)) return next();
  return res.sendFile(path.join(__dirname, "assets", asset));
});

app.get("/:asset", (req, res, next) => {
  const asset = req.params.asset;
  if (!PUBLIC_FILES.has(asset)) return next();
  return res.sendFile(path.join(__dirname, asset));
});

// Os dados são persistidos diretamente no Firestore pelo Firebase SDK.
app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, error: "Rota da API não encontrada." });
});

app.use((_req, res) => {
  res.status(404).send("Página não encontrada.");
});

app.use((err, _req, res, _next) => {
  console.error("[Server Error]", err);
  res.status(500).json({ success: false, error: "Erro interno do servidor." });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Limiar Assimilação disponível na porta ${PORT}`);
});
