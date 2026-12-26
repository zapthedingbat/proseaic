import http from "http";
import express from "express";
import cors from "cors";
import * as Sentry from "@sentry/node";

import { staticRoutes } from "./routes/static.js";
import { proxy } from "./routes/proxy.js";
import { storeRoutes } from "./routes/store.js";

if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN });
}

const OLLAMA_HOST = process.env.OLLAMA_HOST || "https://ollama.com";
const ANTHROPIC_HOST = process.env.ANTHROPIC_HOST || "https://api.anthropic.com";
const OPENAI_HOST = process.env.OPENAI_HOST || "https://api.openai.com";
const GEMINI_HOST = process.env.GEMINI_HOST || "https://generativelanguage.googleapis.com";
const MISTRAL_HOST = process.env.MISTRAL_HOST || "https://api.mistral.ai";

// Extra proxy targets as comma-separated name=url pairs, e.g. "homelab=http://192.168.1.100:8080".
// Each is served at /proxy/<name>. Targets come from the server's environment only, so the proxy cannot be pointed at arbitrary hosts by a client.
const PROXY_TARGETS = (process.env.PROXY_TARGETS || "").split(",").filter(Boolean).map(pair => {
  const separator = pair.indexOf("=");
  return { name: pair.slice(0, separator).trim(), url: pair.slice(separator + 1).trim() };
});

export function startServer(){
  const app = express();

  app.use(cors());
  //app.use(express.json());
  
  // Proxy requests to the appropriate upstream host based on the path prefix
  app.use(proxy("/ollama", OLLAMA_HOST, { streamResponse: true }));
  app.use(proxy("/anthropic", ANTHROPIC_HOST, { streamResponse: true }));
  app.use(proxy("/openai", OPENAI_HOST, { streamResponse: true }));
  app.use(proxy("/gemini", GEMINI_HOST, { streamResponse: true }));
  app.use(proxy("/mistral", MISTRAL_HOST, { streamResponse: true }));
  for (const { name, url } of PROXY_TARGETS) {
    // The trailing slash stops one target's name matching another that starts with it.
    app.use(proxy(`/proxy/${name}/`, url, { streamResponse: true }));
  }

  // Document store endpoints (WebDAV-like interface)
  const storeDir = process.env.STORE_DIR || "../../.documents";
  app.use("/documents", storeRoutes(import.meta.url, storeDir));

  // Static file serving for the web UI
  app.use(staticRoutes(import.meta.url, "../../dist/browser"));

  if (process.env.SENTRY_DSN) {
    app.use(Sentry.expressErrorHandler());
  }

  const server = http.createServer(app, { });
  server.listen(3001, () => {
    const address = server.address();
    const port = typeof address === "string" ? address : address.port;
    const host = typeof address === "string" ? "localhost" : address.address;
    console.log(`Server running on http://${host}:${port}`);
  });

  return server;
}

// If this module is run directly, start the server.
// This allows us to import server.js in other scripts without starting the server immediately.
if (import.meta.url === process.argv[1]) {
  console.log("Starting server...");
  const server = startServer();
  const shutdown = () => {
    console.log("Shutting down server...");
    server.close(() => {
      console.log("Server closed.");
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}