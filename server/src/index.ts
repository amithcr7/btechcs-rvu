import { connectDb, migrate } from "./db";
import { createApp } from "./app";
import { join } from "node:path";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "FATAL: DATABASE_URL is not set. In production this app must use Neon Postgres " +
    "(Render free filesystem is wiped on restart/sleep, so local files would lose user data). " +
    "Set DATABASE_URL in Render Environment and redeploy."
  );
  process.exit(1);
}

const { db } = connectDb(databaseUrl);
await migrate(db);
const handleApi = createApp(db);

const clientDir = join(import.meta.dir, "..", "..", "client");
const STATIC: Record<string, string> = {
  "/": "index.html",
  "/index.html": "index.html",
  "/app.js": "app.js",
  "/styles.css": "styles.css",
};

const port = Number(process.env.PORT || 3000);
Bun.serve({
  port,
  hostname: "0.0.0.0",
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") return handleApi(req);
    const file = STATIC[url.pathname];
    // no-cache: phones must revalidate app.js/styles after a deploy instead
    // of running stale JS (which caused the notes download loop to persist).
    const staticHeaders = { "cache-control": "no-cache" };
    if (file) return new Response(Bun.file(join(clientDir, file)), { headers: staticHeaders });
    // SPA fallback
    return new Response(Bun.file(join(clientDir, "index.html")), { headers: staticHeaders });
  },
});
console.log(`BTech Hons RVU listening on 0.0.0.0:${port}`);
