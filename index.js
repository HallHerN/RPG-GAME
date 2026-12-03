// Servidor web do Limiar Assimilação.
// O Firestore continua sendo acessado pelo frontend via Firebase SDK.
// Firebase Admin é usado no backend para validar tokens em futuras rotas privadas.

const express = require("express");
const path = require("path");
const { getApps, initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

const publicDir = path.resolve(__dirname, "..", "app", "public");
app.use(express.static(publicDir, {
  extensions: ["html"],
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0
}));

// Health check público: usado pelo Render para verificar se o serviço está ativo.
app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "limiar-assimilacao" });
});

// Inicializa Firebase Admin somente quando as credenciais privadas estiverem
// configuradas no ambiente do servidor (Render -> Environment).
function initializeFirebaseAdmin() {
  if (getApps().length) return getAuth();

  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawServiceAccount) {
    console.warn(
      "[Firebase Admin] FIREBASE_SERVICE_ACCOUNT_JSON não configurada. " +
      "As rotas privadas da API permanecerão indisponíveis."
    );
    return null;
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(rawServiceAccount);
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
    }
  } catch (error) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON não contém um JSON válido.");
  }

  const firebaseApp = initializeApp({ credential: cert(serviceAccount) });
  console.log("[Firebase Admin] Inicializado com sucesso.");
  return getAuth(firebaseApp);
}

const firebaseAuth = initializeFirebaseAdmin();

// Middleware pronto para proteger rotas privadas futuras.
// O cliente deve enviar: Authorization: Bearer <Firebase ID token>
async function requireFirebaseUser(req, res, next) {
  if (!firebaseAuth) {
    return res.status(503).json({
      success: false,
      error: "Autenticação do servidor ainda não configurada."
    });
  }

  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ success: false, error: "Token de acesso ausente." });
  }

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(match[1]);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null,
      emailVerified: Boolean(decodedToken.email_verified)
    };
    next();
  } catch (_error) {
    return res.status(401).json({ success: false, error: "Token inválido ou expirado." });
  }
}

// Exemplo de endpoint privado para validar a autenticação.
// Não altera dados do Firestore.
app.get("/api/me", requireFirebaseUser, (req, res) => {
  res.json({ success: true, user: req.user });
});

// Não criamos endpoints de personagens/inventário aqui ainda:
// o frontend atual já faz essas operações diretamente no Firestore.
// As regras de segurança do Firestore continuam obrigatórias.

app.get("/", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, error: "Rota da API não encontrada." });
});

app.use((err, _req, res, _next) => {
  console.error("[Server Error]", err);
  res.status(500).json({ success: false, error: "Erro interno do servidor." });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Limiar Assimilação disponível na porta ${PORT}`);
  console.log(`Arquivos estáticos: ${publicDir}`);
});
