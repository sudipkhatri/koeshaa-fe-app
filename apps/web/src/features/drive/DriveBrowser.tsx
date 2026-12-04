"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { refreshDrive } from "./api";
import { DriveToolbar } from "./DriveToolbar";
import { FolderView } from "./FolderView";
import { TrashView } from "./TrashView";
import { useDriveHistory } from "./useDriveHistory";
import { useUploads } from "./useUploads";

/** The drive: toolbar with history, then the folder or deleted files. Uploads keep running. */
export function DriveBrowser() {
  const queryClient = useQueryClient();
  const history = useDriveHistory();
  const uploads = useUploads();
  const [refreshing, setRefreshing] = useState(false);
  const { location } = history;
  const path = location.view === "files" ? location.path : [];
  const leaveTrash = () => history.go({ view: "files", path: history.lastFolder });

  return (
    <div className="flex flex-col gap-4">
      <DriveToolbar
        path={path}
        canBack={history.canBack}
        canForward={history.canForward}
        inTrash={location.view === "trash"}
        refreshing={refreshing}
        onBack={history.back}
        onForward={history.forward}
        onPick={(next) => history.go({ view: "files", path: next })}
        onRefresh={() => {
          setRefreshing(true);
          void refreshDrive(queryClient).finally(() => setRefreshing(false));
        }}
        onTrash={() => (location.view === "trash" ? leaveTrash() : history.go({ view: "trash" }))}
        onLeaveTrash={() => history.go({ view: "files", path: [] })}
      />
      {location.view === "files" ? (
        <FolderView
          key={path.map((crumb) => crumb.id).join("/")}
          path={path}
          onOpen={(folder) => history.go({ view: "files", path: [...path, folder] })}
          uploads={uploads}
        />
      ) : (
        <TrashView />
      )}
    </div>
  );
}
