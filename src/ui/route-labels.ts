import { UNNAMED_ROUTE } from "@/model/economy/routes-generator";
import { t } from "@/utils/i18n";

export function routeNameLabel(name?: string): string {
  return !name || name === UNNAMED_ROUTE ? t("Unnamed route segment") : name;
}
