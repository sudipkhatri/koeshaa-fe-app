"use client";

import { PageState } from "@/components/ui/PageState";
import { useMessages } from "@/lib/locale";

export function InvalidSchool() {
  const { translate } = useMessages();
  return (
    <PageState
      title={translate("school.notFoundTitle")}
      message={translate("school.notFoundBody")}
    />
  );
}
