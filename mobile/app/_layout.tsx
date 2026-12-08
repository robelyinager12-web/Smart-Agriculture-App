import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { href } from "@/constants/routes";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { I18nProvider } from "@/i18n";
import { loadNotifications, syncPushOnLogin } from "@/services/push";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

// Registers this phone for push after sign-in and opens the notifications screen when one is tapped.
function PushBootstrap() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signedIn") syncPushOnLogin().catch(() => {});
  }, [status]);

  useEffect(() => {
    let sub: { remove: () => void } | undefined;
    let cancelled = false;
    loadNotifications()
      .then((N) => {
        if (!N || cancelled) return;
        sub = N.addNotificationResponseReceivedListener(() => router.push(href("/notifications")));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [router]);

  return null;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <PushBootstrap />
          <Stack screenOptions={{ headerShown: false }} />
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
