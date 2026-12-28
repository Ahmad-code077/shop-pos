"use client";

import { useTranslation } from "@/components/I18nProvider";

// AGPL-3.0 notice for this modified version; NodeDR's name is referenced, not used as our brand.
export function BrandFooter({ className }: { className?: string }) {
  const { t } = useTranslation();
  return <p className={`text-center text-[11px] leading-tight text-foreground/40 ${className ?? ""}`}>{t("brand.builtOn")}</p>;
}
