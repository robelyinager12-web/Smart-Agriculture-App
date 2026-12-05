import type React from "react";
import { Redirect } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { ChatMessage, sendChat } from "@/services/ai";

export default function ChatScreen() {
  const { t, lang } = useI18n();
  const { status } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const send = async (override?: string) => {
    const content = (override ?? text).trim();
    if (!content || sending) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setText("");
    setError(null);
    setSending(true);
    try {
      // Last 9 messages always start with a user turn and stay within server limits.
      const history = next.slice(-9).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
      const r = await sendChat(history, lang === "am" ? "AM" : "EN");
      setMessages([...next, { role: "assistant", content: r.reply }]);
    } catch (e) {
      setMessages(messages);
      setText(content);
      setError(errorMessage(e, t));
    } finally {
      setSending(false);
    }
  };

  const suggestions = [t("chat.s1"), t("chat.s2"), t("chat.s3")];

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}><ScreenHeader title={t("chat.title")} /></View>
        <ScrollView ref={scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {messages.length === 0 && (
            <>
              <Text style={styles.intro}>{t("chat.intro")}</Text>
              {suggestions.map((s) => (
                <Pressable key={s} onPress={() => send(s)} accessibilityRole="button" style={styles.suggest}>
                  <Text style={styles.suggestText}>{s}</Text>
                </Pressable>
              ))}
            </>
          )}
          {messages.map((m, i) => (
            <View key={i} style={[styles.bubble, m.role === "user" ? styles.user : styles.bot]}>
              <Text style={[styles.text, m.role === "user" && { color: colors.white }]} selectable>{m.content}</Text>
            </View>
          ))}
          {sending && (
            <View style={[styles.bubble, styles.bot, { flexDirection: "row", gap: 8, alignItems: "center" }]}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.text}>{t("chat.thinking")}</Text>
            </View>
          )}
          <ErrorText message={error} />
          <Text style={styles.disclaimer}>{t("ai.disclaimer")}</Text>
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t("chat.placeholder")}
            placeholderTextColor={colors.muted}
            accessibilityLabel={t("chat.placeholder")}
            multiline
            maxLength={2000}
            style={styles.input}
          />
          <Pressable onPress={() => send()} disabled={sending || !text.trim()} accessibilityRole="button" accessibilityLabel={t("chat.send")}
            style={[styles.send, (sending || !text.trim()) && { opacity: 0.5 }]}>
            <Text style={styles.sendText}>{t("chat.send")}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  list: { padding: 20, paddingTop: 4, flexGrow: 1 },
  intro: { fontSize: 15, color: colors.muted, marginBottom: 12 },
  suggest: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  suggestText: { color: colors.primary, fontSize: 14, fontWeight: "600" },
  bubble: { maxWidth: "88%", borderRadius: radius.lg, padding: 12, marginBottom: 10 },
  user: { alignSelf: "flex-end", backgroundColor: colors.primary },
  bot: { alignSelf: "flex-start", backgroundColor: colors.surface },
  text: { fontSize: 15, color: colors.text, lineHeight: 22 },
  disclaimer: { fontSize: 12, color: colors.muted, marginTop: 8 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 46, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text },
  send: { height: 46, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  sendText: { color: colors.white, fontWeight: "700" },
});
