/**
 * Reads Supabase's public auth settings to know which OAuth providers are
 * live, so we can hide a provider button before it's actually turned on in
 * the Supabase dashboard (avoids shipping a broken "Continue with Google"
 * before the provider is configured). Cached briefly since this is called on
 * every login/signup page render.
 */
const SETTINGS_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`;

export async function isGoogleAuthEnabled(): Promise<boolean> {
  try {
    const res = await fetch(SETTINGS_URL, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      next: { revalidate: 300 },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data?.external?.google === true;
  } catch {
    return false;
  }
}
