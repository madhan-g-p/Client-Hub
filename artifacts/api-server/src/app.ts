import express, { type Express } from "express";
import cors from "cors";
import session from "express-session";
import connectPg from "connect-pg-simple";
import pinoHttp from "pino-http";
import { WebSocketServer } from "ws";
import type { IncomingMessage } from "http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

// Stripe webhook MUST come before express.json()
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    // Handled inside payments router — proxy it
    req.url = "/api/projects/0/stripe-webhook-internal";
    const paymentsModule = await import("./routes/payments");
    (paymentsModule.default as any).handle(req, res);
  }
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) { return { id: req.id, method: req.method, url: req.url?.split("?")[0] }; },
      res(res) { return { statusCode: res.statusCode }; },
    },
  }),
);

const PgSession = connectPg(session);
app.use(
  session({
    store: new PgSession({
      conString: process.env.DATABASE_URL,
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || "dev-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  })
);

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", router);

// WebSocket setup — attach to app for use in routes
export function attachWebSocket(server: import("http").Server) {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws, req: IncomingMessage) => {
    // Extract projectId from query string: /ws?projectId=5
    const url = new URL(req.url ?? "/", "http://localhost");
    const projectId = Number(url.searchParams.get("projectId"));
    (ws as any).projectId = projectId;

    ws.on("error", (err) => logger.error({ err }, "WebSocket error"));
    ws.on("close", () => logger.info({ projectId }, "WebSocket client disconnected"));
  });

  (app as any).__wss = wss;
  logger.info("WebSocket server attached");
  return wss;
}

export default app;
