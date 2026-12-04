import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { maintenanceResponse } from "@/lib/maintenance";

// Previously declared via next.config.ts `redirects()`, which Next.js
// resolves at build time and applies before the proxy runs — so during
// maintenance those paths would bypass the maintenance page. Handling them
// here instead keeps the maintenance check authoritative.
const STATIC_REDIRECTS: { source: string; destination: string; status: 307 | 308 }[] = [
  // hannune.ai/pricing.html redirects here; Entity Resolution is the only
  // enabled service right now, so send visitors straight to its pricing
  // section instead of the multi-service landing page.
  { source: "/pricing", destination: "/entity-resolution#pricing", status: 307 },
  { source: "/ownership-api", destination: "/ownership", status: 308 },
];
const PREFIX_REDIRECT = {
  source: "/ownership-api/",
  destination: "/ownership/",
  status: 308 as const,
};

// Next.js 16: Middleware was renamed to Proxy. Same functionality.
export async function proxy(request: NextRequest) {
  const maintenance = maintenanceResponse(request);
  if (maintenance) return maintenance;

  const { pathname } = request.nextUrl;
  const staticRedirect = STATIC_REDIRECTS.find((r) => r.source === pathname);
  if (staticRedirect) {
    return NextResponse.redirect(
      new URL(staticRedirect.destination, request.url),
      staticRedirect.status,
    );
  }
  if (pathname.startsWith(PREFIX_REDIRECT.source)) {
    return NextResponse.redirect(
      new URL(
        PREFIX_REDIRECT.destination +
          pathname.slice(PREFIX_REDIRECT.source.length),
        request.url,
      ),
      PREFIX_REDIRECT.status,
    );
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets and image files so the
     * auth cookie is refreshed on every real page/route.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
