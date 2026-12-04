import { Redirect, Stack } from "expo-router";
import { Loader } from "@/components/ui/Loader";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";

export default function AuthLayout() {
  const { status } = useAuth();
  if (status === "loading") return <Loader />;
  if (status === "signedIn") return <Redirect href={href("/(tabs)")} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
