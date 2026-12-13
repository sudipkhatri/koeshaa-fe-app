"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import { useAddConceptBlock, useDeleteBlock, useReorderConceptBlocks } from "./content-edit-api";

export function BlockTools() {
  const { translate } = useMessages();
  const { failure, run } = useActionError();
  const [conceptId, setConceptId] = useState("");
  const [blockBody, setBlockBody] = useState("");
  const [blockIds, setBlockIds] = useState("");
  const [blockId, setBlockId] = useState("");
  const addBlock = useAddConceptBlock(conceptId.trim());
  const reorderBlocks = useReorderConceptBlocks(conceptId.trim());
  const deleteBlock = useDeleteBlock();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.conceptId")}
          value={conceptId}
          onChange={(e) => setConceptId(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.blockParagraph")}
          value={blockBody}
          onChange={(e) => setBlockBody(e.target.value)}
        />
        <AdminButton
          size="sm"
          pending={addBlock.isPending}
          disabled={!conceptId.trim() || !blockBody.trim()}
          onClick={() =>
            void run(() =>
              addBlock.mutateAsync({ kind: "paragraph", body: { text: blockBody.trim() } }),
            )
          }
        >
          {translate("admin.addBlock")}
        </AdminButton>
        <AdminTextInput
          label={translate("admin.blockIdsOrdered")}
          value={blockIds}
          onChange={(e) => setBlockIds(e.target.value)}
        />
        <AdminButton
          tone="quiet"
          size="sm"
          pending={reorderBlocks.isPending}
          disabled={!conceptId.trim() || !blockIds.trim()}
          onClick={() =>
            void run(() =>
              reorderBlocks.mutateAsync({
                block_ids: blockIds.split(/[\s,]+/).filter(Boolean),
              }),
            )
          }
        >
          {translate("admin.reorderBlocks")}
        </AdminButton>
        <AdminTextInput
          label={translate("admin.blockId")}
          value={blockId}
          onChange={(e) => setBlockId(e.target.value)}
        />
        <AdminButton
          tone="dangerQuiet"
          size="sm"
          pending={deleteBlock.isPending}
          disabled={!blockId.trim()}
          onClick={() => void run(() => deleteBlock.mutateAsync(blockId.trim()))}
        >
          {translate("admin.removeBlock")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
