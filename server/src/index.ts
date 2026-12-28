import { connectDb, migrate } from "./db";
import { createApp, SECURITY_HEADERS } from "./app";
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
if (!process.env.ADMIN_EMAILS) {
  console.warn(
    "WARNING: ADMIN_EMAILS is not set in the environment; the built-in owner " +
    "default is being used for admin/Master ID access. Set ADMIN_EMAILS in " +
    "Render Environment so the owner email can be removed from the public repo."
  );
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
    const staticHeaders = { "cache-control": "no-cache", ...SECURITY_HEADERS };
    if (file) return new Response(Bun.file(join(clientDir, file)), { headers: staticHeaders });
    // Missing asset/file paths must 404, not return the SPA shell (a stale
    // cached page asking for an old asset would otherwise get HTML back).
    if (/\.[a-z0-9]+$/i.test(url.pathname))
      return new Response("Not found", { status: 404, headers: { "content-type": "text/plain", ...SECURITY_HEADERS } });
    // SPA fallback for extensionless routes
    return new Response(Bun.file(join(clientDir, "index.html")), { headers: staticHeaders });
  },
});
console.log(`BTech Hons RVU listening on 0.0.0.0:${port}`);
