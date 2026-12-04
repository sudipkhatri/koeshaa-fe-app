import { defaultLocale, t } from "@keoshaa/i18n";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold">{t(defaultLocale, "state.notFoundTitle")}</h1>
      <p>{t(defaultLocale, "state.notFoundMessage")}</p>
      <Link
        href="/"
        className="inline-flex min-h-12 items-center justify-center self-start rounded-card bg-primary px-4 text-on-primary transition-colors hover:bg-primary-pressed"
      >
        {t(defaultLocale, "state.goHome")}
      </Link>
    </main>
  );
}
