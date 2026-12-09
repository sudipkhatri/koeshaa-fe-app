"use client";

import { Fragment } from "react";

import { useMessages } from "@/lib/locale";

export type Crumb = { id: string; name: string };

export function Breadcrumbs({ path, onPick }: { path: Crumb[]; onPick: (next: Crumb[]) => void }) {
  const { translate } = useMessages();
  const steps = [{ id: "root", name: translate("drive.home") }, ...path];

  return (
    <nav aria-label={translate("drive.folderPath")} className="min-w-0 grow">
      <ol className="flex flex-wrap items-center gap-1.5 text-caption">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <Fragment key={step.id}>
              {index > 0 ? (
                <li aria-hidden="true" className="text-admin-faint">
                  ›
                </li>
              ) : null}
              <li>
                {last ? (
                  <span aria-current="page" className="font-semibold">
                    {step.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPick(path.slice(0, index))}
                    className="min-h-10 cursor-pointer rounded-md px-1 text-admin-soft hover:text-admin-ink md:min-h-0"
                  >
                    {step.name}
                  </button>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
