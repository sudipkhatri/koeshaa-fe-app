"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@keoshaa/api-client";
import { NetworkError } from "@keoshaa/core";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { applyFieldErrors, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { OffCanvas, OffCanvasSection } from "@/components/admin/OffCanvas";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { organisationFormSchema, type OrganisationFormValues } from "./organisation-schemas";
import { useCreateOrganisation } from "./organisations-api";

type Organisation = components["schemas"]["OrganisationRead"];
type OrganisationKind = components["schemas"]["OrganisationKind"];
export const ORGANISATION_KINDS: readonly OrganisationKind[] = [
  "school",
  "platform",
  "tutor_practice",
];

const EMPTY: OrganisationFormValues = {
  name: "",
  kind: "school",
  province: "",
  district: "",
  municipality: "",
  ward: "",
  contact_phone: "",
  pan_number: "",
  vat_registered: false,
};

/** "Create school" in the side panel; Save in the panel footer submits the form. */
export function CreateSchoolPanel({
  onCreated,
  onCancel,
}: {
  onCreated: (organisation: Organisation) => void;
  onCancel: () => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateOrganisation();
  const form = useForm<OrganisationFormValues>({
    resolver: zodResolver(organisationFormSchema),
    defaultValues: EMPTY,
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const errors = form.formState.errors;
  const formId = useId();
  const text = (message: string | undefined) => fieldText(message, translate);

  return (
    <OffCanvas
      title={translate("admin.createSchool")}
      onClose={onCancel}
      formId={formId}
      saveLabel={translate("admin.createSchool")}
      pending={form.formState.isSubmitting}
      footerNote={
        errors.root?.message ? (
          <span role="alert" className="text-admin-danger">
            {errors.root.message}
          </span>
        ) : null
      }
    >
      <form
        id={formId}
        noValidate
        aria-label={translate("admin.createSchool")}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            onCreated(await create.mutateAsync(values));
          } catch (error) {
            applyFieldErrors(error, form.setError, translate);
            form.setError("root", {
              type: error instanceof NetworkError ? "offline" : "server",
              message: errorMessage(error, translate, (seconds) =>
                formatRetryTime(seconds, locale),
              ),
            });
          }
        })}
      >
        <OffCanvasSection
          className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:col-span-2"
          title={translate("admin.schoolSection")}
          description={translate("admin.schoolSectionHint")}
        >
          <AdminTextInput
            className="sm:col-span-2"
            label={translate("admin.name")}
            maxLength={200}
            error={text(errors.name?.message)}
            {...form.register("name")}
          />
          <ChoiceField label={translate("admin.kind")} {...form.register("kind")} value={kind}>
            {ORGANISATION_KINDS.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.organisationKind.${item}`)}
              </option>
            ))}
          </ChoiceField>
          <AdminTextInput
            type="tel"
            label={translate("admin.contactPhone")}
            error={text(errors.contact_phone?.message)}
            {...form.register("contact_phone")}
          />
        </OffCanvasSection>
        <OffCanvasSection
          className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:col-span-2"
          title={translate("admin.addressSection")}
          description={translate("admin.addressSectionHint")}
        >
          <AdminTextInput label={translate("admin.province")} {...form.register("province")} />
          <AdminTextInput label={translate("admin.district")} {...form.register("district")} />
          <AdminTextInput
            label={translate("admin.municipality")}
            {...form.register("municipality")}
          />
          <AdminTextInput label={translate("admin.ward")} {...form.register("ward")} />
        </OffCanvasSection>
        <OffCanvasSection
          className="lg:col-start-3 lg:row-span-2 lg:row-start-1"
          title={translate("admin.taxSection")}
          description={translate("admin.taxSectionHint")}
        >
          <AdminTextInput
            inputMode="numeric"
            label={translate("admin.pan")}
            hint={translate("admin.panHint")}
            error={text(errors.pan_number?.message)}
            {...form.register("pan_number")}
          />
          <label className="inline-flex min-h-12 items-center gap-2 self-end md:min-h-10">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              {...form.register("vat_registered")}
            />
            {translate("admin.vatRegistered")}
          </label>
        </OffCanvasSection>
      </form>
    </OffCanvas>
  );
}
