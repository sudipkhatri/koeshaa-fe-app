"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useCreateChapter, useCreateIdea, useCreateTopic, type SignOff } from "./content-new-api";
import {
  chapterSchema,
  ideaSchema,
  topicSchema,
  type ChapterValues,
  type IdeaValues,
  type TopicValues,
} from "./content-new-schemas";

export interface Named {
  id: string;
  label: string;
}

export function ChapterForm({
  subjectId,
  signOff,
  onCreated,
}: {
  subjectId: string;
  signOff: () => SignOff | null;
  onCreated: (item: Named) => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateChapter();
  const form = useForm<ChapterValues>({
    resolver: zodResolver(chapterSchema),
    defaultValues: { number: "", name: "" },
  });
  return (
    <form
      noValidate
      className="mt-4 flex flex-wrap items-end gap-3"
      onSubmit={form.handleSubmit(async (values) => {
        const signedOff = signOff();
        if (!signedOff) return;
        try {
          const created = await create.mutateAsync({
            ...signedOff,
            subject_id: subjectId,
            number: Number(values.number),
            name: values.name.trim(),
            in_free_slice: false,
          });
          form.reset();
          onCreated({ id: created.id, label: `${values.number} · ${values.name.trim()}` });
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <AdminTextInput
        label={translate("admin.chapterNumber")}
        error={fieldText(form.formState.errors.number?.message, translate)}
        inputMode="numeric"
        {...form.register("number")}
      />
      <AdminTextInput
        label={translate("admin.name")}
        error={fieldText(form.formState.errors.name?.message, translate)}
        {...form.register("name")}
      />
      <AdminButton type="submit" pending={create.isPending} disabled={create.isPending}>
        {translate("admin.addChapter")}
      </AdminButton>
      {form.formState.errors.root?.message ? (
        <p className="text-caption text-admin-danger">{form.formState.errors.root.message}</p>
      ) : null}
    </form>
  );
}

export function TopicForm({
  chapterId,
  signOff,
  onCreated,
}: {
  chapterId: string;
  signOff: () => SignOff | null;
  onCreated: (item: Named) => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateTopic();
  const form = useForm<TopicValues>({
    resolver: zodResolver(topicSchema),
    defaultValues: { number: "", name: "", slug: "", question: "", overview: "" },
  });
  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-3"
      onSubmit={form.handleSubmit(async (values) => {
        const signedOff = signOff();
        if (!signedOff) return;
        try {
          const created = await create.mutateAsync({
            ...signedOff,
            chapter_id: chapterId,
            number: Number(values.number),
            name: values.name.trim(),
            slug: values.slug.trim(),
            question: values.question.trim(),
            overview: values.overview.trim(),
          });
          form.reset();
          onCreated({
            id: created.id,
            label: `${values.number} · ${values.name.trim()}`,
          });
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <p className="text-caption text-admin-soft">{translate("admin.topicExtra")}</p>
      <div className="flex flex-wrap gap-3">
        <AdminTextInput
          label={translate("admin.chapterNumber")}
          error={fieldText(form.formState.errors.number?.message, translate)}
          inputMode="numeric"
          {...form.register("number")}
        />
        <AdminTextInput
          label={translate("admin.name")}
          error={fieldText(form.formState.errors.name?.message, translate)}
          {...form.register("name")}
        />
        <AdminTextInput
          label={translate("admin.topicSlug")}
          error={fieldText(form.formState.errors.slug?.message, translate)}
          {...form.register("slug")}
        />
      </div>
      <AdminTextInput
        label={translate("admin.topicQuestion")}
        error={fieldText(form.formState.errors.question?.message, translate)}
        {...form.register("question")}
      />
      <AdminTextInput
        label={translate("admin.overview")}
        error={fieldText(form.formState.errors.overview?.message, translate)}
        {...form.register("overview")}
      />
      <AdminButton type="submit" pending={create.isPending} disabled={create.isPending}>
        {translate("admin.addTopic")}
      </AdminButton>
      {form.formState.errors.root?.message ? (
        <p className="text-caption text-admin-danger">{form.formState.errors.root.message}</p>
      ) : null}
    </form>
  );
}

export function IdeaForm({
  topicId,
  signOff,
  onCreated,
}: {
  topicId: string;
  signOff: () => SignOff | null;
  onCreated: (item: Named) => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateIdea();
  const form = useForm<IdeaValues>({
    resolver: zodResolver(ideaSchema),
    defaultValues: { title: "" },
  });
  return (
    <form
      noValidate
      className="mt-4 flex flex-wrap items-end gap-3"
      onSubmit={form.handleSubmit(async (values) => {
        const signedOff = signOff();
        if (!signedOff) return;
        try {
          const created = await create.mutateAsync({
            ...signedOff,
            topic_id: topicId,
            title: values.title.trim(),
          });
          form.reset();
          onCreated({ id: created.id, label: values.title.trim() });
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <AdminTextInput
        label={translate("admin.idea")}
        error={fieldText(form.formState.errors.title?.message, translate)}
        {...form.register("title")}
      />
      <AdminButton type="submit" pending={create.isPending} disabled={create.isPending}>
        {translate("admin.addIdea")}
      </AdminButton>
      {form.formState.errors.root?.message ? (
        <p className="text-caption text-admin-danger">{form.formState.errors.root.message}</p>
      ) : null}
    </form>
  );
}
