"use client";

import { OrganisationContract } from "./OrganisationContract";
import { OrganisationStudents } from "./OrganisationStudents";

export function OrganisationSide({ organisationId }: { organisationId: string }) {
  return (
    <>
      <OrganisationContract organisationId={organisationId} />
      <OrganisationStudents organisationId={organisationId} />
    </>
  );
}
