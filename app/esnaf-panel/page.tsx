import type { Metadata } from "next";
import { APP_NAME } from "@/lib/uygulamaAyarlari";
import EsnafPanelClient from "@/components/esnaf-panel/EsnafPanelClient";

export const metadata: Metadata = {
  title: `Esnaf Paneli | ${APP_NAME}`,
  robots: { index: false },
};

export default function EsnafPanelPage() {
  return <EsnafPanelClient />;
}
