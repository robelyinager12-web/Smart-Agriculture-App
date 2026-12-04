import { ComingSoon } from "@/components/ui/ComingSoon";
import { useI18n } from "@/i18n";

export default function AiAssistant() {
  const { t } = useI18n();
  return <ComingSoon title={t("tabs.assistant")} />;
}
