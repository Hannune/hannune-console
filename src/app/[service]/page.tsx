import Link from "next/link";
import { notFound } from "next/navigation";
import { enabledServices, getService } from "@/services/registry";

// Pre-render one page per enabled service (template reused for every service).
export function generateStaticParams() {
  return enabledServices().map((s) => ({ service: s.slug }));
}

export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ service: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { service } = await params; // Next 16: params is async
  const query = await searchParams;
  const utmParams = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
    const values = query[key];
    if (typeof values === "string") utmParams.append(key, values);
    else if (values) values.forEach((value) => utmParams.append(key, value));
  }
  const utmSuffix = utmParams.toString();
  const signupHref = (href: string) =>
    utmSuffix ? `${href}&${utmSuffix}` : href;
  const svc = getService(service);
  if (!svc) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">
      <nav className="mb-10 text-sm text-gray-400">
        <Link href="/" className="hover:text-gray-600">
          Console
        </Link>
        {" / "}
        <span className="text-gray-600">{svc.name}</span>
      </nav>

      <header className="mb-12">
        <h1 className="text-3xl font-semibold tracking-tight">{svc.name}</h1>
        <p className="mt-2 text-lg text-gray-500">{svc.tagline}</p>
        <p className="mt-4 max-w-2xl text-base text-gray-600">{svc.description}</p>
        <div className="mt-6 flex gap-3">
          <Link
            href={signupHref(`/signup?next=/dashboard/${svc.slug}`)}
            className="rounded-lg bg-olive px-5 py-2.5 text-sm font-medium text-cream hover:bg-olive-hover"
          >
            Get API key
          </Link>
          <Link
            href={`/${svc.slug}/docs`}
            className="rounded-lg border border-olive/25 px-5 py-2.5 text-sm font-medium text-gray-700 hover:border-olive/40"
          >
            Docs
          </Link>
        </div>
        <p className="mt-3 text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href={`/login?next=/dashboard/${svc.slug}`}
            className="text-olive-hover underline"
          >
            Sign in
          </Link>
        </p>
        <p className="mt-3 font-mono text-xs text-gray-400">{svc.apiBaseUrl}</p>
      </header>

      <section id="pricing">
        <h2 className="mb-6 text-xl font-semibold">Pricing</h2>
        <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-5">
          {svc.tiers.map((t) => (
            <div
              key={t.id}
              className="flex flex-col rounded-xl border border-olive/15 p-6"
            >
              <h3 className="text-base font-medium">{t.name}</h3>
              <p className="mt-2 text-3xl font-semibold">
                {t.contactSales ? (
                  <span className="text-2xl">Custom</span>
                ) : (
                  <>
                    ${t.priceUsd}
                    <span className="text-sm font-normal text-gray-400">
                      /mo
                    </span>
                  </>
                )}
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-gray-600">
                {t.features.map((f) => (
                  <li key={f}>· {f}</li>
                ))}
              </ul>
              {t.contactSales ? (
                <a
                  href={`mailto:contact@hannune.ai?subject=${encodeURIComponent(
                    `${svc.slug} Enterprise inquiry`,
                  )}`}
                  className="mt-6 rounded-lg border border-olive px-4 py-2 text-center text-sm font-medium hover:bg-olive/5"
                >
                  Contact sales
                </a>
              ) : (
                <Link
                  href={
                    t.priceUsd === 0
                      ? signupHref(`/signup?next=/dashboard/${svc.slug}`)
                      : signupHref(`/signup?next=${encodeURIComponent(`/dashboard/${svc.slug}?plan=${t.id}`)}`)
                  }
                  className="mt-6 rounded-lg border border-olive/25 px-4 py-2 text-center text-sm font-medium hover:border-olive/40"
                >
                  {t.priceUsd === 0 ? "Start free" : "Choose"}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
