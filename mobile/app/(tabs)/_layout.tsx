import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { Loader } from "@/components/ui/Loader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export default function TabsLayout() {
  const { status } = useAuth();
  const { t } = useI18n();
  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen
      name={name}
      options={{
        title,
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={icon}
            size={size}
            color={typeof color === "number" ? colors.primary : color ?? colors.primary}
          />
        ),
      }}
    />
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border, height: 62, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
      }}
    >
      {tab("index", t("tabs.home"), "home")}
      {tab("my-farm", t("tabs.farm"), "leaf")}
      {tab("marketplace", t("tabs.market"), "storefront")}
      {tab("ai-assistant", t("tabs.assistant"), "chatbubbles")}
      {tab("profile", t("tabs.profile"), "person")}
    </Tabs>
  );
}
