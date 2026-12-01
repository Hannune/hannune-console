/**
 * Maintenance gate. Default ON: unless MAINTENANCE_MODE is "off"/"false"/"0",
 * every request gets the maintenance page instead of its normal response —
 * except webhook receivers (must keep accepting Polar events), static
 * assets, and the legal pages (privacy/terms/refund/cookies).
 */
import { NextResponse, type NextRequest } from "next/server";

const OPEN_PREFIXES = [
  "/api/webhooks",
  "/privacy",
  "/terms",
  "/refund",
  "/cookies",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.ico",
  "/icon.png",
  "/icon.svg",
  "/apple-icon.png",
];

// public/ files served at the root.
const PUBLIC_FILES = new Set([
  "/file.svg",
  "/globe.svg",
  "/llms.txt",
  "/logo-hannune09.png",
  "/logo-mark.svg",
  "/logo.png",
  "/logo.svg",
  "/next.svg",
  "/vercel.svg",
  "/window.svg",
]);

function isMaintenanceOn(): boolean {
  const v = (process.env.MAINTENANCE_MODE ?? "").trim().toLowerCase();
  return v !== "off" && v !== "false" && v !== "0";
}

function isOpenPath(pathname: string): boolean {
  if (PUBLIC_FILES.has(pathname)) return true;
  return OPEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

const MAINTENANCE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Under maintenance | Hannune Console</title>
<meta name="robots" content="noindex" />
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background:#ebeddf; color:#333a2f; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif; }
  main { max-width:28rem; margin:1.5rem; padding:2.5rem; background:#fff; border-radius:16px;
    box-shadow:0 30px 78px rgba(51,58,47,.17), 0 8px 24px rgba(51,58,47,.09); text-align:center; }
  img { height:30px; margin-bottom:1.5rem; }
  h1 { font-size:1.25rem; margin:0 0 .75rem; }
  p { margin:0; color:#7a8270; line-height:1.6; }
  a { color:#5a6250; }
</style>
</head>
<body>
<main>
  <img src="/logo-hannune09.png" alt="Hannune" />
  <h1>Under maintenance</h1>
  <p>
    We&rsquo;re down for maintenance right now and will be back shortly.
    Questions? Reach us at <a href="mailto:contact@hannune.ai">contact@hannune.ai</a>.
  </p>
</main>
</body>
</html>`;

/** Returns the maintenance response, or null if the request should proceed normally. */
export function maintenanceResponse(request: NextRequest): NextResponse | null {
  if (!isMaintenanceOn()) return null;
  if (isOpenPath(request.nextUrl.pathname)) return null;

  return new NextResponse(MAINTENANCE_HTML, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
