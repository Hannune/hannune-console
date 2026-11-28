import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="style6-header">
      <div className="mx-auto flex min-h-[72px] max-w-5xl items-center px-6">
        <Link href="/" aria-label="Hannune home" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-hannune09.png" alt="Hannune" className="style6-logo" />
        </Link>
      </div>
    </header>
  );
}
