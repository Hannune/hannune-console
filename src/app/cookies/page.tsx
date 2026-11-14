import LegalShell from "@/components/legal-shell";
import CookiePreferencesButton from "@/components/cookie-preferences-button";

export const metadata = {
  title: "Cookie Policy — Hannune",
  description:
    "What cookies app.hannune.ai sets, why, and how to accept or reject analytics cookies.",
};

export default function CookiesPage() {
  return (
    <LegalShell
      eyebrow="Legal · Cookies"
      title="Cookie Policy"
      effective="Effective date: November 14, 2026 · Last updated: November 14, 2026"
    >
      <h2>1. What this page covers</h2>
      <p>
        This page lists the cookies that app.hannune.ai actually sets and how
        you can accept or reject them. It is a companion to our{" "}
        <a href="/privacy">Privacy Policy</a>, which covers how we handle data
        more broadly.
      </p>

      <h2>2. Cookies we use</h2>
      <table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Set by</th>
            <th>Purpose</th>
            <th>Duration</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Session / auth cookie</td>
            <td>Hannune (via Supabase Auth)</td>
            <td>
              Keeps you signed in to the console so you can manage API keys
              and your plan. Required for the service to work.
            </td>
            <td>Session / until you sign out</td>
          </tr>
          <tr>
            <td>_ga, _ga_*</td>
            <td>Google Analytics (GA4)</td>
            <td>
              Counts visits and distinguishes users so we can see how many
              people use the site. Only set after you accept analytics
              cookies below.
            </td>
            <td>Up to 14 months</td>
          </tr>
        </tbody>
      </table>
      <p>
        We do not set advertising cookies, and we do not use cookies to build
        profiles for ad targeting.
      </p>

      <h2>3. Your choice</h2>
      <p>
        The session cookie is essential and is always set once you sign in,
        because the console cannot work without it. The Google Analytics
        cookies are optional: our site does not load the Google Analytics
        script at all until you accept it in the banner shown on your first
        visit. If you reject it, no analytics cookie is set and no analytics
        script runs.
      </p>
      <p>Your choice is stored in this browser only. You can change it here:</p>
      <CookiePreferencesButton />

      <h2>4. Other ways to control cookies</h2>
      <p>
        You can also block or delete cookies through your browser settings,
        or opt out of Google Analytics across all sites with the{" "}
        <a
          href="https://tools.google.com/dlpage/gaoptout"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Analytics Opt-out Browser Add-on
        </a>
        . Blocking the essential session cookie will prevent you from staying
        signed in to the console.
      </p>

      <h2>5. Changes to this policy</h2>
      <p>
        We may update this Cookie Policy if the cookies we set change.
        Material changes will be posted here with a new &quot;Last
        updated&quot; date.
      </p>

      <h2>6. Contact</h2>
      <p>
        <strong>Hannune (한누네)</strong>
        <br />
        Sole proprietor: TaeHo Kim (김태호)
        <br />
        Business registration number: 636-29-01401
        <br />
        Email: <a href="mailto:contact@hannune.ai?subject=Cookies">contact@hannune.ai</a>
        <br />
        Location: Seoul, Republic of Korea
      </p>
    </LegalShell>
  );
}
