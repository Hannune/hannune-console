import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  // Redirects for /pricing and /ownership-api* moved to src/proxy.ts:
  // Next.js resolves next.config.ts redirects() before running the proxy,
  // which let them bypass the maintenance-mode gate.
};

export default withSentryConfig(nextConfig, {
  silent: true, // no build-time noise
  // source map upload needs SENTRY_AUTH_TOKEN (skipped for now → minified stacks)
  org: "hannune",
  project: "javascript-nextjs",
});
