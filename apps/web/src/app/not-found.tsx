import { defaultLocale, t } from "@keoshaa/i18n";

import { ButtonLink } from "@/components/ui/Button";
import { PageState } from "@/components/ui/PageState";

export default function NotFound() {
  return (
    <PageState
      title={t(defaultLocale, "state.notFoundTitle")}
      message={t(defaultLocale, "state.notFoundMessage")}
      action={<ButtonLink href="/">{t(defaultLocale, "state.goHome")}</ButtonLink>}
    />
  );
}
