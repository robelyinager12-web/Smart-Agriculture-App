import { Redirect } from "expo-router";
import { Loader } from "@/components/ui/Loader";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";

export default function Index() {
  const { status } = useAuth();
  if (status === "loading") return <Loader />;
  return <Redirect href={href(status === "signedIn" ? "/(tabs)" : "/(auth)/login")} />;
}
