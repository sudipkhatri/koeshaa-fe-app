import { Tabs } from "expo-router";

import { TabIcon, useTabBarOptions } from "@/components/ui";
import { useUnreadCount } from "@/features/alerts/api";
import { unreadBadge } from "@/features/alerts/badge";
import { useProfile } from "@/features/me/api";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

export default function TabsLayout() {
  const { t, formatNumber } = useLocale();
  const { colors } = useTheme();
  const options = useTabBarOptions();
  const unread = useUnreadCount().data ?? 0;
  const badge = unreadBadge(unread, formatNumber);
  const profile = useProfile();
  const isParent = profile.data?.role === "parent";

  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen
        name="home"
        options={{
          title: isParent ? t("tabs.children") : t("tabs.home"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={isParent ? "heart" : "home"} color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: t("tabs.learn"),
          href: isParent ? null : undefined,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="book" color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: t("tabs.play"),
          href: isParent ? null : undefined,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="play" color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: t("tabs.search"),
          href: isParent ? null : undefined,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="search" color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: t("tabs.alerts"),
          tabBarBadge: badge,
          tabBarBadgeStyle: { backgroundColor: colors.primary, color: colors.onPrimary },
          tabBarAccessibilityLabel:
            unread > 0 ? t("tabs.alertsUnread", { n: formatNumber(unread) }) : t("tabs.alerts"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="bell" color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: t("tabs.me"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="user" color={String(color)} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
