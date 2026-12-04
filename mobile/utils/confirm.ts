import { Alert, Platform } from "react-native";

// Alert buttons do nothing on the web preview, so use the browser's confirm there.
export function confirmAction(
  title: string, message: string, okLabel: string, cancelLabel: string, onOk: () => void, destructive = true,
) {
  if (Platform.OS === "web") {
    const ok = (globalThis as unknown as { confirm?: (m: string) => boolean }).confirm?.(`${title}\n${message}`);
    if (ok) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: "cancel" },
    { text: okLabel, style: destructive ? "destructive" : "default", onPress: onOk },
  ]);
}
