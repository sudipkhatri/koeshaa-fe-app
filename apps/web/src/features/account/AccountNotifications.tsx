"use client";

import { useNotificationStream } from "./notification-stream";
import { NotificationList } from "./NotificationList";
import { NotificationPreferences } from "./NotificationPreferences";

/** The notifications page body: the inbox, kept live, then the per-kind preferences. */
export function AccountNotifications() {
  const live = useNotificationStream();
  return (
    <div className="flex flex-col gap-5">
      <NotificationList live={live} />
      <NotificationPreferences />
    </div>
  );
}
