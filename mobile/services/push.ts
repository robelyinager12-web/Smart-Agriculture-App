import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { api } from "./api";
import { pushPref } from "./storage";

export type PushState = "enabled" | "denied" | "unsupported" | "expo-go" | "error";
export type PushUiState = PushState | "off" | "checking";

const inExpoGo = () => Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let mod: typeof import("expo-notifications") | null = null;

// Loaded lazily so Expo Go and the web preview never touch the native module.
export async function loadNotifications() {
  if (Platform.OS === "web" || inExpoGo()) return null;
  if (!mod) {
    mod = await import("expo-notifications");
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
  return mod;
}

export async function registerForPush(ask: boolean): Promise<PushState> {
  if (Platform.OS === "web" || !Device.isDevice) return "unsupported";
  if (inExpoGo()) return "expo-go";
  try {
    const N = await loadNotifications();
    if (!N) return "unsupported";
    if (Platform.OS === "android") {
      await N.setNotificationChannelAsync("default", { name: "Smart Farm", importance: N.AndroidImportance.MAX });
    }
    let perm = await N.getPermissionsAsync();
    if (perm.status !== "granted" && ask) perm = await N.requestPermissionsAsync();
    if (perm.status !== "granted") return "denied";

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return "error";
    const { data } = await N.getExpoPushTokenAsync({ projectId });
    await api.put("/users/profile", { pushToken: data });
    return "enabled";
  } catch {
    return "error";
  }
}

export async function currentPushState(): Promise<PushUiState> {
  if (Platform.OS === "web" || !Device.isDevice) return "unsupported";
  if (inExpoGo()) return "expo-go";
  if ((await pushPref.get()) === "off") return "off";
  const N = await loadNotifications();
  if (!N) return "unsupported";
  const p = await N.getPermissionsAsync();
  return p.status === "granted" ? "enabled" : p.status === "denied" ? "denied" : "off";
}

export async function enablePush(): Promise<PushState> {
  await pushPref.set("on");
  const state = await registerForPush(true);
  if (state === "denied") await pushPref.set("off");
  return state;
}

// Removes the token from the server so this phone stops receiving this account's notifications.
export async function clearServerPushToken() {
  if (Platform.OS === "web") return;
  try {
    await api.put("/users/profile", { pushToken: "" }, { timeout: 8000 });
  } catch {
    // Signing out must never be blocked by this.
  }
}

export async function disablePush() {
  await pushPref.set("off");
  await clearServerPushToken();
}

// Runs after sign-in: asks for permission once, then keeps the token fresh.
export async function syncPushOnLogin() {
  const pref = await pushPref.get();
  if (pref === "off") return;
  const state = await registerForPush(pref === null);
  if (pref === null && state === "enabled") await pushPref.set("on");
  if (pref === null && state === "denied") await pushPref.set("off");
}
