import { Redirect } from "expo-router";
import React from "react";
import { Text } from "react-native";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

export function FarmerGate({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const { t } = useI18n();
  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;
  if (user && user.role !== "FARMER") {
    return (
      <Screen>
        <Text style={{ fontSize: 16, color: colors.muted, marginTop: 24 }}>{t("farm.farmersOnly")}</Text>
      </Screen>
    );
  }
  return <>{children}</>;
}
